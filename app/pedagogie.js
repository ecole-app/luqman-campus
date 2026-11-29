// Luqmân Campus — étape 7 : espace pédagogique.
// Progression (séquences rattachées au programme officiel en vigueur et au socle, soumises à la direction),
// fiches de préparation (partageables), cahier de textes (contenu et devoirs, visibles par les élèves à la fin du cours),
// bibliothèque des professeurs, programmes officiels (références vérifiées sur le BO / éduscol) et alertes,
// validation des progressions par la direction.
(function () {
  const { LOAD, insererOnglet } = window.LCVS;
  const { refaire, estReseau } = window.LCVS.outils;
  const O = window.LCVS.notesOutils, N = O.N, { opt } = O;
  const P = { sub: 'progression', ensId: '', D: null, err: '', editSeq: null, editFiche: null, biblio: null, programmes: null, alertes: [], soumises: [], apercu: null, apercuEleve: '', confirmer: '' };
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
  const lienDocs = docs => (docs || []).map(d => `<a href="${esc(d.url)}" target="_blank" rel="noopener">${esc(d.titre || d.url)}</a>`).join(' · ');
  const refProg = p => p ? `${esc(p.libelle)} — <strong>${esc(p.reference)}</strong>${p.officiel ? '' : ' <span class="pg-tag att">non officiel</span>'}` : '';

  // ---------- Chargements ----------
  async function chargerPeda() {
    P.err = ''; await O.chargerBase();
    if (!mesEns().some(e => e.id === P.ensId)) P.ensId = (mesEns()[0] || {}).id || '';
    const al = await sb.rpc('alertes_programmes', {});
    if (al.error && /alertes_programmes|function/.test(al.error.message)) { P.err = 'L’espace pédagogique n’est pas encore installé (migration 0018).'; return; }
    P.alertes = al.error ? [] : (al.data || []);
    if (P.sub === 'bibliotheque') {
      const [f, m] = await Promise.all([sb.from('fiches').select('*').eq('partagee', true).order('created_at', { ascending: false }), sb.from('modeles_evaluation').select('*').eq('partage', true).order('created_at', { ascending: false })]);
      P.biblio = { fiches: f.data || [], modeles: m.error ? [] : (m.data || []) }; return;
    }
    if (P.sub === 'programmes') { const [r, m] = await Promise.all([sb.from('programmes_officiels').select('*').order('niveau').order('discipline').order('rentree_debut'), sb.from('matieres').select('id,nom,discipline').order('nom')]); P.programmes = r.data || []; P.matieres = m.data || []; return; }
    if (P.sub === 'validation') {
      const r = await sb.from('sequences').select('id,enseignement_id,titre,partie_programme,date_debut,date_fin,nb_seances,statut').eq('statut', 'soumise').order('ordre');
      P.soumises = r.data || []; return;
    }
    P.D = null; if (!P.ensId) return;
    const r = await sb.rpc('donnees_pedagogie', { p_ens: P.ensId });
    if (r.error) { P.err = erreur(r.error); return; }
    P.D = r.data;
  }
  const recharger = async () => { try { await chargerPeda(); } catch (e) { dire('err', String(e.message || e)); } refaire(); };

  // ---------- Vues ----------
  function vuePeda() {
    const onglets = [['progression', 'Progression'], ['fiches', 'Fiches de préparation'], ['cahier', 'Cahier de textes'], ['bibliotheque', 'Bibliothèque'], ['programmes', 'Programmes officiels'],
      ...(estAdm() ? [['validation', 'Validation']] : [])];
    const nav = `<div class="sousnav">${onglets.map(([k, l]) => `<button data-psub="${k}" class="${P.sub === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    const titre = `<h2>Espace pédagogique</h2>`;
    if (P.err) return `${msg()}<div class="carte">${titre}${nav}<div class="msg err">${esc(P.err)}</div></div>`;
    if (['bibliotheque', 'programmes', 'validation'].includes(P.sub)) {
      const corps = P.sub === 'bibliotheque' ? vueBiblio() : P.sub === 'programmes' ? vueProgrammes() : vueValidation();
      return `${msg()}<div class="carte">${titre}${nav}${corps}</div>`;
    }
    if (!mesEns().length) return `${msg()}<div class="carte">${titre}${nav}<p class="doux">Aucune classe ne t’est attribuée pour l’instant (onglet « Matières et coefficients »).</p></div>`;
    const sel = `<div class="barre"><select id="p-ens">${mesEns().map(e => opt(e.id, nomEns(e), e.id === P.ensId)).join('')}</select></div>`;
    if (!D()) return `${msg()}<div class="carte">${titre}${nav}${sel}<p class="doux">Chargement…</p></div>`;
    const corps = P.sub === 'fiches' ? vueFiches() : P.sub === 'cahier' ? vueCahier() : vueProgression();
    return `${msg()}<div class="carte">${titre}${nav}${sel}${bandeauProgramme()}${corps}</div>`;
  }
  function bandeauProgramme() {
    const d = D(), p = d.programme, nx = d.prochain;
    if (!d.discipline) return `<div class="pg-prog alerte">Cette matière n’est pas encore reliée à un programme officiel : la direction peut le faire dans « Programmes officiels ».</div>`;
    if (!p) return `<div class="pg-prog alerte">Aucun programme officiel trouvé pour ${esc(d.enseignement.niveau)} (${esc(DISC[d.discipline] || d.discipline)}) : signale-le à la direction.</div>`;
    return `<div class="pg-prog">📘 <strong>Programme en vigueur</strong> (rentrée ${d.rentree}, ${esc(d.enseignement.niveau)}) : ${refProg(p)}${p.url ? ` · <a href="${esc(p.url)}" target="_blank" rel="noopener">texte officiel ↗</a>` : ''}
      ${p.note ? `<br><span class="petit">${esc(p.note)}</span>` : ''}${p.verifie_le ? `<br><span class="petit doux">Référence vérifiée sur éduscol / le BO le ${jour(p.verifie_le)}.</span>` : ''}
      ${nx ? `<br><strong>⚠ À la rentrée ${nx.rentree_debut} :</strong> ${refProg(nx)} — prévoir l’adaptation de la progression.` : ''}</div>`;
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
        ${s.commentaire_direction ? `<div class="msg ${s.statut === 'a_revoir' ? 'err' : 'info'}" style="margin:6px 0 0">Direction : ${esc(s.commentaire_direction)}</div>` : ''}
        ${ed ? `<div class="barre" style="margin:6px 0 0"><button class="b sec" data-sedit="${s.id}">✏️ Modifier</button><button class="b sec" data-shaut="${s.id}" ${i === 0 ? 'disabled' : ''}>↑</button><button class="b sec" data-sbas="${s.id}" ${i === seqs.length - 1 ? 'disabled' : ''}>↓</button>
          <button class="b danger" data-ssuppr="${s.id}">${P.confirmer === s.id ? 'Confirmer' : 'Supprimer'}</button></div>` : ''}</div>`).join('') || '<p class="doux">Pas encore de séquence.</p>'}
      <p class="petit doux">Une séquence validée puis modifiée repasse en brouillon : il faudra la soumettre à nouveau.</p>`;
  }
  function vueFiches() {
    const d = D(), ed = d.enseignement.peut_editer, f = P.editFiche && P.editFiche !== 'new' ? d.fiches.find(x => x.id === P.editFiche) : null;
    const formF = v0 => { const v = P.brouillonFiche || v0; return `<div class="pg-form"><h3>${v.id ? 'Modifier la fiche' : 'Nouvelle fiche de préparation'}</h3>
      <label class="petit">Titre</label><input id="f-titre" maxlength="160" value="${esc(v.titre || '')}">
      <div class="barre"><label class="petit">Séquence <select id="f-seq">${opt('', '— aucune —', !v.sequence_id)}${d.sequences.map(s => opt(s.id, s.titre, s.id === v.sequence_id)).join('')}</select></label>
        <label class="petit">Durée (min) <input type="number" id="f-duree" min="5" max="600" style="width:80px" value="${esc(v.duree_min || '')}"></label></div>
      <label class="petit">Objectifs</label><textarea id="f-obj" maxlength="2000">${esc(v.objectifs || '')}</textarea>
      <label class="petit">Déroulé</label><textarea id="f-der" maxlength="8000" style="min-height:120px">${esc(v.deroule || '')}</textarea>
      <label class="petit">Matériel</label><input id="f-mat" maxlength="1000" value="${esc(v.materiel || '')}">
      <label class="petit">Documents (un par ligne : « titre | https://… »)</label><textarea id="f-docs">${esc(lignesDocs(v.documents))}</textarea>
      <label class="petit"><input type="checkbox" id="f-part" ${v.partagee ? 'checked' : ''}> Partager dans la bibliothèque des professeurs</label>
      <div class="barre" style="margin-top:8px"><button class="b" id="f-enreg">Enregistrer</button><button class="b sec" id="f-annul">Annuler</button></div></div>`; };
    const futurs = d.cours.filter(c => new Date(c.fin) > Date.now() && !c.annule);
    return `<div class="barre"><strong>${d.fiches.length} fiche${d.fiches.length > 1 ? 's' : ''}</strong>${ed ? '<button class="b sec" id="f-nouvelle">+ Nouvelle fiche</button>' : ''}</div>
      ${P.editFiche === 'new' ? formF({}) : f ? formF(f) : ''}
      ${d.fiches.map(x => `<div class="pg-seq"><h4>${esc(x.titre)}${x.partagee ? '<span class="pg-tag ok">Partagée</span>' : ''}</h4>
        <div class="petit">${x.duree_min ? x.duree_min + ' min · ' : ''}${esc((d.sequences.find(s => s.id === x.sequence_id) || {}).titre || 'hors séquence')}${x.auteur_nom ? ' · ' + esc(x.auteur_nom) : ''}</div>
        ${x.objectifs ? `<div style="font-size:14px">${esc(x.objectifs)}</div>` : ''}${(x.documents || []).length ? `<div class="petit">${lienDocs(x.documents)}</div>` : ''}
        ${ed ? `<div class="barre" style="margin:6px 0 0"><button class="b sec" data-fedit="${x.id}">✏️ Modifier</button>
          ${futurs.length ? `<select data-fcours="${x.id}">${opt('', 'Utiliser pour un cours…')}${futurs.map(c => opt(c.id, quand(c.debut))).join('')}</select>` : ''}
          <button class="b danger" data-fsuppr="${x.id}">${P.confirmer === x.id ? 'Confirmer' : 'Supprimer'}</button></div>` : ''}</div>`).join('') || '<p class="doux">Pas encore de fiche.</p>'}`;
  }
  function vueCahier() {
    const d = D(), maintenant = Date.now();
    const lignes = d.cours.map(c => { const ct = c.cahier || {}, fini = new Date(c.fin) <= maintenant, peut = d.enseignement.peut_editer;
      return `<div class="pg-cours ${fini ? '' : 'futur'}"><h4>${esc(quand(c.debut))}${c.annule ? ' <span class="pg-tag err">Annulé</span>' : ''}
          <span class="pg-tag ${fini && ct.id ? 'ok' : ''}">${ct.id ? (fini ? 'Visible par les élèves' : `Visible à ${new Date(c.fin).toLocaleTimeString('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' })}`) : 'Rien de saisi'}</span></h4>
        ${peut ? `<textarea data-ccontenu="${c.id}" maxlength="4000" placeholder="Contenu de la séance">${esc(ct.contenu || '')}</textarea>
          <textarea data-cdevoirs="${c.id}" maxlength="2000" placeholder="Devoirs à faire" style="margin-top:6px">${esc(ct.devoirs || '')}</textarea>
          <div class="barre" style="margin-top:6px"><label class="petit">Pour le <input type="date" data-cpour="${c.id}" value="${esc(ct.devoirs_pour || '')}"></label><button class="b sec" data-cenreg="${c.id}">Enregistrer</button></div>`
        : `<div style="font-size:14px">${esc(ct.contenu || '—')}</div>${ct.devoirs ? `<div class="petit">Devoirs : ${esc(ct.devoirs)}${ct.devoirs_pour ? ' (pour le ' + jour(ct.devoirs_pour) + ')' : ''}</div>` : ''}`}</div>`; }).join('');
    const els = S.eleves.filter(e => e.classe_id === (S.ens.find(x => x.id === P.ensId) || {}).classe_id);
    return `<p class="petit">Contenu de la séance et devoirs : les élèves les voient dans leur espace dès la fin du cours (et les familles, quand leur espace sera ouvert).</p>
      ${lignes || '<p class="doux">Aucun cours dans les 3 semaines passées ou les 4 à venir (l’emploi du temps est-il publié ?).</p>'}
      <div class="barre" style="margin-top:12px"><select id="c-eleve">${els.map(e => opt(e.id, e.nom + ' ' + e.prenom, e.id === P.apercuEleve)).join('')}</select><button class="b sec" id="c-apercu">👀 Voir comme cet élève</button></div>
      ${P.apercu ? `<div class="pg-eleve"><strong>Ce que voit l’élève (7 derniers jours et 7 prochains)</strong>${P.apercu.length ? P.apercu.map(x => `<div class="pg-cours"><h4>${esc(quand(x.debut))} · ${esc(x.matiere)}</h4>
        ${x.contenu ? `<div>${esc(x.contenu)}</div>` : ''}${x.devoirs ? `<div><strong>À faire${x.devoirs_pour ? ' pour le ' + jour(x.devoirs_pour) : ''} :</strong> ${esc(x.devoirs)}</div>` : ''}${(x.documents || []).length ? `<div class="petit">${lienDocs(x.documents)}</div>` : ''}</div>`).join('') : '<p class="doux">Rien de visible pour l’instant.</p>'}</div>` : ''}`;
  }
  function vueBiblio() {
    const b = P.biblio; if (!b) return '<p class="doux">Chargement…</p>';
    const ens = mesEns();
    return `<div class="msg info">Contenus partagés par les professeurs du collège : ce ne sont pas des textes officiels. Vérifie leur conformité au programme en vigueur avant de les utiliser.</div>
      <h3>Fiches de préparation (${b.fiches.length})</h3>
      ${b.fiches.map(f => `<div class="pg-seq"><h4>${esc(f.titre)}</h4><div class="petit">${esc(nomMatiere(f.matiere_id) || '')}${f.niveau ? ' · ' + esc(f.niveau) : ''}${f.duree_min ? ' · ' + f.duree_min + ' min' : ''}${f.auteur_nom ? ' · ' + esc(f.auteur_nom) : ''}</div>
        ${f.objectifs ? `<div style="font-size:14px">${esc(f.objectifs)}</div>` : ''}${f.deroule ? `<details><summary class="petit">Déroulé</summary><div style="white-space:pre-wrap;font-size:14px">${esc(f.deroule)}</div></details>` : ''}
        ${(f.documents || []).length ? `<div class="petit">${lienDocs(f.documents)}</div>` : ''}
        ${ens.length ? `<div class="barre" style="margin:6px 0 0"><select data-bens="${f.id}">${ens.map(e => opt(e.id, nomEns(e))).join('')}</select><button class="b sec" data-bcopier="${f.id}">Copier dans mes fiches</button></div>` : ''}</div>`).join('') || '<p class="doux">Aucune fiche partagée pour l’instant.</p>'}
      <h3 style="margin-top:14px">Modèles d’évaluation (${b.modeles.length})</h3>
      ${b.modeles.map(m => `<div class="pg-seq"><h4>${esc(m.titre)}</h4><div class="petit">${esc(nomMatiere(m.matiere_id) || '')}${m.niveau ? ' · ' + esc(m.niveau) : ''} · sur ${m.bareme}${(m.competences_codes || []).length ? ' · ' + esc(m.competences_codes.join(', ')) : ''}</div>${m.description ? `<div style="font-size:14px">${esc(m.description)}</div>` : ''}<p class="petit doux">À utiliser depuis Notes › Bibliothèque.</p></div>`).join('') || '<p class="doux">Aucun modèle partagé.</p>'}`;
  }
  function vueProgrammes() {
    const l = P.programmes; if (!l) return '<p class="doux">Chargement…</p>';
    const alertes = P.alertes;
    const niveaux = ['6e', '5e', '4e', '3e'];
    return `${alertes.length ? `<h3>À surveiller (${alertes.length})</h3>${alertes.map(a => `<div class="pg-alerte ${a.gravite}">${a.gravite === 'grave' ? '⛔' : a.gravite === 'attention' ? '⚠' : 'ℹ'} ${esc(a.classe)} · ${esc(a.matiere)} : ${esc(a.message)}</div>`).join('')}` : '<p class="msg ok">Aucune alerte sur les programmes.</p>'}
      ${estAdm() ? `<h3 style="margin-top:14px">Matières et programmes</h3><div class="barre">${(P.matieres || []).map(m => `<label class="petit">${esc(m.nom)} <select data-mdisc="${m.id}">${opt('', '— à relier —', !m.discipline)}${Object.entries(DISC).map(([k, v]) => opt(k, v, m.discipline === k)).join('')}</select></label>`).join('')}</div>
        <p class="petit doux">En 6e, SVT, physique-chimie et technologie relèvent automatiquement de « Sciences et technologie ».</p>` : ''}
      <h3 style="margin-top:14px">Textes de référence</h3>
      <p class="petit">Vérifiés sur éduscol et le Bulletin officiel. Un texte officiel ne se modifie pas dans l’appli : sa mise à jour se fait après vérification sur le BO.</p>
      ${niveaux.map(n => `<h4 style="margin:10px 0 4px">${n}</h4><div class="tablewrap"><table><thead><tr><th>Discipline</th><th>Texte</th><th>S’applique</th><th></th></tr></thead><tbody>
        ${l.filter(p => p.niveau === n).map(p => `<tr style="${p.actif ? '' : 'opacity:.5'}"><td>${esc(DISC[p.discipline] || p.discipline)}</td><td>${esc(p.reference)}${p.officiel ? '' : ' <span class="pg-tag att">non officiel</span>'}${p.note ? `<br><span class="petit doux">${esc(p.note)}</span>` : ''}</td>
          <td class="petit">${p.rentree_fin ? `rentrées ${p.rentree_debut} à ${p.rentree_fin}` : `depuis la rentrée ${p.rentree_debut}`}</td>
          <td>${p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener">source ↗</a>` : ''}${estAdm() ? ` <button class="b danger" data-pactif="${p.id}">${p.actif ? 'Désactiver' : 'Réactiver'}</button>` : ''}</td></tr>`).join('')}</tbody></table></div>`).join('')}
      ${estAdm() ? `<div class="pg-form"><h3>Ajouter un repère interne (non officiel)</h3><div class="barre">
        <select id="pr-disc">${Object.entries(DISC).map(([k, v]) => opt(k, v)).join('')}</select><select id="pr-niv">${niveaux.map(n => opt(n, n)).join('')}</select>
        <input id="pr-ref" placeholder="Référence (ex. progression commune du collège)"><input type="number" id="pr-deb" style="width:90px" value="${new Date().getFullYear()}" title="Rentrée de début"></div>
        <button class="b sec" id="pr-ajout">Ajouter</button></div>` : ''}`;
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
    document.querySelectorAll('[data-fcours]').forEach(s => s.onchange = async () => { if (!s.value) return; const f = d.fiches.find(x => x.id === s.dataset.fcours), c = d.cours.find(x => x.id === s.value), ct = c.cahier || {};
      const r = await sb.rpc('ecrire_cahier', { p_cours: c.id, p_contenu: ct.contenu || [f.titre, f.objectifs].filter(Boolean).join(' — '), p_devoirs: ct.devoirs || null, p_devoirs_pour: ct.devoirs_pour || null, p_fiche: f.id, p_documents: f.documents || [] });
      dire(r.error ? 'err' : 'ok', r.error ? erreur(r.error) : `Fiche reportée dans le cahier de textes du ${quand(c.debut)}.`); recharger(); });
    // Cahier
    document.querySelectorAll('[data-cenreg]').forEach(b => b.onclick = async () => { const id = b.dataset.cenreg, c = d.cours.find(x => x.id === id), ct = c.cahier || {};
      const r = await sb.rpc('ecrire_cahier', { p_cours: id, p_contenu: $(`[data-ccontenu="${id}"]`).value, p_devoirs: $(`[data-cdevoirs="${id}"]`).value, p_devoirs_pour: $(`[data-cpour="${id}"]`).value || null, p_fiche: ct.fiche_id || null, p_documents: ct.documents || [] });
      dire(r.error ? 'err' : 'ok', r.error ? erreur(r.error) : 'Cahier de textes enregistré.'); recharger(); });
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
    // Validation
    const valider = async (id, decision) => { const com = ($(`[data-vcom="${id}"]`) || {}).value || '';
      const r = await sb.rpc('valider_progression', { p_ens: id, p_decision: decision, p_commentaire: com.trim() || null });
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
