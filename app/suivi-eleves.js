// Luqmân Campus — étape 13 : résultats de la classe et dossier de l'élève (suivi, socle du brevet, Pix, orientation), stages, rencontres parents-professeurs.
// Chargé après le script principal : il ajoute ses onglets (ONGLETS, VUES, LIENS, LOAD).
// Les familles n'ont pas encore d'espace : les vœux et les souhaits de rendez-vous sont saisis par l'établissement.
(function () {
  const { LOAD, insererOnglet } = window.LCVS;
  const { refaire, estReseau } = window.LCVS.outils;
  const O = window.LCVS.notesOutils, N = O.N;
  const css = document.createElement('style');
  css.textContent = `
    .s13-ligne { display:flex; flex-wrap:wrap; gap:6px 12px; align-items:center; padding:8px 0; border-bottom:1px solid var(--filet); font-size:14px; } .s13-ligne:last-child { border-bottom:0; }
    .s13-ligne .s13-t { flex:1 1 220px; } .s13-ligne small { display:block; color:var(--doux); }
    .s13-form { background:#faf7ef; border:1px solid var(--filet); border-radius:12px; padding:12px; margin:10px 0; }
    .s13-mini { padding:4px 9px !important; font-size:12.5px !important; font-weight:600 !important; }
    .s13-grille { display:grid; grid-template-columns:repeat(auto-fit,minmax(230px,1fr)); gap:8px; } .s13-grille label { display:flex; flex-direction:column; font-size:13px; color:var(--doux); gap:2px; }
  `;
  document.head.appendChild(css);

  const jjmmaa = d => d ? String(d).slice(0, 10).split('-').reverse().join('/') : '';
  const traduire = m => /stages_eleves.*check/i.test(m) ? 'Le stage ne peut pas durer plus de 60 jours, et la fin doit suivre le début.'
    : /violates check constraint/i.test(m) ? 'Une valeur saisie est refusée (longueur, format ou date hors limites). Vérifiez les champs.' : m;
  const erreurMsg = e => estReseau(e) ? 'Pas de connexion : cet écran a besoin du réseau.' : traduire(e.message || String(e));
  // Après une erreur, l'écran est redessiné depuis le serveur : on garde ce que la personne avait saisi.
  const garder = () => { const o = {}; document.querySelectorAll('#vue [id]').forEach(e => { if (e.type === 'checkbox') o[e.id] = e.checked; else if ('value' in e) o[e.id] = e.value; }); return o; };
  const rendre = o => Object.entries(o).forEach(([id, v]) => { const e = document.getElementById(id); if (!e) return; if (e.type === 'checkbox') e.checked = v; else e.value = v; });
  const tag = (t, c) => `<span class="tag ${c || ''}">${esc(t)}</span>`;
  const aujourdhui = () => new Date().toLocaleDateString('sv', { timeZone: 'Europe/Paris' });
  const nomEl = e => `${e.nom} ${e.prenom}`;
  const optEl = (liste, sel) => liste.map(e => `<option value="${esc(e.id)}" ${e.id === sel ? 'selected' : ''}>${esc(nomEl(e))}</option>`).join('');
  const VOIES = { seconde_generale_techno: '2de générale et technologique', seconde_pro: '2de professionnelle', cap: 'CAP (1re année)', apprentissage: 'Apprentissage', redoublement: 'Redoublement', autre: 'Autre' };
  const PROJETS = { aucun: 'Aucun', ppre: 'PPRE', pap: 'PAP', pps: 'PPS', pai: 'PAI', autre: 'Autre' };
  const COMPOSANTES = { langue_francaise: 'Langue française (oral et écrit)', langues_etrangeres: 'Langues étrangères et régionales', langages_maths_sciences: 'Langages mathématiques, scientifiques, informatiques',
    langages_arts_corps: 'Langages des arts et du corps', methodes_outils: 'Méthodes et outils pour apprendre', formation_personne_citoyen: 'Formation de la personne et du citoyen',
    systemes_naturels_techniques: 'Systèmes naturels et systèmes techniques', representations_monde: 'Représentations du monde et activité humaine' };
  const NIVEAUX = { 1: 'Insuffisante (10 pts)', 2: 'Fragile (25 pts)', 3: 'Satisfaisante (40 pts)', 4: 'Très bonne (50 pts)' };
  const PTS = { 1: 10, 2: 25, 3: 40, 4: 50 };
  const VOIES_BREVET = { dnb_general: 'Diplôme national du brevet (série générale)', dnb_professionnel: 'Diplôme national du brevet (série professionnelle)', cfg: 'Certificat de formation générale' };
  const TYPES_PIX = { sensibilisation: 'Attestation de sensibilisation (6e)', parcours_ia: 'Parcours intelligence artificielle (4e)', certification: 'Certification Pix (3e)' };
  const TYPES_STAGE = { decouverte: 'Stage de découverte', troisieme: 'Stage de 3e' };
  const classesPerso = () => S.classes.slice().sort((a, b) => String(a.nom).localeCompare(String(b.nom), 'fr', { numeric: true }));
  const elevesDe = c => S.eleves.filter(e => e.classe_id === c && !e.deleted_at).sort((a, b) => nomEl(a).localeCompare(nomEl(b), 'fr'));
  const P13 = {};
  window.__LC.P13 = P13;

  // =====================================================================
  // 1) Résultats de la classe et dossier de l'élève
  // =====================================================================
  const R = { classe: '', liste: [], erreur: '', dossier: null, fiche: null, err: '', formPix: false, brPix: null, confirmer: '' };
  P13.R = R;
  async function chargerResultats() {
    await O.chargerBase();
    if (!S.classes.some(c => c.id === R.classe)) R.classe = (classesPerso()[0] || {}).id || '';
    R.liste = []; R.erreur = ''; R.fiche = null;
    if (R.classe) {
      const t = await sb.rpc('tableau_resultats', { p_classe: R.classe });
      if (t.error) R.erreur = erreurMsg(t.error); else R.liste = t.data || [];
    }
    if (R.dossier) { const f = await sb.rpc('fiche_suivi_eleve', { p_eleve: R.dossier }); if (f.error) { dire('err', erreurMsg(f.error)); R.dossier = null; } else R.fiche = f.data; }
  }
  const anneeActive = () => R.fiche && (R.fiche.annees || []).find(a => a.active);
  function vueDossier() {
    const f = R.fiche, a = anneeActive();
    if (!f || !a) return '<p class="doux">Aucune année scolaire active.</p>';
    const s = a.suivi || { redoublant: false, projet_accompagnement: 'aucun' }, soc = (a.socle && a.socle.composantes) || {}, total = Object.values(soc).reduce((t, n) => t + (PTS[n] || 0), 0);
    const vx = ph => [1, 2, 3].map(r => (a.voeux.find(v => v.phase === ph && v.rang === r) || {}).voie || '');
    const dec = ph => a.decisions.find(d => d.phase === ph) || {};
    const selVoie = (id, v) => `<select id="${id}"><option value="">—</option>${Object.entries(VOIES).map(([k, l]) => `<option value="${k}" ${v === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
    const bloc = ph => { const d = dec(ph), v = vx(ph);
      return `<div class="s13-form"><h4>${ph === 'provisoire' ? 'Orientation provisoire (2e trimestre)' : 'Orientation définitive (3e trimestre)'}</h4>
        <div class="s13-grille">${[0, 1, 2].map(i => `<label>Vœu ${i + 1} de la famille${selVoie(`o-${ph}-v${i + 1}`, v[i])}</label>`).join('')}
          <label>Proposition du conseil de classe${selVoie(`o-${ph}-prop`, d.proposition_conseil)}</label>
          <label>Avis du conseil<input id="o-${ph}-avis" maxlength="300" value="${esc(d.avis_conseil || '')}"></label>
          ${N.droits.admin ? `<label>Décision du chef d’établissement${selVoie(`o-${ph}-dec`, d.decision)}</label><label>Date de la décision<input type="date" id="o-${ph}-date" max="${aujourdhui()}" value="${esc(d.decision_le || '')}"></label>`
            : `<label>Décision (direction)<span>${d.decision ? esc(VOIES[d.decision]) + (d.decision_le ? ' — ' + esc(jjmmaa(d.decision_le)) : '') : 'pas encore prise'}</span></label>`}</div>
        <div class="barre"><button class="b" data-o-ok="${ph}">Enregistrer</button></div></div>`; };
    const pix = a.pix.map(p => `<div class="s13-ligne"><span class="s13-t"><b>${esc(TYPES_PIX[p.type] || p.type)}</b><small>${esc(jjmmaa(p.date))}${p.score != null ? ' · score ' + Number(p.score) : ''}${p.niveau_global != null ? ' · niveau ' + Number(p.niveau_global) : ''}</small></span>
      <button class="b danger s13-mini" data-pix-suppr="${esc(p.id)}">${R.confirmer === p.id ? 'Confirmer ?' : 'Supprimer'}</button></div>`).join('');
    const bp = R.brPix || {};
    const autres = (f.annees || []).filter(x => !x.active && (x.suivi || x.socle || x.voeux.length || x.decisions.length || x.pix.length)).map(x => `<div class="s13-ligne"><span class="s13-t"><b>${esc(x.libelle)}</b>
      <small>${x.suivi ? (x.suivi.redoublant ? 'Redoublant · ' : '') + esc(x.suivi.etablissement_precedent || '') : ''}${x.socle ? ' · socle ' + Number(x.socle.total) + ' / 400' : ''}${x.decisions.map(d => ' · décision : ' + esc(VOIES[d.decision] || '—')).join('')}</small></span></div>`).join('');
    return `<div class="carte"><div class="barre"><button class="b sec" id="d-retour">‹ Résultats de la classe</button><h2 style="margin:0">${esc(f.eleve.nom)} ${esc(f.eleve.prenom)} · ${esc(f.eleve.classe || '')}</h2></div>
      ${R.err ? `<div class="msg err">${esc(R.err)}</div>` : ''}
      <div class="s13-form"><h4>Suivi de l’année</h4><div class="s13-grille">
        <label><span><input type="checkbox" id="s-redoublant" ${s.redoublant ? 'checked' : ''}> Redoublant</span></label>
        <label>Établissement précédent<input id="s-etab" maxlength="120" value="${esc(s.etablissement_precedent || '')}"></label>
        <label>Projet d’accompagnement<select id="s-projet">${Object.entries(PROJETS).map(([k, l]) => `<option value="${k}" ${s.projet_accompagnement === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
        <label>Observations<input id="s-obs" maxlength="500" value="${esc(s.observations || '')}"></label></div>
        <p class="doux">Donnée sensible : le type de projet n’est visible que de la direction, du CPE et du professeur principal.</p>
        <div class="barre"><button class="b" id="s-ok">Enregistrer</button></div></div>
      <div class="s13-form"><h4>Socle commun (brevet) — total ${total} / 400</h4><div class="s13-grille">${Object.entries(COMPOSANTES).map(([k, l]) => `<label>${esc(l)}<select data-socle="${k}"><option value="">—</option>${Object.entries(NIVEAUX).map(([n, t]) => `<option value="${n}" ${soc[k] === Number(n) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`).join('')}</div>
        <div class="barre"><label class="doux">Voie <select id="b-voie"><option value="">—</option>${Object.entries(VOIES_BREVET).map(([k, l]) => `<option value="${k}" ${a.brevet && a.brevet.voie === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
          <button class="b" id="b-ok">Enregistrer la voie</button></div>
        <p class="doux">Les épreuves du brevet ne sont pas enregistrées ici : seulement le socle et la voie de présentation.</p></div>
      <div class="s13-form"><h4>Compétences numériques (Pix)</h4>${pix || '<p class="doux">Aucun résultat saisi.</p>'}
        ${R.formPix ? `<div class="s13-grille"><label>Type<select id="px-type">${Object.entries(TYPES_PIX).map(([k, l]) => `<option value="${k}" ${bp.type === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
          <label>Date<input type="date" id="px-date" max="${aujourdhui()}" value="${esc(bp.date || aujourdhui())}"></label>
          <label>Score (0 à 1024)<input type="number" id="px-score" min="0" max="1024" value="${esc(bp.score || '')}"></label>
          <label>Niveau global (0 à 8)<input type="number" id="px-niveau" min="0" max="8" value="${esc(bp.niveau || '')}"></label></div>
          <div class="barre"><button class="b" id="px-ok">Ajouter</button><button class="b sec" id="px-annul">Annuler</button></div>` : '<div class="barre"><button class="b sec" id="px-nouveau">＋ Résultat Pix</button></div>'}</div>
      ${bloc('provisoire')}${bloc('definitif')}
      ${autres ? `<div class="s13-form"><h4>Années précédentes</h4>${autres}</div>` : ''}</div>`;
  }
  function vueResultats() {
    if (R.dossier && R.fiche) return `${msg()}${vueDossier()}`;
    const lignes = R.liste.map(e => `<tr><td>${e.rang != null ? Number(e.rang) : '—'}</td><td>${esc(e.nom)} ${esc(e.prenom)}</td><td>${e.moyenne != null ? Number(e.moyenne).toFixed(2).replace('.', ',') : '—'}</td>
      <td>${e.redoublant ? 'Oui' : ''}</td><td>${esc(e.etablissement_precedent || '')}</td><td>${e.projet_accompagnement !== 'aucun' ? esc((PROJETS[e.projet_accompagnement] || '').toString()) : ''}</td>
      <td>${Number(e.socle_composantes) ? Number(e.socle_total) + ' / 400' + (Number(e.socle_composantes) < 8 ? ' (incomplet)' : '') : ''}</td>
      <td><button class="b sec s13-mini" data-d-ouvrir="${esc(e.eleve_id)}">Dossier</button></td></tr>`).join('');
    return `${msg()}<div class="carte"><h2>Résultats et orientation</h2><p class="doux">Réservé à la direction, au CPE et au professeur principal de la classe. La moyenne générale et le rang viennent des notes.</p>
      <div class="barre"><select id="r-classe">${classesPerso().map(c => `<option value="${esc(c.id)}" ${c.id === R.classe ? 'selected' : ''}>${esc(c.nom)}</option>`).join('')}</select></div>
      ${R.erreur ? `<div class="msg err">${esc(R.erreur)}</div>` : lignes ? `<div class="tablewrap"><table><thead><tr><th>Rang</th><th>Élève</th><th>Moyenne</th><th>Redoublant</th><th>Établissement précédent</th><th>Projet</th><th>Socle</th><th></th></tr></thead><tbody>${lignes}</tbody></table></div>` : '<p class="doux">Aucun élève dans cette classe.</p>'}</div>`;
  }
  async function enregistrer(table, cle, ligne, onConflict) {
    const x = await sb.from(table).select('id').match(cle).maybeSingle();
    if (x.error) return x;
    return x.data ? sb.from(table).update(ligne).eq('id', x.data.id) : sb.from(table).insert({ ...cle, ...ligne });
  }
  function liensResultats() {
    const rech = async () => { await chargerResultats(); refaire(); };
    const cl = $('#r-classe'); if (cl) cl.onchange = async () => { R.classe = cl.value; await rech(); };
    document.querySelectorAll('[data-d-ouvrir]').forEach(b => b.onclick = async () => { R.dossier = b.dataset.dOuvrir; R.err = ''; S.message = null; await rech(); });
    const ret = $('#d-retour'); if (ret) ret.onclick = async () => { R.dossier = null; S.message = null; await rech(); };
    if (!R.dossier || !R.fiche) return;
    const a = anneeActive(), el = R.dossier;
    const fin = async (r, ok) => { if (r.error) { const sn = garder(); R.err = erreurMsg(r.error); refaire(); return rendre(sn); } R.err = ''; dire('ok', ok); await rech(); };
    $('#s-ok').onclick = async () => fin(await enregistrer('suivi_annuel_eleves', { eleve_id: el, annee_id: a.annee_id }, { redoublant: $('#s-redoublant').checked, etablissement_precedent: $('#s-etab').value.trim() || null, projet_accompagnement: $('#s-projet').value, observations: $('#s-obs').value.trim() || null }), 'Suivi enregistré.');
    document.querySelectorAll('[data-socle]').forEach(s => s.onchange = async () => {
      const comp = s.dataset.socle;
      const r = s.value ? await enregistrer('socle_brevet', { eleve_id: el, annee_id: a.annee_id, composante: comp }, { niveau: Number(s.value) }) : await sb.from('socle_brevet').delete().match({ eleve_id: el, annee_id: a.annee_id, composante: comp });
      await fin(r, 'Socle enregistré.'); });
    $('#b-ok').onclick = async () => { const v = $('#b-voie').value;
      fin(v ? await enregistrer('brevet_fiches', { eleve_id: el, annee_id: a.annee_id }, { voie: v }) : await sb.from('brevet_fiches').delete().match({ eleve_id: el, annee_id: a.annee_id }), 'Voie enregistrée.'); };
    const pn = $('#px-nouveau'); if (pn) pn.onclick = () => { R.formPix = true; R.brPix = null; refaire(); };
    const pa = $('#px-annul'); if (pa) pa.onclick = () => { R.formPix = false; refaire(); };
    const pok = $('#px-ok'); if (pok) pok.onclick = async () => {
      R.brPix = { type: $('#px-type').value, date: $('#px-date').value, score: $('#px-score').value, niveau: $('#px-niveau').value };
      const ligne = { eleve_id: el, annee_id: a.annee_id, type: R.brPix.type, date_passage: R.brPix.date, score: R.brPix.score === '' ? null : Number(R.brPix.score), niveau_global: R.brPix.niveau === '' ? null : Number(R.brPix.niveau) };
      const r = await sb.from('pix_resultats').insert(ligne); if (r.error) { R.err = /unique|duplicate/i.test(r.error.message) ? 'Ce résultat est déjà enregistré à cette date.' : erreurMsg(r.error); const sn = garder(); refaire(); return rendre(sn); }
      R.formPix = false; R.brPix = null; R.err = ''; dire('ok', 'Résultat Pix ajouté.'); await rech(); };
    document.querySelectorAll('[data-pix-suppr]').forEach(b => b.onclick = async () => {
      if (R.confirmer !== b.dataset.pixSuppr) { R.confirmer = b.dataset.pixSuppr; return refaire(); }
      R.confirmer = ''; await fin(await sb.from('pix_resultats').delete().eq('id', b.dataset.pixSuppr), 'Résultat supprimé.'); });
    document.querySelectorAll('[data-o-ok]').forEach(b => b.onclick = async () => {
      const ph = b.dataset.oOk, avec = !!$(`#o-${ph}-dec`);
      const r = await sb.rpc('enregistrer_orientation', { p_eleve: el, p_phase: ph, p_voeux: [1, 2, 3].map(n => $(`#o-${ph}-v${n}`).value), p_proposition: $(`#o-${ph}-prop`).value || null, p_avis: $(`#o-${ph}-avis`).value.trim() || null,
        p_decision: avec ? ($(`#o-${ph}-dec`).value || null) : null, p_decision_le: avec ? ($(`#o-${ph}-date`).value || null) : null, p_avec_decision: avec });
      await fin(r, 'Orientation enregistrée.'); });
  }

  // =====================================================================
  // 2) Stages
  // =====================================================================
  const T = { stages: [], entreprises: [], classe: '', form: null, formE: null, err: '', errE: '', confirmer: '' };
  P13.T = T;
  async function chargerStages() {
    await O.chargerBase();
    if (!S.classes.some(c => c.id === T.classe)) T.classe = (classesPerso().find(c => c.niveau === '3e') || classesPerso()[0] || {}).id || '';
    const [s, e] = await Promise.all([sb.from('stages_eleves').select('id,eleve_id,type,entreprise_id,debut,fin,tuteur_nom,convention_signee,rapport_rendu,observations').order('debut', { ascending: false }),
      sb.from('entreprises_stage').select('id,nom,secteur,ville,adresse,contact_nom,contact_tel,contact_mail').order('nom')]);
    if (s.error) dire('err', erreurMsg(s.error)); T.stages = s.error ? [] : s.data || [];
    T.entreprises = e.error ? [] : e.data || [];
  }
  const nomEntreprise = id => (T.entreprises.find(e => e.id === id) || {}).nom || '—';
  const eleveParId = id => S.eleves.find(e => e.id === id);
  function vueStages() {
    const f = T.form, b = f || {};
    const form = f ? `<div class="s13-form"><h3>${f.id ? 'Modifier le stage' : 'Nouveau stage'}</h3>${T.err ? `<div class="msg err">${esc(T.err)}</div>` : ''}<div class="s13-grille">
      <label>Classe<select id="st-classe">${classesPerso().map(c => `<option value="${esc(c.id)}" ${c.id === (b.classe || T.classe) ? 'selected' : ''}>${esc(c.nom)}</option>`).join('')}</select></label>
      <label>Élève<select id="st-eleve" ${f.id ? 'disabled' : ''}>${optEl(elevesDe(b.classe || T.classe), b.eleve)}</select></label>
      <label>Type<select id="st-type" ${f.id ? 'disabled' : ''}>${Object.entries(TYPES_STAGE).map(([k, l]) => `<option value="${k}" ${b.type === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
      <label>Entreprise<select id="st-ent"><option value="">—</option>${T.entreprises.map(e => `<option value="${esc(e.id)}" ${e.id === b.ent ? 'selected' : ''}>${esc(e.nom)}${e.ville ? ' (' + esc(e.ville) + ')' : ''}</option>`).join('')}</select></label>
      <label>Début<input type="date" id="st-debut" value="${esc(b.debut || '')}"></label><label>Fin<input type="date" id="st-fin" value="${esc(b.fin || '')}"></label>
      <label>Tuteur<input id="st-tuteur" maxlength="120" value="${esc(b.tuteur || '')}"></label><label>Observations<input id="st-obs" maxlength="500" value="${esc(b.obs || '')}"></label>
      <label><span><input type="checkbox" id="st-conv" ${b.conv ? 'checked' : ''}> Convention signée</span></label><label><span><input type="checkbox" id="st-rapport" ${b.rapport ? 'checked' : ''}> Rapport rendu</span></label></div>
      <div class="barre"><button class="b" id="st-ok">Enregistrer</button><button class="b sec" id="st-annul">Annuler</button></div></div>` : '';
    const fe = T.formE ? `<div class="s13-form"><h3>${T.formE.id ? 'Modifier l’entreprise' : 'Nouvelle entreprise'}</h3>${T.errE ? `<div class="msg err">${esc(T.errE)}</div>` : ''}<div class="s13-grille">
      ${[['nom', 'Nom', 120], ['secteur', 'Secteur', 80], ['ville', 'Ville', 80], ['adresse', 'Adresse', 200], ['contact_nom', 'Contact', 120], ['contact_tel', 'Téléphone', 30], ['contact_mail', 'Courriel', 120]].map(([k, l, m]) => `<label>${l}<input id="en-${k}" maxlength="${m}" value="${esc(T.formE[k] || '')}"></label>`).join('')}</div>
      <p class="doux">Ce sont des coordonnées professionnelles de contact : n’y mets rien de personnel.</p>
      <div class="barre"><button class="b" id="en-ok">Enregistrer</button><button class="b sec" id="en-annul">Annuler</button></div></div>` : '';
    const lignes = T.stages.map(s => { const e = eleveParId(s.eleve_id) || {}; return `<div class="s13-ligne"><span class="s13-t"><b>${esc(nomEl(e) || '—')} · ${esc(nomClasse(e.classe_id))}</b>
      <small>${esc(TYPES_STAGE[s.type] || s.type)} · ${esc(jjmmaa(s.debut))} → ${esc(jjmmaa(s.fin))} · ${esc(nomEntreprise(s.entreprise_id))}${s.tuteur_nom ? ' · tuteur ' + esc(s.tuteur_nom) : ''}</small></span>
      ${s.convention_signee ? tag('Convention signée', 'ok') : tag('Convention à signer', 'att')}${s.rapport_rendu ? tag('Rapport rendu', 'ok') : ''}
      <button class="b sec s13-mini" data-st-edit="${esc(s.id)}">Modifier</button><button class="b danger s13-mini" data-st-suppr="${esc(s.id)}">${T.confirmer === s.id ? 'Confirmer ?' : 'Supprimer'}</button></div>`; }).join('');
    const ents = T.entreprises.map(e => `<div class="s13-ligne"><span class="s13-t"><b>${esc(e.nom)}</b><small>${esc([e.secteur, e.ville, e.contact_nom, e.contact_tel, e.contact_mail].filter(Boolean).join(' · '))}</small></span>
      <button class="b sec s13-mini" data-en-edit="${esc(e.id)}">Modifier</button><button class="b danger s13-mini" data-en-suppr="${esc(e.id)}">${T.confirmer === 'e' + e.id ? 'Confirmer ?' : 'Supprimer'}</button></div>`).join('');
    return `${msg()}<div class="carte"><h2>Stages</h2><p class="doux">Stages de découverte et de 3e. Réservé à la vie scolaire et aux professeurs principaux.</p>
      ${f ? '' : '<div class="barre"><button class="b" id="st-nouveau">＋ Stage</button></div>'}${form}${lignes || '<p class="doux">Aucun stage enregistré.</p>'}</div>
      <div class="carte"><h3>Entreprises</h3>${T.formE ? '' : '<div class="barre"><button class="b sec" id="en-nouveau">＋ Entreprise</button></div>'}${fe}${ents || '<p class="doux">Aucune entreprise.</p>'}</div>`;
  }
  function liensStages() {
    const rech = async () => { await chargerStages(); refaire(); };
    const nv = $('#st-nouveau'); if (nv) nv.onclick = () => { T.form = { classe: T.classe }; T.err = ''; refaire(); };
    document.querySelectorAll('[data-st-edit]').forEach(b => b.onclick = () => { const s = T.stages.find(x => x.id === b.dataset.stEdit), e = eleveParId(s.eleve_id) || {};
      T.form = { id: s.id, classe: e.classe_id, eleve: s.eleve_id, type: s.type, ent: s.entreprise_id, debut: s.debut, fin: s.fin, tuteur: s.tuteur_nom, obs: s.observations, conv: s.convention_signee, rapport: s.rapport_rendu }; T.err = ''; refaire(); });
    document.querySelectorAll('[data-st-suppr]').forEach(b => b.onclick = async () => {
      if (T.confirmer !== b.dataset.stSuppr) { T.confirmer = b.dataset.stSuppr; return refaire(); }
      T.confirmer = ''; const r = await sb.from('stages_eleves').delete().eq('id', b.dataset.stSuppr); dire(r.error ? 'err' : 'ok', r.error ? erreurMsg(r.error) : 'Stage supprimé.'); await rech(); });
    const lireStage = () => ({ type: $('#st-type').value, ent: $('#st-ent').value, debut: $('#st-debut').value, fin: $('#st-fin').value, tuteur: $('#st-tuteur').value, obs: $('#st-obs').value, conv: $('#st-conv').checked, rapport: $('#st-rapport').checked });
    const cl = $('#st-classe'); if (cl) cl.onchange = () => { T.classe = cl.value; T.form = { ...T.form, ...lireStage(), classe: cl.value, eleve: '' }; refaire(); };
    const an = $('#st-annul'); if (an) an.onclick = () => { T.form = null; T.err = ''; refaire(); };
    const ok = $('#st-ok'); if (ok) ok.onclick = async () => {
      const f = T.form, v = { eleve: $('#st-eleve').value, type: $('#st-type').value, ent: $('#st-ent').value, debut: $('#st-debut').value, fin: $('#st-fin').value, tuteur: $('#st-tuteur').value, obs: $('#st-obs').value, conv: $('#st-conv').checked, rapport: $('#st-rapport').checked };
      T.form = { ...f, ...v };
      if (!v.eleve) { T.err = 'Choisissez un élève.'; return refaire(); }
      if (!v.debut || !v.fin) { T.err = 'Indiquez les dates du stage.'; return refaire(); }
      if (v.fin < v.debut) { T.err = 'La fin du stage est avant son début.'; return refaire(); }
      const ligne = { entreprise_id: v.ent || null, debut: v.debut, fin: v.fin, tuteur_nom: v.tuteur.trim() || null, observations: v.obs.trim() || null, convention_signee: v.conv, rapport_rendu: v.rapport };
      const r = f.id ? await sb.from('stages_eleves').update(ligne).eq('id', f.id) : await sb.from('stages_eleves').insert({ ...ligne, eleve_id: v.eleve, type: v.type });
      if (r.error) { T.err = /unique|duplicate/i.test(r.error.message) ? 'Cet élève a déjà un stage de ce type cette année.' : erreurMsg(r.error); return refaire(); }
      T.form = null; T.err = ''; dire('ok', 'Stage enregistré.'); await rech(); };
    const en = $('#en-nouveau'); if (en) en.onclick = () => { T.formE = {}; T.errE = ''; refaire(); };
    document.querySelectorAll('[data-en-edit]').forEach(b => b.onclick = () => { T.formE = { ...T.entreprises.find(x => x.id === b.dataset.enEdit) }; T.errE = ''; refaire(); });
    document.querySelectorAll('[data-en-suppr]').forEach(b => b.onclick = async () => {
      if (T.confirmer !== 'e' + b.dataset.enSuppr) { T.confirmer = 'e' + b.dataset.enSuppr; return refaire(); }
      T.confirmer = ''; const r = await sb.from('entreprises_stage').delete().eq('id', b.dataset.enSuppr); dire(r.error ? 'err' : 'ok', r.error ? erreurMsg(r.error) : 'Entreprise supprimée.'); await rech(); });
    const ea = $('#en-annul'); if (ea) ea.onclick = () => { T.formE = null; T.errE = ''; refaire(); };
    const eo = $('#en-ok'); if (eo) eo.onclick = async () => {
      const v = {}; ['nom', 'secteur', 'ville', 'adresse', 'contact_nom', 'contact_tel', 'contact_mail'].forEach(k => { v[k] = $('#en-' + k).value; }); T.formE = { ...T.formE, ...v };
      if (!v.nom.trim()) { T.errE = 'Indiquez le nom de l’entreprise.'; return refaire(); }
      const ligne = {}; Object.keys(v).forEach(k => { ligne[k] = v[k].trim() || null; });
      const r = T.formE.id ? await sb.from('entreprises_stage').update(ligne).eq('id', T.formE.id) : await sb.from('entreprises_stage').insert(ligne);
      if (r.error) { T.errE = /contact_tel/.test(r.error.message) ? 'Téléphone : chiffres, espaces et + ( ) . - seulement.' : /contact_mail/.test(r.error.message) ? 'Courriel invalide.' : erreurMsg(r.error); return refaire(); }
      T.formE = null; T.errE = ''; dire('ok', 'Entreprise enregistrée.'); await rech(); };
  }

  // =====================================================================
  // 3) Rencontres parents-professeurs
  // =====================================================================
  const RC = { sessions: [], profs: [], id: '', prof: '', creneaux: [], form: false, err: '', errR: '', reserver: '', confirmer: '', admin: false };
  P13.RC = RC;
  async function chargerRencontres() {
    await O.chargerBase();
    const dr = await sb.rpc('mes_droits_edt'); RC.admin = !dr.error && !!(dr.data && dr.data.vie_scolaire); RC.moi = !dr.error && dr.data ? dr.data.profil_id : null;
    const s = await sb.from('rencontres_sessions').select('id,titre,jour,debut,fin,duree_min,classe_id').order('jour', { ascending: false });
    RC.sessions = s.error ? [] : s.data || []; if (s.error) dire('err', erreurMsg(s.error));
    if (RC.admin) { const p = await sb.rpc('liste_professeurs'); RC.profs = p.error ? [] : p.data || []; } else RC.profs = [];
    if (!RC.sessions.some(x => x.id === RC.id)) RC.id = '';
    if (!RC.admin) RC.prof = RC.moi || ''; else if (!RC.profs.some(p => p.id === RC.prof)) RC.prof = (RC.profs[0] || {}).id || '';
    RC.creneaux = [];
    if (RC.id && RC.prof) { const c = await sb.rpc('creneaux_rencontre', { p_session: RC.id, p_prof: RC.prof }); if (c.error) dire('err', erreurMsg(c.error)); else RC.creneaux = c.data || []; }
  }
  function vueRencontres() {
    const ses = RC.sessions.find(x => x.id === RC.id);
    const form = RC.form ? `<div class="s13-form"><h3>Nouvelle rencontre</h3>${RC.err ? `<div class="msg err">${esc(RC.err)}</div>` : ''}<div class="s13-grille">
      <label>Titre<input id="rc-titre" maxlength="120" value="${esc((RC.br || {}).titre || '')}"></label><label>Jour<input type="date" id="rc-jour" value="${esc((RC.br || {}).jour || '')}"></label>
      <label>De<input type="time" id="rc-debut" value="${esc((RC.br || {}).debut || '17:00')}"></label><label>À<input type="time" id="rc-fin" value="${esc((RC.br || {}).fin || '19:00')}"></label>
      <label>Durée d’un rendez-vous (min)<input type="number" id="rc-duree" min="5" max="60" value="${esc((RC.br || {}).duree || '10')}"></label>
      <label>Classe (facultatif)<select id="rc-classe"><option value="">Toutes</option>${classesPerso().map(c => `<option value="${esc(c.id)}">${esc(c.nom)}</option>`).join('')}</select></label></div>
      <div class="barre"><button class="b" id="rc-ok">Créer</button><button class="b sec" id="rc-annul">Annuler</button></div></div>` : '';
    const liste = RC.sessions.map(x => `<div class="s13-ligne"><span class="s13-t"><b>${esc(x.titre)}</b><small>${esc(jjmmaa(x.jour))} · ${esc(String(x.debut).slice(0, 5))}–${esc(String(x.fin).slice(0, 5))} · ${Number(x.duree_min)} min${x.classe_id ? ' · ' + esc(nomClasse(x.classe_id)) : ''}</small></span>
      <button class="b sec s13-mini" data-rc-ouvrir="${esc(x.id)}">${RC.id === x.id ? 'Ouverte' : 'Ouvrir'}</button>
      ${RC.admin ? `<button class="b danger s13-mini" data-rc-suppr="${esc(x.id)}">${RC.confirmer === x.id ? 'Confirmer ?' : 'Supprimer'}</button>` : ''}</div>`).join('');
    let detail = '';
    if (ses) {
      const elv = (ses.classe_id ? elevesDe(ses.classe_id) : S.eleves.filter(e => !e.deleted_at)).sort((a, b) => nomEl(a).localeCompare(nomEl(b), 'fr'));
      detail = `<div class="carte"><h3>${esc(ses.titre)}</h3>
        ${RC.admin ? `<div class="barre"><label class="doux">Professeur <select id="rc-prof">${RC.profs.map(p => `<option value="${esc(p.id)}" ${p.id === RC.prof ? 'selected' : ''}>${esc(p.nom)} ${esc(p.prenom)}</option>`).join('')}</select></label></div>` : ''}
        ${RC.errR ? `<div class="msg err">${esc(RC.errR)}</div>` : ''}
        ${RC.creneaux.map(c => `<div class="s13-ligne"><span class="s13-t"><b>${esc(c.creneau)}</b>${c.pris ? `<small>${c.eleve ? esc(c.eleve) : 'Réservé'}${c.statut === 'souhaite' ? ' · souhait à confirmer' : ''}${c.note ? ' · ' + esc(c.note) : ''}</small>` : '<small>Libre</small>'}</span>
          ${c.pris ? (c.rdv_id ? `${c.statut === 'souhaite' ? `<button class="b s13-mini" data-rc-conf="${esc(c.rdv_id)}">Confirmer</button>` : ''}<button class="b danger s13-mini" data-rc-retirer="${esc(c.rdv_id)}">${RC.confirmer === c.rdv_id ? 'Confirmer ?' : 'Retirer'}</button>` : '')
          : RC.reserver === c.creneau ? `<select data-rc-eleve><option value="">Élève…</option>${optEl(elv)}</select><select data-rc-statut><option value="confirme">Confirmé</option><option value="souhaite">Souhait de la famille</option></select><button class="b s13-mini" data-rc-ok="${esc(c.creneau)}">Réserver</button>`
          : `<button class="b sec s13-mini" data-rc-reserver="${esc(c.creneau)}">Réserver</button>`}</div>`).join('') || '<p class="doux">Aucun créneau.</p>'}</div>`;
    }
    return `${msg()}<div class="carte"><h2>Rencontres parents-professeurs</h2><p class="doux">La vie scolaire crée la rencontre et enregistre les souhaits des familles ; chaque professeur voit ses propres rendez-vous.</p>
      ${RC.admin && !RC.form ? '<div class="barre"><button class="b" id="rc-nouveau">＋ Rencontre</button></div>' : ''}${form}${liste || '<p class="doux">Aucune rencontre prévue.</p>'}</div>${detail}`;
  }
  function liensRencontres() {
    const rech = async () => { await chargerRencontres(); refaire(); };
    const nv = $('#rc-nouveau'); if (nv) nv.onclick = () => { RC.form = true; RC.err = ''; RC.br = null; refaire(); };
    const an = $('#rc-annul'); if (an) an.onclick = () => { RC.form = false; refaire(); };
    const ok = $('#rc-ok'); if (ok) ok.onclick = async () => {
      RC.br = { titre: $('#rc-titre').value, jour: $('#rc-jour').value, debut: $('#rc-debut').value, fin: $('#rc-fin').value, duree: $('#rc-duree').value };
      if (!RC.br.titre.trim() || !RC.br.jour) { RC.err = 'Indiquez un titre et un jour.'; return refaire(); }
      if (RC.br.fin <= RC.br.debut) { RC.err = 'L’heure de fin doit suivre l’heure de début.'; return refaire(); }
      const r = await sb.from('rencontres_sessions').insert({ titre: RC.br.titre.trim(), jour: RC.br.jour, debut: RC.br.debut, fin: RC.br.fin, duree_min: Number(RC.br.duree) || 10, classe_id: $('#rc-classe').value || null }).select('id').maybeSingle();
      if (r.error) { RC.err = erreurMsg(r.error); return refaire(); }
      RC.form = false; RC.err = ''; RC.id = r.data ? r.data.id : ''; dire('ok', 'Rencontre créée.'); await rech(); };
    document.querySelectorAll('[data-rc-ouvrir]').forEach(b => b.onclick = async () => { RC.id = b.dataset.rcOuvrir; RC.errR = ''; RC.reserver = ''; S.message = null; await rech(); });
    document.querySelectorAll('[data-rc-suppr]').forEach(b => b.onclick = async () => {
      if (RC.confirmer !== b.dataset.rcSuppr) { RC.confirmer = b.dataset.rcSuppr; return refaire(); }
      RC.confirmer = ''; const r = await sb.from('rencontres_sessions').delete().eq('id', b.dataset.rcSuppr); if (!r.error && RC.id === b.dataset.rcSuppr) RC.id = '';
      dire(r.error ? 'err' : 'ok', r.error ? erreurMsg(r.error) : 'Rencontre supprimée.'); await rech(); });
    const pr = $('#rc-prof'); if (pr) pr.onchange = async () => { RC.prof = pr.value; RC.reserver = ''; await rech(); };
    document.querySelectorAll('[data-rc-reserver]').forEach(b => b.onclick = () => { RC.reserver = b.dataset.rcReserver; RC.errR = ''; refaire(); });
    document.querySelectorAll('[data-rc-ok]').forEach(b => b.onclick = async () => {
      const el = $('[data-rc-eleve]').value; if (!el) { RC.errR = 'Choisissez un élève.'; return refaire(); }
      const r = await sb.rpc('planifier_rdv', { p_session: RC.id, p_prof: RC.prof, p_eleve: el, p_creneau: b.dataset.rcOk, p_statut: $('[data-rc-statut]').value });
      if (r.error) { RC.errR = erreurMsg(r.error); return refaire(); }
      RC.reserver = ''; RC.errR = ''; dire('ok', 'Rendez-vous enregistré.'); await rech(); });
    document.querySelectorAll('[data-rc-conf]').forEach(b => b.onclick = async () => { const r = await sb.rpc('changer_rdv', { p_id: b.dataset.rcConf, p_statut: 'confirme' }); dire(r.error ? 'err' : 'ok', r.error ? erreurMsg(r.error) : 'Rendez-vous confirmé.'); await rech(); });
    document.querySelectorAll('[data-rc-retirer]').forEach(b => b.onclick = async () => {
      if (RC.confirmer !== b.dataset.rcRetirer) { RC.confirmer = b.dataset.rcRetirer; return refaire(); }
      RC.confirmer = ''; const r = await sb.rpc('retirer_rdv', { p_id: b.dataset.rcRetirer }); dire(r.error ? 'err' : 'ok', r.error ? erreurMsg(r.error) : 'Rendez-vous retiré.'); await rech(); });
  }

  // ---------- Branchement ----------
  insererOnglet('resultats', 'Résultats et orientation', 'classes'); insererOnglet('stages', 'Stages', 'resultats'); insererOnglet('rencontres', 'Rencontres', 'stages');
  Object.assign(VUES, { resultats: vueResultats, stages: vueStages, rencontres: vueRencontres });
  Object.assign(LIENS, { resultats: liensResultats, stages: liensStages, rencontres: liensRencontres });
  Object.assign(LOAD, { resultats: chargerResultats, stages: chargerStages, rencontres: chargerRencontres });
})();
