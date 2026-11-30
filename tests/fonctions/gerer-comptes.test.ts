// Tests de la fonction serveur « gerer-comptes » avec un faux Supabase (aucune vraie clé, aucune vraie donnée).
// Lancer : npm run test:fonctions   (Deno requis)
const PORT_FAUX = 54329;
const appels: { methode: string; chemin: string; auth: string | null; corps: unknown }[] = [];
const U = { dir: '00000000-0000-0000-0000-0000000000d1', prof: '00000000-0000-0000-0000-0000000000d2', cible: '00000000-0000-0000-0000-0000000000d3' };
let echecProfil = false;

// ---------- Faux Supabase ----------
Deno.serve({ port: PORT_FAUX, onListen() {} }, async (req) => {
  const url = new URL(req.url), chemin = url.pathname + url.search, auth = req.headers.get('Authorization');
  const corps = ['POST', 'PATCH', 'PUT'].includes(req.method) ? await req.json().catch(() => null) : null;
  appels.push({ methode: req.method, chemin, auth, corps });
  const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json' } });
  const jeton = (auth ?? '').replace('Bearer ', '');
  if (url.pathname === '/auth/v1/user') {
    if (jeton === 'jeton-dir') return json({ id: U.dir, aud: 'authenticated', email: 'dir@exemple.test' });
    if (jeton === 'jeton-prof') return json({ id: U.prof, aud: 'authenticated', email: 'prof@exemple.test' });
    return json({ msg: 'invalid JWT' }, 401);
  }
  if (url.pathname === '/rest/v1/rpc/peut_gerer_compte') {
    const c = corps as { p_action: string; p_roles: string[] };
    return json(jeton === 'jeton-dir' && !(c.p_roles ?? []).includes('gestionnaire'));
  }
  if (url.pathname === '/rest/v1/rpc/creer_profil_compte') return echecProfil ? json({ message: 'Choisissez au moins un rôle.', code: 'P0001' }, 400) : new Response(null, { status: 204 });
  if (url.pathname === '/rest/v1/rpc/journaliser_compte') return new Response(null, { status: 204 });
  if (url.pathname === '/rest/v1/profils') return new Response(null, { status: 204 });
  if (url.pathname === '/auth/v1/admin/generate_link') {
    const b = corps as { type: string; email: string };
    return json({ id: U.cible, aud: 'authenticated', email: b.email, action_link: `http://faux/verify?token=t&type=${b.type}`, email_otp: '1', hashed_token: 'h', redirect_to: url.searchParams.get('redirect_to'), verification_type: b.type });
  }
  if (url.pathname === `/auth/v1/admin/users/${U.cible}/factors`) return json([{ id: '00000000-0000-0000-0000-0000000000f1', factor_type: 'totp', status: 'verified' }]);
  if (url.pathname.startsWith(`/auth/v1/admin/users/${U.cible}/factors/`)) return json({ id: '00000000-0000-0000-0000-0000000000f1' });
  if (url.pathname === `/auth/v1/admin/users/${U.cible}`) return json({ id: U.cible, email: 'cible@exemple.test', aud: 'authenticated' });
  return json({ message: 'inconnu ' + chemin }, 404);
});

Deno.env.set('SUPABASE_URL', `http://localhost:${PORT_FAUX}`);
Deno.env.set('SUPABASE_ANON_KEY', 'cle-publique-de-test');
Deno.env.set('SUPABASE_SERVICE_ROLE_KEY', 'cle-secrete-de-test');
await import('../../supabase/functions/gerer-comptes/index.ts');   // démarre la fonction sur le port 8000

let n = 0, ko = 0;
const ok = (nom: string, cond: boolean, info = '') => { n++; if (!cond) ko++; console.log(cond ? '  OK  ' : '  ÉCHEC', nom, cond ? '' : info); };
const envoyer = async (corps: unknown, jeton: string | null = 'jeton-dir', methode = 'POST') => {
  appels.length = 0;
  const r = await fetch('http://localhost:8000/', { method: methode, headers: { 'Content-Type': 'application/json', Origin: 'https://ecole-app.github.io', ...(jeton ? { Authorization: `Bearer ${jeton}` } : {}) }, body: methode === 'POST' ? JSON.stringify(corps) : undefined });
  return { statut: r.status, corps: methode === 'POST' ? await r.json() : null, origine: r.headers.get('Access-Control-Allow-Origin') };
};
const a = (m: string, p: string) => appels.find(x => x.methode === m && x.chemin.startsWith(p));

