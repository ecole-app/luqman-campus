// Tests de la fonction serveur « gerer-comptes » avec un faux Supabase (aucune vraie clé, aucune vraie donnée).
// Lancer : npm run test:fonctions   (Deno requis)
const PORT_FAUX = 54329;
const appels: { methode: string; chemin: string; auth: string | null; corps: unknown }[] = [];
const U = { dir: '00000000-0000-0000-0000-0000000000d1', prof: '00000000-0000-0000-0000-0000000000d2', cible: '00000000-0000-0000-0000-0000000000d3' };
let echecProfil = false, dejaInscrit = false, creeLe = () => new Date().toISOString();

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
  if (url.pathname === '/rest/v1/rpc/passer_compte_actif') return new Response(null, { status: 204 });
  if (url.pathname === '/rest/v1/rpc/couper_sessions') return json(2);
  if (url.pathname === '/rest/v1/rpc/infos_invitation_parent') return (corps as { p_email: string }).p_email === 'parent@exemple.test' ? json({ email: 'parent@exemple.test', nom: 'P', prenom: 'Q' }) : json({ message: 'L\'adresse de la fiche a changé.', code: 'P0001' }, 400);
  if (url.pathname === '/rest/v1/rpc/rattacher_compte_parent') return json(U.cible);
  if (url.pathname === '/rest/v1/rpc/creer_compte_parent') return new Response(null, { status: 204 });
  if (url.pathname === '/rest/v1/profils') return json([]);
  if (url.pathname === '/auth/v1/admin/generate_link') {
    const b = corps as { type: string; email: string };
    if (dejaInscrit && b.type === 'invite') return json({ code: 422, error_code: 'email_exists', msg: 'A user with this email address has already been registered' }, 422);
    return json({ id: U.cible, aud: 'authenticated', created_at: creeLe(), email: b.email, action_link: `http://faux/verify?token=t&type=${b.type}`, email_otp: '1', hashed_token: 'h', redirect_to: url.searchParams.get('redirect_to'), verification_type: b.type });
  }
  if (url.pathname === `/auth/v1/admin/users/${U.cible}/factors`) return json([{ id: '00000000-0000-0000-0000-0000000000f1', factor_type: 'totp', status: 'verified' }]);
  if (url.pathname.startsWith(`/auth/v1/admin/users/${U.cible}/factors/`)) return json({ id: '00000000-0000-0000-0000-0000000000f1' });
  if (url.pathname === `/auth/v1/admin/users/${U.cible}`) return json({ id: U.cible, email: 'cible@exemple.test', aud: 'authenticated' });
  return json({ message: 'inconnu ' + chemin }, 404);
});

