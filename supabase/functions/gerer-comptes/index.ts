// Luqmân Campus — fonction serveur « gerer-comptes » (Supabase Edge Function).
// Actions réservées à l'administration (direction, administrateur, gestionnaire), avec double authentification ;
// pour les comptes parents (étape 15) : le CPE crée l'accès, donne un lien, réactive ; la vie scolaire peut couper l'accès :
//   inviter            { email, nom, prenom, roles }  → crée le compte et renvoie un lien d'invitation à transmettre
//   inviter_parent     { responsable_id }            → crée l'accès parent d'un responsable légal (adresse et élèves confirmés : email, eleves)
//   lien_mot_de_passe  { user_id }                   → renvoie un lien pour choisir un nouveau mot de passe
//   desactiver         { user_id }                   → passe le compte inactif, le bannit et ferme ses sessions
//   reactiver          { user_id }                   → ferme les anciennes sessions, lève le bannissement et le repasse actif
//   reinitialiser_2fa  { user_id }                   → efface l'application d'authentification (téléphone perdu) et ferme les sessions
// Qui a le droit : la base le décide (fonction peut_gerer_compte, appelée avec le jeton de la personne connectée).
// La clé secrète n'est jamais dans le dépôt : Supabase la fournit à la fonction (variables d'environnement).
import { createClient } from 'npm:@supabase/supabase-js@2.119.2';

const URL_PROJET = Deno.env.get('SUPABASE_URL')!;
const CLE_PUBLIQUE = Deno.env.get('SUPABASE_ANON_KEY') ?? JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS') ?? '{}').default;
const CLE_SECRETE = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
// Adresse de l'appli (pour le retour après le lien) et site autorisé à appeler la fonction : à régler dans les secrets de la
// fonction (LC_APP_URL, LC_ORIGINES). Sans eux elle refuse de travailler, plutôt que d'envoyer des liens vers une autre adresse.
const APPLI = (Deno.env.get('LC_APP_URL') ?? '').trim();
const ORIGINES = (Deno.env.get('LC_ORIGINES') ?? '').split(',').map(s => s.trim()).filter(Boolean);
const TAILLE_MAX = 10_000;   // octets : une demande normale en fait moins de 1 000
const ROLES = ['gestionnaire', 'administrateur', 'direction', 'cpe', 'vie_scolaire', 'professeur', 'professeur_principal'];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@<>()]+@[^\s@<>()]+\.[^\s@<>()]+$/;

function entetes(origine: string | null) {
  return {
    'Access-Control-Allow-Origin': origine && ORIGINES.includes(origine) ? origine : ORIGINES[0] ?? 'null',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
    'Content-Type': 'application/json; charset=utf-8',
  };
}

