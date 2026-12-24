// Luqmân Campus — étape 14 : annuaire de l'équipe et trombinoscope, responsables légaux, préférences (accessibilité, droit à la déconnexion).
// Chargé après le script principal : il ajoute ses onglets (ONGLETS, VUES, LIENS, LOAD).
// Les notifications ne sont pas encore envoyées par l'appli : les réglages sont enregistrés pour que l'envoi les respecte plus tard.
(function () {
  const { LOAD, insererOnglet } = window.LCVS;
  const { refaire, estReseau } = window.LCVS.outils;
  const O = window.LCVS.notesOutils;
  const css = document.createElement('style');
  css.textContent = `
    .an-grille { display:grid; grid-template-columns:repeat(auto-fill,minmax(150px,1fr)); gap:10px; }
    .an-carte { border:1px solid var(--filet); border-radius:12px; padding:8px; background:#fff; text-align:center; font-size:13px; }
    .an-carte img, .an-carte .an-vide { width:100%; aspect-ratio:3/4; object-fit:cover; border-radius:8px; background:#efe8d6; display:flex; align-items:center; justify-content:center; color:var(--doux); }
    .an-carte b { display:block; margin-top:4px; } .an-carte small { color:var(--doux); }
    .an-ligne { padding:8px 0; border-bottom:1px solid var(--filet); font-size:14px; } .an-ligne:last-child { border-bottom:0; } .an-ligne small { display:block; color:var(--doux); }
    .an-mini { padding:4px 9px !important; font-size:12.5px !important; font-weight:600 !important; }
    .an-form { background:#faf7ef; border:1px solid var(--filet); border-radius:12px; padding:12px; margin:10px 0; }
    .an-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(220px,1fr)); gap:8px; } .an-grid label { display:flex; flex-direction:column; font-size:13px; color:var(--doux); gap:2px; }
    .an-choix { display:grid; grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); gap:8px; margin:0 0 14px; }
    .an-choix button { font:inherit; text-align:left; background:var(--carte, #fff); border:1.5px solid var(--filet); border-radius:12px; padding:10px 12px; cursor:pointer; display:flex; flex-direction:column; gap:4px; color:var(--texte); min-height:44px; }
    .an-choix button.on { border-color:var(--sarcelle); box-shadow:0 0 0 3px color-mix(in srgb, var(--sarcelle) 20%, transparent); }
    .an-theme { flex-direction:row !important; align-items:center; gap:10px !important; font-weight:600; }
    .an-sw { width:30px; height:30px; border-radius:50%; display:inline-flex; align-items:flex-end; justify-content:flex-end; flex:none; } .an-sw i { width:13px; height:13px; border-radius:50%; border:2px solid #fff; }
    .an-typo b { font-size:22px; line-height:1; } .an-typo span { font-weight:600; font-size:14px; } .an-typo small { color:var(--doux); font-size:12px; }
    .an-typo[data-typo-ex="classique"] b { font-family:'Playfair Display',serif !important; } .an-typo[data-typo-ex="systeme"] b { font-family:system-ui,sans-serif !important; } .an-typo[data-typo-ex="lisible"] b { font-family:'Atkinson Hyperlegible',sans-serif !important; } .an-typo[data-typo-ex="arrondie"] b { font-family:'Nunito',sans-serif !important; }
    .an-cases { display:flex; flex-direction:column; gap:8px; margin:10px 0 14px; }
    html.lc-contraste { --texte:#000; --doux:#222; --filet:#555; } html.lc-contraste body { background:#fff; }
    html.lc-dys body { font-family:Verdana, Tahoma, sans-serif; letter-spacing:.04em; word-spacing:.12em; line-height:1.7; }
    html.lc-calme * { animation:none !important; transition:none !important; scroll-behavior:auto !important; }
  `;
  document.head.appendChild(css);

  const erreurMsg = e => estReseau(e) ? 'Pas de connexion : cet écran a besoin du réseau.' : (/violates check constraint/i.test(e.message || '') ? 'Une valeur saisie est refusée (longueur, format ou date hors limites). Vérifiez les champs.' : (e.message || String(e)));
  const nomEl = e => `${e.nom} ${e.prenom}`;
  const LIENS_RESP = { pere: 'Père', mere: 'Mère', tuteur: 'Tuteur', tutrice: 'Tutrice', grand_parent: 'Grand-parent', autre: 'Autre' };
  const LIB_ROLE = { administrateur: 'Administrateur', direction: 'Direction', cpe: 'CPE', vie_scolaire: 'Assistant d’éducation', professeur: 'Professeur', professeur_principal: 'Professeur principal' };
  const JOURS = { 1: 'lundi', 2: 'mardi', 3: 'mercredi', 4: 'jeudi', 5: 'vendredi', 6: 'samedi', 7: 'dimanche' };
  const classesTri = () => S.classes.slice().sort((a, b) => String(a.nom).localeCompare(String(b.nom), 'fr', { numeric: true }));
  const elevesDe = c => S.eleves.filter(e => e.classe_id === c && !e.deleted_at).sort((a, b) => nomEl(a).localeCompare(nomEl(b), 'fr'));
  const A14 = {};
  window.__LC.A14 = A14;

  // ---------- Accessibilité : appliquée dès le chargement (copie locale), puis synchronisée avec le compte ----------
  const CLE_ACC = 'lc_accessibilite';
  const THEMES = [['luqman', 'Luqmân', '#0A2E2A', '#D4A017'], ['nuit', 'Bleu nuit', '#14213D', '#FCA311'], ['prune', 'Prune', '#4A1942', '#E07A5F'], ['ardoise', 'Ardoise', '#2F3B45', '#2F7D6D'], ['prairie', 'Prairie', '#1F4D2B', '#F2A541']];
  const TYPOS = [['classique', 'Classique', 'DM Sans et titres élégants, comme la démo'], ['systeme', 'Moderne', 'Police de votre appareil, sobre et rapide'], ['lisible', 'Très lisible', 'Atkinson, conçue pour limiter les confusions de lettres'], ['arrondie', 'Douce', 'Nunito, formes arrondies et chaleureuses']];
  const MODES = [['clair', '☀️', 'Clair', 'Fond clair, comme aujourd’hui'], ['sombre', '🌙', 'Sombre', 'Fond foncé, repose les yeux le soir'], ['auto', '🌗', 'Automatique', 'Suit le réglage de l’appareil']];
  const ACC_DEFAUT = { taille: 100, contraste: false, police_dys: false, mouvement_reduit: false, langue: 'fr', theme: 'luqman', typo: 'classique', mode: 'clair' };
  const accOk = a => { const o = a && typeof a === 'object' ? a : {}, t = Number(o.taille); return { taille: Number.isInteger(t) && t >= 100 && t <= 160 ? t : 100, contraste: o.contraste === true, police_dys: o.police_dys === true, mouvement_reduit: o.mouvement_reduit === true, langue: 'fr',
    theme: THEMES.some(x => x[0] === o.theme) ? o.theme : 'luqman', typo: TYPOS.some(x => x[0] === o.typo) ? o.typo : 'classique', mode: MODES.some(x => x[0] === o.mode) ? o.mode : 'clair' }; };
  function appliquerAcc(a) {
    const r = document.documentElement, v = accOk(a);
    r.style.zoom = v.taille === 100 ? '' : String(v.taille / 100);   // agrandit tout de la même façon (texte, boutons, cases)
    r.classList.toggle('lc-contraste', v.contraste); r.classList.toggle('lc-dys', v.police_dys); r.classList.toggle('lc-calme', v.mouvement_reduit);
    if (v.theme === 'luqman') r.removeAttribute('data-theme'); else r.setAttribute('data-theme', v.theme);
    if (v.typo === 'classique') r.removeAttribute('data-typo'); else r.setAttribute('data-typo', v.typo);
    r.lang = v.langue;
    modeCourant = v.mode; appliquerMode();
  }
  // Mode sombre : « auto » suit le réglage de l'appareil, y compris quand il change en cours de route.
  let modeCourant = 'clair';
  const mqSombre = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function appliquerMode() {
    const sombre = modeCourant === 'sombre' || (modeCourant === 'auto' && !!(mqSombre && mqSombre.matches));
    document.documentElement.classList.toggle('lc-sombre', sombre);
    document.querySelectorAll('meta[name="theme-color"]').forEach(meta => { if (!meta.dataset.clair) meta.dataset.clair = meta.content; meta.content = sombre ? '#0B1211' : meta.dataset.clair; });
  }
  if (mqSombre) { const f = () => { if (modeCourant === 'auto') appliquerMode(); }; mqSombre.addEventListener ? mqSombre.addEventListener('change', f) : mqSombre.addListener(f); }
  const accLocal = () => { try { return accOk(JSON.parse(localStorage.getItem(CLE_ACC) || 'null')); } catch (e) { return { ...ACC_DEFAUT }; } };
  appliquerAcc(accLocal());

  // Après la connexion (ou le changement de compte), on applique les réglages du compte sans attendre l'ouverture des Préférences.
  let compteVu = null;
  async function synchroAcc() {
    const id = window.__LCAuth && window.__LCAuth.compte && window.__LCAuth.compte.id;
    if (!id) { compteVu = null; return; }
    if (id === compteVu) return;
    compteVu = id;
    const a = await sb.from('reglages_utilisateur').select('accessibilite').maybeSingle();
    if (a.error) { compteVu = null; return; }
    if (a.data && a.data.accessibilite) { const v = accOk({ ...a.data.accessibilite, mode: a.data.accessibilite.mode || accLocal().mode }); appliquerAcc(v); try { localStorage.setItem(CLE_ACC, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ } }
  }
  setInterval(() => { synchroAcc().catch(() => { compteVu = null; }); }, 1500);
  A14.synchroAcc = synchroAcc;

  // =====================================================================
  // 1) Équipe et trombinoscope
  // =====================================================================
  const T = { mode: 'equipe', classe: '', equipe: [], photos: {}, erreur: '' };
  A14.T = T;
  async function chargerTrombi() {
    await O.chargerBase();
    T.erreur = '';
    if (!S.classes.some(c => c.id === T.classe)) T.classe = (classesTri()[0] || {}).id || '';
    const q = await sb.rpc('annuaire_equipe');
    if (q.error) { T.erreur = erreurMsg(q.error); T.equipe = []; } else T.equipe = q.data || [];
    T.photos = {};
    const ids = elevesDe(T.classe).map(e => e.id);
    if (T.mode === 'eleves' && ids.length) { const r = await sb.from('photos_eleves').select('eleve_id,image').in('eleve_id', ids); (r.data || []).forEach(p => { T.photos[p.eleve_id] = p.image; }); }
  }
  function vueTrombi() {
    const onglets = `<div class="sousnav"><button data-t-mode="equipe" class="${T.mode === 'equipe' ? 'on' : ''}">Équipe</button><button data-t-mode="eleves" class="${T.mode === 'eleves' ? 'on' : ''}">Trombinoscope des élèves</button></div>`;
    if (T.mode === 'equipe') {
      const lignes = T.equipe.map(p => `<div class="an-ligne"><b>${esc(nomEl(p))}</b> ${(p.roles || []).map(r => `<span class="tag">${esc(LIB_ROLE[r] || r)}</span>`).join(' ')}
        <small>${(p.matieres || []).length ? esc(p.matieres.join(', ')) : ''}${(p.classes || []).length ? ' — ' + esc(p.classes.join(', ')) : ''}${(p.pp_classes || []).length ? ' — professeur principal : ' + esc(p.pp_classes.join(', ')) : ''}</small></div>`).join('');
      return `<div class="carte"><h2>Équipe</h2>${onglets}${T.erreur ? `<div class="msg err">${esc(T.erreur)}</div>` : ''}${lignes || '<p class="doux">Aucun membre.</p>'}</div>`;
    }
    const els = elevesDe(T.classe);
    const cartes = els.map(e => `<div class="an-carte">${T.photos[e.id] ? `<img alt="Photo de ${esc(nomEl(e))}" src="${esc(T.photos[e.id])}">` : '<div class="an-vide">Pas de photo</div>'}<b>${esc(e.nom)}</b><small>${esc(e.prenom)}</small></div>`).join('');
    return `<div class="carte"><h2>Trombinoscope</h2>${onglets}
      <label>Classe <select id="t-classe">${classesTri().map(c => `<option value="${esc(c.id)}" ${c.id === T.classe ? 'selected' : ''}>${esc(c.nom)}</option>`).join('')}</select></label>
      <p class="doux">${els.length} élève(s). Les photos servent à l'usage interne de l'établissement (ne pas partager).</p><div class="an-grille">${cartes}</div></div>`;
  }
  function liensTrombi() {
    document.querySelectorAll('[data-t-mode]').forEach(b => b.onclick = async () => { T.mode = b.dataset.tMode; await chargerTrombi(); refaire(); });
    const c = $('#t-classe'); if (c) c.onchange = async () => { T.classe = c.value; await chargerTrombi(); refaire(); };
  }

  // =====================================================================
  // 2) Responsables légaux
  // =====================================================================
  const RS = { classe: '', eleve: '', liste: [], erreur: '', form: null, err: '', confirmer: '', droits: null, lien: null, confAcces: '' };
  A14.RS = RS;
  async function chargerResp() {
    await O.chargerBase();
    if (!S.classes.some(c => c.id === RS.classe)) RS.classe = (classesTri()[0] || {}).id || '';
    const els = elevesDe(RS.classe);
    if (!els.some(e => e.id === RS.eleve)) RS.eleve = (els[0] || {}).id || '';
    RS.liste = []; RS.erreur = '';
    if (RS.eleve) { const r = await sb.rpc('responsables_eleve', { p_eleve: RS.eleve }); if (r.error) RS.erreur = erreurMsg(r.error); else RS.liste = r.data || []; }
    const d = await sb.rpc('mes_droits_vie_scolaire'); RS.droits = d.error ? { vie_scolaire: false } : d.data;
  }
  const peutEcrire = () => !!(RS.droits && (RS.droits.vie_scolaire || RS.droits.admin));
  // Accès parent (espace familles) pour un responsable qui a l'autorité parentale et une adresse. Le CPE et la direction le créent,
  // donnent un lien de connexion ou le réactivent (un lien permet d'ouvrir la session du parent) ; la vie scolaire peut le couper.
  const estCpe = () => !!(RS.droits && (RS.droits.cpe || RS.droits.admin));
  function acces(r) {
    const etat = r.compte ? `<span class="tag ${r.compte.actif ? 'ok' : ''}">${r.compte.actif ? 'Accès parent actif' : 'Accès parent désactivé'}</span>` : '';
    if (!peutEcrire()) return etat ? `<div>${etat}</div>` : '';
    const b = (act, l) => `<button class="an-mini" data-r-cpt="${act}" data-id="${esc(r.compte.id)}" data-nom="${esc(r.prenom + ' ' + r.nom)}">${l}</button>`;
    if (r.compte) return `<div class="r-acces">${etat}
      ${r.compte.actif ? `${estCpe() ? b('lien_mot_de_passe', 'Nouveau lien de connexion') : ''} ${b('desactiver', RS.confAcces === r.compte.id ? 'Confirmer : couper l’accès' : 'Désactiver l’accès')}`
        : estCpe() ? b('reactiver', 'Réactiver l’accès') : '<small class="doux">Le CPE ou la direction peut le réactiver.</small>'}</div>`;
    if (!r.autorite_parentale) return '';
    if (!r.email) return '<div><small class="doux">Ajoutez son adresse électronique pour lui créer un accès à l’espace familles.</small></div>';
    return estCpe() ? `<div><button class="an-mini" data-r-inviter="${esc(r.responsable_id)}" data-nom="${esc(r.prenom + ' ' + r.nom)}" data-email="${esc(r.email)}">${RS.confInvite && RS.confInvite.id === r.responsable_id ? 'Confirmer : créer l’accès' : 'Créer l’accès parent'}</button> ${RS.confInvite && RS.confInvite.id === r.responsable_id
        ? `<small>Adresse : <b>${esc(r.email)}</b>. Ce parent verra : <b>${RS.confInvite.eleves.map(e => esc(e.nom + (e.classe ? ' (' + e.classe + ')' : ''))).join(', ')}</b>.</small>` : ''}</div>`
      : '<div><small class="doux">Accès à l’espace familles : à créer par le CPE ou la direction.</small></div>';
  }
  function vueResp() {
    const f = RS.form;
    const lignes = RS.liste.map(r => `<div class="an-ligne"><b>${esc(r.nom)} ${esc(r.prenom)}</b> <span class="tag">${esc(LIENS_RESP[r.lien] || r.lien)}</span>
      ${r.principal ? '<span class="tag ok">Principal</span>' : ''}${r.autorite_parentale ? '' : '<span class="tag">Sans autorité parentale</span>'}${r.contact_urgence ? '<span class="tag err">Contact d’urgence</span>' : ''}
      <small>${r.telephone ? 'Tél. ' + esc(r.telephone) : ''}${r.telephone2 ? ' · ' + esc(r.telephone2) : ''}${r.email ? ' · ' + esc(r.email) : ''}${r.adresse ? ' · ' + esc(r.adresse) : ''}</small>
      ${peutEcrire() ? `<button class="an-mini" data-r-modif="${esc(r.responsable_id)}">Modifier</button> <button class="an-mini" data-r-delier="${esc(r.lien_id)}">${RS.confirmer === r.lien_id ? 'Confirmer le retrait' : 'Retirer le lien'}</button>` : ''}
      ${acces(r)}</div>`).join('');
    const lienBox = RS.lien ? `<div class="msg ok"><strong>${esc(RS.lien.titre)}</strong><br>Transmettez ce lien au parent (en main propre ou par la messagerie de l’établissement). Il ne sert qu’une fois et expire au bout d’une durée limitée. Ne le publiez nulle part.
      <p class="lien-copie" id="r-lien">${esc(RS.lien.url)}</p><button class="an-mini" id="r-copier">Copier le lien</button> <button class="an-mini" id="r-lien-fermer">Fermer</button></div>` : '';
    const form = f ? `<div class="an-form"><h3>${f.id ? 'Modifier le responsable' : 'Nouveau responsable'}</h3>${RS.err ? `<div class="msg err">${esc(RS.err)}</div>` : ''}
      <div class="an-grid">
        <label>Nom<input data-f="nom" maxlength="80" value="${esc(f.nom)}"></label><label>Prénom<input data-f="prenom" maxlength="80" value="${esc(f.prenom)}"></label>
        <label>Téléphone<input data-f="telephone" maxlength="30" value="${esc(f.telephone)}"></label><label>Autre téléphone<input data-f="telephone2" maxlength="30" value="${esc(f.telephone2)}"></label>
        <label>Courriel<input data-f="email" maxlength="120" value="${esc(f.email)}">${(RS.liste.find(x => x.responsable_id === f.id) || {}).compte ? '<small class="doux">Changer cette adresse coupe l’accès parent actuel ; le CPE en crée ensuite un nouveau.</small>' : ''}</label><label>Adresse<input data-f="adresse" maxlength="200" value="${esc(f.adresse)}"></label>
        <label>Lien avec l'élève<select data-f="lien">${Object.entries(LIENS_RESP).map(([k, v]) => `<option value="${k}" ${f.lien === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      </div>
      <p><label><input type="checkbox" data-fc="principal" ${f.principal ? 'checked' : ''}> Responsable principal</label> <label><input type="checkbox" data-fc="autorite_parentale" ${f.autorite_parentale ? 'checked' : ''}> Autorité parentale</label> <label><input type="checkbox" data-fc="contact_urgence" ${f.contact_urgence ? 'checked' : ''}> Contact d'urgence</label></p>
      <button id="r-ok">Enregistrer</button> <button id="r-annuler" class="an-mini">Annuler</button></div>` : '';
    return `<div class="carte"><h2>Responsables légaux</h2>${msg()}
      <div class="an-grid"><label>Classe<select id="r-classe">${classesTri().map(c => `<option value="${esc(c.id)}" ${c.id === RS.classe ? 'selected' : ''}>${esc(c.nom)}</option>`).join('')}</select></label>
      <label>Élève<select id="r-eleve">${elevesDe(RS.classe).map(e => `<option value="${esc(e.id)}" ${e.id === RS.eleve ? 'selected' : ''}>${esc(nomEl(e))}</option>`).join('')}</select></label></div>
      <p class="doux">Coordonnées réservées à la vie scolaire et au professeur principal de la classe. Ne pas communiquer.</p>
      ${RS.erreur ? `<div class="msg err">${esc(RS.erreur)}</div>` : ''}${lienBox}${lignes || '<p class="doux">Aucun responsable enregistré pour cet élève.</p>'}
      ${peutEcrire() && RS.eleve && !f ? '<button id="r-nouveau">Ajouter un responsable</button>' : ''}${form}</div>`;
  }
  const lireForm = () => {
    const f = RS.form; document.querySelectorAll('[data-f]').forEach(i => { f[i.dataset.f] = i.value; });
    document.querySelectorAll('[data-fc]').forEach(i => { f[i.dataset.fc] = i.checked; });
  };
  function liensResp() {
    const rech = async () => { await chargerResp(); refaire(); };
    const c = $('#r-classe'); if (c) c.onchange = async () => { RS.classe = c.value; RS.eleve = ''; RS.form = null; S.message = null; await rech(); };
    const e = $('#r-eleve'); if (e) e.onchange = async () => { RS.eleve = e.value; RS.form = null; S.message = null; await rech(); };
    const n = $('#r-nouveau'); if (n) n.onclick = () => { RS.form = { id: '', nom: '', prenom: '', telephone: '', telephone2: '', email: '', adresse: '', lien: 'mere', principal: RS.liste.length === 0, autorite_parentale: true, contact_urgence: false }; RS.err = ''; refaire(); };
    const an = $('#r-annuler'); if (an) an.onclick = () => { RS.form = null; RS.err = ''; refaire(); };
    document.querySelectorAll('[data-r-modif]').forEach(b => b.onclick = () => {
      const r = RS.liste.find(x => x.responsable_id === b.dataset.rModif); if (!r) return;
      RS.form = { id: r.responsable_id, nom: r.nom, prenom: r.prenom, telephone: r.telephone || '', telephone2: r.telephone2 || '', email: r.email || '', adresse: r.adresse || '', lien: r.lien, principal: r.principal, autorite_parentale: r.autorite_parentale, contact_urgence: r.contact_urgence };
      RS.err = ''; refaire(); });
    document.querySelectorAll('[data-r-delier]').forEach(b => b.onclick = async () => {
      if (RS.confirmer !== b.dataset.rDelier) { if (RS.form) lireForm(); RS.confirmer = b.dataset.rDelier; return refaire(); }
      RS.confirmer = ''; const r = await sb.from('eleve_responsables').delete().eq('id', b.dataset.rDelier);
      dire(r.error ? 'err' : 'ok', r.error ? erreurMsg(r.error) : 'Lien retiré.'); await rech(); });
    const fonction = async corps => {
      const { data, error } = await sb.functions.invoke('gerer-comptes', { body: corps });
      if (!error) return data;
      let m = error.message || 'Erreur'; try { const j = await error.context.json(); m = j.erreur || m; } catch { /* rien */ }
      dire('err', /fetch|network/i.test(m) ? 'Pas de connexion : réessayez quand le réseau revient.' : m); return null;
    };
    document.querySelectorAll('[data-r-inviter]').forEach(b => b.onclick = async () => {
      b.disabled = true;
      // 1er clic : la base dit quels élèves ce parent verra ; 2e clic : le CPE confirme cette adresse et ces élèves.
      if (!RS.confInvite || RS.confInvite.id !== b.dataset.rInviter) {
        const i = await sb.rpc('infos_invitation_parent', { p_resp: b.dataset.rInviter, p_email: b.dataset.email });
        if (i.error) { dire('err', erreurMsg(i.error)); return rech(); }
        RS.confInvite = { id: b.dataset.rInviter, eleves: i.data.eleves || [] }; return refaire();
      }
      const eleves = RS.confInvite.eleves.map(e => e.id); RS.confInvite = null;
      const r = await fonction({ action: 'inviter_parent', responsable_id: b.dataset.rInviter, email: b.dataset.email, eleves });
      if (r) { RS.lien = { titre: `Lien d’accès à l’espace familles pour ${b.dataset.nom}`, url: r.lien }; dire('ok', `Accès parent créé pour ${b.dataset.nom}.`); }
      await rech(); });
    document.querySelectorAll('[data-r-cpt]').forEach(b => b.onclick = async () => {
      const act = b.dataset.rCpt, id = b.dataset.id;
      if (act === 'desactiver' && RS.confAcces !== id) { RS.confAcces = id; return refaire(); }
      RS.confAcces = ''; b.disabled = true; const r = await fonction({ action: act, user_id: id });
      if (r && act === 'lien_mot_de_passe') { RS.lien = { titre: `Nouveau lien de connexion pour ${b.dataset.nom}`, url: r.lien }; dire('ok', 'Lien créé.'); }
      else if (r) dire('ok', act === 'desactiver' ? `Accès de ${b.dataset.nom} désactivé (sessions coupées).` : `Accès de ${b.dataset.nom} réactivé.`);
      await rech(); });
    const cp = $('#r-copier'); if (cp) cp.onclick = async () => { try { await navigator.clipboard.writeText(RS.lien.url); cp.textContent = 'Copié'; } catch { cp.textContent = 'Sélectionnez le lien à la main'; } };
    const fe = $('#r-lien-fermer'); if (fe) fe.onclick = () => { RS.lien = null; refaire(); };
    const ok = $('#r-ok'); if (ok) ok.onclick = async () => {
      lireForm(); const f = RS.form, vide = v => (String(v || '').trim() || null);
      if (!String(f.nom).trim() || !String(f.prenom).trim()) { RS.err = 'Le nom et le prénom sont obligatoires.'; return refaire(); }
      const ligne = { nom: f.nom.trim(), prenom: f.prenom.trim(), telephone: vide(f.telephone), telephone2: vide(f.telephone2), email: vide(f.email), adresse: vide(f.adresse) };
      let id = f.id;
      if (id) { const u = await sb.from('responsables_legaux').update(ligne).eq('id', id); if (u.error) { RS.err = erreurMsg(u.error); return refaire(); } }
      else { const i = await sb.from('responsables_legaux').insert(ligne).select('id').maybeSingle(); if (i.error || !i.data) { RS.err = erreurMsg(i.error || { message: 'Enregistrement impossible.' }); return refaire(); } id = i.data.id; }
      const l = await sb.rpc('lier_responsable', { p_eleve: RS.eleve, p_resp: id, p_lien: f.lien, p_principal: f.principal, p_autorite: f.autorite_parentale, p_urgence: f.contact_urgence });
      if (l.error) { RS.err = erreurMsg(l.error); return refaire(); }
      RS.form = null; RS.err = ''; dire('ok', 'Responsable enregistré.'); await rech(); };
  }

  // =====================================================================
  // 3) Préférences : accessibilité et droit à la déconnexion
  // =====================================================================
  const PF = { acc: accLocal(), notif: null, err: '', local: false };
  A14.PF = PF;
  const compte = () => !!(window.__LCAuth && window.__LCAuth.compte && window.__LCAuth.compte.id);
  async function chargerPrefs() {
    PF.err = ''; PF.local = false;
    if (!compte()) { PF.acc = accLocal(); PF.notif = null; PF.local = true; appliquerAcc(PF.acc); return; }   // mode démo : réglages gardés sur l'appareil
    const a = await sb.from('reglages_utilisateur').select('accessibilite').maybeSingle();
    if (!a.error && a.data && a.data.accessibilite) PF.acc = accOk(a.data.accessibilite); else PF.acc = accLocal();
    const n = await sb.from('reglages_notifications').select('actives,plage_debut,plage_fin,jours_repos').maybeSingle();
    if (n.error) { PF.local = true; PF.notif = null; }
    else PF.notif = n.data ? { actives: n.data.actives, debut: String(n.data.plage_debut).slice(0, 5), fin: String(n.data.plage_fin).slice(0, 5), jours: n.data.jours_repos || [] } : { actives: true, debut: '19:00', fin: '07:00', jours: [6, 7] };
    appliquerAcc(PF.acc);
  }
  function vuePrefs() {
    const a = PF.acc, n = PF.notif;
    const notif = n ? `<div class="carte"><h2>Notifications et droit à la déconnexion</h2>
      <p class="doux">L'appli n'envoie pas encore de notifications. Ces réglages seront respectés dès qu'elles existeront : aucune notification dans la plage de repos ni les jours de repos.</p>
      <p><label><input type="checkbox" id="p-n-actives" ${n.actives ? 'checked' : ''}> Recevoir des notifications</label></p>
      <div class="an-grid"><label>Pas de notification à partir de<input type="time" id="p-n-debut" value="${esc(n.debut)}"></label><label>… jusqu'à<input type="time" id="p-n-fin" value="${esc(n.fin)}"></label></div>
      <p>Jours de repos : ${Object.entries(JOURS).map(([k, v]) => `<label><input type="checkbox" data-p-jour="${k}" ${n.jours.includes(Number(k)) ? 'checked' : ''}> ${v}</label>`).join(' ')}</p>
      <button class="b" id="p-n-ok">Enregistrer</button></div>` : '<div class="carte"><h2>Notifications</h2><p class="doux">Les notifications et le droit à la déconnexion se règlent une fois connecté à un compte (indisponible en mode démo).</p></div>';
    const accueil = `<div class="carte"><h2>Accueil</h2><p class="doux">Choisissez les cartes de l'accueil (emploi du temps, cahiers, agenda, pense-bête…), leur ordre et celles à masquer. Connecté, le réglage suit votre compte sur téléphone et ordinateur.</p><button class="b sec" id="p-accueil">Personnaliser l'accueil</button></div>`;
    const sw = ([k, nom, c1, c2]) => `<button type="button" class="an-theme${a.theme === k ? ' on' : ''}" data-p-theme="${k}" aria-pressed="${a.theme === k}"><span class="an-sw" style="background:${c1}"><i style="background:${c2}"></i></span>${nom}</button>`;
    const mo = ([k, ic, nom, d]) => `<button type="button" class="an-typo${a.mode === k ? ' on' : ''}" data-p-mode="${k}" aria-pressed="${a.mode === k}"><b>${ic}</b><span>${nom}</span><small>${d}</small></button>`;
    const ty = ([k, nom, d]) => `<button type="button" class="an-typo${a.typo === k ? ' on' : ''}" data-p-typo="${k}" data-typo-ex="${k}" aria-pressed="${a.typo === k}"><b>Aa</b><span>${nom}</span><small>${d}</small></button>`;
    return `<div class="carte"><h2>Apparence et confort de lecture</h2>${msg()}${PF.err ? `<div class="msg err">${esc(PF.err)}</div>` : ''}
      <p class="doux">Ces choix ne concernent que vous. Connecté, ils suivent votre compte : même apparence sur téléphone et sur ordinateur.</p>
      <h3>Affichage</h3><div class="an-choix" id="p-modes">${MODES.map(mo).join('')}</div>
      <h3>Couleurs</h3><div class="an-choix" id="p-themes">${THEMES.map(sw).join('')}</div>
      <h3>Police</h3><div class="an-choix" id="p-typos">${TYPOS.map(ty).join('')}</div>
      <h3>Confort de lecture</h3>
      <div class="an-grid"><label>Taille du texte : ${a.taille} %<input type="range" id="p-taille" min="100" max="160" step="10" value="${a.taille}"></label>
      <label>Langue<select id="p-langue"><option value="fr" selected>Français</option></select></label></div>
      <div class="an-cases"><label><input type="checkbox" id="p-contraste" ${a.contraste ? 'checked' : ''}>Contraste renforcé</label>
      <label><input type="checkbox" id="p-dys" ${a.police_dys ? 'checked' : ''}>Police adaptée à la dyslexie, texte plus aéré</label>
      <label><input type="checkbox" id="p-calme" ${a.mouvement_reduit ? 'checked' : ''}>Moins d'animations</label></div>
      <div class="barre"><button class="b" id="p-ok">Enregistrer</button> <button class="b sec" id="p-raz">Rétablir les réglages d'origine</button></div></div>${accueil}${notif}`;
  }
  function liensPrefs() {
    const lire = () => accOk({ taille: Number($('#p-taille').value), contraste: $('#p-contraste').checked, police_dys: $('#p-dys').checked, mouvement_reduit: $('#p-calme').checked, langue: 'fr',
      theme: ((document.querySelector('[data-p-theme].on') || {}).dataset || {}).pTheme, typo: ((document.querySelector('[data-p-typo].on') || {}).dataset || {}).pTypo, mode: ((document.querySelector('[data-p-mode].on') || {}).dataset || {}).pMode });
    const sauver = async v => {
      PF.acc = v; appliquerAcc(v);
      try { localStorage.setItem(CLE_ACC, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ }
      if (!compte()) { PF.err = ''; dire('ok', 'Réglages enregistrés sur cet appareil (mode démo, sans compte).'); return refaire(); }
      const id = window.__LCAuth && window.__LCAuth.compte && window.__LCAuth.compte.id;
      const r = await sb.from('reglages_utilisateur').upsert({ ...(id ? { user_id: id } : {}), accessibilite: v }, { onConflict: 'user_id' });
      // Serveur pas encore mis à jour (migration 0033) : on garde le mode sur l'appareil et on enregistre le reste.
      if (r.error && /mode/i.test(r.error.message || '')) { const { mode, ...reste } = v; const r2 = await sb.from('reglages_utilisateur').upsert({ ...(id ? { user_id: id } : {}), accessibilite: reste }, { onConflict: 'user_id' }); if (!r2.error) { PF.err = ''; dire('ok', 'Réglages enregistrés (le mode d’affichage est gardé sur cet appareil).'); return refaire(); } }
      if (r.error) { PF.err = 'Enregistré sur cet appareil seulement : ' + erreurMsg(r.error); } else { PF.err = ''; dire('ok', 'Réglages enregistrés.'); }
      refaire(); };
    const t = $('#p-taille'); if (t) t.oninput = () => appliquerAcc({ ...lire() });
    // Choix d'un thème ou d'une police : aperçu immédiat, enregistré avec le bouton « Enregistrer ».
    for (const [attr, zone] of [['[data-p-theme]', '#p-themes'], ['[data-p-typo]', '#p-typos'], ['[data-p-mode]', '#p-modes']]) document.querySelectorAll(attr).forEach(b => { b.onclick = () => {
      document.querySelectorAll(attr).forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); }); appliquerAcc(lire()); }; });
    const pa = $('#p-accueil'); if (pa) pa.onclick = () => window.LCVS.persoAccueil && window.LCVS.persoAccueil();
    const ok = $('#p-ok'); if (ok) ok.onclick = () => sauver(lire());
    const raz = $('#p-raz'); if (raz) raz.onclick = () => sauver({ ...ACC_DEFAUT });
    const no = $('#p-n-ok'); if (no) no.onclick = async () => {
      const jours = [...document.querySelectorAll('[data-p-jour]')].filter(i => i.checked).map(i => Number(i.dataset.pJour));
      const ligne = { actives: $('#p-n-actives').checked, plage_debut: $('#p-n-debut').value || '19:00', plage_fin: $('#p-n-fin').value || '07:00', jours_repos: jours };
      PF.notif = { actives: ligne.actives, debut: ligne.plage_debut, fin: ligne.plage_fin, jours };
      const id = window.__LCAuth && window.__LCAuth.compte && window.__LCAuth.compte.id;
      const r = await sb.from('reglages_notifications').upsert({ ...(id ? { user_id: id } : {}), ...ligne }, { onConflict: 'user_id' });
      if (r.error) PF.err = erreurMsg(r.error); else { PF.err = ''; dire('ok', 'Réglages de notification enregistrés.'); }
      refaire(); };
  }

  // ---------- Branchement ----------
  insererOnglet('trombinoscope', 'Équipe et trombinoscope', 'groupes'); insererOnglet('responsables', 'Responsables', 'trombinoscope'); insererOnglet('preferences', 'Préférences', 'conservation');
  Object.assign(VUES, { trombinoscope: vueTrombi, responsables: vueResp, preferences: vuePrefs });
  Object.assign(LIENS, { trombinoscope: liensTrombi, responsables: liensResp, preferences: liensPrefs });
  Object.assign(LOAD, { trombinoscope: chargerTrombi, responsables: chargerResp, preferences: chargerPrefs });
})();