Deno.env.set('SUPABASE_URL', `http://localhost:${PORT_FAUX}`);
Deno.env.set('SUPABASE_ANON_KEY', 'cle-publique-de-test');
Deno.env.set('SUPABASE_SERVICE_ROLE_KEY', 'cle-secrete-de-test');
Deno.env.set('LC_APP_URL', 'https://ecole-app.github.io/luqman-campus/app/index.html');
Deno.env.set('LC_ORIGINES', 'https://ecole-app.github.io');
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
creeLe = () => '2026-09-01T08:00:00Z';
r = await envoyer({ action: 'inviter', email: 'y@exemple.test', nom: 'Y', prenom: 'Z', roles: ['professeur'] });
ok('invitation refusée d’une personne déjà invitée avant : son compte n’est pas supprimé', r.statut === 400 && !a('DELETE', `/auth/v1/admin/users/${U.cible}`));
creeLe = () => new Date().toISOString(); echecProfil = false;
r = await envoyer({ action: 'inviter_parent', responsable_id: U.cible, email: 'ancienne@exemple.test' });
ok('accès parent : adresse différente de la fiche → refusé, rien n’est créé', r.statut === 400 && !a('POST', '/auth/v1/admin/generate_link'));
r = await envoyer({ action: 'inviter_parent', responsable_id: U.cible, email: 'parent@exemple.test', eleves: [U.prof, 'pas-un-id'] });
const cpar = a('POST', '/rest/v1/rpc/creer_compte_parent')?.corps as { p_email: string; p_eleves: string[] };
ok('accès parent : adresse et élèves confirmés transmis à la base', r.statut === 200 && cpar.p_email === 'parent@exemple.test' && cpar.p_eleves.join() === U.prof);
dejaInscrit = true;
r = await envoyer({ action: 'inviter_parent', responsable_id: U.cible, email: 'parent@exemple.test', eleves: [U.prof] });
ok('accès parent coupé auparavant : rattaché par la base, sessions fermées, lien de mot de passe', r.statut === 200 && /type=recovery/.test(r.corps.lien) && !!a('POST', '/rest/v1/rpc/rattacher_compte_parent') && !!a('POST', '/rest/v1/rpc/couper_sessions'), JSON.stringify(r));
dejaInscrit = false;
r = await envoyer({ action: 'desactiver', user_id: U.cible, bourrage: 'x'.repeat(20000) });
ok('demande trop grosse → refusée', r.statut === 400 && !a('POST', '/rest/v1/rpc/peut_gerer_compte'));
r = await envoyer({ action: 'desactiver', user_id: 'pas-un-id' });
ok('compte inconnu → refusé', r.statut === 400);
r = await envoyer({ action: 'desactiver', user_id: U.cible }, 'jeton-prof');
ok('un professeur ne désactive personne', r.statut === 403 && !a('PUT', `/auth/v1/admin/users/${U.cible}`));
r = await envoyer({ action: 'desactiver', user_id: U.cible });
const ban = a('PUT', `/auth/v1/admin/users/${U.cible}`), pr = a('POST', '/rest/v1/rpc/passer_compte_actif'), cs = a('POST', '/rest/v1/rpc/couper_sessions'), jr = a('POST', '/rest/v1/rpc/journaliser_compte');
ok('désactivation : profil inactif (au nom de la direction), compte banni, sessions fermées, journal écrit par la fonction', r.statut === 200 && pr?.auth === 'Bearer jeton-dir' && (pr?.corps as { p_actif: boolean }).p_actif === false
  && cs?.auth === 'Bearer cle-secrete-de-test' && (jr?.corps as { p_auteur: string }).p_auteur === U.dir
  && (ban?.corps as { ban_duration: string }).ban_duration === '876000h' && jr?.auth === 'Bearer cle-secrete-de-test', JSON.stringify(r) + JSON.stringify(appels.map(x => x.methode + ' ' + x.chemin)));
r = await envoyer({ action: 'reactiver', user_id: U.cible });
ok('réactivation : bannissement levé, anciennes sessions fermées', r.statut === 200 && !!a('POST', '/rest/v1/rpc/couper_sessions') && (a('PUT', `/auth/v1/admin/users/${U.cible}`)?.corps as { ban_duration: string }).ban_duration === 'none');
r = await envoyer({ action: 'reinitialiser_2fa', user_id: U.cible });
ok('2FA réinitialisée : facteurs effacés', r.statut === 200 && r.corps.effaces === 1 && !!a('POST', '/rest/v1/rpc/couper_sessions') && !!a('DELETE', `/auth/v1/admin/users/${U.cible}/factors/00000000-0000-0000-0000-0000000000f1`), JSON.stringify(r) + JSON.stringify(appels.map(x => x.methode + ' ' + x.chemin)));
r = await envoyer({ action: 'lien_mot_de_passe', user_id: U.cible });
ok('lien de mot de passe renvoyé', r.statut === 200 && /type=recovery/.test(r.corps.lien));
r = await envoyer({ action: 'supprimer', user_id: U.cible });
ok('action inconnue → refusée', r.statut === 400);
console.log(`\n${n - ko}/${n} tests de la fonction serveur réussis`);
Deno.exit(ko ? 1 : 0);