let r = await envoyer(null, null, 'OPTIONS');
ok('préliminaire du navigateur (CORS) accepté pour le site de l’appli', r.statut === 200 && r.origine === 'https://ecole-app.github.io');
r = await envoyer({ action: 'inviter' }, null);
ok('sans connexion → refusé', r.statut === 401);
r = await envoyer({ action: 'inviter', email: 'x@exemple.test', nom: 'A', prenom: 'B', roles: ['professeur'] }, 'faux-jeton');
ok('jeton invalide → refusé', r.statut === 401);
r = await envoyer({ action: 'inviter', email: 'x@exemple.test', nom: 'A', prenom: 'B', roles: ['professeur'] }, 'jeton-prof');
ok('un professeur ne crée pas de compte (la base refuse), rien n’est créé', r.statut === 403 && !a('POST', '/auth/v1/admin/generate_link'));
r = await envoyer({ action: 'inviter', email: 'pas-une-adresse', nom: 'A', prenom: 'B', roles: ['professeur'] });
ok('adresse invalide → refusée', r.statut === 400 && !a('POST', '/auth/v1/admin/generate_link'));
r = await envoyer({ action: 'inviter', email: 'x@exemple.test', nom: 'A', prenom: 'B', roles: ['eleve'] });
ok('rôle élève ou inconnu → refusé', r.statut === 400);
r = await envoyer({ action: 'inviter', email: 'x@exemple.test', nom: 'A', prenom: 'B', roles: ['gestionnaire'] });
ok('la direction ne crée pas de gestionnaire (la base refuse)', r.statut === 403 && !a('POST', '/auth/v1/admin/generate_link'));
r = await envoyer({ action: 'inviter', email: ' Nadia@Exemple.test ', nom: 'Haddad', prenom: 'Nadia', roles: ['professeur'] });
const gl = a('POST', '/auth/v1/admin/generate_link'), cp = a('POST', '/rest/v1/rpc/creer_profil_compte');
ok('invitation : lien renvoyé, retour vers l’appli', r.statut === 200 && /type=invite/.test(r.corps.lien) && gl?.chemin.includes(encodeURIComponent('https://ecole-app.github.io/luqman-campus/app/index.html')) === true, JSON.stringify(r.corps));
ok('invitation : adresse normalisée, clé secrète utilisée seulement pour l’administration des comptes', (gl?.corps as { email: string }).email === 'nadia@exemple.test' && gl?.auth === 'Bearer cle-secrete-de-test');
ok('invitation : profil créé au nom de la personne connectée (droits de la base appliqués)', cp?.auth === 'Bearer jeton-dir' && (cp?.corps as { p_roles: string[] }).p_roles.join() === 'professeur');
echecProfil = true;
r = await envoyer({ action: 'inviter', email: 'y@exemple.test', nom: 'Y', prenom: 'Z', roles: ['professeur'] });
ok('invitation : si le profil est refusé, le compte créé est supprimé', r.statut === 400 && !!a('DELETE', `/auth/v1/admin/users/${U.cible}`));
echecProfil = false;
r = await envoyer({ action: 'desactiver', user_id: 'pas-un-id' });
ok('compte inconnu → refusé', r.statut === 400);
r = await envoyer({ action: 'desactiver', user_id: U.cible }, 'jeton-prof');
ok('un professeur ne désactive personne', r.statut === 403 && !a('PUT', `/auth/v1/admin/users/${U.cible}`));
r = await envoyer({ action: 'desactiver', user_id: U.cible });
const ban = a('PUT', `/auth/v1/admin/users/${U.cible}`), pr = a('PATCH', '/rest/v1/profils'), jr = a('POST', '/rest/v1/rpc/journaliser_compte');
ok('désactivation : profil inactif (au nom de la direction), compte banni, action au journal', r.statut === 200 && pr?.auth === 'Bearer jeton-dir' && (pr?.corps as { actif: boolean }).actif === false
  && (ban?.corps as { ban_duration: string }).ban_duration === '876000h' && jr?.auth === 'Bearer jeton-dir');
r = await envoyer({ action: 'reactiver', user_id: U.cible });
ok('réactivation : bannissement levé', r.statut === 200 && (a('PUT', `/auth/v1/admin/users/${U.cible}`)?.corps as { ban_duration: string }).ban_duration === 'none');
r = await envoyer({ action: 'reinitialiser_2fa', user_id: U.cible });
ok('2FA réinitialisée : facteurs effacés', r.statut === 200 && r.corps.effaces === 1 && !!a('DELETE', `/auth/v1/admin/users/${U.cible}/factors/00000000-0000-0000-0000-0000000000f1`), JSON.stringify(r) + JSON.stringify(appels.map(x => x.methode + ' ' + x.chemin)));
r = await envoyer({ action: 'lien_mot_de_passe', user_id: U.cible });
ok('lien de mot de passe renvoyé', r.statut === 200 && /type=recovery/.test(r.corps.lien));
r = await envoyer({ action: 'supprimer', user_id: U.cible });
ok('action inconnue → refusée', r.statut === 400);
console.log(`\n${n - ko}/${n} tests de la fonction serveur réussis`);
Deno.exit(ko ? 1 : 0);
