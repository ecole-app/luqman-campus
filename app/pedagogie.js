// Luqmân Campus — étape 7 : espace pédagogique.
// Progression (séquences rattachées au programme officiel en vigueur et au socle, soumises à la direction),
// fiches de préparation (partageables), cahier de textes (contenu et devoirs, visibles par les élèves à la fin du cours),
// bibliothèque des professeurs, programmes officiels (références vérifiées sur le BO / éduscol) et alertes,
// validation des progressions par la direction.
(function () {
  const { LOAD, insererOnglet } = window.LCVS;
  const { refaire, estReseau } = window.LCVS.outils;
  const O = window.LCVS.notesOutils, N = O.N, { opt } = O;
  const P = { sub: 'progression', ensId: '', D: null, err: '', editSeq: null, editFiche: null, biblio: null, programmes: null, alertes: [], soumises: [], apercu: null, apercuEleve: '', confirmer: '', suiviOuvert: '', suivi: null, veille: null, lundi: '', filtreClasse: '', seulementMes: false, devoirs: null, fichiersBiblio: [] };
  window.__LC.P = P;
  const DISC = { FR: 'Français', MA: 'Mathématiques', LVE: 'Langues vivantes étrangères', LVR: 'Langues vivantes régionales', EMC: 'Enseignement moral et civique', HG: 'Histoire-géographie',
    EPS: 'Éducation physique et sportive', SCT: 'Sciences et technologie (6e)', SVT: 'SVT', PC: 'Physique-chimie', TECH: 'Technologie', AP: 'Arts plastiques', EM: 'Éducation musicale',
    HDA: 'Histoire des arts', EMI: 'Éducation aux médias et à l’information', EVARS: 'Vie affective et relationnelle, et sexualité' };
  const STATUT = { brouillon: ['Brouillon', ''], soumise: ['Soumise à la direction', 'att'], validee: ['Validée', 'ok'], a_revoir: ['À reprendre', 'err'] };

  const css = document.createElement('style');
  css.textContent = `
    .pg-prog { background:#eef5f4; border:1px solid #cde3df; border-radius:12px; padding:10px 12px; margin:8px 0; font-size:14px; }
    .pg-prog.alerte { background:#fff4d6; border-color:var(--or); } .pg-prog a { color:var(--vert); font-weight:700; }
    .pg-seq { border:1px solid var(--filet); border-radius:12px; padding:10px 12px; margin-bottom:8px; background:#fff; }
    .pg-seq h4 { margin:0 0 4px; font-size:15px; } .pg-seq .petit { color:var(--doux); }
    .pg-tag { display:inline-block; font-size:11px; font-weight:700; border-radius:999px; padding:2px 8px; background:#eee7d6; color:var(--vert); margin-left:6px; }
    .pg-tag.ok { background:#e3f4ea; color:var(--ok); } .pg-tag.att { background:#fff4d6; color:#8a6100; } .pg-tag.err { background:#fdeceb; color:var(--rouge); }
    .pg-form { background:#faf7ef; border:1px solid var(--filet); border-radius:12px; padding:12px; margin:8px 0; }
    .pg-form textarea { min-height:70px; font-family:inherit; font-size:14px; } .pg-form input[type=text], .pg-form input:not([type]) { width:100%; }
    .pg-comp { display:flex; flex-wrap:wrap; gap:4px 12px; font-size:13px; }
    .pg-cours { border-bottom:1px solid var(--filet); padding:10px 0; } .pg-cours textarea { min-height:54px; font-family:inherit; font-size:14px; }
    .pg-cours.futur { background:#fbfaf6; } .pg-cours h4 { margin:0 0 6px; font-size:14px; }
    .pg-alerte { font-size:13px; padding:4px 0; } .pg-alerte.grave { color:var(--rouge); font-weight:700; } .pg-alerte.attention { color:#8a6100; }
    .pg-evals { font-size:13px; margin-top:4px; } .pg-evals button { padding:0 6px; margin-left:2px; }
    .pg-suivi { font-size:13px; margin-top:6px; color:var(--doux); } .pg-suivi table { margin-top:6px; }
    .pg-fichiers { font-size:13px; margin-top:4px; } .pg-fichiers .ligne { display:flex; gap:8px; align-items:center; flex-wrap:wrap; padding:2px 0; }
    .pg-carte-classe { border:1px solid var(--filet); border-radius:12px; padding:10px 12px; margin-bottom:10px; background:#fff; } .pg-carte-classe h4 { margin:0 0 6px; }
    .pg-jauge { display:flex; flex-wrap:wrap; gap:6px; margin:6px 0 4px; } .pg-jauge span { font-size:12.5px; background:#eef5f4; color:#215a55; border-radius:999px; padding:3px 10px; } .pg-jauge span.trop { background:#fff4d6; color:#8a6100; font-weight:700; } .pg-jauge i { font-style:normal; opacity:.75; }
    .pg-trop { color:#8a6100; font-weight:700; }
    .pg-dev { border-top:1px solid var(--filet); padding:6px 0; font-size:14px; } .pg-dev .petit { color:var(--doux); } .pg-charge { color:#8a6100; font-weight:700; font-size:13px; }
    .pg-eleve { background:#fff; border:2px solid var(--sarcelle); border-radius:14px; padding:12px; margin-top:10px; }
  `;
  document.head.appendChild(css);

  // ---------- Outils ----------
  const estAdm = () => !!N.droits.admin;
  const D = () => P.D;
  const mesEns = () => S.ens.filter(e => estAdm() || (N.droits.ens || []).includes(e.id)).sort((a, b) => (nomClasse(a.classe_id) + nomMatiere(a.matiere_id)).localeCompare(nomClasse(b.classe_id) + nomMatiere(b.matiere_id), 'fr'));
  const nomEns = e => `${nomClasse(e.classe_id)} · ${nomMatiere(e.matiere_id)}`;
  const jour = d => d ? new Date(d + (String(d).length === 10 ? 'T12:00:00' : '')).toLocaleDateString('fr-FR') : '';
  const quand = iso => new Date(iso).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  const erreur = e => estReseau(e) ? 'Pas de connexion : l’espace pédagogique a besoin du réseau.' : (e.message || String(e));
  const lignesDocs = docs => (docs || []).map(d => `${d.titre || ''} | ${d.url}`).join('\n');
  const lireDocs = t => String(t || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => { const i = l.lastIndexOf('|'); return i >= 0 ? { titre: l.slice(0, i).trim(), url: l.slice(i + 1).trim() } : { titre: '', url: l }; });
  const lienSur = u => /^https?:\/\//i.test(String(u || '')) ? String(u) : '';   // jamais de lien « javascript: » ou autre schéma
  const lienDocs = docs => (docs || []).map(d => lienSur(d.url) ? `<a href="${esc(d.url)}" target="_blank" rel="noopener noreferrer">${esc(d.titre || d.url)}</a>` : esc(d.titre || d.url)).join(' · ');
  const TYPES_FICHIERS = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', txt: 'text/plain', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', odt: 'application/vnd.oasis.opendocument.text',
    ods: 'application/vnd.oasis.opendocument.spreadsheet', odp: 'application/vnd.oasis.opendocument.presentation' };
  const TAILLE_MAX = 1500000, FICHIERS_MAX = 5;
  const taille = o => o >= 1e6 ? (o / 1e6).toFixed(1).replace('.', ',') + ' Mo' : Math.max(1, Math.round(o / 1000)) + ' Ko';
  const lundiDe = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const decaler = (isoJour, n) => { const x = new Date(isoJour + 'T12:00:00'); x.setDate(x.getDate() + n); return iso(x); };
  const lireFichier = f => new Promise((ok, ko) => { const r = new FileReader(); r.onerror = () => ko(new Error('Lecture du fichier impossible.')); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.readAsDataURL(f); });
  async function telecharger(id) {
    const r = await sb.from('fiches_fichiers').select('nom,type_mime,contenu').eq('id', id).maybeSingle();
    if (r.error || !r.data) return dire('err', erreur(r.error || { message: 'Fichier introuvable.' }));
    const ext = (String(r.data.nom).match(/\.([a-z0-9]+)$/i) || [])[1];
    if (!ext || TYPES_FICHIERS[ext.toLowerCase()] !== r.data.type_mime) return dire('err', 'Ce fichier n’est pas du type annoncé : téléchargement refusé.');
    const bin = atob(r.data.contenu), oct = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) oct[i] = bin.charCodeAt(i);
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([oct], { type: r.data.type_mime })); a.download = r.data.nom; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  const lienFichiers = fl => (fl || []).map(x => `<a href="#" data-dlfichier="${x.id}">📎 ${esc(x.nom)}</a> <span class="doux">(${taille(x.taille)})</span>`).join(' · ');
  const jourLong = d => new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const refProg = p => p ? `${esc(p.libelle)} — <strong>${esc(p.reference)}</strong>${p.officiel ? '' : ' <span class="pg-tag att">non officiel</span>'}` : '';

  // ---------- Chargements ----------
  async function chargerPeda() {
    P.err = ''; await O.chargerBase();
    if (!mesEns().some(e => e.id === P.ensId)) P.ensId = (mesEns()[0] || {}).id || '';
    const al = await sb.rpc('alertes_programmes', {});
    if (al.error && /alertes_programmes|function/.test(al.error.message)) { P.err = 'L’espace pédagogique n’est pas encore installé (migration 0018).'; return; }
    P.alertes = al.error ? [] : (al.data || []);
    const vl = await sb.rpc('veille_programmes', {}); P.veille = vl.error ? null : vl.data;
    if (P.sub === 'bibliotheque') {
      const [f, m] = await Promise.all([sb.from('fiches').select('*').eq('partagee', true).order('created_at', { ascending: false }), sb.from('modeles_evaluation').select('*').eq('partage', true).order('created_at', { ascending: false })]);
      P.biblio = { fiches: f.data || [], modeles: m.error ? [] : (m.data || []) };
      const ids = P.biblio.fiches.map(x => x.id);
      const ff = ids.length ? await sb.from('fiches_fichiers').select('id,fiche_id,nom,taille').in('fiche_id', ids) : { data: [] };
      P.fichiersBiblio = ff.error ? [] : (ff.data || []); return;
    }
    if (P.sub === 'devoirs') {
      if (!P.lundi) P.lundi = iso(lundiDe(new Date()));
      const r = await sb.rpc('devoirs_semaine', { p_du: P.lundi, p_au: decaler(P.lundi, 6), p_classe: P.filtreClasse || null });
      if (r.error) { P.err = erreur(r.error); return; }
      P.devoirs = r.data; return;
    }
    if (P.sub === 'programmes') { const [r, m] = await Promise.all([sb.from('programmes_officiels').select('*').order('niveau').order('discipline').order('rentree_debut'), sb.from('matieres').select('id,nom,discipline').order('nom')]); P.programmes = r.data || []; P.matieres = m.data || []; return; }
    if (P.sub === 'validation') {
      const r = await sb.from('sequences').select('id,enseignement_id,titre,partie_programme,date_debut,date_fin,nb_seances,statut,updated_at').eq('statut', 'soumise').order('ordre');
      P.soumises = r.data || []; return;
    }
    P.D = null; if (!P.ensId) return;
    const r = await sb.rpc('donnees_pedagogie', { p_ens: P.ensId });
    if (r.error) { P.err = erreur(r.error); return; }
    P.D = r.data;
    P.suivi = null;
    if (P.suiviOuvert && P.sub === 'cahier') { const sv = await sb.rpc('suivi_cahier_cours', { p_cours: P.suiviOuvert }); P.suivi = sv.error ? null : sv.data; }
  }
  const recharger = async () => { try { await chargerPeda(); } catch (e) { dire('err', String(e.message || e)); } refaire(); };

  // ---------- Vues ----------
  function vuePeda() {
    const onglets = [['progression', 'Progression'], ['fiches', 'Fiches de préparation'], ['cahier', 'Cahier de textes'], ['devoirs', 'Devoirs de la semaine'], ['bibliotheque', 'Bibliothèque'], ['programmes', 'Programmes officiels'],
      ...(estAdm() ? [['validation', 'Validation']] : [])];
    const nav = `<div class="sousnav">${onglets.map(([k, l]) => `<button data-psub="${k}" class="${P.sub === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    const titre = `<h2>Espace pédagogique</h2>`;
    if (P.err) return `${msg()}<div class="carte">${titre}${nav}<div class="msg err">${esc(P.err)}</div></div>`;
    const rappel = estAdm() && P.veille && P.veille.a_faire && P.sub !== 'programmes'
      ? `<div class="pg-prog alerte">🗓 <strong>Contrôle annuel des programmes à faire</strong> avant la rentrée (dernière vérification : ${P.veille.derniere ? jour(P.veille.derniere) : 'jamais'}). <a href="#" id="p-veille-go">Ouvrir « Programmes officiels »</a></div>` : '';
    if (['bibliotheque', 'programmes', 'validation', 'devoirs'].includes(P.sub)) {
      const corps = P.sub === 'bibliotheque' ? vueBiblio() : P.sub === 'programmes' ? vueProgrammes() : P.sub === 'devoirs' ? vueDevoirs() : vueValidation();
      return `${msg()}<div class="carte">${titre}${nav}${rappel}${corps}</div>`;
    }
    if (!mesEns().length) return `${msg()}<div class="carte">${titre}${nav}<p class="doux">Aucune classe ne t’est attribuée pour l’instant (onglet « Matières et coefficients »).</p></div>`;
    const sel = `<div class="barre"><select id="p-ens">${mesEns().map(e => opt(e.id, nomEns(e), e.id === P.ensId)).join('')}</select></div>`;
    if (!D()) return `${msg()}<div class="carte">${titre}${nav}${sel}<p class="doux">Chargement…</p></div>`;
    const corps = P.sub === 'fiches' ? vueFiches() : P.sub === 'cahier' ? vueCahier() : vueProgression();
    return `${msg()}<div class="carte">${titre}${nav}${sel}${rappel}${bandeauProgramme()}${corps}</div>`;
  }
  function bandeauProgramme() {
    const d = D(), p = d.programme, nx = d.prochain;
    if (!d.discipline) return `<div class="pg-prog alerte">Cette matière n’est pas encore reliée à un programme officiel : la direction peut le faire dans « Programmes officiels ».</div>`;
    if (!p) return `<div class="pg-prog alerte">Aucun programme officiel trouvé pour ${esc(d.enseignement.niveau)} (${esc(DISC[d.discipline] || d.discipline)}) : signale-le à la direction.</div>`;
    return `<div class="pg-prog">📘 <strong>Programme en vigueur</strong> (rentrée ${d.rentree}, ${esc(d.enseignement.niveau)}) : ${refProg(p)}${lienSur(p.url) ? ` · <a href="${esc(p.url)}" target="_blank" rel="noopener">texte officiel ↗</a>` : ''}
      ${p.note ? `<br><span class="petit">${esc(p.note)}</span>` : ''}${p.verifie_le ? `<br><span class="petit doux">Référence vérifiée sur éduscol / le BO le ${jour(p.verifie_le)}.</span>` : ''}
      ${nx ? `<br><strong>⚠ À la rentrée ${nx.rentree_debut} :</strong> ${refProg(nx)} — prévoir l’adaptation de la progression.` : ''}</div>`;
  }
  function evalsSeq(s, ed) {
    const evs = D().evaluations || [], liees = evs.filter(e => e.sequence_id === s.id), libres = evs.filter(e => !e.sequence_id);
    return `<div class="pg-evals">📝 <strong>Évaluations</strong> : ${liees.map(e => `<span data-evlie="${e.id}">${esc(e.titre)} <span class="doux">(${jour(e.date_eval)})</span>${ed ? `<button class="b sec" data-edetache="${e.id}" title="Détacher de la séquence">×</button>` : ''}</span>`).join(' · ') || '<span class="doux">aucune</span>'}
      ${ed && libres.length ? `<select data-erattache="${s.id}">${opt('', 'Rattacher une évaluation…')}${libres.map(e => opt(e.id, `${e.titre} (${jour(e.date_eval)})`)).join('')}</select>` : ''}</div>`;
  }
  function vueProgression() {
    const d = D(), ed = d.enseignement.peut_editer, seqs = d.sequences, compDe = ids => (ids || []).map(id => (d.competences.find(k => k.id === id) || {}).code).filter(Boolean).join(', ');
    const aSoumettre = seqs.some(s => ['brouillon', 'a_revoir'].includes(s.statut));
    const formSeq = s => { const v = P.brouillonSeq || s || { titre: '', partie_programme: '', objectifs: '', competences: [], date_debut: '', date_fin: '', nb_seances: '', programme_id: (d.programme || {}).id };
      return `<div class="pg-form" id="pg-form-seq"><h3>${s ? 'Modifier la séquence' : 'Nouvelle séquence'}</h3>
        <label class="petit">Titre</label><input id="s-titre" maxlength="160" value="${esc(v.titre)}">
        <label class="petit">Texte officiel de référence</label><select id="s-prog">${opt('', '— aucun —', !v.programme_id)}${d.programmes.map(p => opt(p.id, `${p.reference} (rentrée ${p.rentree_debut}${p.rentree_fin ? ' à ' + p.rentree_fin : ''})${p.officiel ? '' : ' — non officiel'}`, p.id === v.programme_id)).join('')}</select>
        <label class="petit">Partie du programme travaillée <span class="doux">(recopie l’intitulé exact du texte officiel)</span></label><input id="s-partie" maxlength="300" value="${esc(v.partie_programme || '')}">
        <label class="petit">Objectifs</label><textarea id="s-obj" maxlength="2000">${esc(v.objectifs || '')}</textarea>
        <div class="barre"><label class="petit">Du <input type="date" id="s-du" value="${esc(v.date_debut || '')}"></label><label class="petit">au <input type="date" id="s-au" value="${esc(v.date_fin || '')}"></label>
          <label class="petit">Séances <input type="number" id="s-nb" min="1" max="60" style="width:70px" value="${esc(v.nb_seances || '')}"></label></div>
        <label class="petit">Composantes du socle travaillées</label><div class="pg-comp">${d.competences.map(k => `<label title="${esc(k.libelle)}"><input type="checkbox" data-scomp="${k.id}" ${(v.competences || []).includes(k.id) ? 'checked' : ''}> ${esc(k.code)}</label>`).join('')}</div>
        <div class="barre" style="margin-top:8px"><button class="b" id="s-enreg">Enregistrer</button><button class="b sec" id="s-annul">Annuler</button></div></div>`; };
    return `<div class="barre"><strong>${seqs.length} séquence${seqs.length > 1 ? 's' : ''}</strong>${ed ? '<button class="b sec" id="s-nouvelle">+ Nouvelle séquence</button>' : ''}
        ${ed && aSoumettre ? '<button class="b" id="s-soumettre">Soumettre la progression à la direction</button>' : ''}${!ed ? '<span class="tag">Lecture seule</span>' : ''}</div>
      ${P.editSeq === 'new' ? formSeq(null) : ''}
      ${seqs.map((s, i) => P.editSeq === s.id ? formSeq(s) : `<div class="pg-seq"><h4>${i + 1}. ${esc(s.titre)}<span class="pg-tag ${STATUT[s.statut][1]}">${STATUT[s.statut][0]}</span></h4>
        <div class="petit">${s.date_debut ? `Du ${jour(s.date_debut)}${s.date_fin ? ' au ' + jour(s.date_fin) : ''}` : 'Dates à préciser'}${s.nb_seances ? ` · ${s.nb_seances} séances` : ''}${compDe(s.competences) ? ` · Socle : ${esc(compDe(s.competences))}` : ''}</div>
        ${s.partie_programme ? `<div class="petit">Programme : ${esc(s.partie_programme)}${s.programme_id ? ` (${esc((d.programmes.find(p => p.id === s.programme_id) || {}).reference || 'texte retiré')})` : ''}</div>` : ''}
        ${s.objectifs ? `<div style="font-size:14px;margin-top:4px">${esc(s.objectifs)}</div>` : ''}
        ${evalsSeq(s, ed)}
        ${s.commentaire_direction ? `<div class="msg ${s.statut === 'a_revoir' ? 'err' : 'info'}" style="margin:6px 0 0">Direction : ${esc(s.commentaire_direction)}</div>` : ''}
        ${ed ? `<div class="barre" style="margin:6px 0 0"><button class="b sec" data-sedit="${s.id}">✏️ Modifier</button><button class="b sec" data-shaut="${s.id}" ${i === 0 ? 'disabled' : ''}>↑</button><button class="b sec" data-sbas="${s.id}" ${i === seqs.length - 1 ? 'disabled' : ''}>↓</button>
          <button class="b danger" data-ssuppr="${s.id}">${P.confirmer === s.id ? 'Confirmer' : 'Supprimer'}</button></div>` : ''}</div>`).join('') || '<p class="doux">Pas encore de séquence.</p>'}
      ${(() => { const n = (d.evaluations || []).filter(e => !e.sequence_id).length; return n ? `<p class="petit">${n} évaluation${n > 1 ? 's' : ''} de cette classe n’${n > 1 ? 'ont' : 'a'} pas de séquence.</p>` : ''; })()}
      <p class="petit doux">Une séquence validée puis modifiée repasse en brouillon : il faudra la soumettre à nouveau.</p>`;
  }
  function vueFiches() {
    const d = D(), ed = d.enseignement.peut_editer, f = P.editFiche && P.editFiche !== 'new' ? d.fiches.find(x => x.id === P.editFiche) : null;
    const fichiersForm = fi => !fi ? '<p class="petit doux">Pour joindre des fichiers, enregistre d’abord la fiche, puis modifie-la.</p>'
      : `<div class="pg-fichiers"><strong>Fichiers joints</strong> <span class="doux">(PDF, image, Word, Excel, PowerPoint, LibreOffice ou texte · ${taille(TAILLE_MAX)} au plus · ${FICHIERS_MAX} par fiche)</span>
        ${(fi.fichiers || []).map(x => `<div class="ligne">📎 ${esc(x.nom)} <span class="doux">(${taille(x.taille)})</span>
          <label><input type="checkbox" data-fpour="${x.id}" ${x.pour_eleves ? 'checked' : ''}> visible par les élèves (si la fiche est reliée au cahier de textes)</label>
          <button class="b danger" data-fsupprfichier="${x.id}">${P.confirmer === x.id ? 'Confirmer' : 'Retirer'}</button></div>`).join('')}
        ${(fi.fichiers || []).length < FICHIERS_MAX ? '<input type="file" id="f-fichier" accept=".pdf,.png,.jpg,.jpeg,.txt,.docx,.xlsx,.pptx,.odt,.ods,.odp">' : '<span class="doux">Nombre maximum de fichiers atteint.</span>'}</div>`;
    const formF = v0 => { const v = P.brouillonFiche || v0; return `<div class="pg-form"><h3>${v.id ? 'Modifier la fiche' : 'Nouvelle fiche de préparation'}</h3>
      <label class="petit">Titre</label><input id="f-titre" maxlength="160" value="${esc(v.titre || '')}">
      <div class="barre"><label class="petit">Séquence <select id="f-seq">${opt('', '— aucune —', !v.sequence_id)}${d.sequences.map(s => opt(s.id, s.titre, s.id === v.sequence_id)).join('')}</select></label>
        <label class="petit">Durée (min) <input type="number" id="f-duree" min="5" max="600" style="width:80px" value="${esc(v.duree_min || '')}"></label></div>
      <label class="petit">Objectifs</label><textarea id="f-obj" maxlength="2000">${esc(v.objectifs || '')}</textarea>
      <label class="petit">Déroulé</label><textarea id="f-der" maxlength="8000" style="min-height:120px">${esc(v.deroule || '')}</textarea>
      <label class="petit">Matériel</label><input id="f-mat" maxlength="1000" value="${esc(v.materiel || '')}">
      <label class="petit">Documents (un par ligne : « titre | https://… »)</label><textarea id="f-docs">${esc(lignesDocs(v.documents))}</textarea>
      ${fichiersForm(f)}
      <label class="petit"><input type="checkbox" id="f-part" ${v.partagee ? 'checked' : ''}> Partager dans la bibliothèque des professeurs</label>
      <div class="barre" style="margin-top:8px"><button class="b" id="f-enreg">Enregistrer</button><button class="b sec" id="f-annul">Annuler</button></div></div>`; };
    const futurs = d.cours.filter(c => new Date(c.fin) > Date.now() && !c.annule);
    return `<div class="barre"><strong>${d.fiches.length} fiche${d.fiches.length > 1 ? 's' : ''}</strong>${ed ? '<button class="b sec" id="f-nouvelle">+ Nouvelle fiche</button>' : ''}</div>
      ${P.editFiche === 'new' ? formF({}) : f ? formF(f) : ''}
      ${d.fiches.map(x => `<div class="pg-seq"><h4>${esc(x.titre)}${x.partagee ? '<span class="pg-tag ok">Partagée</span>' : ''}</h4>
        <div class="petit">${x.duree_min ? x.duree_min + ' min · ' : ''}${esc((d.sequences.find(s => s.id === x.sequence_id) || {}).titre || 'hors séquence')}${x.auteur_nom ? ' · ' + esc(x.auteur_nom) : ''}</div>
        ${x.objectifs ? `<div style="font-size:14px">${esc(x.objectifs)}</div>` : ''}${(x.documents || []).length ? `<div class="petit">${lienDocs(x.documents)}</div>` : ''}${(x.fichiers || []).length ? `<div class="petit">${lienFichiers(x.fichiers)}${x.fichiers.some(z => z.pour_eleves) ? ' · <span class="pg-tag ok">pour les élèves</span>' : ''}</div>` : ''}
        ${ed ? `<div class="barre" style="margin:6px 0 0"><button class="b sec" data-fedit="${x.id}">✏️ Modifier</button>
          ${futurs.length ? `<select data-fcours="${x.id}">${opt('', 'Utiliser pour un cours…')}${futurs.map(c => opt(c.id, quand(c.debut))).join('')}</select>` : ''}
          <button class="b danger" data-fsuppr="${x.id}">${P.confirmer === x.id ? 'Confirmer' : 'Supprimer'}</button></div>` : ''}</div>`).join('') || '<p class="doux">Pas encore de fiche.</p>'}`;
  }
  function suiviCours(c, ct, peut) {
    const sv = c.suivi || { total: 0, vus: 0, faits: 0 }, ouvert = P.suiviOuvert === c.id;
    return `<div class="pg-suivi">👁 ${sv.vus}/${sv.total} ont vu · ✅ ${sv.faits}/${sv.total} ont fait <button class="b sec" data-csuivi="${c.id}">${ouvert ? 'Masquer' : 'Détail'}</button>
      ${ouvert ? (P.suivi ? `<div class="tablewrap"><table><thead><tr><th>Élève</th><th>A vu</th><th>A fait</th></tr></thead><tbody>${P.suivi.map(x => `<tr><td>${esc(x.nom)} ${esc(x.prenom)}</td>
        <td>${peut ? `<input type="checkbox" data-svu="${c.id}|${x.eleve_id}" ${x.vu_le ? 'checked' : ''}>` : (x.vu_le ? '✔' : '')}</td><td>${peut ? `<input type="checkbox" data-sfait="${c.id}|${x.eleve_id}" ${x.fait_le ? 'checked' : ''}>` : (x.fait_le ? '✔' : '')}</td></tr>`).join('')}</tbody></table></div>
        <p class="petit doux">L’élève coche lui-même dans son espace (bientôt ouvert) ; tu peux aussi cocher pour lui, par exemple quand tu vois son exercice en classe.</p>` : '<p class="doux">Chargement…</p>') : ''}</div>`;
  }
  // Charge de travail : durée estimée des devoirs
  const DUREES = [5, 10, 15, 20, 30, 45, 60, 90, 120];
  const dureeTxt = m => m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? String(m % 60).padStart(2, '0') : ''}` : `${m} min`;
  function vueCahier() {
    const d = D(), maintenant = Date.now();
    const lignes = d.cours.map(c => { const ct = c.cahier || {}, fini = new Date(c.fin) <= maintenant, peut = d.enseignement.peut_editer;
      return `<div class="pg-cours ${fini ? '' : 'futur'}"><h4>${esc(quand(c.debut))}${c.annule ? ' <span class="pg-tag err">Annulé</span>' : ''}
          <span class="pg-tag ${fini && ct.id ? 'ok' : ''}">${ct.id ? (fini ? 'Visible par les élèves' : `Visible à ${new Date(c.fin).toLocaleTimeString('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' })}`) : 'Rien de saisi'}</span></h4>
        ${ct.id ? suiviCours(c, ct, peut) : ''}
        ${peut ? `<textarea data-ccontenu="${c.id}" maxlength="4000" placeholder="Contenu de la séance">${esc(ct.contenu || '')}</textarea>
          <textarea data-cdevoirs="${c.id}" maxlength="2000" placeholder="Devoirs à faire" style="margin-top:6px">${esc(ct.devoirs || '')}</textarea>
          <div class="barre" style="margin-top:6px"><label class="petit">Pour le <input type="date" data-cpour="${c.id}" value="${esc(ct.devoirs_pour || '')}"></label>
            <label class="petit">Durée estimée <select data-cmin="${c.id}">${opt('', 'non précisée', !ct.devoirs_minutes)}${DUREES.map(m => opt(String(m), dureeTxt(m), ct.devoirs_minutes === m)).join('')}</select></label>
            <button class="b sec" data-cenreg="${c.id}">Enregistrer</button></div><div class="petit" data-ccharge="${c.id}" role="status"></div>`
        : `<div style="font-size:14px">${esc(ct.contenu || '—')}</div>${ct.devoirs ? `<div class="petit">Devoirs : ${esc(ct.devoirs)}${ct.devoirs_pour ? ' (pour le ' + jour(ct.devoirs_pour) + ')' : ''}${ct.devoirs_minutes ? ' · ≈ ' + dureeTxt(ct.devoirs_minutes) : ''}</div>` : ''}`}</div>`; }).join('');
    const els = S.eleves.filter(e => e.classe_id === (S.ens.find(x => x.id === P.ensId) || {}).classe_id);
    return `<p class="petit">Contenu de la séance et devoirs : les élèves les voient dans leur espace dès la fin du cours (et les familles, quand leur espace sera ouvert).</p>
      ${lignes || '<p class="doux">Aucun cours dans les 3 semaines passées ou les 4 à venir (l’emploi du temps est-il publié ?).</p>'}
      <div class="barre" style="margin-top:12px"><select id="c-eleve">${els.map(e => opt(e.id, e.nom + ' ' + e.prenom, e.id === P.apercuEleve)).join('')}</select><button class="b sec" id="c-apercu">👀 Voir comme cet élève</button></div>
      ${P.apercu ? `<div class="pg-eleve"><strong>Ce que voit l’élève (7 derniers jours et 7 prochains)</strong>${P.apercu.length ? P.apercu.map(x => `<div class="pg-cours"><h4>${esc(quand(x.debut))} · ${esc(x.matiere)}</h4>
        ${x.contenu ? `<div>${esc(x.contenu)}</div>` : ''}${x.devoirs ? `<div><strong>À faire${x.devoirs_pour ? ' pour le ' + jour(x.devoirs_pour) : ''} :</strong> ${esc(x.devoirs)}</div>` : ''}${(x.documents || []).length ? `<div class="petit">${lienDocs(x.documents)}</div>` : ''}${(x.fichiers || []).length ? `<div class="petit">${lienFichiers(x.fichiers)}</div>` : ''}
        <div class="petit">${x.fait_le ? '✅ Fait' : x.vu_le ? '👁 Vu' : 'Pas encore marqué par l’élève'}</div></div>`).join('') : '<p class="doux">Rien de visible pour l’instant.</p>'}</div>` : ''}`;
  }
  function vueBiblio() {
    const b = P.biblio; if (!b) return '<p class="doux">Chargement…</p>';
    const ens = mesEns();
    return `<div class="msg info">Contenus partagés par les professeurs du collège : ce ne sont pas des textes officiels. Vérifie leur conformité au programme en vigueur avant de les utiliser.</div>
      <h3>Fiches de préparation (${b.fiches.length})</h3>
      ${b.fiches.map(f => `<div class="pg-seq"><h4>${esc(f.titre)}</h4><div class="petit">${esc(nomMatiere(f.matiere_id) || '')}${f.niveau ? ' · ' + esc(f.niveau) : ''}${f.duree_min ? ' · ' + f.duree_min + ' min' : ''}${f.auteur_nom ? ' · ' + esc(f.auteur_nom) : ''}</div>
        ${f.objectifs ? `<div style="font-size:14px">${esc(f.objectifs)}</div>` : ''}${f.deroule ? `<details><summary class="petit">Déroulé</summary><div style="white-space:pre-wrap;font-size:14px">${esc(f.deroule)}</div></details>` : ''}
        ${(f.documents || []).length ? `<div class="petit">${lienDocs(f.documents)}</div>` : ''}${lienFichiers(P.fichiersBiblio.filter(z => z.fiche_id === f.id)) ? `<div class="petit">${lienFichiers(P.fichiersBiblio.filter(z => z.fiche_id === f.id))}</div>` : ''}
        ${ens.length ? `<div class="barre" style="margin:6px 0 0"><select data-bens="${f.id}">${ens.map(e => opt(e.id, nomEns(e))).join('')}</select><button class="b sec" data-bcopier="${f.id}">Copier dans mes fiches</button></div>` : ''}</div>`).join('') || '<p class="doux">Aucune fiche partagée pour l’instant.</p>'}
      <h3 style="margin-top:14px">Modèles d’évaluation (${b.modeles.length})</h3>
      ${b.modeles.map(m => `<div class="pg-seq"><h4>${esc(m.titre)}</h4><div class="petit">${esc(nomMatiere(m.matiere_id) || '')}${m.niveau ? ' · ' + esc(m.niveau) : ''} · sur ${m.bareme}${(m.competences_codes || []).length ? ' · ' + esc(m.competences_codes.join(', ')) : ''}</div>${m.description ? `<div style="font-size:14px">${esc(m.description)}</div>` : ''}<p class="petit doux">À utiliser depuis Notes › Bibliothèque.</p></div>`).join('') || '<p class="doux">Aucun modèle partagé.</p>'}`;
  }
  function vueProgrammes() {
    const l = P.programmes; if (!l) return '<p class="doux">Chargement…</p>';
    const alertes = P.alertes;
    const niveaux = ['6e', '5e', '4e', '3e'];
    const v = P.veille;
    const controle = !v ? '' : `<div class="pg-prog ${v.a_faire ? 'alerte' : ''}"><strong>🗓 Contrôle annuel des programmes</strong> — dernière vérification : ${v.derniere ? jour(v.derniere) : 'jamais'}.
      ${v.a_faire ? `<br><strong>À faire avant la rentrée</strong> (échéance : ${jour(v.echeance)}).` : `<br>Prochain contrôle à faire avant le ${jour(v.echeance)}.`}
      <br><span class="petit">À contrôler : les tableaux « programmes applicables à la rentrée » d’éduscol (<a href="https://eduscol.education.gouv.fr/4356/enseigner-au-cycle-3" target="_blank" rel="noopener">cycle 3</a>, <a href="https://eduscol.education.gouv.fr/4362/enseigner-au-cycle-4" target="_blank" rel="noopener">cycle 4</a>) et les nouveaux arrêtés du <a href="https://www.education.gouv.fr/bo" target="_blank" rel="noopener">Bulletin officiel</a>. Si un texte change, il faut mettre à jour le référentiel (migration), puis enregistrer le contrôle.</span>
      ${estAdm() ? `<div class="barre" style="margin-top:6px"><input id="v-remarque" maxlength="500" placeholder="Remarque (ex. rien de nouveau, ou ce qui a changé)" style="flex:1"><button class="b" id="v-enreg">J’ai fait le contrôle de cette année</button></div>` : ''}
      ${(v.historique || []).length ? `<div class="petit doux" style="margin-top:6px">${v.historique.map(h => `${jour(h.fait_le)}${h.par ? ' · ' + esc(h.par) : ''}${h.remarque ? ' : ' + esc(h.remarque) : ''}`).join('<br>')}</div>` : ''}</div>`;
    return `${controle}${alertes.length ? `<h3>À surveiller (${alertes.length})</h3>${alertes.map(a => `<div class="pg-alerte ${a.gravite}">${a.gravite === 'grave' ? '⛔' : a.gravite === 'attention' ? '⚠' : 'ℹ'} ${esc(a.classe)} · ${esc(a.matiere)} : ${esc(a.message)}</div>`).join('')}` : '<p class="msg ok">Aucune alerte sur les programmes.</p>'}
      ${estAdm() ? `<h3 style="margin-top:14px">Matières et programmes</h3><div class="barre">${(P.matieres || []).map(m => `<label class="petit">${esc(m.nom)} <select data-mdisc="${m.id}">${opt('', '— à relier —', !m.discipline)}${Object.entries(DISC).map(([k, v]) => opt(k, v, m.discipline === k)).join('')}</select></label>`).join('')}</div>
        <p class="petit doux">En 6e, SVT, physique-chimie et technologie relèvent automatiquement de « Sciences et technologie ».</p>` : ''}
      <h3 style="margin-top:14px">Textes de référence</h3>
      <p class="petit">Vérifiés sur éduscol et le Bulletin officiel. Un texte officiel ne se modifie pas dans l’appli : sa mise à jour se fait après vérification sur le BO.</p>
      ${niveaux.map(n => `<h4 style="margin:10px 0 4px">${n}</h4><div class="tablewrap"><table><thead><tr><th>Discipline</th><th>Texte</th><th>S’applique</th><th></th></tr></thead><tbody>
        ${l.filter(p => p.niveau === n).map(p => `<tr style="${p.actif ? '' : 'opacity:.5'}"><td>${esc(DISC[p.discipline] || p.discipline)}</td><td>${esc(p.reference)}${p.officiel ? '' : ' <span class="pg-tag att">non officiel</span>'}${p.note ? `<br><span class="petit doux">${esc(p.note)}</span>` : ''}</td>
          <td class="petit">${p.rentree_fin ? `rentrées ${p.rentree_debut} à ${p.rentree_fin}` : `depuis la rentrée ${p.rentree_debut}`}</td>
          <td>${lienSur(p.url) ? `<a href="${esc(p.url)}" target="_blank" rel="noopener">source ↗</a>` : ''}${estAdm() ? ` <button class="b danger" data-pactif="${p.id}">${p.actif ? 'Désactiver' : 'Réactiver'}</button>` : ''}</td></tr>`).join('')}</tbody></table></div>`).join('')}
      ${estAdm() ? `<div class="pg-form"><h3>Ajouter un repère interne (non officiel)</h3><div class="barre">
        <select id="pr-disc">${Object.entries(DISC).map(([k, v]) => opt(k, v)).join('')}</select><select id="pr-niv">${niveaux.map(n => opt(n, n)).join('')}</select>
        <input id="pr-ref" placeholder="Référence (ex. progression commune du collège)"><input type="number" id="pr-deb" style="width:90px" value="${new Date().getFullYear()}" title="Rentrée de début"></div>
        <button class="b sec" id="pr-ajout">Ajouter</button></div>` : ''}`;
  }
  function vueDevoirs() {
    const r = P.devoirs; if (!r) return '<p class="doux">Chargement…</p>';
    const mes = x => !P.seulementMes || (N.droits.ens || []).includes(x.enseignement_id);
    const dev = (r.devoirs || []).filter(mes), evs = (r.evaluations || []).filter(mes);
    const classes = [...new Set(S.ens.map(e => e.classe_id))].sort((a, b) => nomClasse(a).localeCompare(nomClasse(b), 'fr'));
    const parClasse = {}; dev.forEach(x => (parClasse[x.classe_id] = parClasse[x.classe_id] || { nom: x.classe, l: [] }).l.push({ t: 'd', jour: x.pour, x }));
    evs.forEach(x => (parClasse[x.classe_id] = parClasse[x.classe_id] || { nom: x.classe, l: [] }).l.push({ t: 'e', jour: x.date_eval, x }));
    const ids = Object.keys(parClasse).sort((a, b) => parClasse[a].nom.localeCompare(parClasse[b].nom, 'fr'));
    const fin = decaler(P.lundi, 6);
    const max = Number(r.charge_max) || 60;
    const charge = c => { const j = {}; c.l.forEach(i => { const o = j[i.jour] = j[i.jour] || { e: 0, n: 0, min: 0, sans: 0 }; o.n++; if (i.t === 'e') o.e++; else if (i.x.minutes) o.min += i.x.minutes; else o.sans++; });
      const alertes = Object.entries(j).filter(([, o]) => o.e >= 2 || o.n >= 3 || o.min > max).map(([k, o]) => `<div class="pg-charge">⚠ ${esc(jourLong(k))} : ${[o.e >= 2 ? o.e + ' évaluations le même jour' : o.n >= 3 ? o.n + ' travaux à rendre le même jour' : '', o.min > max ? `environ ${dureeTxt(o.min)} de devoirs (repère : ${dureeTxt(max)})` : ''].filter(Boolean).join(' · ')}</div>`).join('');
      const jours = Object.entries(j).filter(([, o]) => o.min || o.sans).sort(([a], [b]) => a.localeCompare(b));
      const barre = jours.length ? `<div class="pg-jauge">${jours.map(([k, o]) => `<span class="${o.min > max ? 'trop' : ''}" title="${esc(jourLong(k))}"><b>${esc(jourLong(k).split(' ')[0])}</b> ${o.min ? '≈ ' + dureeTxt(o.min) : '—'}${o.sans ? ` <i>+${o.sans} sans durée</i>` : ''}</span>`).join('')}</div>` : '';
      return alertes + barre; };
    return `<div class="barre"><button class="b sec" id="d-prec">‹ Semaine précédente</button><strong>Du ${jour(P.lundi)} au ${jour(fin)}</strong><button class="b sec" id="d-suiv">Semaine suivante ›</button><button class="b sec" id="d-auj">Cette semaine</button></div>
      <div class="barre"><select id="d-classe">${opt('', 'Toutes les classes', !P.filtreClasse)}${classes.map(c => opt(c, nomClasse(c), c === P.filtreClasse)).join('')}</select>
        <label class="petit"><input type="checkbox" id="d-mes" ${P.seulementMes ? 'checked' : ''}> Seulement mes cours</label></div>
      <p class="petit">${dev.length} devoir${dev.length > 1 ? 's' : ''} à rendre et ${evs.length} évaluation${evs.length > 1 ? 's' : ''} cette semaine. Un devoir sans date précisée est compté pour le jour du cours. Charge par jour : somme des durées estimées par les professeurs (repère : ${dureeTxt(max)}).</p>
      ${ids.map(id => { const c = parClasse[id]; c.l.sort((a, b) => a.jour.localeCompare(b.jour));
        return `<div class="pg-carte-classe"><h4>${esc(c.nom)}</h4>${charge(c)}${c.l.map(i => i.t === 'e'
          ? `<div class="pg-dev">📝 <strong>${esc(jourLong(i.jour))}</strong> · ${esc(i.x.matiere)} : évaluation « ${esc(i.x.titre)} »${i.x.sequence ? `<span class="petit"> (séquence ${esc(i.x.sequence)})</span>` : ''}</div>`
          : `<div class="pg-dev">📚 <strong>${esc(jourLong(i.jour))}</strong> · ${esc(i.x.matiere)}${i.x.professeur ? ` <span class="petit">(${esc(i.x.professeur)})</span>` : ''} : ${esc(i.x.devoirs)}${i.x.date_precisee ? '' : ' <span class="petit">(date non précisée)</span>'}${i.x.minutes ? ` <span class="pg-tag">≈ ${dureeTxt(i.x.minutes)}</span>` : ''}
            <div class="petit">Donné le ${esc(quand(i.x.debut))} · 👁 ${i.x.vus}/${i.x.total} ont vu · ✅ ${i.x.faits}/${i.x.total} ont fait</div></div>`).join('')}</div>`; }).join('') || '<p class="msg ok">Rien à rendre cette semaine pour cette sélection.</p>'}`;
  }
  function vueValidation() {
    const parEns = {}; P.soumises.forEach(s => { (parEns[s.enseignement_id] = parEns[s.enseignement_id] || []).push(s); });
    const ids = Object.keys(parEns);
    return `${ids.length ? '' : '<p class="msg ok">Aucune progression en attente de validation.</p>'}
      ${ids.map(id => { const e = S.ens.find(x => x.id === id); return `<div class="pg-seq"><h4>${e ? esc(nomEns(e)) : 'Enseignement'} — ${parEns[id].length} séquence(s) soumise(s)</h4>
        <ol class="petit">${parEns[id].map(s => `<li><strong>${esc(s.titre)}</strong>${s.partie_programme ? ' — ' + esc(s.partie_programme) : ''}${s.date_debut ? ` (${jour(s.date_debut)} → ${jour(s.date_fin)})` : ''}</li>`).join('')}</ol>
        <div class="barre"><input data-vcom="${id}" placeholder="Commentaire au professeur (obligatoire pour une reprise)" style="flex:1">
          <button class="b" data-vvalider="${id}">Valider</button><button class="b sec" data-vrevoir="${id}">À reprendre</button><button class="b sec" data-vvoir="${id}">Voir la progression</button></div></div>`; }).join('')}`;
  }

  // ---------- Actions ----------
  function liensPeda() {
    document.querySelectorAll('[data-psub]').forEach(b => b.onclick = () => { P.sub = b.dataset.psub; P.editSeq = P.editFiche = null; P.apercu = null; P.confirmer = ''; S.message = null; recharger(); });
    const se = $('#p-ens'); if (se) se.onchange = () => { P.ensId = se.value; P.editSeq = P.editFiche = null; P.apercu = null; recharger(); };
    const d = D();
    document.querySelectorAll('[data-dlfichier]').forEach(a => a.onclick = e => { e.preventDefault(); telecharger(a.dataset.dlfichier); });
    const vg = $('#p-veille-go'); if (vg) vg.onclick = e => { e.preventDefault(); P.sub = 'programmes'; recharger(); };
    // Progression : évaluations rattachées
    const rattacher = async (ev, seq) => { const r = await sb.from('evaluations').update({ sequence_id: seq || null }).eq('id', ev);
      dire(r.error ? 'err' : 'ok', r.error ? erreur(r.error) : seq ? 'Évaluation rattachée à la séquence.' : 'Évaluation détachée.'); recharger(); };
    document.querySelectorAll('[data-erattache]').forEach(sel => sel.onchange = () => { if (sel.value) rattacher(sel.value, sel.dataset.erattache); });
    document.querySelectorAll('[data-edetache]').forEach(b => b.onclick = () => rattacher(b.dataset.edetache, null));
    // Progression
    const ns = $('#s-nouvelle'); if (ns) ns.onclick = () => { P.editSeq = 'new'; P.brouillonSeq = null; refaire(); };
    document.querySelectorAll('[data-sedit]').forEach(b => b.onclick = () => { P.editSeq = b.dataset.sedit; P.brouillonSeq = null; refaire(); });
    const sa = $('#s-annul'); if (sa) sa.onclick = () => { P.editSeq = null; P.brouillonSeq = null; refaire(); };
    const sv = $('#s-enreg'); if (sv) sv.onclick = async () => {
      const titre = $('#s-titre').value.trim();
      const v = { titre, programme_id: $('#s-prog').value || null, partie_programme: $('#s-partie').value.trim() || null, objectifs: $('#s-obj').value.trim() || null,
        date_debut: $('#s-du').value || null, date_fin: $('#s-au').value || null, nb_seances: $('#s-nb').value ? Number($('#s-nb').value) : null,
        competences: [...document.querySelectorAll('[data-scomp]:checked')].map(c => c.dataset.scomp) };
      const garder = m => { P.brouillonSeq = v; dire('err', m); refaire(); };
      if (!titre) return garder('Donne un titre à la séquence.');
      if (v.date_debut && v.date_fin && v.date_fin < v.date_debut) return garder('La fin de la séquence doit être après son début.');
      const r = P.editSeq === 'new' ? await sb.from('sequences').insert({ ...v, enseignement_id: P.ensId, ordre: d.sequences.length }) : await sb.from('sequences').update(v).eq('id', P.editSeq);
      if (r.error) return garder(erreur(r.error));
      P.editSeq = null; P.brouillonSeq = null; dire('ok', 'Séquence enregistrée.'); recharger(); };
    const deplacer = async (id, dir) => { const l = d.sequences, i = l.findIndex(s => s.id === id), j = i + dir; if (j < 0 || j >= l.length) return;
      const [a, b] = [l[i], l[j]]; await Promise.all(l.map((s, k) => sb.from('sequences').update({ ordre: s === a ? j : s === b ? i : k }).eq('id', s.id))); recharger(); };
    document.querySelectorAll('[data-shaut]').forEach(b => b.onclick = () => deplacer(b.dataset.shaut, -1));
    document.querySelectorAll('[data-sbas]').forEach(b => b.onclick = () => deplacer(b.dataset.sbas, 1));
    document.querySelectorAll('[data-ssuppr]').forEach(b => b.onclick = async () => { if (P.confirmer !== b.dataset.ssuppr) { P.confirmer = b.dataset.ssuppr; return refaire(); } P.confirmer = '';
      const r = await sb.from('sequences').delete().eq('id', b.dataset.ssuppr); dire(r.error ? 'err' : 'ok', r.error ? erreur(r.error) : 'Séquence supprimée.'); recharger(); });
    const so = $('#s-soumettre'); if (so) so.onclick = async () => { const r = await sb.rpc('soumettre_progression', { p_ens: P.ensId });
      dire(r.error ? 'err' : 'ok', r.error ? erreur(r.error) : `Progression soumise à la direction (${r.data} séquence${r.data > 1 ? 's' : ''}).`); recharger(); };
    // Fiches
    const nf = $('#f-nouvelle'); if (nf) nf.onclick = () => { P.editFiche = 'new'; P.brouillonFiche = null; refaire(); };
    document.querySelectorAll('[data-fedit]').forEach(b => b.onclick = () => { P.editFiche = b.dataset.fedit; P.brouillonFiche = null; refaire(); });
    const fa = $('#f-annul'); if (fa) fa.onclick = () => { P.editFiche = null; P.brouillonFiche = null; refaire(); };
    const fe = $('#f-enreg'); if (fe) fe.onclick = async () => {
      const titre = $('#f-titre').value.trim(), documents = lireDocs($('#f-docs').value);
      const v = { titre, sequence_id: $('#f-seq').value || null, duree_min: $('#f-duree').value ? Number($('#f-duree').value) : null, objectifs: $('#f-obj').value.trim() || null,
        deroule: $('#f-der').value.trim() || null, materiel: $('#f-mat').value.trim() || null, documents, partagee: $('#f-part').checked };
      const garder = m => { P.brouillonFiche = v; dire('err', m); refaire(); };
      if (!titre) return garder('Donne un titre à la fiche.');
      if (documents.some(x => !/^https?:\/\//.test(x.url))) return garder('Chaque document doit être un lien qui commence par https://');
      const r = P.editFiche === 'new' ? await sb.from('fiches').insert({ ...v, enseignement_id: P.ensId }) : await sb.from('fiches').update(v).eq('id', P.editFiche);
      if (r.error) return garder(erreur(r.error));
      P.editFiche = null; P.brouillonFiche = null; dire('ok', v.partagee ? 'Fiche enregistrée et partagée dans la bibliothèque.' : 'Fiche enregistrée.'); recharger(); };
    document.querySelectorAll('[data-fsuppr]').forEach(b => b.onclick = async () => { if (P.confirmer !== b.dataset.fsuppr) { P.confirmer = b.dataset.fsuppr; return refaire(); } P.confirmer = '';
      const r = await sb.from('fiches').delete().eq('id', b.dataset.fsuppr); dire(r.error ? 'err' : 'ok', r.error ? erreur(r.error) : 'Fiche supprimée.'); recharger(); });
    const lireFormFiche = () => ({ titre: $('#f-titre').value.trim(), sequence_id: $('#f-seq').value || null, duree_min: $('#f-duree').value ? Number($('#f-duree').value) : null, objectifs: $('#f-obj').value.trim() || null,
      deroule: $('#f-der').value.trim() || null, materiel: $('#f-mat').value.trim() || null, documents: lireDocs($('#f-docs').value), partagee: $('#f-part').checked });
    const ff = $('#f-fichier'); if (ff) ff.onchange = async () => {
      const fiche = d.fiches.find(x => x.id === P.editFiche), file = ff.files[0]; if (!file || !fiche) return;
      P.brouillonFiche = { ...fiche, ...lireFormFiche() };
      const ext = (file.name.split('.').pop() || '').toLowerCase(), mime = TYPES_FICHIERS[ext];
      const refuser = m => { dire('err', m); refaire(); };
      if (!mime) return refuser('Ce type de fichier n’est pas accepté (PDF, image, Word, Excel, PowerPoint, LibreOffice ou texte).');
      if (file.size > TAILLE_MAX) return refuser(`Ce fichier fait ${taille(file.size)} : ${taille(TAILLE_MAX)} au plus. Réduis-le ou mets un lien web à la place.`);
      if ((fiche.fichiers || []).length >= FICHIERS_MAX) return refuser(`${FICHIERS_MAX} fichiers au plus par fiche.`);
      let contenu; try { contenu = await lireFichier(file); } catch (e) { return refuser(e.message); }
      const r = await sb.from('fiches_fichiers').insert({ fiche_id: fiche.id, nom: file.name, type_mime: mime, taille: file.size, contenu });
      if (r.error) return refuser(erreur(r.error));
      dire('ok', `Fichier « ${file.name} » joint à la fiche.`); recharger(); };
    document.querySelectorAll('[data-fpour]').forEach(c => c.onchange = async () => { const fiche = d.fiches.find(x => x.id === P.editFiche); if (fiche) P.brouillonFiche = { ...fiche, ...lireFormFiche() };
      const r = await sb.from('fiches_fichiers').update({ pour_eleves: c.checked }).eq('id', c.dataset.fpour); dire(r.error ? 'err' : 'ok', r.error ? erreur(r.error) : c.checked ? 'Fichier visible par les élèves (si la fiche est reliée au cahier de textes).' : 'Fichier réservé aux professeurs.'); recharger(); });
    document.querySelectorAll('[data-fsupprfichier]').forEach(b => b.onclick = async () => { const fiche = d.fiches.find(x => x.id === P.editFiche); if (fiche) P.brouillonFiche = { ...fiche, ...lireFormFiche() };
      if (P.confirmer !== b.dataset.fsupprfichier) { P.confirmer = b.dataset.fsupprfichier; return refaire(); } P.confirmer = '';
      const r = await sb.from('fiches_fichiers').delete().eq('id', b.dataset.fsupprfichier); dire(r.error ? 'err' : 'ok', r.error ? erreur(r.error) : 'Fichier retiré.'); recharger(); });
    document.querySelectorAll('[data-fcours]').forEach(s => s.onchange = async () => { if (!s.value) return; const f = d.fiches.find(x => x.id === s.dataset.fcours), c = d.cours.find(x => x.id === s.value), ct = c.cahier || {};
      const r = await sb.rpc('ecrire_cahier', { p_cours: c.id, p_contenu: ct.contenu || [f.titre, f.objectifs].filter(Boolean).join(' — '), p_devoirs: ct.devoirs || null, p_devoirs_pour: ct.devoirs_pour || null, p_fiche: f.id, p_documents: f.documents || [] });
      dire(r.error ? 'err' : 'ok', r.error ? erreur(r.error) : `Fiche reportée dans le cahier de textes du ${quand(c.debut)}.`); recharger(); });
    // Cahier
    document.querySelectorAll('[data-cenreg]').forEach(b => b.onclick = async () => { const id = b.dataset.cenreg, c = d.cours.find(x => x.id === id), ct = c.cahier || {};
      const r = await sb.rpc('ecrire_cahier', { p_cours: id, p_contenu: $(`[data-ccontenu="${id}"]`).value, p_devoirs: $(`[data-cdevoirs="${id}"]`).value, p_devoirs_pour: $(`[data-cpour="${id}"]`).value || null, p_fiche: ct.fiche_id || null, p_documents: ct.documents || [] });
      if (r.error) { dire('err', erreur(r.error)); return recharger(); }
      const sm = $(`[data-cmin="${id}"]`), min = sm && sm.value ? Number(sm.value) : null, aDevoirs = !!$(`[data-cdevoirs="${id}"]`).value.trim();
      let note = '';
      if (aDevoirs && (min || ct.devoirs_minutes)) { const rm = await sb.rpc('fixer_duree_devoirs', { p_cours: id, p_minutes: min }); if (rm.error) note = /fixer_duree_devoirs|function|fonction/i.test(rm.error.message || '') ? ' (durée non enregistrée : mise à jour du serveur en attente)' : ' — durée : ' + erreur(rm.error); }
      dire(note && !/attente/.test(note) ? 'err' : 'ok', 'Cahier de textes enregistré.' + note); recharger(); });
    // Charge du jour choisi pour la classe : affichée dès qu'on choisit une date ou une durée.
    const chargeJour = async id => {
      const zone = $(`[data-ccharge="${id}"]`), c = d.cours.find(x => x.id === id); if (!zone || !c) return;
      const pour = $(`[data-cpour="${id}"]`).value || c.debut.slice(0, 10), min = Number($(`[data-cmin="${id}"]`).value) || 0;
      const r = await sb.rpc('devoirs_semaine', { p_du: pour, p_au: pour, p_classe: (S.ens.find(x => x.id === P.ensId) || {}).classe_id || null });
      if (r.error || !r.data) { zone.textContent = ''; return; }
      const autres = (r.data.devoirs || []).filter(x => x.cours_id !== id), deja = autres.reduce((a, x) => a + (x.minutes || 0), 0), max = Number(r.data.charge_max) || 60, total = deja + min;
      const evs = (r.data.evaluations || []).length;
      zone.className = 'petit ' + (total > max ? 'pg-trop' : 'doux');
      zone.textContent = `Ce jour-là pour la classe : ${autres.length ? `${autres.length} autre${autres.length > 1 ? 's' : ''} devoir${autres.length > 1 ? 's' : ''}${deja ? ' (≈ ' + dureeTxt(deja) + ')' : ''}` : 'aucun autre devoir'}${evs ? `, ${evs} évaluation${evs > 1 ? 's' : ''}` : ''}${min ? ` · avec celui-ci ≈ ${dureeTxt(total)}` : ''}${total > max ? ` : au-dessus du repère de ${dureeTxt(max)}.` : '.'}`;
    };
    document.querySelectorAll('[data-cpour], [data-cmin]').forEach(x => x.addEventListener('change', () => chargeJour(x.dataset.cpour || x.dataset.cmin)));
    document.querySelectorAll('[data-csuivi]').forEach(b => b.onclick = () => { P.suiviOuvert = P.suiviOuvert === b.dataset.csuivi ? '' : b.dataset.csuivi; recharger(); });
    const marquer = async (cle, champ, chk) => { const [cours, eleve] = cle.split('|');
      const r = await sb.rpc('marquer_cahier', { p_cours: cours, p_eleve: eleve, p_vu: champ === 'vu' ? chk : null, p_fait: champ === 'fait' ? chk : null });
      if (r.error) dire('err', erreur(r.error)); recharger(); };
    document.querySelectorAll('[data-svu]').forEach(c => c.onchange = () => marquer(c.dataset.svu, 'vu', c.checked));
    document.querySelectorAll('[data-sfait]').forEach(c => c.onchange = () => marquer(c.dataset.sfait, 'fait', c.checked));
    const ce = $('#c-eleve'); if (ce) ce.onchange = () => { P.apercuEleve = ce.value; };
    const ca = $('#c-apercu'); if (ca) ca.onclick = async () => { P.apercuEleve = $('#c-eleve').value; const t = new Date(), du = new Date(t - 7 * 864e5).toISOString().slice(0, 10), au = new Date(+t + 7 * 864e5).toISOString().slice(0, 10);
      const r = await sb.rpc('cahier_eleve', { p_eleve: P.apercuEleve, p_du: du, p_au: au }); if (r.error) dire('err', erreur(r.error)); else P.apercu = r.data || []; refaire(); };
    // Bibliothèque
    document.querySelectorAll('[data-bcopier]').forEach(b => b.onclick = async () => { const ens = $(`[data-bens="${b.dataset.bcopier}"]`).value;
      const r = await sb.rpc('copier_fiche', { p_fiche: b.dataset.bcopier, p_enseignement: ens }); dire(r.error ? 'err' : 'ok', r.error ? erreur(r.error) : 'Fiche copiée dans tes fiches : tu peux l’adapter.'); recharger(); });
    // Programmes
    document.querySelectorAll('[data-mdisc]').forEach(s => s.onchange = async () => { const r = await sb.from('matieres').update({ discipline: s.value || null }).eq('id', s.dataset.mdisc);
      dire(r.error ? 'err' : 'ok', r.error ? erreur(r.error) : 'Matière reliée au programme.'); recharger(); });
    document.querySelectorAll('[data-pactif]').forEach(b => b.onclick = async () => { const p = P.programmes.find(x => x.id === b.dataset.pactif);
      const r = await sb.from('programmes_officiels').update({ actif: !p.actif }).eq('id', p.id); dire(r.error ? 'err' : 'ok', r.error ? erreur(r.error) : (p.actif ? 'Texte désactivé.' : 'Texte réactivé.')); recharger(); });
    const pa = $('#pr-ajout'); if (pa) pa.onclick = async () => { const ref = $('#pr-ref').value.trim(), deb = Number($('#pr-deb').value);
      if (!ref || !(deb >= 2015 && deb <= 2100)) { dire('err', 'Indique une référence et une rentrée de début.'); return refaire(); }
      const disc = $('#pr-disc').value, r = await sb.from('programmes_officiels').insert({ discipline: disc, niveau: $('#pr-niv').value, libelle: DISC[disc] + ' — repère interne', reference: ref, rentree_debut: deb, officiel: false });
      dire(r.error ? 'err' : 'ok', r.error ? erreur(r.error) : 'Repère interne ajouté (affiché « non officiel »).'); recharger(); };
    const ve = $('#v-enreg'); if (ve) ve.onclick = async () => { const r = await sb.rpc('enregistrer_verification_programmes', { p_remarque: ($('#v-remarque').value || '').trim() || null });
      dire(r.error ? 'err' : 'ok', r.error ? erreur(r.error) : 'Contrôle annuel enregistré.'); recharger(); };
    // Devoirs de la semaine
    const dp = $('#d-prec'); if (dp) dp.onclick = () => { P.lundi = decaler(P.lundi, -7); recharger(); };
    const ds = $('#d-suiv'); if (ds) ds.onclick = () => { P.lundi = decaler(P.lundi, 7); recharger(); };
    const da = $('#d-auj'); if (da) da.onclick = () => { P.lundi = iso(lundiDe(new Date())); recharger(); };
    const dc = $('#d-classe'); if (dc) dc.onchange = () => { P.filtreClasse = dc.value; recharger(); };
    const dm = $('#d-mes'); if (dm) dm.onchange = () => { P.seulementMes = dm.checked; refaire(); };
    // Validation
    const valider = async (id, decision) => { const com = ($(`[data-vcom="${id}"]`) || {}).value || '';
      const r = await sb.rpc('valider_progression', { p_ens: id, p_decision: decision, p_commentaire: com.trim() || null,
        p_vues: P.soumises.filter(s => s.enseignement_id === id).map(s => ({ id: s.id, version: s.updated_at })) });   // on ne valide que ce qui est affiché
      dire(r.error ? 'err' : 'ok', r.error ? erreur(r.error) : decision === 'validee' ? 'Progression validée.' : 'Reprise demandée au professeur.'); recharger(); };
    document.querySelectorAll('[data-vvalider]').forEach(b => b.onclick = () => valider(b.dataset.vvalider, 'validee'));
    document.querySelectorAll('[data-vrevoir]').forEach(b => b.onclick = () => valider(b.dataset.vrevoir, 'a_revoir'));
    document.querySelectorAll('[data-vvoir]').forEach(b => b.onclick = () => { P.ensId = b.dataset.vvoir; P.sub = 'progression'; recharger(); });
  }

  insererOnglet('pedagogie', 'Espace pédagogique', 'edt');
  Object.assign(VUES, { pedagogie: vuePeda });
  Object.assign(LIENS, { pedagogie: liensPeda });
  Object.assign(LOAD, { pedagogie: chargerPeda });
})();
