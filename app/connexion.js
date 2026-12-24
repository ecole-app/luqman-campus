// Luqmân Campus — connexion sécurisée (étape 8).
// Écran de connexion, mot de passe oublié, invitation, double authentification (application d'authentification),
// onglets selon le rôle, déconnexion (manuelle et après inactivité), « Mon compte », gestion des comptes, conservation des données.
// Mode test (config.js : modeTest vrai) : l'appli reste ouverte sans connexion ; se connecter permet d'essayer les rôles.
// Le serveur applique les droits dans tous les cas : masquer un onglet ne sert qu'au confort.
(function () {
  const { V, LOAD, insererOnglet, aller } = window.LCVS;
  const APPLI = location.origin + location.pathname;
  const ADMIN = ['gestionnaire', 'administrateur', 'direction'];
  const VS = [...ADMIN, 'cpe', 'vie_scolaire'];
  const PERSONNEL = [...VS, 'professeur', 'professeur_principal'];
  // Onglets réservés (les autres : tout le personnel). Liste à valider avec le directeur (point 42).
  const ROLES_ONGLET = { matieres: ADMIN, import: ADMIN, export: ADMIN, comptes: ADMIN, conservation: ADMIN,
    tel: VS, infirmerie: VS, tdb: VS, eleves: VS, classes: VS, groupes: VS, calendrier: VS, remplacements: VS,
    resultats: [...ADMIN, 'cpe', 'professeur_principal'], stages: [...VS, 'professeur_principal'], responsables: [...VS, 'professeur_principal'],
    justifs: VS, 'f-reglages': ADMIN };
  // Espace familles : les parents, et la direction en aperçu.
  ['f-accueil', 'f-edt', 'f-cahier', 'f-notes', 'f-vs', 'f-carnet', 'f-bulletins'].forEach(k => { ROLES_ONGLET[k] = [...ADMIN, 'parent']; });
  const LIB_ROLE = { gestionnaire: 'Gestionnaire', administrateur: 'Administrateur', direction: 'Direction', cpe: 'CPE', vie_scolaire: 'Assistant d’éducation (vie scolaire)',
    professeur: 'Professeur', professeur_principal: 'Professeur principal', eleve: 'Élève', parent: 'Parent' };
  const A = { compte: null, minutes: 30, dernier: Date.now(), minuteur: null, comptes: null, invite: null, lien: null, bilan: null, roles: null, confirmerSortie: false, uid: null, sortie: false };
  window.__LCAuth = A;

  const vue = html => { $('#nav').hidden = true; $('#vue').innerHTML = `<div class="acces">${html}</div>`; };
  const info = (t, m) => m ? `<div class="msg ${t}">${esc(m)}</div>` : '';
  const aRole = rs => !!A.compte && A.compte.roles.some(r => r === 'gestionnaire' || rs.includes(r));
  const fichesEnAttente = () => LCStock.enAttente();
  const erreurFonction = async e => { try { const j = await e.context.json(); return j.erreur || e.message; } catch { return e.message || 'Erreur'; } };

  // ---------- Démarrage ----------
  async function demarrer() {
    let session = null;
    try { session = (await sb.auth.getSession()).data.session; } catch { session = null; }
    A.uid = session ? session.user.id : null;
    if (!session && !window.LC.modeTest) LCStock.ouvrir(null);   // plus de session (onglet fermé, session expirée) : les copies de données s'effacent
    if (LIEN_AUTH.erreur && !session) return ecranConnexion('err', 'Ce lien n\'est plus valable (il a peut-être expiré ou déjà servi). Demandez-en un nouveau à la direction.');
    if (!session) return window.LC.modeTest ? lancer() : ecranConnexion(new URLSearchParams(location.search).has('inactif') ? 'info' : null, 'Vous avez été déconnecté(e) après une période sans activité.');
    // Absence trop longue avant ce chargement : on se déconnecte, sinon recharger la page annulerait la déconnexion automatique.
    if (!LIEN_AUTH.type && surveillerInactivite(true)) return;
    if (LIEN_AUTH.type) { noterActivite(true); surveillerInactivite(); }
    if (LIEN_AUTH.attente) return ecranAutreCompte(session);
    if (LIEN_AUTH.type === 'invite' || LIEN_AUTH.type === 'recovery') return ecranMotDePasse(LIEN_AUTH.type);
    return apresConnexion();
  }

  // Lien reçu pour un autre compte que celui déjà ouvert ici : on demande avant de changer.
  function ecranAutreCompte(session) {
    vue(`<div class="carte"><h2>Changer de compte ?</h2><p>Vous êtes connecté(e) avec <strong>${esc(session.user.email || 'un autre compte')}</strong>. Ce lien ouvre ${LIEN_AUTH.email ? `le compte <strong>${esc(LIEN_AUTH.email)}</strong>` : 'un autre compte'}.</p>
      <p class="doux">Ne continuez que si vous attendiez ce lien et s'il est bien pour vous.</p>
      <div class="barre"><button class="b" id="c-rester">Rester sur mon compte</button><button class="b sec" id="c-changer">Ouvrir le lien</button></div></div>`);
    $('#c-rester').onclick = () => { LIEN_AUTH.attente = null; apresConnexion(); };
    $('#c-changer').onclick = async () => {
      const lien = LIEN_AUTH.attente; clearInterval(A.minuteur); A.sortie = true;
      try { await sb.auth.signOut({ scope: 'local' }); } catch { /* hors ligne */ }
      LCStock.compte = A.uid; LCStock.vider(true);   // ses saisies non envoyées restent pour sa prochaine connexion
      location.replace(APPLI + lien); location.reload();
    };
  }

  async function lireCompte() {
    const { data, error } = await sb.rpc('mon_compte');
    if (!error && data) { try { sessionStorage.setItem('lc_compte', JSON.stringify(data)); } catch { /* rien */ } return data; }
    if (error && /fetch|network|réseau/i.test(error.message || '')) {   // hors ligne : dernier compte connu sur cet appareil
      try { const c = JSON.parse(sessionStorage.getItem('lc_compte') || localStorage.getItem('lc_compte')); const u = (await sb.auth.getSession()).data.session?.user?.id; if (c && c.id === u) return c; } catch { /* rien */ }
    }
    return null;
  }

  async function apresConnexion() {
    if (!A.uid) { try { A.uid = (await sb.auth.getSession()).data.session?.user?.id || null; } catch { /* rien */ } }
    surveillerInactivite();   // dès qu'une session existe, y compris sur les écrans du code et de l'activation
    const c = await lireCompte();
    if (!c) return ecranBloque('Ce compte n\'a pas de profil dans Luqmân Campus. Contactez la direction.');
    if (!c.actif) return ecranBloque('Ce compte est désactivé. Contactez la direction.');
    let niveau = null;
    try { niveau = (await sb.auth.mfa.getAuthenticatorAssuranceLevel()).data; } catch { niveau = null; }
    if (niveau && niveau.currentLevel !== 'aal2') {
      if (niveau.nextLevel === 'aal2') return ecranCode();
      if (c.double_auth_requise) return ecranActivation(true);
    }
    A.compte = niveau && niveau.currentLevel === 'aal2' && !c.double_auth_ok ? (await lireCompte()) || c : c;
    try { if (localStorage.getItem('lc_auth_garder') === '1') localStorage.setItem('lc_compte', JSON.stringify(A.compte)); } catch { /* rien */ }
    lancer();
  }

  function lancer() {
    $('#nav').hidden = false;
    LCStock.ouvrir(A.compte ? A.compte.id : window.LC.modeTest ? 'test' : null); dispatchEvent(new Event('lc-compte'));
    if (A.compte) {
      A.minutes = Number(A.compte.deconnexion_inactivite_min ?? 30); noterActivite(true);
      for (let i = ONGLETS.length - 1; i >= 0; i--) { const k = ONGLETS[i][0]; if (!aRole(ROLES_ONGLET[k] || PERSONNEL)) ONGLETS.splice(i, 1); }
      if (!ONGLETS.some(o => o[0] === 'compte')) ONGLETS.push(['compte', 'Mon compte']);
      if (!ONGLETS.some(o => o[0] === S.tab)) S.tab = ONGLETS[0][0];
      surveillerInactivite();
    }
    dessinerCompte();
    charger().then(ok => ok && dessiner());
  }

  function dessinerCompte() {
    const z = $('#compte'); if (!z) return;
    if (A.compte) z.innerHTML = `<span>${esc(A.compte.prenom)} ${esc(A.compte.nom)}</span><button id="c-sortir">Se déconnecter</button>`;
    else z.innerHTML = window.LC.modeTest ? '<button id="c-entrer">Se connecter</button>' : '';
    const s = $('#c-sortir'); if (s) s.onclick = () => { S.tab = 'compte'; A.confirmerSortie = true; aller('compte'); };
    const e = $('#c-entrer'); if (e) e.onclick = () => ecranConnexion();
  }

  function ecranBloque(m) {
    LCStock.ouvrir(null);
    vue(`<div class="carte"><h2>Accès impossible</h2>${info('err', m)}<button class="b sec" id="c-out">Se déconnecter</button></div>`);
    $('#c-out').onclick = () => deconnecter();
  }

  // ---------- Connexion ----------
  function ecranConnexion(t, m) {
    vue(`<div class="carte"><h2>Connexion</h2>${t ? info(t, m) : ''}<div id="c-msg"></div>
      <form id="c-form" autocomplete="on">
        <label for="c-email">Adresse électronique</label><input id="c-email" type="email" autocomplete="username" required>
        <label for="c-mdp">Mot de passe</label><input id="c-mdp" type="password" autocomplete="current-password" required>
        <label style="display:flex;gap:8px;align-items:center;color:var(--texte)"><input id="c-garder" type="checkbox"> Rester connecté sur cet appareil (pas sur un ordinateur partagé)</label>
        <div class="barre" style="margin-top:14px"><button class="b" id="c-ok" type="submit">Se connecter</button><button class="b sec" id="c-oubli" type="button">Mot de passe oublié ?</button>
        ${window.LC.modeTest ? '<button class="b sec" id="c-annuler" type="button">Retour (mode test)</button>' : ''}</div>
      </form></div>`);
    const dire = (t, m) => { $('#c-msg').innerHTML = info(t, m); };
    $('#c-form').onsubmit = async ev => {
      ev.preventDefault();
      const email = $('#c-email').value.trim(), mdp = $('#c-mdp').value;
      if (!email || !mdp) return dire('err', 'Adresse et mot de passe obligatoires.');
      try { localStorage.setItem('lc_auth_garder', $('#c-garder').checked ? '1' : '0'); } catch { /* rien */ }
      $('#c-ok').disabled = true;
      const { data, error } = await sb.auth.signInWithPassword({ email, password: mdp });
      $('#c-ok').disabled = false;
      if (error) { try { localStorage.removeItem('lc_auth_garder'); } catch { /* rien */ } }   // la case ne vaut que pour une connexion réussie
      if (error) return dire('err', /fetch|network/i.test(error.message) ? 'Pas de réseau : la connexion demande Internet.' : 'Adresse ou mot de passe incorrect.');
      A.uid = (data && data.session && data.session.user.id) || null; noterActivite(true); apresConnexion();
    };
    $('#c-oubli').onclick = async () => {
      const email = $('#c-email').value.trim();
      if (!email) return dire('err', 'Indiquez d\'abord votre adresse électronique.');
      await sb.auth.resetPasswordForEmail(email, { redirectTo: APPLI });
      dire('info', 'Si un compte existe pour cette adresse, un message avec un lien vient d\'être envoyé. Sinon, demandez un lien à la direction.');
    };
    const an = $('#c-annuler'); if (an) an.onclick = () => lancer();
  }

  // ---------- Mot de passe (invitation, oubli, changement) ----------
  const reglesMdp = m => m.length < 12 ? 'Au moins 12 caractères.' : (m.toLowerCase() === m || m.toUpperCase() === m || !/[0-9]/.test(m)) ? 'Mélangez majuscules, minuscules et chiffres.' : null;
  function formMdp(id) {
    return `<label for="${id}1">Nouveau mot de passe (12 caractères au moins, majuscules, minuscules et chiffres)</label><input id="${id}1" type="password" autocomplete="new-password">
      <label for="${id}2">Confirmez le mot de passe</label><input id="${id}2" type="password" autocomplete="new-password">`;
  }
  // Le mot de passe actuel est vérifié à part (sans toucher à la session ouverte) : un poste laissé ouvert ne suffit pas pour le changer.
  async function mdpActuelFaux() {
    const actuel = $('#c-m0').value; if (!actuel) return 'Saisissez votre mot de passe actuel.';
    const email = ((await sb.auth.getSession()).data.session || { user: {} }).user.email;
    const essai = supabase.createClient(window.LC.url, window.LC.key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'lc_verif' } });
    const { error } = await essai.auth.signInWithPassword({ email, password: actuel });
    if (error) return /fetch|network/i.test(error.message) ? 'Pas de réseau : réessayez plus tard.' : /rate|many/i.test(error.message) ? 'Trop d\'essais : attendez quelques minutes.' : 'Le mot de passe actuel est incorrect.';
    try { await essai.auth.signOut({ scope: 'local' }); } catch { /* rien */ }
    return null;
  }
  async function enregistrerMdp(id) {
    const a = $('#' + id + '1').value, b = $('#' + id + '2').value;
    const r = reglesMdp(a); if (r) return r;
    if (a !== b) return 'Les deux mots de passe ne sont pas identiques.';
    if (id === 'c-m') { const e = await mdpActuelFaux(); if (e) return e; }
    const { error } = await sb.auth.updateUser({ password: a });
    if (error) return /reauth|recent/i.test(error.message) ? 'Pour des raisons de sécurité, déconnectez-vous puis utilisez « Mot de passe oublié ».' : /weak|pwned|leaked/i.test(error.message) ? 'Ce mot de passe est trop courant : choisissez-en un autre.' : error.message;
    return null;
  }
  function ecranMotDePasse(type) {
    vue(`<div class="carte"><h2>${type === 'invite' ? 'Bienvenue sur Luqmân Campus' : 'Nouveau mot de passe'}</h2>
      <p class="doux">${type === 'invite' ? 'Choisissez votre mot de passe pour activer votre compte.' : 'Choisissez un nouveau mot de passe.'}${LIEN_AUTH.email ? ` Compte : <strong>${esc(LIEN_AUTH.email)}</strong>.` : ''}</p><div id="c-msg"></div>
      ${formMdp('c-n')}<div class="barre" style="margin-top:14px"><button class="b" id="c-ok">Enregistrer</button></div></div>`);
    $('#c-ok').onclick = async () => {
      $('#c-ok').disabled = true; const err = await enregistrerMdp('c-n'); $('#c-ok').disabled = false;
      if (err) { $('#c-msg').innerHTML = info('err', err); return; }
      history.replaceState(null, '', APPLI); LIEN_AUTH.type = null; apresConnexion();
    };
  }

  // ---------- Double authentification ----------
  function ecranCode() {
    vue(`<div class="carte"><h2>Code de sécurité</h2><p class="doux">Ouvrez votre application d'authentification et saisissez le code à 6 chiffres affiché pour « Luqmân Campus ».</p><div id="c-msg"></div>
      <label for="c-code">Code</label><input id="c-code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6">
      <div class="barre" style="margin-top:14px"><button class="b" id="c-ok">Valider</button><button class="b sec" id="c-out">Annuler</button></div>
      <p class="doux">Téléphone perdu ou changé ? La direction peut réinitialiser votre double authentification.</p></div>`);
    $('#c-out').onclick = () => deconnecter();
    $('#c-ok').onclick = async () => {
      const code = $('#c-code').value.replace(/\s/g, '');
      if (!/^\d{6}$/.test(code)) { $('#c-msg').innerHTML = info('err', 'Le code fait 6 chiffres.'); return; }
      const { data: l } = await sb.auth.mfa.listFactors();
      const f = (l && l.totp || []).find(x => x.status === 'verified');
      if (!f) return ecranActivation(true);
      const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: f.id, code });
      if (error) { $('#c-msg').innerHTML = info('err', 'Code incorrect ou expiré : réessayez avec le code suivant.'); return; }
      apresConnexion();
    };
  }
  async function preparerActivation() {
    const { data: l } = await sb.auth.mfa.listFactors();
    for (const f of ((l && l.all) || []).filter(x => x.status === 'unverified')) await sb.auth.mfa.unenroll({ factorId: f.id });
    return sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Luqmân Campus ' + new Date().toISOString().slice(0, 10), issuer: 'Luqmân Campus' });
  }
  async function ecranActivation(obligatoire) {
    vue(`<div class="carte"><h2>Activer la double authentification</h2><p class="doux">${obligatoire ? 'Votre rôle donne accès à des données sensibles : la double authentification est obligatoire.' : 'Recommandée pour tous les comptes.'}</p>
      <p class="doux">1. Installez une application d'authentification sur votre téléphone (par exemple Google Authenticator, Microsoft Authenticator ou FreeOTP).<br>2. Scannez ce code, ou saisissez la clé à la main.<br>3. Saisissez le code à 6 chiffres affiché.</p>
      <div id="c-msg"><p class="doux">Préparation…</p></div><img id="c-qr" class="qr" alt="Code à scanner" hidden><p class="doux" id="c-cle"></p>
      <label for="c-code">Code à 6 chiffres</label><input id="c-code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6">
      <div class="barre" style="margin-top:14px"><button class="b" id="c-ok" disabled>Activer</button><button class="b sec" id="c-out">${obligatoire ? 'Se déconnecter' : 'Annuler'}</button></div></div>`);
    $('#c-out').onclick = () => { if (obligatoire) return deconnecter(); $('#nav').hidden = false; aller('compte'); };
    const { data, error } = await preparerActivation();
    if (error || !data) { $('#c-msg').innerHTML = info('err', 'Activation impossible pour le moment : ' + (error ? error.message : '')); return; }
    $('#c-msg').innerHTML = '';
    const img = $('#c-qr'); img.src = String(data.totp.qr_code || ''); img.hidden = false;
    $('#c-cle').innerHTML = 'Clé : <code>' + esc(data.totp.secret) + '</code>';
    $('#c-ok').disabled = false;
    $('#c-ok').onclick = async () => {
      const code = $('#c-code').value.replace(/\s/g, '');
      if (!/^\d{6}$/.test(code)) { $('#c-msg').innerHTML = info('err', 'Le code fait 6 chiffres.'); return; }
      const r = await sb.auth.mfa.challengeAndVerify({ factorId: data.id, code });
      if (r.error) { $('#c-msg').innerHTML = info('err', 'Code incorrect : vérifiez l\'heure du téléphone et réessayez.'); return; }
      if (A.compte) { A.compte = (await lireCompte()) || A.compte; S.message = { t: 'ok', m: 'Double authentification activée.' }; $('#nav').hidden = false; aller('compte'); }
      else apresConnexion();
    };
  }

  // ---------- Déconnexion ----------
  // Les fenêtres ouvertes sur le même compte (dont l'écran projeté du conseil) partagent leur activité et se ferment ensemble.
  const canal = 'BroadcastChannel' in window ? new BroadcastChannel('lc-session') : null;
  if (canal) canal.onmessage = e => { const m = e.data || {}; if (!A.uid || m.uid !== A.uid || A.sortie) return;
    if (m.t === 'actif') A.dernier = Math.max(A.dernier, Number(m.a) || 0);
    if (m.t === 'sortie') { A.sortie = true; clearInterval(A.minuteur); LCStock.compte = A.uid; LCStock.vider(!!m.garder); location.replace(APPLI + (m.raison === 'inactif' ? '?inactif=1' : '')); } };
  async function deconnecter(raison) {
    if (A.sortie) return; A.sortie = true;
    clearInterval(A.minuteur);
    // Après inactivité, les saisies non envoyées restent sur l'appareil : elles partiront à la prochaine connexion de la même personne.
    const garder = raison === 'inactif';
    if (canal && A.uid) canal.postMessage({ t: 'sortie', uid: A.uid, raison, garder });
    try { await sb.auth.signOut({ scope: 'local' }); } catch { /* hors ligne : on efface quand même */ }
    LCStock.compte = LCStock.compte || A.uid; LCStock.vider(garder);
    location.replace(APPLI + (raison === 'inactif' ? '?inactif=1' : ''));
  }
  // Dernière activité : gardée à côté de la session, pour compter aussi le temps où la page était fermée ou en veille.
  const magasinSession = () => { try { return localStorage.getItem('lc_auth') ? localStorage : sessionStorage; } catch { return sessionStorage; } };
  let note = 0;
  function noterActivite(tout_de_suite) {
    A.dernier = Date.now(); if (!tout_de_suite && A.dernier - note < 5000) return; note = A.dernier;
    try { magasinSession().setItem('lc_activite', JSON.stringify({ uid: A.uid, a: A.dernier, min: A.minutes })); } catch { /* rien */ }
    if (canal && A.uid) canal.postMessage({ t: 'actif', uid: A.uid, a: A.dernier });
  }
  function surveillerInactivite(auChargement) {
    if (auChargement) {
      try { const v = JSON.parse(magasinSession().getItem('lc_activite')); if (v && v.uid === A.uid) { A.dernier = Math.min(Number(v.a) || 0, Date.now()); A.minutes = Number(v.min ?? 30); } } catch { /* première ouverture */ }
      if (A.verifier(Date.now())) return true;
    }
    if (!A.ecoute) { A.ecoute = true; ['pointerdown', 'keydown', 'touchstart', 'scroll'].forEach(ev => addEventListener(ev, () => { if (A.uid && !A.verifier(Date.now())) noterActivite(); }, { passive: true, capture: true })); }
    clearInterval(A.minuteur);
    A.minuteur = setInterval(() => A.verifier(Date.now()), 30000);
    return false;
  }
  A.verifier = maintenant => {
    if (!A.uid || A.sortie || !(A.minutes > 0)) return false;
    if (maintenant - A.dernier < A.minutes * 60000) return false;
    deconnecter('inactif'); return true;
  };

  // ---------- Mon compte ----------
  function vueCompte() {
    const c = A.compte;
    if (!c) return `<div class="carte"><h2>Mon compte</h2><p class="doux">Mode test : vous n'êtes pas connecté(e).</p><button class="b" id="c-entrer2">Se connecter</button></div>`;
    const attente = fichesEnAttente();
    return `${S.message ? info(S.message.t, S.message.m) : ''}<div class="carte"><h2>Mon compte</h2>
      <p><strong>${esc(c.prenom)} ${esc(c.nom)}</strong><br><span class="doux">${c.roles.map(r => esc(LIB_ROLE[r] || r)).join(' · ')}</span></p>
      <p>Double authentification : ${c.double_auth_ok ? '<strong>active</strong>' : 'non active'}${!c.double_auth_ok ? ' <button class="b sec" id="c-2fa">Activer</button>' : ''}</p>
      <p class="doux">Déconnexion automatique après ${A.minutes > 0 ? A.minutes + ' minutes sans activité' : '— (désactivée)'}.</p></div>
      <div class="carte"><h3>Changer de mot de passe</h3><div id="c-msg"></div><label for="c-m0">Mot de passe actuel</label><input id="c-m0" type="password" autocomplete="current-password">${formMdp('c-m')}<div class="barre" style="margin-top:10px"><button class="b" id="c-mdp-ok">Enregistrer</button></div></div>
      <div class="carte"><h3>Se déconnecter</h3>
      ${attente ? info('err', `${attente} saisie(s) faite(s) hors ligne ne sont pas encore envoyées. Reconnectez-vous au réseau et attendez l'envoi : en vous déconnectant maintenant, elles seraient perdues.`) : '<p class="doux">Les données gardées sur cet appareil pour travailler hors ligne seront effacées.</p>'}
      <button class="b ${attente ? 'danger' : ''}" id="c-sortir2">${attente ? 'Se déconnecter quand même' : 'Se déconnecter'}</button></div>`;
  }
  function liensCompte() {
    const e = $('#c-entrer2'); if (e) e.onclick = () => ecranConnexion();
    const d = $('#c-2fa'); if (d) d.onclick = () => ecranActivation(false);
    const m = $('#c-mdp-ok'); if (m) m.onclick = async () => { const err = await enregistrerMdp('c-m'); $('#c-msg').innerHTML = err ? info('err', err) : info('ok', 'Mot de passe changé.'); if (!err) ['c-m0', 'c-m1', 'c-m2'].forEach(i => { $('#' + i).value = ''; }); };
    const s = $('#c-sortir2'); if (s) s.onclick = () => deconnecter();
    if (A.confirmerSortie && s) { s.scrollIntoView({ block: 'center' }); A.confirmerSortie = false; }
    S.message = null;
  }

  // ---------- Comptes (administration) ----------
  async function chargerComptes() {
    const { data, error } = await sb.rpc('liste_comptes');
    A.comptes = error ? { erreur: error.message } : data;
  }
  const casesRoles = (prefixe, coches) => ['direction', 'administrateur', 'cpe', 'vie_scolaire', 'professeur', 'professeur_principal', ...(aRole(['gestionnaire']) && A.compte.roles.includes('gestionnaire') ? ['gestionnaire'] : [])]
    .map(r => `<label style="display:inline-flex;gap:4px;margin-right:10px"><input type="checkbox" data-${prefixe}="${r}" ${coches.includes(r) ? 'checked' : ''}> ${esc(LIB_ROLE[r])}</label>`).join('');
  function vueComptes() {
    if (!A.compte) return `<div class="carte"><h2>Comptes</h2><p class="doux">Connectez-vous avec un compte de la direction pour gérer les comptes.</p></div>`;
    const l = A.comptes;
    if (!l) return '<p class="doux">Chargement…</p>';
    if (l.erreur) return info('err', l.erreur);
    const fr = d => d ? new Date(d).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : 'jamais';
    return `${S.message ? info(S.message.t, S.message.m) : ''}
      ${A.lien ? `<div class="carte"><h3>${esc(A.lien.titre)}</h3><p class="doux">Transmettez ce lien à la personne (messagerie de l'établissement ou en main propre). Il ne sert qu'une fois et expire au bout d'une durée limitée. Ne le publiez nulle part.</p>
        <p class="lien-copie" id="c-lien">${esc(A.lien.url)}</p><button class="b sec" id="c-copier">Copier le lien</button> <button class="b sec" id="c-lien-fermer">Fermer</button></div>` : ''}
      <div class="carte"><h2>Comptes du personnel (${l.length})</h2><div class="tablewrap"><table><thead><tr><th>Nom</th><th>Adresse</th><th>Rôles</th><th>2FA</th><th>Dernière connexion</th><th>Statut</th><th></th></tr></thead><tbody>
      ${l.map(c => `<tr><td>${esc(c.prenom)} ${esc(c.nom)}</td><td>${esc(c.email || '')}</td>
        <td>${A.roles === c.id ? `${casesRoles('r', c.roles)}<br><button class="b" data-rok="${c.id}">Enregistrer</button> <button class="b sec" data-rno>Annuler</button>` : `${c.roles.map(r => esc(LIB_ROLE[r] || r)).join(', ')} <button class="b sec" data-rmod="${c.id}">Modifier</button>`}</td>
        <td>${c.double_auth ? 'oui' : 'non'}</td><td>${fr(c.derniere_connexion)}</td><td>${c.actif && !c.banni ? 'actif' : 'désactivé'}</td>
        <td style="white-space:nowrap">${c.id === A.compte.id ? '<span class="doux">vous</span>' : `<button class="b sec" data-act="lien_mot_de_passe" data-id="${c.id}">Lien mot de passe</button>
          ${c.double_auth ? `<button class="b sec" data-act="reinitialiser_2fa" data-id="${c.id}">Réinitialiser 2FA</button>` : ''}
          <button class="b ${c.actif ? 'danger' : 'sec'}" data-act="${c.actif ? 'desactiver' : 'reactiver'}" data-id="${c.id}">${c.actif ? 'Désactiver' : 'Réactiver'}</button>`}</td></tr>`).join('') || '<tr><td colspan="7" class="doux">Aucun compte.</td></tr>'}
      </tbody></table></div></div>
      <div class="carte"><h3>Créer un compte (invitation)</h3>
        <div class="barre"><input id="i-prenom" placeholder="Prénom" maxlength="80"><input id="i-nom" placeholder="Nom" maxlength="80"><input id="i-email" type="email" placeholder="Adresse électronique"></div>
        <div class="barre">${casesRoles('i', ['professeur'])}</div>
        <button class="b" id="i-ok">Créer et obtenir le lien d'invitation</button>
        <p class="doux">La personne choisit elle-même son mot de passe avec le lien. Personne d'autre ne le connaît. Les rôles direction, administrateur et vie scolaire exigent la double authentification.</p></div>`;
  }
  function liensComptes() {
    const appel = async (corps, okMsg) => {
      const { data, error } = await sb.functions.invoke('gerer-comptes', { body: corps });
      if (error) { S.message = { t: 'err', m: await erreurFonction(error) }; return null; }
      S.message = okMsg ? { t: 'ok', m: okMsg } : null; return data;
    };
    document.querySelectorAll('[data-act]').forEach(b => b.onclick = async () => {
      const act = b.dataset.act, id = b.dataset.id, c = A.comptes.find(x => x.id === id), nom = c ? `${c.prenom} ${c.nom}` : '';
      if ((act === 'desactiver' || act === 'reinitialiser_2fa') && b.dataset.sur !== '1') { b.dataset.sur = '1'; b.textContent = 'Confirmer ?'; return; }
      b.disabled = true;
      const msgs = { desactiver: `${nom} : compte désactivé (sessions coupées).`, reactiver: `${nom} : compte réactivé.`, reinitialiser_2fa: `${nom} : double authentification réinitialisée ; elle sera redemandée à la prochaine connexion.` };
      const r = await appel({ action: act, user_id: id }, msgs[act]);
      if (r && act === 'lien_mot_de_passe') A.lien = { titre: `Lien de mot de passe pour ${nom}`, url: r.lien };
      await chargerComptes(); dessiner();
    });
    document.querySelectorAll('[data-rmod]').forEach(b => b.onclick = () => { A.roles = b.dataset.rmod; dessiner(); });
    const no = document.querySelector('[data-rno]'); if (no) no.onclick = () => { A.roles = null; dessiner(); };
    const rok = document.querySelector('[data-rok]'); if (rok) rok.onclick = async () => {
      const id = rok.dataset.rok, c = A.comptes.find(x => x.id === id);
      const voulus = [...document.querySelectorAll('[data-r]')].filter(x => x.checked).map(x => x.dataset.r);
      if (!voulus.length) { S.message = { t: 'err', m: 'Gardez au moins un rôle (ou désactivez le compte).' }; return dessiner(); }
      const modifiables = [...document.querySelectorAll('[data-r]')].map(x => x.dataset.r);
      const ajout = voulus.filter(r => !c.roles.includes(r)), retrait = c.roles.filter(r => modifiables.includes(r) && !voulus.includes(r));
      let err = null;
      if (ajout.length) { const r = await sb.from('user_roles').insert(ajout.map(role => ({ user_id: id, role }))); err = r.error; }
      if (!err && retrait.length) { const r = await sb.from('user_roles').delete().eq('user_id', id).in('role', retrait); err = r.error; }
      S.message = err ? { t: 'err', m: err.message } : { t: 'ok', m: `Rôles de ${c.prenom} ${c.nom} enregistrés.` };
      A.roles = null; await chargerComptes(); dessiner();
    };
    const iok = $('#i-ok'); if (iok) iok.onclick = async () => {
      const corps = { action: 'inviter', prenom: $('#i-prenom').value.trim(), nom: $('#i-nom').value.trim(), email: $('#i-email').value.trim(), roles: [...document.querySelectorAll('[data-i]')].filter(x => x.checked).map(x => x.dataset.i) };
      if (!corps.prenom || !corps.nom || !corps.email || !corps.roles.length) { S.message = { t: 'err', m: 'Prénom, nom, adresse et au moins un rôle.' }; return dessiner(); }
      iok.disabled = true;
      const r = await appel(corps, `Compte créé pour ${corps.prenom} ${corps.nom}.`);
      if (r) A.lien = { titre: `Lien d'invitation pour ${corps.prenom} ${corps.nom}`, url: r.lien };
      await chargerComptes(); dessiner();
    };
    const cp = $('#c-copier'); if (cp) cp.onclick = async () => { try { await navigator.clipboard.writeText(A.lien.url); cp.textContent = 'Copié'; } catch { cp.textContent = 'Sélectionnez le lien à la main'; } };
    const fe = $('#c-lien-fermer'); if (fe) fe.onclick = () => { A.lien = null; dessiner(); };
    S.message = null;
  }

  // ---------- Conservation des données ----------
  const CATS = [['vie_scolaire', 'Absences, retards, sorties, téléphones, retenues, suivi vu/fait', 'conservation_vie_scolaire_annees', 'ans'],
    ['notes', 'Notes, appréciations, bulletins, conseils de classe', 'conservation_notes_annees', 'ans'],
    ['competences', 'Compétences (acquis du socle)', 'conservation_competences_annees', 'ans'],
    ['punitions', 'Punitions', 'conservation_punitions_annees', 'ans'], ['sanctions', 'Sanctions', 'conservation_sanctions_annees', 'ans'],
    ['incidents', 'Incidents', 'conservation_incidents_annees', 'ans'], ['observations', 'Observations', 'conservation_observations_annees', 'ans'],
    ['infirmerie', 'Passages à l\'infirmerie', 'conservation_infirmerie_annees', 'ans'],
    ['eleves_partis', 'Élèves retirés de la liste (toutes leurs données)', 'conservation_eleves_partis_mois', 'mois'],
    ['journal', 'Journal d\'audit', 'conservation_journal_mois', 'mois']];
  async function chargerConservation() {
    const [p, b] = await Promise.all([sb.from('parametres').select('cle,valeur').like('cle', 'conservation_%'), sb.rpc('purger_donnees_expirees', { p_confirmer: false })]);
    A.params = {}; (p.data || []).forEach(x => { A.params[x.cle] = x.valeur; });
    A.bilan = b.error ? { erreur: b.error.message } : b.data;
  }
  function vueConservation() {
    if (!A.compte) return `<div class="carte"><h2>Conservation des données</h2><p class="doux">Connectez-vous avec un compte de la direction.</p></div>`;
    const b = A.bilan; if (!b) return '<p class="doux">Chargement…</p>';
    if (b.erreur) return info('err', b.erreur);
    const somme = cat => Object.values((b.categories || {})[cat] || {}).reduce((x, y) => x + Number(y), 0);
    const lim = cat => { const d = (b.limites || {})[cat]; return d ? new Date(d).toLocaleDateString('fr-FR') : ''; };
    return `${S.message ? info(S.message.t, S.message.m) : ''}<div class="carte"><h2>Conservation des données (RGPD)</h2>
      <p class="doux">Les données ne sont gardées que le temps utile. « Années » = années scolaires précédentes gardées en plus de l'année en cours (0 = année en cours seulement). Ces durées sont des propositions à valider par le directeur.</p>
      <div class="tablewrap"><table><thead><tr><th>Données</th><th>Durée</th><th>Effacé si antérieur au</th><th>À effacer</th></tr></thead><tbody>
      ${CATS.map(([cat, lib, cle, u]) => `<tr><td>${esc(lib)}</td><td><input type="number" min="0" max="${u === 'mois' ? 600 : 50}" data-cle="${cle}" value="${esc(A.params[cle] ?? '')}"> ${u}</td><td>${lim(cat)}</td><td>${somme(cat)}</td></tr>`).join('')}
      </tbody></table></div>
      <div class="barre" style="margin-top:10px"><button class="b sec" id="k-save">Enregistrer les durées</button></div></div>
      <div class="carte"><h3>Effacer les données expirées (${b.total})</h3>
      ${info('err', 'Effacement définitif, impossible à annuler. Avant : archivez les bulletins en PDF (dossier scolaire) et faites une sauvegarde de la base.')}
      <div class="barre"><input id="k-conf" placeholder="Tapez PURGER pour confirmer"><button class="b danger" id="k-go" ${b.total ? '' : 'disabled'}>Effacer ${b.total} ligne(s)</button></div></div>`;
  }
  function liensConservation() {
    const sv = $('#k-save'); if (sv) sv.onclick = async () => {
      let err = null;
      for (const i of document.querySelectorAll('[data-cle]')) {
        const v = parseInt(i.value, 10); if (!(v >= 0) || v > Number(i.max)) { err = 'Durée invalide.'; break; }
        if (String(A.params[i.dataset.cle]) === String(v)) continue;
        const r = await sb.from('parametres').update({ valeur: v }).eq('cle', i.dataset.cle); if (r.error) { err = r.error.message; break; }
      }
      S.message = err ? { t: 'err', m: err } : { t: 'ok', m: 'Durées enregistrées.' }; await chargerConservation(); dessiner();
    };
    const go = $('#k-go'); if (go) go.onclick = async () => {
      if ($('#k-conf').value.trim() !== 'PURGER') { S.message = { t: 'err', m: 'Tapez PURGER (en majuscules) pour confirmer.' }; return dessiner(); }
      go.disabled = true;
      const r = await sb.rpc('purger_donnees_expirees', { p_confirmer: true });
      S.message = r.error ? { t: 'err', m: r.error.message } : { t: 'ok', m: `${r.data.total} ligne(s) effacée(s). L'opération est inscrite au journal.` };
      await chargerConservation(); dessiner();
    };
    S.message = null;
  }

  // ---------- Branchement ----------
  insererOnglet('comptes', 'Comptes', 'export');
  insererOnglet('conservation', 'Données (RGPD)', 'comptes');
  VUES.compte = vueCompte; LIENS.compte = liensCompte;
  VUES.comptes = vueComptes; LIENS.comptes = liensComptes; LOAD.comptes = async () => { if (A.compte) await chargerComptes(); };
  VUES.conservation = vueConservation; LIENS.conservation = liensConservation; LOAD.conservation = async () => { if (A.compte) await chargerConservation(); };
  A.deconnecter = deconnecter; A.ecranConnexion = ecranConnexion;
  demarrer();
})();
