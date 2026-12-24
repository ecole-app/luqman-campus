// Luqmân Campus — étape 4 : appréciations et bulletins (bilans périodiques).
// Onglet « Appréciations » : par matière (professeur), appréciation générale et mention (professeur principal), banque de phrases.
// Onglet « Bulletins » : suivi du remplissage, validation, aperçu et impression (un élève ou toute la classe), réglages.
// Contenu calqué sur le bilan périodique du livret scolaire (arrêté du 31-12-2015) : éléments du programme travaillés,
// note, appréciation (acquisitions, progrès, difficultés), vie scolaire (assiduité, ponctualité), appréciation générale.
(function () {
  const { LOAD, insererOnglet } = window.LCVS;
  const { refaire, estReseau } = window.LCVS.outils;
  const O = window.LCVS.notesOutils;
  const N = O.N, { fmt, opt, aujourdhui, nomClasse } = O;
  const B = { sub: 'matiere', bsub: 'suivi', classeId: '', ensId: '', periodeId: '', statut: 'ouvert', appr: {}, moy: {}, moyPrev: {}, nr: {}, nbNotes: {},
    elements: '', data: null, prev: null, suivi: null, phrases: [], apercu: '', ouvertPhrases: null, filtrePhr: '', confirmer: null, modifPhr: null, uid: null, mep: null, mepSale: false, mepOuvert: false, retouche: false, retouches: {}, cycle: null, cycleErr: '', cycleEleve: '', toutes: null, seulIncompletes: false, histoId: '', histo: [], maxAppr: 400, maxElem: 600, mentions: [], avis: {} };
  window.__LC.B = B;
  // Ton des propositions (encourageant, neutre, ferme) et prénom : mémorisés sur cet appareil.
  try { B.ton = ['encourageant', 'neutre', 'ferme'].includes(localStorage.getItem('lc_ton')) ? localStorage.getItem('lc_ton') : 'neutre'; B.prenom = localStorage.getItem('lc_prenom') !== '0'; } catch (e) { B.ton = 'neutre'; B.prenom = true; }
  B.verif = {};     // mots à vérifier après correction, par élève
  B.trois = null;   // { id, options: [{ ton, libelle, texte }] } : les 3 versions proposées pour un élève
  // Sous-onglets ajoutés par d'autres fichiers (étape 10 : relevé de notes, parcours et engagements, anciens bulletins).
  const EXT = window.LCVS.bulletinsExt = { onglets: [], vues: {}, liens: {}, charger: {}, asub: [], avues: {}, aliens: {}, acharger: {} };

  const css = document.createElement('style');
  css.textContent = `
    .ap-l { display:grid; grid-template-columns: minmax(130px,190px) 76px 1fr; gap:8px 12px; align-items:start; padding:10px 0; border-bottom:1px solid var(--bord, #e5dfcf); }
    .ap-l .ap-n { font-weight:600; } .ap-l .ap-info { font-size:12px; color:#6b6b6b; display:block; font-weight:400; }
    .ap-l textarea { width:100%; min-height:62px; resize:vertical; font:inherit; padding:8px; border-radius:10px; border:1px solid #d8d0bd; }
    .ap-l textarea:disabled { background:#f3f0e8; color:#555; }
    .ap-pied { display:flex; gap:8px; align-items:center; flex-wrap:wrap; margin-top:4px; font-size:12px; color:#6b6b6b; }
    .ap-pied .trop { color:#e11d00; font-weight:700; } .ap-pied .ok { color:var(--ok, #2f9e5b); } .ap-pied .att { color:#b45309; } .ap-pied .err { color:#e11d00; }
    .ap-verif { font-size:12px; color:#b45309; margin-top:4px; } .ap-verif:empty { display:none; }
    .ap-ton { display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin:6px 0 10px; }
    .ap-chip { font:inherit; font-size:13px; font-weight:600; padding:7px 14px; border-radius:999px; border:1.5px solid var(--filet); background:#fff; color:var(--texte); cursor:pointer; min-height:36px; }
    .ap-chip.on { background:var(--sarcelle); border-color:var(--sarcelle); color:#fff; }
    .ap-trois { display:grid; gap:8px; margin-top:8px; } .ap-opt { background:#fff; border:1px solid var(--filet); border-radius:12px; padding:8px 12px; } .ap-opt p { margin:4px 0 6px; font-size:14px; }
    .ap-phr { display:flex; flex-wrap:wrap; gap:6px; margin-top:6px; } .ap-phr button { font-size:12px; padding:5px 9px; border-radius:999px; border:1px solid #d8d0bd; background:#fff; cursor:pointer; text-align:left; }
    .evo-h { color:#2f9e5b; font-weight:700; } .evo-b { color:#e11d00; font-weight:700; }
    .bu-suivi td.c { text-align:center; } .barre-prog { height:8px; background:#eee7d6; border-radius:4px; overflow:hidden; min-width:80px; } .barre-prog i { display:block; height:100%; background:#0b5d4b; }
    .bulletin { background:#fff; color:#111; max-width:820px; margin:0 auto 18px; padding:22px 26px; border:1px solid #e5dfcf; border-radius:6px; font-size:12.5px; line-height:1.35; }
    .bulletin h2 { font-family:'Playfair Display',serif; margin:0; font-size:20px; } .bulletin .bu-tete { display:flex; justify-content:space-between; gap:12px; border-bottom:2px solid #0b3d33; padding-bottom:8px; margin-bottom:10px; }
    .bulletin table { width:100%; border-collapse:collapse; } .bulletin th, .bulletin td { border:1px solid #cfc8b6; padding:5px 6px; vertical-align:top; text-align:left; }
    .bulletin th { background:#f1ece0; font-size:11px; text-transform:uppercase; letter-spacing:.02em; } .bulletin td.c { text-align:center; white-space:nowrap; }
    .bulletin .bu-mat { font-weight:700; } .bulletin .bu-prof, .bulletin .bu-elem { font-size:11px; color:#555; }
    .bulletin .bu-bloc { margin-top:10px; border:1px solid #cfc8b6; padding:8px 10px; } .bulletin .bu-bloc h3 { margin:0 0 4px; font-size:12px; text-transform:uppercase; letter-spacing:.03em; color:#0b3d33; }
    .bulletin .bu-sign { display:grid; grid-template-columns:repeat(3,1fr); gap:10px; margin-top:12px; } .bulletin .bu-sign div { border:1px solid #cfc8b6; min-height:58px; padding:6px; font-size:11px; color:#555; }
    .bulletin .bu-pied { margin-top:8px; font-size:10px; color:#777; display:flex; justify-content:space-between; }
    .bulletin .mention { display:inline-block; padding:2px 10px; border-radius:999px; background:#0b5d4b; color:#fff; font-weight:700; }
    .bulletin .note { print-color-adjust:exact; -webkit-print-color-adjust:exact; }
    .bulletin.bu-compact { font-size:11px; line-height:1.25; padding:14px 18px; } .bulletin.bu-compact th, .bulletin.bu-compact td { padding:3px 5px; } .bulletin.bu-compact .bu-bloc { margin-top:6px; padding:5px 8px; } .bulletin.bu-compact .bu-sign div { min-height:44px; }
    .grille2 { display:grid; grid-template-columns:1fr 1fr; gap:14px; } @media (max-width:700px) { .grille2 { grid-template-columns:1fr; } }
    #b-rendu [contenteditable=true] { outline:2px dashed #b45309; outline-offset:4px; }
    .bulletin .bu-defile { overflow-x:auto; -webkit-overflow-scrolling:touch; }
    .pdf-zone { position:absolute; left:-10000px; top:0; width:794px; background:#fff; color:#111; }
    .pdf-zone .pdf-page { width:794px; height:1100px; padding:34px 40px; box-sizing:border-box; overflow:hidden; background:#fff; }
    .pdf-zone .bulletin { border:none; border-radius:0; max-width:none; margin:0; padding:0; } .pdf-zone table { min-width:0 !important; } .pdf-zone .bu-defile { overflow:visible; }
    #lc-impression { display:none; }
    @media print {
      body.lc-imprime > *:not(#lc-impression) { display:none !important; }
      body.lc-imprime #lc-impression { display:block; }
      body.lc-imprime { background:#fff; }
      #lc-impression .bu-defile { overflow:visible; } #lc-impression table { min-width:0 !important; }
      #lc-impression .bulletin { border:none; border-radius:0; max-width:none; margin:0; padding:0; page-break-after:always; break-after:page; }
      #lc-impression .bulletin:last-child { page-break-after:auto; break-after:auto; }
      @page { size:A4; margin:12mm; }
    }
    @media (max-width:640px) { .ap-l { grid-template-columns: 1fr 70px; } .ap-l .ap-txt { grid-column: 1 / -1; } }
  `;
  document.head.appendChild(css);

  // ---------- Outils ----------
  const estAdm = () => !!N.droits.admin;
  const monEns = () => estAdm() || N.droits.ens.includes(B.ensId);
  const estPP = () => estAdm() || N.droits.pp.includes(B.classeId);
  const per = () => N.periodes.find(p => p.id === B.periodeId);
  const perPrec = () => { const p = per(); return p ? N.periodes.filter(x => x.numero < p.numero).pop() : null; };
  const ensDeClasse = () => S.ens.filter(x => x.classe_id === B.classeId).sort((a, b) => nomMatiere(a.matiere_id).localeCompare(nomMatiere(b.matiere_id), 'fr'));
  const elevesClasse = () => S.eleves.filter(e => e.classe_id === B.classeId).sort((a, b) => (a.nom + a.prenom).localeCompare(b.nom + b.prenom, 'fr'));
  const nomEl = e => `${e.nom} ${e.prenom}`;
  const fige = () => !estAdm() && (B.statut !== 'ouvert' || !!(per() && per().verrouillee));
  const LIB_STATUT = { ouvert: 'Ouvert à la saisie', valide: 'Validé (saisies figées)', publie: 'Publié' };
  const hash = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
  const choisir = (liste, graine) => liste[hash(graine) % liste.length];
  const jourFr = d => d ? new Date(d + (d.length === 10 ? 'T12:00:00' : '')).toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris' }) : '';
  const valParam = (cle, def) => { const p = (B.params || []).find(x => x.cle === cle); if (!p) return def; const v = p.valeur; return typeof v === 'string' && /^-?\d+([.]\d+)?$/.test(v) ? Number(v) : v ?? def; };

  // ---------- Propositions d'appréciation (règles fixes, sans IA externe : aucune donnée ne sort de l'appli) ----------
  // Formulations neutres (sans accord masculin/féminin), à relire et compléter par le professeur.
  const TX = () => window.LCTextes;
  const prenomPour = e => (B.prenom ? e.prenom : '');
  function proposerMatiere(e, ton) {
    return TX().matiere({ m: B.moy[e.id], m0: B.moyPrev[e.id], nr: B.nr[e.id] || 0, nb: B.nbNotes[e.id] || 0, prenom: prenomPour(e), graine: e.id + B.ensId + B.periodeId, max: B.maxAppr }, ton || B.ton);
  }
  const ctxGenerale = el => ({ m: el.moyenne == null ? null : Number(el.moyenne), m0: B.prev ? (B.prev.eleves.find(x => x.id === el.id) || {}).moyenne : null, faibles: Object.values(el.resultats || {}).filter(r => r.moyenne != null && Number(r.moyenne) < N.params.bas).length, a: el.absences || {}, prenom: prenomPour(el), graine: el.id + B.periodeId, max: B.maxAppr });
  function proposerGenerale(el, ton) {
    const c = ctxGenerale(el); if (c.m0 != null) c.m0 = Number(c.m0);
    return TX().generale(c, ton || B.ton);
  }
  function mentionProposee(el) {
    const m = el.moyenne == null ? null : Number(el.moyenne); if (m == null) return '';
    const moys = Object.values(el.resultats || {}).map(r => r.moyenne).filter(v => v != null).map(Number), mini = moys.length ? Math.min(...moys) : 0;
    const a = B.avis, m0 = B.prev ? (B.prev.eleves.find(x => x.id === el.id) || {}).moyenne : null;
    const dispo = x => B.mentions.includes(x) ? x : '';
    if (m >= a.eloges && mini >= a.elogesMin) return dispo('Éloges');
    if (m > a.felicitations && mini >= a.felicitationsMin) return dispo('Félicitations');
    if (m >= a.compliments) return dispo('Compliments');
    if (m0 != null && m - Number(m0) >= 1.5) return dispo('Encouragements');
    if (m < a.avertissement) return dispo('Avertissement travail');
    return '';
  }

  // ---------- File d'attente hors ligne des appréciations ----------
  const FILE_A = 'lc_file_appr';
  const lireFile = () => LCStock.file(FILE_A);   // seulement ses propres saisies
  const ecrireFile = f => LCStock.ecrireFile(FILE_A, f);
  let envoi = false;
  async function envoyerFile() {
    if (envoi || !navigator.onLine || !lireFile().length) return; envoi = true;
    try {
      if (!(await LCStock.peutEnvoyer())) return;
      for (const cle of [...new Set(lireFile().map(x => x.ens + '|' + x.per))]) {
        const lot = lireFile().filter(x => x.ens + '|' + x.per === cle); const [ens, p] = cle.split('|');
        const r = await sb.rpc('saisir_appreciations', { p_ens: ens, p_periode: p, p_lignes: lot.map(x => ({ eleve_id: x.eleve, texte: x.texte })) });
        if (r.error && estReseau(r.error)) break;
        if (LCStock.refusConnexion(r.error)) { dire('err', 'Des saisies attendent sur cet appareil : reconnectez-vous pour les envoyer.'); continue; }
        ecrireFile(lireFile().filter(x => !lot.some(y => y.ens === x.ens && y.per === x.per && y.eleve === x.eleve && y.texte === x.texte)));
        dire(r.error ? 'err' : 'ok', r.error ? 'Des appréciations gardées sur l’appareil n’ont pas pu être envoyées : ' + r.error.message : `${lot.length} appréciation${lot.length > 1 ? 's' : ''} envoyée${lot.length > 1 ? 's' : ''} au retour du réseau.`);
      }
    } finally { envoi = false; }
  }
  window.addEventListener('online', () => envoyerFile());
  setInterval(() => { if (lireFile().length) envoyerFile(); }, 20000);

  // ---------- Chargements ----------
  async function chargerCommun() {
    await O.chargerBase();
    const [pr] = await Promise.all([
      sb.from('parametres').select('cle,valeur').in('cle', ['appreciation_longueur_max', 'elements_programme_longueur_max', 'mentions_bulletin', 'etablissement_nom', 'etablissement_adresse', 'bulletin_afficher_rang',
        'avis_seuil_avertissement', 'avis_compliments', 'avis_felicitations', 'avis_felicitations_min_matiere', 'avis_eloges', 'avis_eloges_min_matiere', 'bulletin_mise_en_page',
        'bulletin_afficher_parcours', 'bulletin_afficher_engagements', 'engagements_types', 'releve_appreciation_longueur_max', 'dictee_vocale_active'])]);
    if (!pr.error) B.params = pr.data || [];
    if (!B.mepSale) B.mep = normMEP(valParam('bulletin_mise_en_page', null));
    B.maxAppr = Number(valParam('appreciation_longueur_max', 400)); B.maxElem = Number(valParam('elements_programme_longueur_max', 600));
    const m = valParam('mentions_bulletin', null); B.mentions = Array.isArray(m) && m.length ? m : ['Éloges', 'Félicitations', 'Compliments', 'Encouragements', 'Avertissement travail', 'Avertissement comportement', 'Avertissement assiduité'];
    B.avis = { avertissement: Number(valParam('avis_seuil_avertissement', 10)), compliments: Number(valParam('avis_compliments', 14)), felicitations: Number(valParam('avis_felicitations', 16)),
      felicitationsMin: Number(valParam('avis_felicitations_min_matiere', 10)), eloges: Number(valParam('avis_eloges', 18)), elogesMin: Number(valParam('avis_eloges_min_matiere', 16)) };
    if (!B.classeId || !S.classes.some(c => c.id === B.classeId)) B.classeId = N.classeId || (S.classes[0] || {}).id || '';
    if (!B.ensId || !ensDeClasse().some(x => x.id === B.ensId)) B.ensId = (ensDeClasse().find(x => N.droits.ens.includes(x.id)) || ensDeClasse()[0] || {}).id || '';
    if (!B.periodeId || !per()) { const j = aujourdhui(); B.periodeId = (N.periodes.find(x => j >= x.debut && j <= x.fin) || N.periodes.filter(x => x.debut <= j).pop() || N.periodes[0] || {}).id || ''; }
    const st = await sb.from('bulletins_periode').select('statut').eq('classe_id', B.classeId).eq('periode_id', B.periodeId);
    B.statut = (!st.error && st.data && st.data[0]) ? st.data[0].statut : 'ouvert';
  }
  async function chargerAppreciations() {
    await envoyerFile(); await chargerCommun();
    if (B.sub === 'matiere') return chargerMatiere();
    if (B.sub === 'generale') return chargerDonnees();
    if (EXT.acharger[B.sub]) return EXT.acharger[B.sub]();
    const r = await sb.from('banque_phrases').select('*').order('categorie').order('texte'); B.phrases = r.data || [];
    try { const u = await sb.auth.getUser(); B.uid = (u && u.data && u.data.user && u.data.user.id) || null; } catch (e) { B.uid = null; }
  }
  async function chargerMatiere() {
    B.appr = {}; B.moy = {}; B.moyPrev = {}; B.nr = {}; B.nbNotes = {}; B.elements = '';
    if (!B.ensId || !B.periodeId) return;
    const pp = perPrec();
    const [a, ep, m, m0, ev, ph] = await Promise.all([
      sb.from('appreciations').select('eleve_id,texte').eq('enseignement_id', B.ensId).eq('periode_id', B.periodeId),
      sb.from('elements_programme').select('texte').eq('enseignement_id', B.ensId).eq('periode_id', B.periodeId),
      sb.rpc('moyennes_matieres', { p_classe: B.classeId, p_periode: B.periodeId }),
      pp ? sb.rpc('moyennes_matieres', { p_classe: B.classeId, p_periode: pp.id }) : Promise.resolve({ data: [] }),
      sb.from('evaluations').select('id').eq('enseignement_id', B.ensId).eq('periode_id', B.periodeId),
      sb.from('banque_phrases').select('*').order('categorie')]);
    if (a.error) throw new Error(estReseau(a.error) ? 'Pas de connexion : les appréciations ont besoin du réseau.' : a.error.message);
    (a.data || []).forEach(x => { B.appr[x.eleve_id] = x.texte; });
    lireFile().filter(x => x.ens === B.ensId && x.per === B.periodeId).forEach(x => { B.appr[x.eleve] = x.texte; });
    B.elements = (ep.data && ep.data[0] && ep.data[0].texte) || '';
    (m.data || []).filter(x => x.enseignement_id === B.ensId).forEach(x => { B.moy[x.eleve_id] = Number(x.moyenne); B.nbNotes[x.eleve_id] = x.nb_notes; });
    (m0.data || []).filter(x => x.enseignement_id === B.ensId).forEach(x => { B.moyPrev[x.eleve_id] = Number(x.moyenne); });
    B.phrases = ph.data || [];
    const ids = (ev.data || []).map(x => x.id);
    if (ids.length) { const n = await sb.from('notes').select('eleve_id,statut').in('evaluation_id', ids); (n.data || []).forEach(x => { if (x.statut === 'non_rendu') B.nr[x.eleve_id] = (B.nr[x.eleve_id] || 0) + 1; if (!(x.eleve_id in B.nbNotes)) B.nbNotes[x.eleve_id] = 0; }); }
  }
  async function chargerDonnees() {
    B.data = null; B.prev = null;
    if (!B.classeId || !B.periodeId) return;
    const pp = perPrec();
    const [d, d0] = await Promise.all([sb.rpc('donnees_bulletins', { p_classe: B.classeId, p_periode: B.periodeId }),
      pp ? sb.rpc('donnees_bulletins', { p_classe: B.classeId, p_periode: pp.id }) : Promise.resolve({ data: null })]);
    if (d.error) throw new Error(estReseau(d.error) ? 'Pas de connexion : les bulletins ont besoin du réseau.' : d.error.message);
    B.data = d.data; B.prev = d0.error ? null : d0.data;
  }
  async function chargerBulletins() {
    await chargerCommun();
    if (B.bsub === 'reglages') return;
    if (EXT.charger[B.bsub]) return EXT.charger[B.bsub]();
    if (B.bsub === 'cycle') {
      B.cycle = null; B.cycleErr = '';
      const r = await sb.rpc('donnees_bilan_cycle', { p_classe: B.classeId });
      if (r.error) { if (estReseau(r.error)) throw new Error('Pas de connexion : le bilan de fin de cycle a besoin du réseau.'); B.cycleErr = r.error.message; return; }
      B.cycle = r.data; if (!B.cycle.eleves.some(e => e.id === B.cycleEleve)) B.cycleEleve = (B.cycle.eleves[0] || {}).id || ''; return;
    }
    if (B.bsub === 'toutes') { const r = await sb.rpc('suivi_toutes_classes', { p_periode: B.periodeId }); if (r.error) throw new Error(r.error.message); B.toutes = r.data || []; return; }
    if (B.bsub === 'suivi') { const r = await sb.rpc('suivi_appreciations', { p_classe: B.classeId, p_periode: B.periodeId }); if (r.error) throw new Error(r.error.message); B.suivi = r.data; return; }
    await chargerDonnees();
    if (B.data && !B.data.eleves.some(e => e.id === B.apercu)) B.apercu = (B.data.eleves[0] || {}).id || '';
  }
  const recharger = async fn => { try { await fn(); } catch (e) { dire('err', String(e.message || e)); } refaire(); };

  // ---------- Sélecteurs ----------
  function selecteurs(avecMatiere, fn) {
    return `<div class="barre">
      <select id="a-classe">${S.classes.map(c => opt(c.id, c.nom, c.id === B.classeId)).join('')}</select>
      ${avecMatiere ? `<select id="a-ens">${ensDeClasse().map(x => opt(x.id, nomMatiere(x.matiere_id) + (N.droits.ens.includes(x.id) ? ' ★' : ''), x.id === B.ensId)).join('') || opt('', 'Aucune matière')}</select>` : ''}
      <select id="a-per">${N.periodes.map(p => opt(p.id, p.libelle + (p.verrouillee ? ' 🔒' : ''), p.id === B.periodeId)).join('')}</select>
      <span class="tag ${B.statut === 'ouvert' ? '' : 'ok'}">${LIB_STATUT[B.statut]}</span></div>
      ${fige() ? '<div class="msg info">Bulletin validé ou période verrouillée : les saisies sont figées. Seule la direction peut encore corriger.</div>' : ''}`;
  }
  function liensSelecteurs(fn) {
    $('#a-classe').onchange = e => { B.classeId = e.target.value; B.ensId = ''; recharger(fn); };
    const en = $('#a-ens'); if (en) en.onchange = e => { B.ensId = e.target.value; recharger(fn); };
    $('#a-per').onchange = e => { B.periodeId = e.target.value; recharger(fn); };
  }

  // ---------- Onglet Appréciations ----------
  function vueAppreciations() {
    if (!S.classes.length) return `<div class="carte"><h2>Appréciations</h2><p class="doux">Crée d’abord des classes et des élèves.</p></div>`;
    const nav = `<div class="sousnav">${[['matiere', 'Par matière'], ['generale', 'Appréciation générale']].concat(EXT.asub, [['phrases', 'Banque de phrases']]).map(([k, l]) => `<button data-asub="${k}" class="${B.sub === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    let corps;
    if (B.sub === 'phrases') corps = vuePhrases();
    else if (B.sub === 'generale') corps = selecteurs(false) + vueGenerale();
    else if (EXT.avues[B.sub]) corps = selecteurs(true) + EXT.avues[B.sub]();
    else corps = selecteurs(true) + vueMatiere();
    return `${msg()}<div class="carte"><h2>Appréciations</h2>${nav}${corps}</div>`;
  }
  const compteur = (n, max) => `<span class="${n > max ? 'trop' : ''}">${n}/${max}</span>`;
  function chipsPhrases(id) {
    if (B.ouvertPhrases !== id) return '';
    const cats = [...new Set(B.phrases.map(p => p.categorie))];
    return `<div class="ap-phr">${cats.map(c => `<strong style="width:100%;font-size:12px">${esc(c)}</strong>${B.phrases.filter(p => p.categorie === c).map(p => `<button data-phr="${p.id}" data-pour="${id}">${esc(p.texte)}</button>`).join('')}`).join('')}</div>`;
  }
  function blocHisto(id) {
    if (B.histoId !== id) return '';
    const h = B.histo; const dt = t => new Date(t).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    return `<div class="carte" style="background:#fff;margin-top:6px"><strong class="petit">Historique de cette appréciation</strong>${!h.length ? '<p class="petit">Aucune modification enregistrée.</p>' : h.map(x => `<div class="petit" style="margin-top:6px"><strong>${dt(x.horodatage)}</strong> · ${esc(x.auteur)} · ${x.operation === 'INSERT' ? 'saisie' : x.operation === 'DELETE' ? 'effacée' : 'modifiée'}
      ${x.avant ? `<div style="color:#8a8a8a;text-decoration:line-through">${esc(x.avant)}</div>` : ''}${x.apres ? `<div>${esc(x.apres)}</div>` : ''}</div>`).join('')}</div>`;
  }
  // Correcteur hors ligne (règles maison + dictionnaire français, dans l'appareil)
  const verifHtml = id => { const l = B.verif[id]; return l && l.length ? `À vérifier : ${l.map(r => `<strong>${esc(r.mot)}</strong>${r.suggestions.length ? ' (' + r.suggestions.map(esc).join(', ') + ' ?)' : ''}`).join(' · ')}` : ''; };
  const nomsAIgnorer = () => [...S.eleves, ...((B.data && B.data.eleves) || [])].flatMap(e => [e.prenom, e.nom]).filter(Boolean).flatMap(n => String(n).split(/[\s-]+/));
  async function corrigerChamp(ta, id) {
    const avant = ta.value; if (!avant.trim()) { B.verif[id] = []; return { nb: 0, att: 0 }; }
    let texte = window.LCRegles ? window.LCRegles.corriger(avant) : avant, restants = [], horsDico = false;
    try { const r = await window.LCCorrecteur.corriger(texte, nomsAIgnorer()); texte = r.texte; restants = r.restants; } catch (e) { horsDico = true; }
    const a = avant.match(/\S+/g) || [], z = texte.match(/\S+/g) || [], nb = a.length === z.length ? a.filter((w, k) => w !== z[k]).length : Math.max(1, Math.abs(a.length - z.length));
    B.verif[id] = restants; const v = document.querySelector(`[data-verif="${id}"]`); if (v) v.innerHTML = verifHtml(id);
    if (texte !== avant) { ta.value = texte; ta.dispatchEvent(new Event('input')); ta.dispatchEvent(new Event('change')); }
    return { nb: texte === avant ? 0 : nb, att: restants.length, horsDico };
  }
  async function corrigerPlusieurs(tas, etat) {
    if (!tas.length) return; if (etat) etat.textContent = 'Correction en cours… (le dictionnaire se charge la première fois)';
    let nb = 0, att = 0, hd = false;
    for (const ta of tas) { const r = await corrigerChamp(ta, ta.dataset.appr || ta.dataset.gen); nb += r.nb; att += r.att; hd = hd || r.horsDico; }
    if (etat) etat.textContent = (hd ? 'Dictionnaire indisponible : règles de base seulement. ' : '') + (nb ? `${nb} correction${nb > 1 ? 's' : ''} faite${nb > 1 ? 's' : ''}` : 'Rien à corriger') + (att ? `, ${att} mot${att > 1 ? 's' : ''} à vérifier.` : '.');
  }
  function barreTon() {
    return `<div class="ap-ton" role="group" aria-label="Ton des propositions"><span class="petit">Ton des propositions :</span>
      ${TX().TONS.map(([k, l]) => `<button type="button" class="ap-chip ${B.ton === k ? 'on' : ''}" data-ton="${k}" aria-pressed="${B.ton === k}">${l}</button>`).join('')}
      <label class="petit"><input type="checkbox" id="a-prenom" ${B.prenom ? 'checked' : ''}> Utiliser le prénom</label></div>`;
  }
  function blocTrois(id) {
    if (!B.trois || B.trois.id !== id) return '';
    return `<div class="ap-trois">${B.trois.options.map((o, i) => `<div class="ap-opt"><strong class="petit">${esc(o.libelle)}</strong><p>${esc(o.texte) || '<em>Rien à proposer (pas assez de notes).</em>'}</p>${o.texte ? `<button class="lien" data-choix="${i}" data-pour3="${id}">Utiliser cette version</button>` : ''}</div>`).join('')}<button class="lien" data-fermer3="1">Fermer</button></div>`;
  }
  function vueMatiere() {
    if (!B.ensId) return '<p class="doux">Aucune matière pour cette classe.</p>';
    const ro = !monEns() || fige(), els = elevesClasse();
    const faits = els.filter(e => (B.appr[e.id] || '').trim()).length;
    const lignes = els.map(e => {
      const m = B.moy[e.id], m0 = B.moyPrev[e.id], t = B.appr[e.id] || '';
      const evo = m != null && m0 != null ? (m - m0 >= 1 ? `<span class="evo-h" title="Période précédente : ${fmt(m0)}">↗</span>` : m0 - m >= 1 ? `<span class="evo-b" title="Période précédente : ${fmt(m0)}">↘</span>` : '') : '';
      return `<div class="ap-l" data-e="${e.id}"><span class="ap-n">${esc(nomEl(e))}<span class="ap-info">${B.nbNotes[e.id] ? B.nbNotes[e.id] + ' note' + (B.nbNotes[e.id] > 1 ? 's' : '') : 'aucune note'}${B.nr[e.id] ? ' · ' + B.nr[e.id] + ' non rendu' + (B.nr[e.id] > 1 ? 's' : '') : ''}</span></span>
        <span>${m != null ? O.pastille(m) : '<span class="note vide">—</span>'} ${evo}</span>
        <div class="ap-txt"><textarea data-appr="${e.id}" data-dictee ${ro ? 'disabled' : ''} maxlength="${B.maxAppr + 50}" placeholder="Acquisitions, progrès, difficultés…">${esc(t)}</textarea>
          <div class="ap-pied">${compteur(t.length, B.maxAppr)}${ro ? '' : ` <button class="lien" data-prop="${e.id}">💡 Proposer</button> <button class="lien" data-trois="${e.id}">🎚 Les 3 tons</button> <button class="lien" data-corr="${e.id}">✓ Corriger</button> <button class="lien" data-ouvphr="${e.id}">📋 Phrases</button>`} <button class="lien" data-histo="${e.id}">🕘 Historique</button><span class="etat"></span></div>${ro ? '' : `<div class="ap-verif" data-verif="${e.id}">${verifHtml(e.id)}</div>` + blocTrois(e.id) + chipsPhrases(e.id)}${blocHisto(e.id)}</div></div>`;
    }).join('');
    return `<div class="carte" style="background:#faf7ef"><h3>Principaux éléments du programme travaillés</h3>
        <textarea id="a-elem" ${ro ? 'disabled' : ''} rows="2" style="width:100%" placeholder="Ex. : course de durée, badminton, sauvetage aquatique… (identique pour toute la classe)">${esc(B.elements)}</textarea>
        <div class="ap-pied">${compteur(B.elements.length, B.maxElem)}<span class="etat" id="a-elem-etat"></span></div></div>
      ${ro ? '' : barreTon()}
      <div class="barre"><span class="petit"><strong>${faits}/${els.length}</strong> appréciations saisies${ro && !monEns() ? ' · lecture seule (matière d’un collègue)' : ''}</span>
        ${ro ? '' : '<button class="b sec" id="a-prop-tous">💡 Proposer pour les cases vides</button> <button class="b sec" id="a-corr-tous">✓ Corriger toutes</button>'}</div>
      <p class="petit" id="a-corr-etat" role="status"></p>
      <p class="petit">Enregistrement automatique. « Proposer » rédige un brouillon à partir des notes de la période (moyenne, évolution, travaux non rendus) dans le ton choisi, avec une piste de progrès après chaque point négatif ; « Les 3 tons » montre les trois versions : à relire et personnaliser. Aucune donnée n’est envoyée hors de l’appli.</p>
      <div id="a-lignes">${lignes}</div>`;
  }
  function vueGenerale() {
    if (!estPP()) return '<p class="doux">L’appréciation générale est rédigée par le professeur principal de la classe ou la direction.</p>';
    if (!B.data) return '<p class="doux">Chargement…</p>';
    const ro = fige(), D = B.data;
    const lignes = D.eleves.map(el => {
      const prop = mentionProposee(el), det = D.enseignements.map(en => { const r = el.resultats[en.id] || {}; return `<li><strong>${esc(en.matiere)}</strong> ${r.moyenne != null ? O.pastille(Number(r.moyenne)) : '—'} ${esc(r.appreciation || '')}</li>`; }).join('');
      const a = el.absences || {};
      return `<div class="carte" data-g="${el.id}" style="background:#faf7ef"><div class="barre"><strong>${esc(el.nom + ' ' + el.prenom)}</strong>
          <span>Moyenne ${el.moyenne != null ? O.pastille(Number(el.moyenne)) : '—'}${el.rang ? ` · rang ${el.rang}` : ''}</span>
          <span class="petit">${a.demi_journees || 0} demi-journée${a.demi_journees > 1 ? 's' : ''} d’absence (${a.non_justifiees || 0} non justifiée${a.non_justifiees > 1 ? 's' : ''}) · ${a.retards || 0} retard${a.retards > 1 ? 's' : ''}</span></div>
        <details><summary class="petit">Voir les appréciations des matières</summary><ul class="petit" style="margin:6px 0">${det}</ul></details>
        <textarea data-gen="${el.id}" data-dictee ${ro ? 'disabled' : ''} rows="3" style="width:100%" placeholder="Appréciation générale du conseil de classe">${esc(el.generale || '')}</textarea>
        <div class="ap-pied">${compteur((el.generale || '').length, B.maxAppr)}
          <label>Mention <select data-mention="${el.id}" ${ro ? 'disabled' : ''}>${opt('', 'Aucune', !el.mention)}${B.mentions.map(m => opt(m, m, el.mention === m)).join('')}</select></label>
          ${prop && prop !== el.mention ? `<span>Proposée : <strong>${esc(prop)}</strong>${ro ? '' : ` <button class="lien" data-appmention="${el.id}" data-m="${esc(prop)}">appliquer</button>`}</span>` : ''}
          ${ro ? '' : `<button class="lien" data-propg="${el.id}">💡 Proposer</button> <button class="lien" data-troisg="${el.id}">🎚 Les 3 tons</button> <button class="lien" data-corr="${el.id}">✓ Corriger</button>`}<span class="etat"></span></div>${ro ? '' : `<div class="ap-verif" data-verif="${el.id}">${verifHtml(el.id)}</div>` + blocTrois(el.id)}</div>`;
    }).join('');
    return `${ro ? '' : barreTon() + '<div class="barre"><button class="b sec" id="a-corr-tous">✓ Corriger toutes</button><span class="petit" id="a-corr-etat" role="status"></span></div>'}<p class="petit">La mention proposée découle des seuils réglés (Bulletins › Réglages). La décision finale revient au conseil de classe.</p>${lignes || '<p class="doux">Aucun élève.</p>'}`;
  }
  function vuePhrases() {
    const cats = [...new Set(B.phrases.map(p => p.categorie))].sort((a, b) => a.localeCompare(b, 'fr'));
    const peutCorriger = p => estAdm() || !p.created_by || p.created_by === B.uid;
    const peutRetirer = p => estAdm() || (!!p.created_by && p.created_by === B.uid);
    const ligne = p => B.modifPhr === p.id
      ? `<div class="barre"><input data-phr-cat value="${esc(p.categorie)}" style="width:150px" list="ph-cats"><input data-phr-txt value="${esc(p.texte)}" style="flex:1;min-width:220px"><button class="b" data-okphr="${p.id}">Enregistrer</button><button class="b sec" data-annphr>Annuler</button></div>`
      : `<div class="barre" style="justify-content:space-between"><span>${esc(p.texte)}${p.partage ? '' : ' <span class="tag">Privée</span>'}</span><span>
        ${peutCorriger(p) ? `<button class="b sec" data-corphr="${p.id}">✏️ Corriger</button>` : ''}
        ${peutRetirer(p) ? `<button class="b danger" data-delphr="${p.id}">${B.confirmer === p.id ? 'Confirmer' : 'Retirer'}</button>` : ''}</span></div>`;
    const liste = cats.map(c => `<h3>${esc(c)}</h3>${B.phrases.filter(p => p.categorie === c).map(ligne).join('')}`).join('');
    return `<p class="petit">Phrases réutilisables dans toutes les appréciations (bouton 📋). Ajoute les tiennes ; coche « privée » pour les garder pour toi. Tu peux corriger tes phrases et les phrases de départ.</p>
      <div class="barre"><input id="ph-cat" placeholder="Catégorie (ex. Progrès)" style="width:170px" list="ph-cats"><datalist id="ph-cats">${cats.map(c => `<option value="${esc(c)}">`).join('')}</datalist>
        <input id="ph-txt" placeholder="Phrase" style="flex:1;min-width:220px"><label class="petit"><input type="checkbox" id="ph-priv"> privée</label><button class="b" id="ph-ajout">Ajouter</button></div>${liste}`;
  }

  async function enregistrerAppr(eleve, texte, etat) {
    if (etat) { etat.className = 'etat'; etat.textContent = '…'; }
    if (texte.length > B.maxAppr) { if (etat) { etat.className = 'etat err'; etat.textContent = `Trop long (${B.maxAppr} caractères maximum)`; } return; }
    const r = await sb.rpc('saisir_appreciations', { p_ens: B.ensId, p_periode: B.periodeId, p_lignes: [{ eleve_id: eleve, texte }] });
    if (r.error && estReseau(r.error)) {
      const f = lireFile().filter(x => !(x.ens === B.ensId && x.per === B.periodeId && x.eleve === eleve)); f.push({ ens: B.ensId, per: B.periodeId, eleve, texte }); ecrireFile(f);
      B.appr[eleve] = texte; if (etat) { etat.className = 'etat att'; etat.textContent = '⏳ gardée sur l’appareil'; } return;
    }
    if (r.error) { if (etat) { etat.className = 'etat err'; etat.textContent = r.error.message; } return; }
    B.appr[eleve] = texte; if (etat) { etat.className = 'etat ok'; etat.textContent = '✓'; setTimeout(() => { if (etat.textContent === '✓') etat.textContent = ''; }, 1800); }
  }
  async function enregistrerGen(eleve, etat) {
    const t = $(`[data-gen="${eleve}"]`).value, m = $(`[data-mention="${eleve}"]`).value;
    if (etat) { etat.className = 'etat'; etat.textContent = '…'; }
    if (t.length > B.maxAppr) { if (etat) { etat.className = 'etat err'; etat.textContent = `Trop long (${B.maxAppr} caractères maximum)`; } return; }
    const r = await sb.rpc('saisir_appreciation_generale', { p_eleve: eleve, p_periode: B.periodeId, p_texte: t, p_mention: m || null });
    if (r.error) { if (etat) { etat.className = 'etat err'; etat.textContent = estReseau(r.error) ? 'Pas de connexion : non enregistrée.' : r.error.message; } return; }
    const el = B.data.eleves.find(x => x.id === eleve); if (el) { el.generale = t.trim() || null; el.mention = m || null; }
    if (etat) { etat.className = 'etat ok'; etat.textContent = '✓'; setTimeout(() => { if (etat.textContent === '✓') etat.textContent = ''; }, 1800); }
  }
  function liensAppreciations() {
    document.querySelectorAll('[data-asub]').forEach(b => b.onclick = () => { B.sub = b.dataset.asub; S.message = null; recharger(chargerAppreciations); });
    if (B.sub !== 'phrases') liensSelecteurs(chargerAppreciations);
    if (EXT.aliens[B.sub]) EXT.aliens[B.sub]();
    if (B.sub === 'matiere') {
      const el = $('#a-elem'); if (el) el.onchange = async () => {
        const et = $('#a-elem-etat'); if (el.value.length > B.maxElem) { et.className = 'etat err'; et.textContent = 'Trop long'; return; }
        const r = await sb.rpc('saisir_elements_programme', { p_ens: B.ensId, p_periode: B.periodeId, p_texte: el.value });
        et.className = r.error ? 'etat err' : 'etat ok'; et.textContent = r.error ? (estReseau(r.error) ? 'Pas de connexion : non enregistré.' : r.error.message) : '✓'; if (!r.error) B.elements = el.value.trim();
      };
      document.querySelectorAll('[data-appr]').forEach(ta => {
        const pied = ta.parentElement.querySelector('.ap-pied'), etat = pied.querySelector('.etat'); let minuteur;
        ta.oninput = () => { pied.firstElementChild.outerHTML = compteur(ta.value.length, B.maxAppr); clearTimeout(minuteur); minuteur = setTimeout(() => { if (ta.value !== (B.appr[ta.dataset.appr] || '')) enregistrerAppr(ta.dataset.appr, ta.value, etat); }, 1500); };
        ta.onchange = () => { clearTimeout(minuteur); if (ta.value !== (B.appr[ta.dataset.appr] || '')) enregistrerAppr(ta.dataset.appr, ta.value, etat); };
      });
      document.querySelectorAll('[data-prop]').forEach(b => b.onclick = () => {
        const e = S.eleves.find(x => x.id === b.dataset.prop), ta = $(`[data-appr="${e.id}"]`), p = proposerMatiere(e);
        if (!p) return; ta.value = ta.value.trim() ? ta.value.trim() + ' ' + p : p; ta.dispatchEvent(new Event('input')); ta.dispatchEvent(new Event('change'));
      });
      const tous = $('#a-prop-tous'); if (tous) tous.onclick = async () => {
        const vides = elevesClasse().filter(e => !(B.appr[e.id] || '').trim()).map(e => ({ e, t: proposerMatiere(e) })).filter(x => x.t);
        if (!vides.length) { dire('info', 'Aucune case vide à proposer.'); return refaire(); }
        const r = await sb.rpc('saisir_appreciations', { p_ens: B.ensId, p_periode: B.periodeId, p_lignes: vides.map(x => ({ eleve_id: x.e.id, texte: x.t })) });
        if (r.error) dire('err', estReseau(r.error) ? 'Pas de connexion : rien n’a été enregistré.' : r.error.message);
        else { vides.forEach(x => { B.appr[x.e.id] = x.t; }); dire('ok', `${vides.length} brouillon${vides.length > 1 ? 's' : ''} d’appréciation proposé${vides.length > 1 ? 's' : ''} : relis-les et personnalise-les.`); }
        refaire();
      };
      document.querySelectorAll('[data-histo]').forEach(b => b.onclick = async () => {
        if (B.histoId === b.dataset.histo) { B.histoId = ''; return refaire(); }
        const r = await sb.rpc('historique_appreciations', { p_eleve: b.dataset.histo, p_ens: B.ensId, p_periode: B.periodeId });
        if (r.error) { dire('err', estReseau(r.error) ? 'Pas de connexion : l’historique a besoin du réseau.' : r.error.message); return refaire(); }
        B.histo = r.data || []; B.histoId = b.dataset.histo; refaire();
      });
      document.querySelectorAll('[data-ouvphr]').forEach(b => b.onclick = () => { B.ouvertPhrases = B.ouvertPhrases === b.dataset.ouvphr ? null : b.dataset.ouvphr; refaire(); });
      document.querySelectorAll('[data-phr]').forEach(b => b.onclick = () => {
        const p = B.phrases.find(x => x.id === b.dataset.phr), ta = $(`[data-appr="${b.dataset.pour}"]`);
        ta.value = (ta.value.trim() ? ta.value.trim() + ' ' : '') + p.texte; ta.dispatchEvent(new Event('input')); ta.dispatchEvent(new Event('change'));
      });
    }
    // Ton, prénom et les 3 versions (appréciations par matière et générale)
    document.querySelectorAll('[data-ton]').forEach(b => b.onclick = () => { B.ton = b.dataset.ton; try { localStorage.setItem('lc_ton', B.ton); } catch (e) { /* rien */ } B.trois = null; refaire(); });
    const pre = $('#a-prenom'); if (pre) pre.onchange = () => { B.prenom = pre.checked; try { localStorage.setItem('lc_prenom', B.prenom ? '1' : '0'); } catch (e) { /* rien */ } B.trois = null; };
    document.querySelectorAll('[data-trois]').forEach(b => b.onclick = () => {
      const e = S.eleves.find(x => x.id === b.dataset.trois); B.trois = B.trois && B.trois.id === e.id ? null : { id: e.id, type: 'matiere', options: TX().trois((c, t) => proposerMatiere(e, t), null).map(o => o) }; refaire(); });
    document.querySelectorAll('[data-troisg]').forEach(b => b.onclick = () => {
      const el = B.data.eleves.find(x => x.id === b.dataset.troisg); B.trois = B.trois && B.trois.id === el.id ? null : { id: el.id, type: 'generale', options: TX().trois((c, t) => proposerGenerale(el, t), null) }; refaire(); });
    document.querySelectorAll('[data-choix]').forEach(b => b.onclick = () => {
      const o = B.trois.options[Number(b.dataset.choix)], id = b.dataset.pour3, ta = $(`[data-appr="${id}"]`) || $(`[data-gen="${id}"]`); if (!ta || !o) return;
      ta.value = ta.value.trim() ? ta.value.trim() + ' ' + o.texte : o.texte; B.trois = null; const bloc = b.closest('.ap-trois'); if (bloc) bloc.remove(); ta.dispatchEvent(new Event('input')); ta.dispatchEvent(new Event('change')); });
    document.querySelectorAll('[data-fermer3]').forEach(b => b.onclick = () => { B.trois = null; refaire(); });
    document.querySelectorAll('[data-corr]').forEach(b => b.onclick = async () => {
      const id = b.dataset.corr, ta = $(`[data-appr="${id}"]`) || $(`[data-gen="${id}"]`); if (!ta) return;
      await corrigerPlusieurs([ta], $('#a-corr-etat')); });
    const ct = $('#a-corr-tous'); if (ct) ct.onclick = () => corrigerPlusieurs([...document.querySelectorAll('textarea[data-appr]:not([disabled]), textarea[data-gen]:not([disabled])')].filter(t => t.value.trim()), $('#a-corr-etat'));
    if (B.sub === 'generale') {
      document.querySelectorAll('[data-gen]').forEach(ta => {
        const etat = ta.nextElementSibling.querySelector('.etat'); let minuteur;
        ta.oninput = () => { ta.nextElementSibling.firstElementChild.outerHTML = compteur(ta.value.length, B.maxAppr); clearTimeout(minuteur); minuteur = setTimeout(() => enregistrerGen(ta.dataset.gen, etat), 1500); };
        ta.onchange = () => { clearTimeout(minuteur); enregistrerGen(ta.dataset.gen, etat); };
      });
      document.querySelectorAll('[data-mention]').forEach(s => s.onchange = () => enregistrerGen(s.dataset.mention, s.closest('.ap-pied').querySelector('.etat')));
      document.querySelectorAll('[data-appmention]').forEach(b => b.onclick = async () => { $(`[data-mention="${b.dataset.appmention}"]`).value = b.dataset.m; await enregistrerGen(b.dataset.appmention, null); refaire(); });
      document.querySelectorAll('[data-propg]').forEach(b => b.onclick = () => {
        const el = B.data.eleves.find(x => x.id === b.dataset.propg), ta = $(`[data-gen="${el.id}"]`), p = proposerGenerale(el);
        ta.value = ta.value.trim() ? ta.value.trim() + ' ' + p : p; ta.dispatchEvent(new Event('input')); ta.dispatchEvent(new Event('change'));
      });
    }
    if (B.sub === 'phrases') {
      $('#ph-ajout').onclick = async () => {
        const texte = $('#ph-txt').value.trim(), categorie = $('#ph-cat').value.trim() || 'Divers'; if (!texte) { dire('err', 'Écris la phrase.'); return refaire(); }
        const r = await sb.from('banque_phrases').insert({ categorie, texte, partage: !$('#ph-priv').checked });
        if (r.error) dire('err', r.error.message); else dire('ok', 'Phrase ajoutée.'); recharger(chargerAppreciations);
      };
      document.querySelectorAll('[data-corphr]').forEach(b => b.onclick = () => { B.modifPhr = b.dataset.corphr; refaire(); });
      document.querySelectorAll('[data-annphr]').forEach(b => b.onclick = () => { B.modifPhr = null; refaire(); });
      document.querySelectorAll('[data-okphr]').forEach(b => b.onclick = async () => {
        const ligne = b.parentElement, texte = ligne.querySelector('[data-phr-txt]').value.trim(), categorie = ligne.querySelector('[data-phr-cat]').value.trim() || 'Divers';
        if (!texte) { dire('err', 'La phrase ne peut pas être vide.'); return refaire(); }
        const r = await sb.from('banque_phrases').update({ categorie, texte }).eq('id', b.dataset.okphr).select('id');
        B.modifPhr = null;
        if (r.error) dire('err', r.error.message); else if (!(r.data || []).length) dire('err', 'Tu ne peux corriger que tes phrases et les phrases de départ.'); else dire('ok', 'Phrase corrigée.');
        recharger(chargerAppreciations);
      });
      document.querySelectorAll('[data-delphr]').forEach(b => b.onclick = async () => {
        if (B.confirmer !== b.dataset.delphr) { B.confirmer = b.dataset.delphr; return refaire(); }
        B.confirmer = null; const r = await sb.from('banque_phrases').delete().eq('id', b.dataset.delphr).select('id');
        if (r.error) dire('err', r.error.message); else if (!(r.data || []).length) dire('err', 'Tu ne peux retirer que tes propres phrases.'); else dire('ok', 'Phrase retirée.'); recharger(chargerAppreciations);
      });
    }
  }

  // ---------- Bulletin (rendu imprimable) ----------
  // ---------- Mise en page du bulletin (réglable par la direction) ----------
  const BLOCS = [['tete', 'En-tête du collège et période'], ['eleve', 'Identité de l’élève et classe'], ['tableau', 'Tableau des matières'], ['socle', 'Composantes du socle'],
    ['vie', 'Vie scolaire (absences, retards)'], ['parcours', 'Parcours éducatifs'], ['engagements', 'Engagements de l’élève'], ['generale', 'Appréciation générale et mention'], ['signatures', 'Cases de signatures'], ['pied', 'Pied de page']];
  const COLS = [['elements', 'Éléments du programme travaillés'], ['moyenne', 'Moyenne de l’élève'], ['classe', 'Moyenne de la classe (min – max)'], ['appreciation', 'Appréciation du professeur']];
  // Ordre enregistré respecté ; un bloc ajouté depuis (ex. parcours) prend sa place par défaut, pas la fin de la page.
  const ordonner = (voulu, tous) => { const ids = tous.map(x => x[0]); const res = (Array.isArray(voulu) ? voulu : []).filter((x, i, l) => ids.includes(x) && l.indexOf(x) === i);
    ids.forEach((id, i) => { if (res.includes(id)) return; const prec = ids.slice(0, i).reverse().find(x => res.includes(x)); res.splice(prec ? res.indexOf(prec) + 1 : 0, 0, id); }); return res; };
  function normMEP(v) {
    v = v && typeof v === 'object' ? v : {};
    const garde = (l, tous) => (Array.isArray(l) ? l : []).filter(x => tous.some(t => t[0] === x));
    return { blocs: ordonner(v.blocs, BLOCS), masques: garde(v.masques, BLOCS), colonnes: ordonner(v.colonnes, COLS), colMasques: garde(v.colMasques, COLS), taille: v.taille === 'compact' ? 'compact' : 'normal' };
  }
  const mep = () => B.mep || (B.mep = normMEP(null));
  const PARCOURS = [['avenir', 'Parcours avenir'], ['citoyen', 'Parcours citoyen'], ['sante', 'Parcours éducatif de santé'], ['eac', 'Parcours d’éducation artistique et culturelle']];
  function htmlBulletin(D, el) {
    const M = mep(), cols = M.colonnes.filter(c => !M.colMasques.includes(c));
    const cellule = { elements: en => `<td class="bu-elem">${esc(en.elements || '')}</td>`, moyenne: (en, r) => `<td class="c">${r.moyenne != null ? O.pastille(Number(r.moyenne)) : '—'}</td>`,
      classe: en => `<td class="c">${en.moyenne_classe != null ? fmt(en.moyenne_classe) : '—'}<div class="bu-prof">${en.min != null ? fmt(en.min) + ' – ' + fmt(en.max) : ''}</div></td>`, appreciation: (en, r) => `<td>${esc(r.appreciation || '')}</td>` };
    const entete = { elements: ['Principaux éléments du programme travaillés', 'width:22%'], moyenne: ['Moyenne élève', 'width:8%'], classe: ['Classe (min – max)', 'width:10%'], appreciation: ['Acquisitions, progrès et difficultés éventuelles', ''] };
    const pied = { elements: () => '<td></td>', moyenne: () => `<td class="c">${el.moyenne != null ? O.pastille(Number(el.moyenne)) : '—'}</td>`, classe: () => `<td class="c">${D.moyenne_classe != null ? fmt(D.moyenne_classe) : '—'}</td>`,
      appreciation: () => `<td>${D.afficher_rang && el.rang ? `Rang : ${el.rang} / ${D.eleves.length}` : ''}</td>` };
    const lignes = D.enseignements.map(en => { const r = el.resultats[en.id] || {};
      const sous = (en.sous_matieres || []).map(sm => { const v = (r.sous || {})[sm.id];
        return `<tr class="bu-sm"><td style="padding-left:14px" class="bu-prof">↳ ${esc(sm.libelle)}${Number(sm.coefficient) !== 1 ? ` (coef. ${fmt(sm.coefficient)})` : ''}</td>${cols.map(c => c === 'moyenne' ? `<td class="c">${v != null ? O.pastille(Number(v)) : '—'}</td>` : '<td></td>').join('')}</tr>`; }).join('');
      return `<tr><td><div class="bu-mat">${esc(en.matiere)}</div>${en.professeur ? `<div class="bu-prof">${esc(en.professeur)}</div>` : ''}${Number(en.coefficient) !== 1 ? `<div class="bu-prof">coef. ${fmt(en.coefficient)}</div>` : ''}</td>${cols.map(c => cellule[c](en, r)).join('')}</tr>${sous}`; }).join('');
    const a = el.absences || {}, comp = (el.competences || []).filter(c => c.niveau);
    const BL = {
      tete: () => `<div class="bu-tete"><div><h2>${esc(D.etablissement.nom || 'Établissement')}</h2><div class="bu-prof">${esc(D.etablissement.adresse || '')}</div></div>
        <div style="text-align:right"><strong>Bilan périodique · ${esc(D.periode.libelle)}</strong><div>Année ${esc(D.periode.annee || '')}</div><div class="bu-prof">du ${jourFr(D.periode.debut)} au ${jourFr(D.periode.fin)}</div></div></div>`,
      eleve: () => `<div class="barre" style="justify-content:space-between;margin:0 0 8px"><span><strong style="font-size:15px">${esc(el.nom.toUpperCase() + ' ' + el.prenom)}</strong>${el.date_naissance ? ` · né(e) le ${jourFr(el.date_naissance)}` : ''}</span>
        <span>Classe : <strong>${esc(D.classe.nom)}</strong>${D.classe.prof_principal ? ` · Professeur principal : ${esc(D.classe.prof_principal)}` : ''}</span></div>`,
      tableau: () => `<div class="bu-defile"><table style="min-width:${300 + 110 * cols.length}px"><thead><tr><th style="width:17%">Enseignement</th>${cols.map(c => `<th style="${entete[c][1]}">${entete[c][0]}</th>`).join('')}</tr></thead>
        <tbody>${lignes}</tbody><tfoot><tr><td><strong>Moyenne générale</strong></td>${cols.map(c => pied[c]()).join('')}</tr></tfoot></table></div>`,
      socle: () => comp.length ? `<div class="bu-bloc"><h3>Composantes du socle commun évaluées sur la période</h3><div class="petit">${comp.map(c => `<span style="margin-right:12px"><strong>${esc(c.code)}</strong> ${esc(N.niveaux[c.niveau - 1] || c.niveau)}</span>`).join('')}</div></div>` : '',
      vie: () => `<div class="bu-bloc"><h3>Vie scolaire</h3>Demi-journées d’absence : <strong>${a.demi_journees || 0}</strong> (dont ${a.non_justifiees || 0} non justifiée${a.non_justifiees > 1 ? 's' : ''}) · Retards : <strong>${a.retards || 0}</strong></div>`,
      parcours: () => D.afficher_parcours === false || !(el.parcours || []).length ? '' : `<div class="bu-bloc"><h3>Parcours éducatifs</h3>${PARCOURS.map(([k, l]) => { const x = el.parcours.filter(p => p.parcours === k);
        return x.length ? `<div><strong>${l}</strong> : ${x.map(p => esc(p.intitule) + (p.detail ? ` <span class="bu-prof">(${esc(p.detail)})</span>` : '')).join(' · ')}</div>` : ''; }).join('')}</div>`,
      engagements: () => D.afficher_engagements === false || !(el.engagements || []).length ? '' : `<div class="bu-bloc"><h3>Engagements de l’élève</h3>${el.engagements.map(g => esc(g.type) + (g.detail ? ` <span class="bu-prof">(${esc(g.detail)})</span>` : '')).join(' · ')}</div>`,
      generale: () => `<div class="bu-bloc"><h3>Appréciation générale${el.mention ? ` · <span class="mention">${esc(el.mention)}</span>` : ''}</h3>${esc(el.generale || '')}</div>`,
      signatures: () => `<div class="bu-sign"><div>Le professeur principal</div><div>La direction</div><div>Signature des responsables légaux</div></div>`,
      pied: () => `<div class="bu-pied"><span>Bilan établi d’après le contenu du bilan périodique du livret scolaire (arrêté du 31 décembre 2015).</span><span>Édité le ${new Date().toLocaleDateString('fr-FR')}${D.statut === 'ouvert' ? ' · PROVISOIRE' : ''}</span></div>` };
    return `<article class="bulletin${M.taille === 'compact' ? ' bu-compact' : ''}">${M.blocs.filter(b => !M.masques.includes(b)).map(b => BL[b]()).join('')}</article>`;
  }
  const htmlEleve = (D, el) => B.retouches[el.id] || htmlBulletin(D, el);
  function panneauMEP() {
    const M = mep(), liste = (cle, tous, ordre, masq, att) => ordre.map((id, i) => `<div class="barre" style="gap:6px"><label style="flex:1"><input type="checkbox" data-mep-vis="${att}:${id}" ${masq.includes(id) ? '' : 'checked'}> ${esc(tous.find(t => t[0] === id)[1])}</label>
      <button class="b sec" data-mep-haut="${att}:${id}" ${i === 0 ? 'disabled' : ''} title="Monter">↑</button><button class="b sec" data-mep-bas="${att}:${id}" ${i === ordre.length - 1 ? 'disabled' : ''} title="Descendre">↓</button></div>`).join('');
    const defaut = JSON.stringify(normMEP(valParam('bulletin_mise_en_page', null))) === JSON.stringify(M);
    return `<div class="carte" id="b-mep" style="background:#faf7ef"><h3>Mise en page du bulletin</h3>
      <p class="petit">Décoche pour masquer, monte ou descends pour changer la place. L’aperçu et l’impression suivent tout de suite. « Enregistrer » fixe cette mise en page pour tous les bulletins.</p>
      <div class="grille2"><div><strong>Blocs de la page</strong>${liste('blocs', BLOCS, M.blocs, M.masques, 'b')}</div>
        <div><strong>Colonnes du tableau des matières</strong>${liste('colonnes', COLS, M.colonnes, M.colMasques, 'c')}
          <div class="barre" style="margin-top:8px"><label class="petit">Taille du texte <select id="mep-taille"><option value="normal" ${M.taille === 'normal' ? 'selected' : ''}>Normale</option><option value="compact" ${M.taille === 'compact' ? 'selected' : ''}>Compacte (pour tenir sur une page)</option></select></label></div></div></div>
      <div class="barre"><label class="petit"><input type="checkbox" id="mep-retouche" ${B.retouche ? 'checked' : ''}> Retoucher le texte directement sur l’aperçu (valable pour l’impression, par élève)</label>
        <button class="b sec" id="mep-annuler-retouches" ${Object.keys(B.retouches).length ? '' : 'hidden'}>Annuler les retouches (${Object.keys(B.retouches).length})</button></div>
      <div class="barre"><button class="b" id="mep-enreg" ${defaut ? 'disabled' : ''}>Enregistrer comme mise en page par défaut</button><button class="b sec" id="mep-reset">Rétablir la mise en page standard</button></div></div>`;
  }
  // ---------- Export PDF (un seul fichier, généré dans le navigateur) ----------
  let promessePdf = null;
  const chargerPdf = () => window.html2pdf ? Promise.resolve() : (promessePdf = promessePdf || new Promise((ok, ko) => {
    const sc = document.createElement('script'); sc.src = 'vendor/html2pdf-0.10.3.bundle.min.js';
    sc.onload = ok; sc.onerror = () => { promessePdf = null; ko(new Error('Génération du PDF impossible : réseau nécessaire la première fois.')); }; document.head.appendChild(sc); }));
  async function pdfBlob(pages) {
    await chargerPdf();
    const zone = document.createElement('div'); zone.className = 'pdf-zone'; document.body.appendChild(zone);
    try {
      const els = pages.map(h => { const d = document.createElement('div'); d.className = 'pdf-page'; d.innerHTML = h; zone.appendChild(d); return d; });
      els.forEach(pg => { const a = pg.firstElementChild; if (a && a.scrollHeight > 1050) a.classList.add('bu-compact'); });
      const opt = { margin: 0, image: { type: 'jpeg', quality: 0.95 }, html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' }, jsPDF: { unit: 'px', format: [794, 1123], hotfixes: ['px_scaling'] } };
      let wk = window.html2pdf().set(opt).from(els[0]).toPdf();
      for (let k = 1; k < els.length; k++) wk = wk.get('pdf').then(pdf => { pdf.addPage(); }).from(els[k]).toContainer().toCanvas().toPdf();
      return await wk.outputPdf('blob');
    } finally { zone.remove(); }
  }
  async function telechargerPdf(pages, nom) {
    dire('info', `Génération du PDF (${pages.length} page${pages.length > 1 ? 's' : ''})… quelques secondes.`); refaire();
    try {
      const blob = await pdfBlob(pages), u = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = u; a.download = nom.replace(/[^\w.\-À-ÿ]+/g, '_') + '.pdf'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
      dire('ok', 'PDF prêt : ' + a.download + ' (' + Math.round(blob.size / 1024) + ' Ko).');
    } catch (e) { dire('err', String(e.message || e)); }
    refaire();
  }
  window.__LC.pdfBlob = pdfBlob;
  function imprimer(html) {
    let z = document.getElementById('lc-impression'); if (!z) { z = document.createElement('div'); z.id = 'lc-impression'; document.body.appendChild(z); }
    z.innerHTML = html; document.body.classList.add('lc-imprime');
    const fin = () => { document.body.classList.remove('lc-imprime'); window.removeEventListener('afterprint', fin); };
    window.addEventListener('afterprint', fin); setTimeout(() => { window.print(); setTimeout(fin, 500); }, 50);
  }

  // ---------- Onglet Bulletins ----------
  function vueBulletins() {
    if (!S.classes.length) return `<div class="carte"><h2>Bulletins</h2><p class="doux">Crée d’abord des classes et des élèves.</p></div>`;
    const onglets = [['suivi', 'Suivi du remplissage']].concat(estAdm() ? [['toutes', 'Toutes les classes']] : [], [['apercu', 'Aperçu et impression'], ['cycle', 'Bilan de fin de cycle']], EXT.onglets.filter(o => !o.adm || estAdm()).map(o => [o.k, o.l]), estAdm() ? [['reglages', 'Réglages']] : []);
    const nav = `<div class="sousnav">${onglets.map(([k, l]) => `<button data-bsub="${k}" class="${B.bsub === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    let corps;
    if (B.bsub === 'reglages' && estAdm()) corps = vueReglagesB();
    else if (B.bsub === 'toutes' && estAdm()) corps = selecteurs(false) + vueToutes();
    else if (B.bsub === 'cycle') corps = selecteurs(false) + vueCycle();
    else if (B.bsub === 'apercu') corps = selecteurs(false) + vueApercu();
    else if (EXT.vues[B.bsub]) corps = selecteurs(false) + EXT.vues[B.bsub]();
    else corps = selecteurs(false) + vueSuivi();
    return `${msg()}<div class="carte"><h2>Bulletins</h2>${nav}${corps}</div>`;
  }
  function vueSuivi() {
    const s = B.suivi; if (!s) return '<p class="doux">Chargement…</p>';
    const pc = (n, t) => t ? Math.round(100 * n / t) : 0;
    const lignes = s.matieres.map(m => `<tr><td><strong>${esc(m.matiere)}</strong>${m.professeur ? `<div class="petit">${esc(m.professeur)}</div>` : ''}</td>
      <td class="c">${m.appreciations}/${s.eleves}</td><td><div class="barre-prog"><i style="width:${pc(m.appreciations, s.eleves)}%"></i></div></td><td class="c">${m.elements ? '✓' : '<span class="tag err">manquants</span>'}</td></tr>`).join('');
    const total = s.matieres.reduce((a, m) => a + m.appreciations, 0), attendu = s.matieres.length * s.eleves;
    const actions = estAdm() ? `<div class="barre">${s.statut === 'ouvert' ? '<button class="b" data-statut="valide">✔ Valider les bulletins (fige les saisies)</button>' : '<button class="b sec" data-statut="ouvert">↺ Rouvrir la saisie</button>'}
      ${s.statut === 'valide' ? '<button class="b" data-statut="publie">Publier (prêt pour les familles)</button>' : ''}<span class="petit">« Publié » : les parents voient le bulletin si le réglage « Bulletins visibles par les familles » est ouvert (Espace familles › Réglages).</span></div>` : '';
    return `<div class="stat"><span>Appréciations des matières : <strong>${total}/${attendu}</strong></span><span>Appréciations générales : <strong>${s.generales}/${s.eleves}</strong></span></div>${actions}
      <div class="tablewrap"><table class="bu-suivi"><tr><th>Matière</th><th>Appréciations</th><th></th><th>Éléments du programme</th></tr>${lignes}</table></div>`;
  }
  // ---------- Bilan de fin de cycle (6e, 3e) ----------
  const NOM_COMP = { 'D1.1': 'la langue française', 'D1.2': 'les langues étrangères', 'D1.3': 'les langages mathématiques et scientifiques', 'D1.4': 'les langages des arts et du corps',
    D2: 'les méthodes et outils pour apprendre', D3: 'la formation de la personne et du citoyen', D4: 'les systèmes naturels et techniques', D5: 'les représentations du monde et l’activité humaine' };
  const liste = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' et ' + a[a.length - 1];
  function syntheseCycle(D, el) {
    const par = n => D.composantes.filter(c => (el.niveaux.find(x => x.competence_id === c.id) || {}).retenu === n).map(c => NOM_COMP[c.code] || c.libelle);
    const [n4, n3, n2, n1] = [par(4), par(3), par(2), par(1)];
    if (!n4.length && !n3.length && !n2.length && !n1.length) return '';
    const p = [];
    if (n4.length) p.push(`Très bonne maîtrise pour ${liste(n4)}.`);
    if (n3.length) p.push(`Maîtrise satisfaisante pour ${liste(n3)}.`);
    if (n2.length) p.push(`Maîtrise encore fragile pour ${liste(n2)} : à consolider.`);
    if (n1.length) p.push(`Maîtrise insuffisante pour ${liste(n1)} : un accompagnement est nécessaire.`);
    return p.join(' ');
  }
  const totalPoints = (D, el) => D.composantes.reduce((a, c) => a + (D.points[(el.niveaux.find(x => x.competence_id === c.id) || {}).retenu] || 0), 0);
  const nbRetenus = (D, el) => D.composantes.filter(c => (el.niveaux.find(x => x.competence_id === c.id) || {}).retenu).length;
  function vueCycle() {
    if (!estPP()) return '<p class="doux">Le bilan de fin de cycle est réservé au professeur principal de la classe et à la direction.</p>';
    if (B.cycleErr) return `<p class="doux">${esc(B.cycleErr)}</p>`;
    const D = B.cycle; if (!D) return '<p class="doux">Chargement…</p>';
    if (!D.eleves.length) return '<p class="doux">Aucun élève dans cette classe.</p>';
    const el = D.eleves.find(e => e.id === B.cycleEleve) || D.eleves[0];
    const faits = D.eleves.filter(e => (e.synthese || '').trim()).length;
    const lignes = D.composantes.map(c => { const n = el.niveaux.find(x => x.competence_id === c.id) || {};
      return `<tr><td><strong>${esc(c.code)}</strong> ${esc(c.libelle)}${n.nb ? `<div class="petit">${n.nb} évaluation${n.nb > 1 ? 's' : ''} sur l’année · moyenne ${fmt(n.moyenne)}</div>` : '<div class="petit">aucune évaluation liée</div>'}</td>
        ${[1, 2, 3, 4].map(k => `<td class="c"><label title="${esc(N.niveaux[k - 1])}"><input type="radio" name="cy-${c.id}" data-cy="${c.id}" value="${k}" ${n.retenu === k ? 'checked' : ''}>${n.propose === k ? '<span class="petit" title="Niveau proposé d’après les évaluations">●</span>' : ''}</label></td>`).join('')}
        <td class="c">${n.modifie ? `<button class="lien" data-cy-reset="${c.id}" title="Revenir au niveau proposé">↺</button>` : ''}</td></tr>`; }).join('');
    const sy = el.synthese || '';
    return `<div class="barre"><select id="cy-eleve">${D.eleves.map(e => opt(e.id, e.nom + ' ' + e.prenom + ((e.synthese || '').trim() ? ' ✓' : ''), e.id === el.id)).join('')}</select>
        <button class="b" id="cy-imp1">🖨 Imprimer ce bilan</button><button class="b sec" id="cy-impc">🖨 Toute la classe (${D.eleves.length})</button><button class="b sec" id="cy-pdfc">⬇ PDF de la classe</button></div>
      <p class="petit">Bilan de fin de cycle ${D.cycle} · ${esc(D.classe.nom)} · synthèses saisies : <strong>${faits}/${D.eleves.length}</strong>. Le niveau <strong>●</strong> est proposé d’après les compétences évaluées pendant l’année ; clique pour le corriger.</p>
      <div class="bu-defile"><table class="bu-suivi" style="min-width:560px"><tr><th>Composante du socle</th>${N.niveaux.map(x => `<th class="c" style="width:12%">${esc(x)}</th>`).join('')}<th style="width:5%"></th></tr>${lignes}
        ${D.afficher_points ? `<tr><td><strong>Total des points du socle</strong></td><td colspan="5"><strong id="cy-total">${totalPoints(D, el)}</strong> / ${D.composantes.length * 50}${nbRetenus(D, el) < D.composantes.length ? ' <span class="petit">(composantes sans niveau non comptées)</span>' : ''}</td></tr>` : ''}</table></div>
      <h3>Synthèse des acquis de fin de cycle</h3>
      <textarea id="cy-synthese" rows="4" style="width:100%" maxlength="2000" placeholder="Synthèse des acquis et conseils pour la suite…">${esc(sy)}</textarea>
      <div class="ap-pied"><button class="lien" id="cy-prop">💡 Proposer</button><span class="etat" id="cy-etat"></span></div>`;
  }
  function htmlBilanCycle(D, el) {
    const ligne = c => { const n = el.niveaux.find(x => x.competence_id === c.id) || {};
      return `<tr><td><strong>${esc(c.code)}</strong> ${esc(c.libelle)}</td>${[1, 2, 3, 4].map(k => `<td class="c">${n.retenu === k ? '●' : '○'}</td>`).join('')}</tr>`; };
    return `<article class="bulletin">
      <div class="bu-tete"><div><h2>${esc(D.etablissement.nom || 'Établissement')}</h2><div class="bu-prof">${esc(D.etablissement.adresse || '')}</div></div>
        <div style="text-align:right"><strong>Bilan de fin de cycle ${D.cycle}</strong><div>Année ${esc(D.classe.annee || '')}</div></div></div>
      <div class="barre" style="justify-content:space-between;margin:0 0 8px"><span><strong style="font-size:15px">${esc(el.nom.toUpperCase() + ' ' + el.prenom)}</strong>${el.date_naissance ? ` · né(e) le ${jourFr(el.date_naissance)}` : ''}</span>
        <span>Classe : <strong>${esc(D.classe.nom)}</strong>${D.classe.prof_principal ? ` · Professeur principal : ${esc(D.classe.prof_principal)}` : ''}</span></div>
      <div class="bu-defile"><table style="min-width:560px"><thead><tr><th>Composante du socle commun</th>${N.niveaux.map(x => `<th style="width:12%">${esc(x)}</th>`).join('')}</tr></thead><tbody>${D.composantes.map(ligne).join('')}</tbody>
        ${D.afficher_points ? `<tfoot><tr><td><strong>Total des points du socle</strong></td><td colspan="4"><strong>${totalPoints(D, el)}</strong> / ${D.composantes.length * 50}</td></tr></tfoot>` : ''}</table></div>
      <div class="bu-bloc"><h3>Synthèse des acquis de fin de cycle</h3>${esc(el.synthese || '')}</div>
      <div class="bu-sign"><div>Le professeur principal</div><div>Le chef d’établissement</div><div>Signature des responsables légaux</div></div>
      <div class="bu-pied"><span>Bilan de fin de cycle d’après le livret scolaire (arrêté du 31 décembre 2015) · socle commun (décret 2015-372).</span><span>Édité le ${new Date().toLocaleDateString('fr-FR')}</span></div></article>`;
  }
  function vueToutes() {
    const T = B.toutes; if (!T) return '<p class="doux">Chargement…</p>';
    const pc = (n, t) => t ? Math.round(100 * n / t) : 0;
    const bilan = c => { const attendu = c.matieres.length * c.eleves, fait = c.matieres.reduce((a, m) => a + m.appreciations, 0);
      const manque = c.matieres.filter(m => m.appreciations < c.eleves || !m.elements);
      return { attendu, fait, manque, total: pc(fait + Math.min(c.generales, c.eleves), attendu + c.eleves), complet: !manque.length && c.generales >= c.eleves }; };
    const lignes = T.map(c => ({ c, b: bilan(c) })).filter(x => !B.seulIncompletes || !x.b.complet);
    const tot = T.map(bilan), tFait = tot.reduce((a, b) => a + b.fait, 0), tAtt = tot.reduce((a, b) => a + b.attendu, 0), nCompl = tot.filter(b => b.complet).length;
    const tag = st => ({ ouvert: '<span class="tag">Ouvert</span>', valide: '<span class="tag ok">Validé</span>', publie: '<span class="tag ok">Publié</span>' }[st] || '');
    const cartes = lignes.map(({ c, b }) => `<div class="carte" style="background:#faf7ef">
      <div class="barre" style="justify-content:space-between"><strong>${esc(c.classe)}</strong><span>${tag(c.statut)} <button class="lien" data-ouvrir-classe="${c.classe_id}">Ouvrir le suivi ›</button></span></div>
      <div class="petit">${c.prof_principal ? 'Professeur principal : ' + esc(c.prof_principal) + ' · ' : ''}${c.eleves} élèves</div>
      <div class="barre"><div class="barre-prog" style="flex:1"><i style="width:${b.total}%"></i></div><strong>${b.total} %</strong></div>
      <div class="petit">Appréciations des matières : <strong>${b.fait}/${b.attendu}</strong> · Appréciations générales : <strong>${c.generales}/${c.eleves}</strong></div>
      ${b.complet ? '<div class="petit" style="color:var(--ok,#2f9e5b)">✓ Complet</div>' : `<div class="petit">Reste à faire : ${b.manque.map(m => `${esc(m.matiere)}${m.professeur ? ' (' + esc(m.professeur) + ')' : ''}${m.appreciations < c.eleves ? ' ' + (c.eleves - m.appreciations) + ' manquante' + (c.eleves - m.appreciations > 1 ? 's' : '') : ''}${m.elements ? '' : ' · éléments du programme'}`).join(' ; ')}</div>`}</div>`).join('');
    return `<div class="stat"><span>Classes complètes : <strong>${nCompl}/${T.length}</strong></span><span>Appréciations des matières : <strong>${tFait}/${tAtt}</strong></span></div>
      <div class="barre"><label class="petit"><input type="checkbox" id="t-incompletes" ${B.seulIncompletes ? 'checked' : ''}> Seulement les classes incomplètes</label></div>
      ${cartes || '<p class="doux">Toutes les classes sont complètes. 🎉</p>'}`;
  }
  function vueApercu() {
    if (!estPP()) return '<p class="doux">Les bulletins sont consultables par le professeur principal de la classe et la direction.</p>';
    const D = B.data; if (!D) return '<p class="doux">Chargement…</p>';
    if (!D.eleves.length) return '<p class="doux">Aucun élève dans cette classe.</p>';
    const el = D.eleves.find(e => e.id === B.apercu) || D.eleves[0];
    return `<div class="barre"><select id="b-eleve">${D.eleves.map(e => opt(e.id, e.nom + ' ' + e.prenom, e.id === el.id)).join('')}</select>
        <button class="b" id="b-imp1">🖨 Imprimer ce bulletin</button><button class="b sec" id="b-impc">🖨 Imprimer toute la classe (${D.eleves.length})</button><button class="b sec" id="b-pdf1">⬇ PDF de ce bulletin</button><button class="b sec" id="b-pdfc">⬇ PDF de la classe</button>${estAdm() ? `<button class="b sec" id="b-mep-ouvrir">🎛 Mettre en page${B.mepOuvert ? ' ▲' : ' ▼'}</button>` : ''}
        <span class="petit">Le PDF se télécharge directement, avec la mise en page choisie.</span></div>
      ${D.statut === 'ouvert' ? '<div class="msg info">Bulletins encore ouverts à la saisie : l’impression porte la mention « PROVISOIRE ».</div>' : ''}
      ${estAdm() && B.mepOuvert ? panneauMEP() : ''}${B.retouches[el.id] ? '<div class="msg info">Ce bulletin a été retouché à la main (non enregistré, valable pour l’impression). <button class="lien" id="b-annuler-retouche">Annuler la retouche</button></div>' : ''}
      <div id="b-rendu">${htmlEleve(D, el)}</div>`;
  }
  function vueReglagesB() {
    const v = (k, d) => esc(valParam(k, d));
    return `<p class="petit">Réglages des bulletins, réservés à la direction.</p>
      <div class="carte" style="background:#faf7ef"><h3>En-tête</h3><div class="barre"><input id="g-nom" value="${v('etablissement_nom', '')}" placeholder="Nom de l’établissement" style="flex:1"><input id="g-adr" value="${v('etablissement_adresse', '')}" placeholder="Adresse" style="flex:1"></div></div>
      <div class="carte" style="background:#faf7ef"><h3>Contenu</h3><div class="barre">
        <label class="petit">Appréciation : <input id="g-max" inputmode="numeric" style="width:70px" value="${B.maxAppr}"> caractères max</label>
        <label class="petit">Éléments du programme : <input id="g-maxe" inputmode="numeric" style="width:70px" value="${B.maxElem}"> caractères max</label>
        <label class="petit"><input type="checkbox" id="g-rang" ${valParam('bulletin_afficher_rang', true) === true || valParam('bulletin_afficher_rang', true) === 'true' ? 'checked' : ''}> Afficher le rang</label>
        <label class="petit"><input type="checkbox" id="g-parcours" ${String(valParam('bulletin_afficher_parcours', true)) === 'true' ? 'checked' : ''}> Afficher les parcours éducatifs</label>
        <label class="petit"><input type="checkbox" id="g-engag" ${String(valParam('bulletin_afficher_engagements', true)) === 'true' ? 'checked' : ''}> Afficher les engagements</label></div>
        <label class="petit" style="display:block;margin-top:6px"><input type="checkbox" id="g-dictee" ${String(valParam('dictee_vocale_active', false)) === 'true' ? 'checked' : ''}> Dictée vocale des appréciations (bouton 🎤)</label>
        <p class="petit">Attention : sur la plupart des navigateurs, le son est envoyé au service de reconnaissance vocale de Google ou d’Apple. À n’activer qu’avec l’accord du DPD (point 63). Le micro du clavier du téléphone reste toujours possible.</p></div>
      <div class="carte" style="background:#faf7ef"><h3>Mentions</h3><p class="petit">Une par ligne.</p><textarea id="g-mentions" rows="6" style="width:100%">${esc(B.mentions.join('\n'))}</textarea>
        <h3>Seuils de la mention proposée (moyenne générale)</h3><div class="barre">
        <label class="petit">Éloges ≥ <input id="g-elo" style="width:60px" value="${fmt(B.avis.eloges)}"> et toutes matières ≥ <input id="g-elom" style="width:60px" value="${fmt(B.avis.elogesMin)}"></label>
        <label class="petit">Félicitations &gt; <input id="g-fel" style="width:60px" value="${fmt(B.avis.felicitations)}"> et toutes matières ≥ <input id="g-felm" style="width:60px" value="${fmt(B.avis.felicitationsMin)}"></label>
        <label class="petit">Compliments ≥ <input id="g-com" style="width:60px" value="${fmt(B.avis.compliments)}"></label>
        <label class="petit">Avertissement travail &lt; <input id="g-ave" style="width:60px" value="${fmt(B.avis.avertissement)}"></label></div></div>
      <button class="b" id="g-enreg">Enregistrer les réglages</button>`;
  }
  function liensBulletins() {
    document.querySelectorAll('[data-bsub]').forEach(b => b.onclick = () => { B.bsub = b.dataset.bsub; S.message = null; recharger(chargerBulletins); });
    if (B.bsub !== 'reglages') liensSelecteurs(chargerBulletins);
    document.querySelectorAll('[data-statut]').forEach(b => b.onclick = async () => {
      const r = await sb.rpc('changer_statut_bulletin', { p_classe: B.classeId, p_periode: B.periodeId, p_statut: b.dataset.statut });
      if (r.error) dire('err', r.error.message); else dire('ok', { valide: 'Bulletins validés : les saisies des professeurs sont figées.', ouvert: 'Saisie rouverte.', publie: 'Bulletins publiés.' }[b.dataset.statut]);
      recharger(chargerBulletins);
    });

    const cyEl = $('#cy-eleve'); if (cyEl) cyEl.onchange = () => { B.cycleEleve = cyEl.value; refaire(); };
    if (B.bsub === 'cycle' && B.cycle && !B.cycleErr) {
      const D = B.cycle, el = D.eleves.find(e => e.id === B.cycleEleve) || D.eleves[0];
      const maj = (comp, niveau) => { const n = el.niveaux.find(x => x.competence_id === comp); if (!n) return; if (niveau == null) { n.retenu = n.propose; n.modifie = false; } else { n.retenu = niveau; n.modifie = true; } };
      const envoyer = async (niveaux, synthese) => sb.rpc('saisir_bilan_cycle', { p_eleve: el.id, p_niveaux: niveaux, p_synthese: synthese });
      document.querySelectorAll('[data-cy]').forEach(r => r.onchange = async () => {
        const rep = await envoyer([{ competence_id: r.dataset.cy, niveau: Number(r.value) }], null);
        if (rep.error) { dire('err', estReseau(rep.error) ? 'Pas de connexion : le niveau n’a pas été enregistré.' : rep.error.message); return recharger(chargerBulletins); }
        el.synthese = $('#cy-synthese').value.trim(); maj(r.dataset.cy, Number(r.value)); refaire();
      });
      document.querySelectorAll('[data-cy-reset]').forEach(b => b.onclick = async () => {
        const rep = await envoyer([{ competence_id: b.dataset.cyReset, niveau: null }], null);
        if (rep.error) dire('err', rep.error.message); else maj(b.dataset.cyReset, null); el.synthese = $('#cy-synthese').value.trim(); refaire();
      });
      const ta = $('#cy-synthese'), etat = $('#cy-etat'); let minuteur;
      const sauver = async () => { clearTimeout(minuteur); const t = ta.value.trim(); etat.textContent = 'Enregistrement…';
        const rep = await envoyer([], t);
        if (rep.error) { etat.textContent = estReseau(rep.error) ? 'Pas de connexion' : rep.error.message; etat.className = 'etat err'; return; }
        el.synthese = t; etat.textContent = 'Enregistré ✓'; etat.className = 'etat ok'; };
      ta.oninput = () => { etat.textContent = ''; clearTimeout(minuteur); minuteur = setTimeout(sauver, 1500); };
      ta.onchange = sauver;
      $('#cy-prop').onclick = () => { const p = syntheseCycle(D, el); if (!p) { dire('err', 'Choisis d’abord les niveaux des composantes.'); return refaire(); }
        ta.value = ta.value.trim() ? ta.value.trim() + ' ' + p : p; sauver(); };
      $('#cy-pdfc').onclick = () => telechargerPdf(D.eleves.map(e => htmlBilanCycle(D, e)), `Bilans_fin_de_cycle_${D.classe.nom}`);
      $('#cy-imp1').onclick = () => imprimer(htmlBilanCycle(D, el));
      $('#cy-impc').onclick = () => imprimer(D.eleves.map(e => htmlBilanCycle(D, e)).join(''));
    }
    const inc = $('#t-incompletes'); if (inc) inc.onchange = () => { B.seulIncompletes = inc.checked; refaire(); };
    document.querySelectorAll('[data-ouvrir-classe]').forEach(b => b.onclick = () => { B.classeId = b.dataset.ouvrirClasse; B.bsub = 'suivi'; recharger(chargerBulletins); });
    if (EXT.liens[B.bsub]) EXT.liens[B.bsub]();
    const ouvM = $('#b-mep-ouvrir'); if (ouvM) ouvM.onclick = () => { B.mepOuvert = !B.mepOuvert; refaire(); };
    const toucher = () => { B.mepSale = true; B.retouches = {}; refaire(); };
    document.querySelectorAll('[data-mep-vis]').forEach(c => c.onchange = () => { const [t, id] = c.dataset.mepVis.split(':'), M = mep(), k = t === 'b' ? 'masques' : 'colMasques';
      M[k] = c.checked ? M[k].filter(x => x !== id) : M[k].concat(id); toucher(); });
    const deplacer = (att, dir) => { const [t, id] = att.split(':'), M = mep(), k = t === 'b' ? 'blocs' : 'colonnes', i = M[k].indexOf(id), j = i + dir;
      if (j < 0 || j >= M[k].length) return; [M[k][i], M[k][j]] = [M[k][j], M[k][i]]; toucher(); };
    document.querySelectorAll('[data-mep-haut]').forEach(b => b.onclick = () => deplacer(b.dataset.mepHaut, -1));
    document.querySelectorAll('[data-mep-bas]').forEach(b => b.onclick = () => deplacer(b.dataset.mepBas, 1));
    const tail = $('#mep-taille'); if (tail) tail.onchange = () => { mep().taille = tail.value; toucher(); };
    const ret = $('#mep-retouche'); if (ret) ret.onchange = () => { B.retouche = ret.checked; refaire(); };
    const annR = $('#mep-annuler-retouches'); if (annR) annR.onclick = () => { B.retouches = {}; refaire(); };
    const annU = $('#b-annuler-retouche'); if (annU) annU.onclick = () => { delete B.retouches[B.apercu]; refaire(); };
    const rst = $('#mep-reset'); if (rst) rst.onclick = () => { B.mep = normMEP(null); B.mepSale = true; B.retouches = {}; refaire(); };
    const enr = $('#mep-enreg'); if (enr) enr.onclick = async () => {
      const r = await sb.from('parametres').update({ valeur: mep() }).eq('cle', 'bulletin_mise_en_page').select('cle');
      if (r.error) dire('err', r.error.message); else if (!(r.data || []).length) dire('err', 'Réglage introuvable : la migration 0012 est-elle installée ?'); else { dire('ok', 'Mise en page enregistrée pour tous les bulletins.'); B.mepSale = false; }
      recharger(chargerBulletins); };
    const rendu = $('#b-rendu'); if (rendu && estAdm() && B.retouche) { const art = rendu.firstElementChild; if (art) { art.contentEditable = 'true'; art.oninput = () => { const c = art.cloneNode(true); c.removeAttribute('contenteditable'); B.retouches[B.apercu] = c.outerHTML; const bt = $('#mep-annuler-retouches'); if (bt) { bt.hidden = false; bt.textContent = `Annuler les retouches (${Object.keys(B.retouches).length})`; } }; } }
    const se = $('#b-eleve'); if (se) se.onchange = () => { B.apercu = se.value; refaire(); };
    const i1 = $('#b-imp1'); if (i1) i1.onclick = () => imprimer(htmlEleve(B.data, B.data.eleves.find(e => e.id === B.apercu) || B.data.eleves[0]));
    const p1 = $('#b-pdf1'); if (p1) p1.onclick = () => { const e = B.data.eleves.find(x => x.id === B.apercu) || B.data.eleves[0]; telechargerPdf([htmlEleve(B.data, e)], `Bulletin_${e.nom}_${e.prenom}_${B.data.periode.libelle}`); };
    const pc = $('#b-pdfc'); if (pc) pc.onclick = () => telechargerPdf(B.data.eleves.map(e => htmlEleve(B.data, e)), `Bulletins_${B.data.classe.nom}_${B.data.periode.libelle}`);
    const ic = $('#b-impc'); if (ic) ic.onclick = () => imprimer(B.data.eleves.map(e => htmlEleve(B.data, e)).join(''));
    const g = $('#g-enreg'); if (g) g.onclick = async () => {
      const n = id => Number(String($(id).value).replace(',', '.'));
      const max = n('#g-max'), maxe = n('#g-maxe'), mentions = $('#g-mentions').value.split('\n').map(x => x.trim()).filter(Boolean);
      const seuils = [n('#g-elo'), n('#g-elom'), n('#g-fel'), n('#g-felm'), n('#g-com'), n('#g-ave')];
      if (!(max >= 50 && max <= 2000) || !(maxe >= 50 && maxe <= 3000)) { dire('err', 'Longueurs : entre 50 et 2000 caractères.'); return refaire(); }
      if (seuils.some(x => !(x >= 0 && x <= 20))) { dire('err', 'Les seuils sont des moyennes entre 0 et 20.'); return refaire(); }
      if (!mentions.length) { dire('err', 'Indique au moins une mention.'); return refaire(); }
      const maj = (cle, valeur) => sb.from('parametres').update({ valeur }).eq('cle', cle);
      const rs = await Promise.all([maj('etablissement_nom', $('#g-nom').value.trim()), maj('etablissement_adresse', $('#g-adr').value.trim()), maj('appreciation_longueur_max', max), maj('elements_programme_longueur_max', maxe),
        maj('bulletin_afficher_rang', $('#g-rang').checked), maj('bulletin_afficher_parcours', $('#g-parcours').checked), maj('bulletin_afficher_engagements', $('#g-engag').checked), maj('dictee_vocale_active', $('#g-dictee').checked), maj('mentions_bulletin', mentions), maj('avis_eloges', seuils[0]), maj('avis_eloges_min_matiere', seuils[1]), maj('avis_felicitations', seuils[2]),
        maj('avis_felicitations_min_matiere', seuils[3]), maj('avis_compliments', seuils[4]), maj('avis_seuil_avertissement', seuils[5])]);
      const e = rs.find(r => r.error); dire(e ? 'err' : 'ok', e ? e.error.message : 'Réglages des bulletins enregistrés.'); recharger(chargerBulletins);
    };
  }

  // ---------- Outils partagés avec le conseil de classe (étape 5) ----------
  // preparer : charge réglages, données de la période et de la période précédente (pour les propositions et les évolutions).
  async function preparer(classeId, periodeId) { if (classeId) B.classeId = classeId; if (periodeId) B.periodeId = periodeId; await chargerCommun(); await chargerDonnees(); return { data: B.data, prev: B.prev }; }
  window.LCVS.bulletinsOutils = { B, preparer, proposerGenerale, mentionProposee, imprimer, telechargerPdf, htmlEleve: (d, e) => htmlEleve(d, e),
    compteur, fige, estPP, estAdm, monEns, ensDeClasse, elevesClasse, per, jourFr, valParam, recharger, chargerBulletins, chargerAppreciations, chargerCommun, PARCOURS };

  // ---------- Branchement ----------
  insererOnglet('appreciations', 'Appréciations', 'competences');
  insererOnglet('bulletins', 'Bulletins', 'appreciations');
  Object.assign(VUES, { appreciations: vueAppreciations, bulletins: vueBulletins });
  Object.assign(LIENS, { appreciations: liensAppreciations, bulletins: liensBulletins });
  Object.assign(LOAD, { appreciations: chargerAppreciations, bulletins: chargerBulletins });
})();