// Lecture limitée : on s'arrête dès que la demande dépasse la taille permise.
async function lireCorps(req: Request): Promise<Record<string, unknown> | null> {
  if (!req.body) return null;
  const morceaux: Uint8Array[] = []; let n = 0;
  for await (const m of req.body) { n += m.length; if (n > TAILLE_MAX) return null; morceaux.push(m); }
  const tout = new Uint8Array(n); let i = 0; for (const m of morceaux) { tout.set(m, i); i += m.length; }
  try { const o = JSON.parse(new TextDecoder().decode(tout)); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch { return null; }
}

Deno.serve(async (req) => {
  const debut = Date.now();
  const h = entetes(req.headers.get('Origin'));
  const repondre = (statut: number, corps: unknown) => new Response(JSON.stringify(corps), { status: statut, headers: h });
  if (req.method === 'OPTIONS') return new Response('ok', { headers: h });
  if (req.method !== 'POST') return repondre(405, { erreur: 'Méthode non permise.' });
  if (!CLE_SECRETE || !CLE_PUBLIQUE) return repondre(500, { erreur: 'Fonction mal configurée (clés absentes).' });
  if (!APPLI || !ORIGINES.length) return repondre(500, { erreur: 'Fonction mal configurée : réglez LC_APP_URL et LC_ORIGINES (docs/MISE-EN-SERVICE.md).' });

  const jeton = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!jeton) return repondre(401, { erreur: 'Connexion requise.' });
  // Client « au nom de la personne connectée » : la base applique ses droits (RLS, double authentification).
  const moi = createClient(URL_PROJET, CLE_PUBLIQUE, { global: { headers: { Authorization: `Bearer ${jeton}` } }, auth: { persistSession: false } });
  const admin = createClient(URL_PROJET, CLE_SECRETE, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: u, error: eu } = await moi.auth.getUser(jeton);
  if (eu || !u?.user) return repondre(401, { erreur: 'Session expirée : reconnectez-vous.' });
  const auteur = u.user.id;
  const corps = await lireCorps(req);   // seulement après avoir vérifié la connexion
  if (!corps) return repondre(400, { erreur: 'Demande illisible.' });
  const action = String(corps.action ?? '');

  const autorise = async (cible: string | null, roles: string[] = []) => {
    const { data, error } = await moi.rpc('peut_gerer_compte', { p_action: action, p_cible: cible, p_roles: roles });
    return !error && data === true;
  };
  // Si la suite échoue, on ne supprime que le compte créé à l'instant : « invite » renvoie aussi un compte déjà invité auparavant.
  const annulerCreation = async (compte: { id: string; created_at?: string }) => {
    if (!(Date.parse(compte.created_at ?? '') >= debut - 5000)) return;
    const { data: p, error } = await admin.from('profils').select('id').eq('id', compte.id).maybeSingle();
    if (!error && !p) await admin.auth.admin.deleteUser(compte.id);
  };
  // Fait par la clé secrète, une fois l'action autorisée par la base.
  const couperSessions = async (cible: string) => !(await admin.rpc('couper_sessions', { p_cible: cible })).error;
  const journal = async (cible: string) => { await admin.rpc('journaliser_compte', { p_action: action, p_cible: cible, p_auteur: auteur }); };

  try {
    if (action === 'inviter') {
      const email = String(corps.email ?? '').trim().toLowerCase();
      const nom = String(corps.nom ?? '').trim(), prenom = String(corps.prenom ?? '').trim();
      const roles = Array.isArray(corps.roles) ? corps.roles.map(String) : [];
      if (!EMAIL.test(email)) return repondre(400, { erreur: 'Adresse électronique invalide.' });
      if (!nom || !prenom || nom.length > 80 || prenom.length > 80) return repondre(400, { erreur: 'Nom et prénom obligatoires (80 caractères au plus).' });
      if (!roles.length || roles.some(r => !ROLES.includes(r))) return repondre(400, { erreur: 'Rôles invalides.' });
      if (!(await autorise(null, roles))) return repondre(403, { erreur: 'Vous n\'avez pas le droit de créer ce compte.' });
      const { data: lien, error } = await admin.auth.admin.generateLink({ type: 'invite', email, options: { redirectTo: APPLI } });
      if (error || !lien?.user) return repondre(400, { erreur: error?.message?.includes('already') ? 'Un compte existe déjà avec cette adresse.' : 'Création du compte impossible.' });
      const { error: ep } = await moi.rpc('creer_profil_compte', { p_id: lien.user.id, p_nom: nom, p_prenom: prenom, p_roles: roles });
      if (ep) { await annulerCreation(lien.user); return repondre(400, { erreur: ep.message }); }
      return repondre(200, { ok: true, user_id: lien.user.id, lien: lien.properties.action_link });
    }

    if (action === 'inviter_parent') {
      const resp = String(corps.responsable_id ?? '');
      if (!UUID.test(resp)) return repondre(400, { erreur: 'Responsable inconnu.' });
      if (!(await autorise(null))) return repondre(403, { erreur: 'Vous n\'avez pas le droit de créer cet accès.' });
      const eleves = Array.isArray(corps.eleves) ? corps.eleves.map(String).filter(x => UUID.test(x)) : [];
      const { data: inf, error: ei } = await moi.rpc('infos_invitation_parent', { p_resp: resp, p_email: String(corps.email ?? ''), p_eleves: eleves });
      if (ei || !inf) return repondre(400, { erreur: ei?.message ?? 'Responsable introuvable.' });
      const email = String(inf.email ?? '').trim().toLowerCase();
      if (!EMAIL.test(email)) return repondre(400, { erreur: 'Adresse électronique du responsable invalide.' });
      const { data: lien, error } = await admin.auth.admin.generateLink({ type: 'invite', email, options: { redirectTo: APPLI } });
      if (error?.message?.includes('already')) {
        // Accès parent coupé auparavant (adresse changée puis rétablie) : la base dit s'il peut être rattaché à cette fiche.
        const { data: ancien } = await moi.rpc('rattacher_compte_parent', { p_resp: resp, p_email: email, p_eleves: eleves });
        if (ancien) {
          await couperSessions(ancien);
          await admin.auth.admin.updateUserById(ancien, { ban_duration: 'none' });
          const { data: l2, error: e2 } = await admin.auth.admin.generateLink({ type: 'recovery', email, options: { redirectTo: APPLI } });
          if (e2) return repondre(500, { erreur: 'Accès rattaché, mais le lien n\'a pas pu être créé : utilisez « Nouveau lien de connexion ».' });
          return repondre(200, { ok: true, user_id: ancien, lien: l2.properties.action_link });
        }
      }
      if (error || !lien?.user) return repondre(400, { erreur: error?.message?.includes('already') ? 'Un compte existe déjà avec cette adresse : utilisez une autre adresse pour ce responsable.' : 'Création du compte impossible.' });
      const { error: ep } = await moi.rpc('creer_compte_parent', { p_id: lien.user.id, p_resp: resp, p_email: email, p_eleves: eleves });
      if (ep) { await annulerCreation(lien.user); return repondre(400, { erreur: ep.message }); }
      return repondre(200, { ok: true, user_id: lien.user.id, lien: lien.properties.action_link });
    }

    const cible = String(corps.user_id ?? '');
    if (!UUID.test(cible)) return repondre(400, { erreur: 'Compte inconnu.' });
    if (!['lien_mot_de_passe', 'desactiver', 'reactiver', 'reinitialiser_2fa'].includes(action)) return repondre(400, { erreur: 'Action inconnue.' });
    if (!(await autorise(cible))) return repondre(403, { erreur: 'Vous n\'avez pas le droit de faire cela sur ce compte.' });

    if (action === 'lien_mot_de_passe') {
      const { data: c } = await admin.auth.admin.getUserById(cible);
      if (!c?.user?.email) return repondre(404, { erreur: 'Compte sans adresse électronique.' });
      const { data: lien, error } = await admin.auth.admin.generateLink({ type: 'recovery', email: c.user.email, options: { redirectTo: APPLI } });
      if (error) return repondre(400, { erreur: 'Lien impossible à créer.' });
      await journal(cible);
      return repondre(200, { ok: true, lien: lien.properties.action_link });
    }
    if (action === 'desactiver' || action === 'reactiver') {
      const actif = action === 'reactiver';
      // Réactiver : les anciennes sessions sont fermées avant de rouvrir le compte.
      if (actif && !(await couperSessions(cible))) return repondre(500, { erreur: 'Les anciennes sessions n\'ont pas pu être fermées : compte non réactivé, réessayez.' });
      const { error: ea } = await moi.rpc('passer_compte_actif', { p_cible: cible, p_actif: actif });   // droits vérifiés par la base, inscrit au journal
      if (ea) return repondre(403, { erreur: ea.message });
      const { error } = await admin.auth.admin.updateUserById(cible, { ban_duration: actif ? 'none' : '876000h' });
      if (error) return repondre(500, { erreur: 'Compte passé ' + (actif ? 'actif' : 'inactif') + ', mais le bannissement a échoué : réessayez.' });
      if (!actif && !(await couperSessions(cible))) return repondre(500, { erreur: 'Compte désactivé, mais ses sessions n\'ont pas pu être fermées : réessayez.' });
      await journal(cible);
      return repondre(200, { ok: true });
    }
    if (action === 'reinitialiser_2fa') {
      const { data: f, error } = await admin.auth.admin.mfa.listFactors({ userId: cible });
      if (error) return repondre(500, { erreur: 'Lecture impossible.' });
      for (const facteur of f?.factors ?? []) {
        const { error: ed } = await admin.auth.admin.mfa.deleteFactor({ id: facteur.id, userId: cible });
        if (ed) return repondre(500, { erreur: 'Réinitialisation incomplète : réessayez.' });
      }
      if (!(await couperSessions(cible))) return repondre(500, { erreur: 'Double authentification effacée, mais les sessions n\'ont pas pu être fermées : réessayez.' });
      await journal(cible);
      return repondre(200, { ok: true, effaces: (f?.factors ?? []).length });
    }
    return repondre(400, { erreur: 'Action inconnue.' });
  } catch (_e) {
    return repondre(500, { erreur: 'Erreur inattendue.' });
  }
});
