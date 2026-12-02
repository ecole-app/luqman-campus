// Luqmân Campus — étape 9 : récapitulatifs (absences, rubriques), réglage des rubriques de l'appel, carnet de correspondance,
// exclusions de cours du jour (Suivi du jour), punitions et sanctions par type (Tableau de bord), compléments de la fiche élève.
// S'appuie sur window.LCVS (vie-scolaire.js) et sur la fiche élève et le tableau de bord de vie-scolaire-2.js.
(function () {
  const { V, LOAD, insererOnglet } = window.LCVS;
  const { heure, jourParis, jourFr, nomEleve, eleveParId, estReseau, rpc, refaire, lienFiche, heuresTxt } = window.LCVS.outils;
  const W = window.__LC.W;
  const R = { droits: null, params: {}, periodes: [], periode: '', du: null, au: null, classe: '', sub: 'absences',
    f: { nj: false, nr: false, min: 0, tri: 'dj' }, abs: [], rub: [], rubriques: [], toutes: [], moi: false, suiviPour: null,
    carnet: [], carnetClasse: '', pun: [], cumul: [], exclusions: [], fiche: null };
  window.__LC.R = R;

  const opt = (v, l, sel) => `<option value="${esc(v)}" ${sel ? 'selected' : ''}>${esc(l)}</option>`;
  const num = x => String(x).replace('.', ',');
  const moisFr = m => m ? new Date(m + '-15T12:00:00').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }) : '';
  const nomDe = id => { const e = eleveParId(id); return e ? nomEleve(e) : '?'; };
  const ACTIONS = { famille_contactee: 'Famille contactée', courrier: 'Courrier aux responsables', convocation: 'Convocation de la famille',
    equipe_educative: 'Réunion de l’équipe éducative', signalement: 'Signalement à l’autorité académique', autre: 'Autre action' };
  const PARAMS = ['rubriques_compteur_depuis', 'absences_demi_journees_seuil', 'absences_demi_journees_alerte_forte', 'absences_demi_journee_mode',
    'exclusion_delai_accueil_min', 'motifs_absence_legitimes', 'carnet_categories'];
  const MOTIFS = ['Maladie de l’élève', 'Maladie transmissible ou contagieuse d’un membre de la famille', 'Réunion solennelle de famille',
    'Empêchement dû à une difficulté accidentelle des communications', 'Absence temporaire des responsables que l’élève accompagne'];
  const CATEGORIES = ['Information', 'Travail', 'Comportement', 'Absence ou retard', 'Rendez-vous', 'Autre'];
  const P = (k, d) => R.params[k] ?? d;
  const dateOk = d => /^\d{4}-\d{2}-\d{2}$/.test(String(d ?? ''));
  const vs = () => !!(R.droits && R.droits.vie_scolaire);
  const adm = () => !!(R.droits && R.droits.admin);
  const cpe = () => !!(R.droits && R.droits.cpe);   // CPE, direction : alerte légale, suivis d'absentéisme, « non justifiée »
  window.LCVS.estCPE = cpe;

  // Export CSV : point-virgule, BOM pour Excel ; une cellule qui commence par = + - @ est neutralisée (pas de formule).
  const q = v => { let t = String(v ?? ''); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return `"${t.replace(/"/g, '""')}"`; };
  function telecharger(nom, lignes) {
    const blob = new Blob(['﻿' + lignes.map(l => l.map(q).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nom; a.click();
  }

  // Liste des motifs proposés à la justification (fiche élève, suivi du jour) : motifs légitimes de l'art. L. 131-8.
  const dl = document.createElement('datalist'); dl.id = 'lc-motifs'; document.body.appendChild(dl);
  function majMotifs() {
    const l = Array.isArray(P('motifs_absence_legitimes')) ? P('motifs_absence_legitimes') : MOTIFS;
    dl.innerHTML = l.concat(['Autre motif (apprécié par la direction)']).map(m => `<option value="${esc(m)}">`).join('');
  }
  majMotifs();

  const css = document.createElement('style');
  css.textContent = `
    .recap td, .recap th { white-space:nowrap; } .recap td:first-child { white-space:normal; min-width:130px; }
    .carnet-msg { border-bottom:1px solid var(--filet); padding:9px 0; } .carnet-msg:last-child { border-bottom:0; }
    .carnet-msg .t { white-space:pre-wrap; margin:4px 0 0; }
  `;
  document.head.appendChild(css);

  // ---------- Base commune : droits, périodes, réglages ----------
  async function chargerBase() {
    if (!R.droits) { const d = await sb.rpc('mes_droits_vie_scolaire'); R.droits = d.error || !d.data ? { admin: false, cpe: false, vie_scolaire: false, classes_pp: [] } : d.data; }
    if (!R.periodes.length) { const r = await sb.from('periodes').select('id,libelle,debut,fin,annees_scolaires!inner(active)').eq('annees_scolaires.active', true).order('numero'); R.periodes = r.data || []; }
    const p = await sb.from('parametres').select('cle,valeur').in('cle', PARAMS);
    (p.data || []).forEach(x => { R.params[x.cle] = x.valeur; });
    majMotifs();
    if (!R.du) {
      const auj = jourParis(new Date()), per = R.periodes.find(x => auj >= x.debut && auj <= x.fin);
      R.periode = per ? per.id : ''; R.du = per ? per.debut : jourParis(Date.now() - 30 * 86400000); R.au = auj;
    }
  }
  const classesVisibles = () => vs() ? S.classes : S.classes.filter(c => (R.droits?.classes_pp || []).includes(c.id));

  // ---------- Récapitulatifs ----------
  async function chargerAbs() {
    const r = await sb.rpc('recap_absences', { p_debut: R.du, p_fin: R.au, p_classe: R.classe || null });
    R.abs = r.error ? [] : (r.data || []);
    if (r.error) dire('err', estReseau(r.error) ? 'Pas de connexion : le récapitulatif a besoin du réseau.' : r.error.message);
  }
  async function chargerRubriques() { const l = await sb.from('rubriques_appel').select('*').order('ordre'); R.toutes = l.data || []; R.rubriques = R.toutes.filter(x => x.actif); }
  async function chargerRubRecap() {
    const [r] = await Promise.all([sb.rpc('recap_rubriques', { p_debut: R.du, p_fin: R.au, p_classe: R.classe || null, p_moi: R.moi }), chargerRubriques()]);
    R.rub = r.error ? [] : (r.data || []);
    if (r.error) dire('err', estReseau(r.error) ? 'Pas de connexion.' : r.error.message);
  }
  async function chargerRecap() {
    await chargerBase();
    if (R.sub === 'reglages' && !adm()) R.sub = 'absences';
    if (R.sub === 'absences') await chargerAbs(); else if (R.sub === 'rubriques') await chargerRubRecap(); else await chargerRubriques();
  }

  function barreFiltres() {
    const cls = classesVisibles();
    return `<div class="barre"><select id="r-per" title="Période">${R.periodes.map(p => opt(p.id, p.libelle, R.periode === p.id)).join('')}${opt('', 'Dates choisies', !R.periode)}</select>
      <label class="petit">Du <input type="date" id="r-du" value="${esc(R.du)}"></label><label class="petit">au <input type="date" id="r-au" value="${esc(R.au)}"></label>
      <select id="r-classe">${opt('', vs() ? 'Toutes les classes' : 'Mes classes', !R.classe)}${cls.map(c => opt(c.id, c.nom, R.classe === c.id)).join('')}</select>
      <button class="b sec" id="r-ok">Actualiser</button></div>`;
  }
  function listeAbs() {
    let l = R.abs.slice();
    if (R.f.nj) l = l.filter(x => x.dj_non_justifiees > 0);
    if (R.f.nr) l = l.filter(x => x.dj_non_reglees > 0);
    if (R.f.min > 0) l = l.filter(x => x.demi_journees >= R.f.min);
    const tris = { dj: (a, b) => b.demi_journees - a.demi_journees || b.dj_non_justifiees - a.dj_non_justifiees,
      nj: (a, b) => b.dj_non_justifiees - a.dj_non_justifiees || b.demi_journees - a.demi_journees,
      nr: (a, b) => b.dj_non_reglees - a.dj_non_reglees || b.demi_journees - a.demi_journees,
      taux: (a, b) => (Number(b.taux_absence) || 0) - (Number(a.taux_absence) || 0),
      retards: (a, b) => b.retards - a.retards || b.minutes_retard - a.minutes_retard,
      nom: (a, b) => nomDe(a.eleve_id).localeCompare(nomDe(b.eleve_id), 'fr') };
    return l.filter(x => eleveParId(x.eleve_id)).sort(tris[R.f.tri] || tris.dj);
  }
  function vueAbs() {
    const s4 = Number(P('absences_demi_journees_seuil', 4)), s10 = Number(P('absences_demi_journees_alerte_forte', 10));
    const l = listeAbs(), tot = k => l.reduce((t, x) => t + (x[k] || 0), 0);
    const lignes = l.map(x => { const e = eleveParId(x.eleve_id);
      const mx = x.max_dj_nj_mois, alerte = mx >= s10 ? `<span class="tag err">${mx} en ${esc(moisFr(x.mois_max))} · alerte forte</span>`
        : mx >= s4 ? `<span class="tag err">${mx} en ${esc(moisFr(x.mois_max))}</span>` : mx ? `${mx} <span class="petit">(${esc(moisFr(x.mois_max))})</span>` : '0';
      const suivi = (x.dernier_suivi ? `${esc(ACTIONS[x.dernier_suivi] || x.dernier_suivi)} <span class="petit">${jourFr(x.dernier_suivi_le)}</span>` : '<span class="petit">—</span>')
        + ` <button class="lien" data-suivi="${x.eleve_id}">+ action</button>`;
      const form = cpe() && R.suiviPour === x.eleve_id ? `<tr><td colspan="10"><div class="edit"><select id="r-action">${Object.entries(ACTIONS).map(([k, v]) => opt(k, v)).join('')}</select>
        <input id="r-comm" placeholder="Commentaire (qui, quoi, suite prévue)" style="flex:1;min-width:180px"><button class="b" id="r-suivi-ok">Enregistrer l’action</button></div></td></tr>` : '';
      return `<tr><td><button class="lien" data-fiche="${e.id}">${esc(nomEleve(e))}</button></td><td>${esc(nomClasse(e.classe_id))}</td><td><strong>${x.demi_journees}</strong></td>
        <td>${x.dj_non_justifiees ? `<span class="tag err">${x.dj_non_justifiees}</span>` : 0}</td><td>${x.dj_non_reglees ? `<span class="tag att">${x.dj_non_reglees}</span>` : 0}</td>
        <td>${x.heures_absence}</td><td>${x.taux_absence == null ? '—' : num(x.taux_absence) + ' %'}</td><td>${x.retards}${x.minutes_retard ? ` <span class="petit">(${x.minutes_retard} min)</span>` : ''}</td>
        ${cpe() ? `<td>${alerte}</td><td>${suivi}</td>` : ''}</tr>${form}`; }).join('');
    const mode = P('absences_demi_journee_mode', 'un_cours') === 'complete' ? 'seulement si tous les cours de la demi-journée sont manqués' : 'dès qu’un cours est manqué';
    return `<div class="carte"><h2>Récapitulatif des absences</h2>${barreFiltres()}
      <div class="barre"><label class="petit"><input type="checkbox" id="r-nj" ${R.f.nj ? 'checked' : ''}> non justifiées</label><label class="petit"><input type="checkbox" id="r-nr" ${R.f.nr ? 'checked' : ''}> à régler</label>
        <label class="petit">au moins <input type="number" id="r-min" min="0" value="${R.f.min || ''}" style="width:70px"> demi-journées</label>
        <select id="r-tri" title="Tri">${[['dj', 'Tri : demi-journées'], ['nj', 'Tri : non justifiées'], ['nr', 'Tri : à régler'], ['taux', 'Tri : taux'], ['retards', 'Tri : retards'], ['nom', 'Tri : nom']].map(([k, v]) => opt(k, v, R.f.tri === k)).join('')}</select>
        <button class="b" id="r-csv">Exporter (CSV)</button></div>
      <p class="doux">${l.length} élève(s) · ${tot('demi_journees')} demi-journées d’absence, dont ${tot('dj_non_justifiees')} non justifiées et ${tot('dj_non_reglees')} à régler · ${tot('heures_absence')} cours manqués · ${tot('retards')} retards (${tot('minutes_retard')} min)</p>
      ${lignes ? `<div class="tablewrap"><table class="recap"><tr><th>Élève</th><th>Classe</th><th>Demi-journées</th><th>Non justifiées</th><th>À régler</th><th>Cours manqués</th><th>Taux</th><th>Retards</th>${cpe() ? '<th>Non justifiées sur un mois (max)</th><th>Dernière action</th>' : ''}</tr>${lignes}</table></div>` : '<p class="doux">Aucun élève avec ces critères.</p>'}
      <p class="petit">Demi-journée comptée ${mode} (réglable ; pour l’instant le réglage vaut pour ce récapitulatif et les alertes, la fiche élève et les bulletins comptent dès un cours manqué). « À régler » : absence pas encore traitée par la vie scolaire (justifiée ou déclarée non justifiée dans la fiche de l’élève).
      ${cpe() ? `Repère : à partir de ${s4} demi-journées d’absence sans motif légitime ni excuse valable dans le mois, le chef d’établissement saisit l’autorité académique (code de l’éducation, art. L. 131-8) ; seuil d’alerte renforcée : ${s10}.` : ''}${vs() ? '' : ' Tu vois les classes dont tu es professeur principal.'}</p></div>`;
  }
  function vueRubRecap() {
    const cols = R.rubriques, par = {};
    R.rub.forEach(x => { (par[x.eleve_id] = par[x.eleve_id] || {})[x.rubrique_id] = x.nb; });
    const ids = Object.keys(par).filter(id => eleveParId(id)).sort((a, b) => nomDe(a).localeCompare(nomDe(b), 'fr'));
    const cellule = (r, n) => !n ? '' : r.sens === 'positif' ? `<span class="tag ok">${n}</span>` : r.seuil && n >= r.seuil ? `<span class="tag err">${n}</span>` : String(n);
    const lignes = ids.map(id => { const e = eleveParId(id);
      return `<tr><td><button class="lien" data-fiche="${id}">${esc(nomEleve(e))}</button></td><td>${esc(nomClasse(e.classe_id))}</td>${cols.map(r => `<td>${cellule(r, par[id][r.id])}</td>`).join('')}</tr>`; }).join('');
    const depuis = P('rubriques_compteur_depuis');
    return `<div class="carte"><h2>Récapitulatif des rubriques de l’appel</h2>${barreFiltres()}
      <div class="barre"><label class="petit"><input type="checkbox" id="r-moi" ${R.moi ? 'checked' : ''}> seulement mes saisies</label><button class="b" id="r-csv-rub">Exporter (CSV)</button></div>
      ${lignes ? `<div class="tablewrap"><table class="recap"><tr><th>Élève</th><th>Classe</th>${cols.map(r => `<th title="${r.seuil ? 'Seuil : ' + r.seuil : ''}">${esc(r.libelle)}${r.sens === 'positif' ? ' ★' : ''}</th>`).join('')}</tr>${lignes}</table></div>` : '<p class="doux">Aucune saisie sur cette période.</p>'}
      <p class="petit">En rouge : seuil de la rubrique atteint sur la période choisie. ★ : encouragements et valorisations. Le compteur affiché pendant l’appel part du ${dateOk(depuis) ? fr(depuis) : 'début de la période en cours'}.${vs() ? '' : ' Tu vois les élèves de tes classes et tes propres saisies.'}</p></div>`;
  }
  function vueReglages() {
    const l = R.toutes.map(r => `<tr><td><input data-rl="${r.id}" value="${esc(r.libelle)}" maxlength="60" style="min-width:150px"></td>
      <td><select data-rs="${r.id}">${opt('negatif', 'À surveiller', r.sens === 'negatif')}${opt('positif', 'Valorisation', r.sens === 'positif')}</select></td>
      <td><input data-rseuil="${r.id}" type="number" min="1" max="99" value="${r.seuil ?? ''}" style="width:70px"></td><td><input data-rordre="${r.id}" type="number" value="${r.ordre}" style="width:60px"></td>
      <td><label class="petit"><input type="checkbox" data-ractif="${r.id}" ${r.actif ? 'checked' : ''}> active</label></td><td><button class="b sec" data-rsave="${r.id}">Enregistrer</button></td></tr>`).join('');
    const depuis = P('rubriques_compteur_depuis');
    return `<div class="carte"><h2>Rubriques de l’appel</h2>
      ${l ? `<div class="tablewrap"><table><tr><th>Libellé</th><th>Type</th><th>Seuil</th><th>Ordre</th><th></th><th></th></tr>${l}</table></div>` : ''}
      <div class="barre" style="margin-top:8px"><input id="rn-lib" placeholder="Nouvelle rubrique (ex. Bavardages)" maxlength="60" style="flex:1;min-width:160px"><select id="rn-sens">${opt('negatif', 'À surveiller')}${opt('positif', 'Valorisation')}</select>
        <input id="rn-seuil" type="number" min="1" max="99" placeholder="Seuil" style="width:80px"><button class="b" id="rn-ok">Ajouter</button></div>
      <p class="petit">Seuil : nombre de saisies qui fait passer le compteur en rouge (appel, récapitulatif). Une rubrique déjà utilisée ne se supprime pas : décoche « active » pour la retirer de l’appel (l’historique reste).</p></div>
      <div class="carte"><h2>Compteurs et absences</h2><div class="barre">
        <label class="petit">Compteur des rubriques depuis le <input type="date" id="rp-depuis" value="${dateOk(depuis) ? esc(depuis) : ''}"></label><span class="petit">(vide : début de la période en cours)</span></div>
        <div class="barre"><label class="petit">Demi-journée d’absence comptée <select id="rp-mode">${opt('un_cours', 'dès un cours manqué', P('absences_demi_journee_mode', 'un_cours') !== 'complete')}${opt('complete', 'si toute la demi-journée est manquée', P('absences_demi_journee_mode') === 'complete')}</select></label></div>
        <div class="barre"><label class="petit">Alerte à <input type="number" id="rp-s4" min="1" value="${esc(P('absences_demi_journees_seuil', 4))}" style="width:70px"> demi-journées non justifiées dans le mois</label>
          <label class="petit">alerte renforcée à <input type="number" id="rp-s10" min="1" value="${esc(P('absences_demi_journees_alerte_forte', 10))}" style="width:70px"></label></div>
        <div class="barre"><label class="petit">Exclusion de cours : signaler l’élève non arrivé en vie scolaire après <input type="number" id="rp-delai" min="1" value="${esc(P('exclusion_delai_accueil_min', 10))}" style="width:70px"> min</label></div>
        <button class="b" id="rp-ok">Enregistrer les réglages</button></div>`;
  }
  function vueRecap() {
    const subs = [['absences', 'Absences'], ['rubriques', 'Rubriques']].concat(adm() ? [['reglages', 'Réglages']] : []);
    const nav = `<div class="sousnav">${subs.map(([k, l]) => `<button data-rsub="${k}" class="${R.sub === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    return `${msg()}${nav}${R.sub === 'absences' ? vueAbs() : R.sub === 'rubriques' ? vueRubRecap() : vueReglages()}`;
  }
  const relire = async () => { S.message = null; await chargerRecap(); refaire(); };
  async function enregistrerParam(cle, valeur) { const r = await sb.from('parametres').update({ valeur }).eq('cle', cle); if (r.error) throw r.error; R.params[cle] = valeur; }
  function liensRecap() {
    lienFiche();
    document.querySelectorAll('[data-rsub]').forEach(b => b.onclick = async () => { R.sub = b.dataset.rsub; R.suiviPour = null; await relire(); });
    const per = $('#r-per'); if (per) per.onchange = async () => { R.periode = per.value; const p = R.periodes.find(x => x.id === per.value); if (p) { R.du = p.debut; R.au = p.fin; } await relire(); };
    const ok = $('#r-ok'); if (ok) ok.onclick = async () => { R.du = $('#r-du').value || R.du; R.au = $('#r-au').value || R.au; R.classe = $('#r-classe').value; R.periode = (R.periodes.find(p => p.debut === R.du && p.fin === R.au) || {}).id || ''; await relire(); };
    const cl = $('#r-classe'); if (cl) cl.onchange = async () => { R.classe = cl.value; await relire(); };
    [['#r-nj', 'nj'], ['#r-nr', 'nr']].forEach(([s, k]) => { const c = $(s); if (c) c.onchange = () => { R.f[k] = c.checked; refaire(); }; });
    const mi = $('#r-min'); if (mi) mi.onchange = () => { R.f.min = parseInt(mi.value, 10) || 0; refaire(); };
    const tr = $('#r-tri'); if (tr) tr.onchange = () => { R.f.tri = tr.value; refaire(); };
    const mo = $('#r-moi'); if (mo) mo.onchange = async () => { R.moi = mo.checked; await relire(); };
    document.querySelectorAll('[data-suivi]').forEach(b => b.onclick = () => { R.suiviPour = R.suiviPour === b.dataset.suivi ? null : b.dataset.suivi; refaire(); });
    const so = $('#r-suivi-ok'); if (so) so.onclick = async () => {
      const r = await sb.from('suivis_absenteisme').insert({ eleve_id: R.suiviPour, action: $('#r-action').value, commentaire: $('#r-comm').value.trim() || null });
      dire(r.error ? 'err' : 'ok', r.error ? r.error.message : 'Action enregistrée (visible dans la fiche de l’élève).'); if (!r.error) R.suiviPour = null; await chargerAbs(); refaire();
    };
    const cv = $('#r-csv'); if (cv) cv.onclick = () => {
      const l = listeAbs();
      const lignesCsv = [['Élève', 'Classe', 'Cours saisis', 'Demi-journées', 'Non justifiées', 'À régler', 'Cours manqués', 'Taux (%)', 'Retards', 'Retards non justifiés', 'Minutes de retard', 'Non justifiées sur un mois (max)', 'Mois', 'Dernière action', 'Date']]
        .concat(l.map(x => { const e = eleveParId(x.eleve_id); return [nomEleve(e), nomClasse(e.classe_id), x.cours_saisis, x.demi_journees, x.dj_non_justifiees, x.dj_non_reglees, x.heures_absence, x.taux_absence == null ? '' : num(x.taux_absence),
          x.retards, x.retards_non_justifies, x.minutes_retard, x.max_dj_nj_mois, x.mois_max || '', ACTIONS[x.dernier_suivi] || '', x.dernier_suivi_le ? jourFr(x.dernier_suivi_le) : '']; }));
      telecharger(`recap-absences-${R.du}-${R.au}.csv`, cpe() ? lignesCsv : lignesCsv.map(r => r.slice(0, 11)));
      dire('ok', `${l.length} ligne(s) exportée(s).`); refaire();
    };
    const cr = $('#r-csv-rub'); if (cr) cr.onclick = () => {
      const par = {}; R.rub.forEach(x => { (par[x.eleve_id] = par[x.eleve_id] || {})[x.rubrique_id] = x.nb; });
      const ids = Object.keys(par).filter(id => eleveParId(id));
      telecharger(`recap-rubriques-${R.du}-${R.au}.csv`, [['Élève', 'Classe'].concat(R.rubriques.map(r => r.libelle))]
        .concat(ids.map(id => [nomDe(id), nomClasse(eleveParId(id).classe_id)].concat(R.rubriques.map(r => par[id][r.id] || 0)))));
      dire('ok', `${ids.length} ligne(s) exportée(s).`); refaire();
    };
    document.querySelectorAll('[data-rsave]').forEach(b => b.onclick = async () => {
      const id = b.dataset.rsave, v = s => document.querySelector(`[${s}="${id}"]`);
      const r = await sb.from('rubriques_appel').update({ libelle: v('data-rl').value.trim(), sens: v('data-rs').value, seuil: parseInt(v('data-rseuil').value, 10) || null, ordre: parseInt(v('data-rordre').value, 10) || 0, actif: v('data-ractif').checked }).eq('id', id);
      dire(r.error ? 'err' : 'ok', r.error ? r.error.message : 'Rubrique enregistrée.'); await chargerRecap(); refaire();
    });
    const rn = $('#rn-ok'); if (rn) rn.onclick = async () => {
      const lib = $('#rn-lib').value.trim(); if (!lib) { dire('err', 'Indique le libellé de la rubrique.'); return refaire(); }
      const r = await sb.from('rubriques_appel').insert({ libelle: lib, sens: $('#rn-sens').value, seuil: parseInt($('#rn-seuil').value, 10) || null, ordre: R.toutes.reduce((m, x) => Math.max(m, x.ordre), 0) + 1 });
      dire(r.error ? 'err' : 'ok', r.error ? (/duplicate|unique/i.test(r.error.message) ? 'Cette rubrique existe déjà.' : r.error.message) : 'Rubrique ajoutée : elle apparaît dans l’appel.'); await chargerRecap(); refaire();
    };
    const rp = $('#rp-ok'); if (rp) rp.onclick = async () => {
      try {
        await enregistrerParam('rubriques_compteur_depuis', $('#rp-depuis').value || null);
        await enregistrerParam('absences_demi_journee_mode', $('#rp-mode').value);
        for (const [s, k] of [['#rp-s4', 'absences_demi_journees_seuil'], ['#rp-s10', 'absences_demi_journees_alerte_forte'], ['#rp-delai', 'exclusion_delai_accueil_min']]) {
          const n = parseInt($(s).value, 10); if (n > 0) await enregistrerParam(k, n);
        }
        dire('ok', 'Réglages enregistrés.');
      } catch (e) { dire('err', estReseau(e) ? 'Pas de connexion.' : e.message); }
      refaire();
    };
  }

  // ---------- Carnet de correspondance ----------
  async function chargerCarnet() {
    await chargerBase();
    const r = await sb.from('carnet_messages').select('*').order('created_at', { ascending: false }).limit(200);
    R.carnet = r.data || []; if (r.error) dire('err', estReseau(r.error) ? 'Pas de connexion : le carnet a besoin du réseau.' : r.error.message);
  }
  const categories = () => Array.isArray(P('carnet_categories')) ? P('carnet_categories') : CATEGORIES;
  function messageHtml(m, avecEleve) {
    const e = eleveParId(m.eleve_id);
    return `<div class="carnet-msg"><div class="barre" style="margin:0"><strong style="flex:1">${esc(m.objet)}</strong><span class="tag">${esc(m.categorie)}</span>
        ${m.visible_famille ? '<span class="tag ok">Pour la famille</span>' : '<span class="tag vio">Interne</span>'}${m.lu_famille_a ? `<span class="tag ok">Vu par la famille le ${jourFr(m.lu_famille_a)}</span>` : ''}
        ${adm() ? `<button class="b danger" style="padding:5px 9px" data-ksuppr="${m.id}">Supprimer</button>` : ''}</div>
      <span class="petit">${jourFr(m.created_at)} ${heure(m.created_at)}${avecEleve && e ? ` · <button class="lien" data-fiche="${e.id}">${esc(nomEleve(e))}</button> (${esc(nomClasse(e.classe_id))})` : ''}</span>
      <p class="t">${esc(m.texte)}</p></div>`;
  }
  function vueCarnet() {
    const dest = S.classes.map(c => `<optgroup label="${esc(c.nom)}">${opt('classe:' + c.id, `Toute la classe de ${c.nom}`)}${S.eleves.filter(e => e.classe_id === c.id).map(e => opt(e.id, nomEleve(e))).join('')}</optgroup>`).join('');
    const liste = R.carnet.filter(m => !R.carnetClasse || (eleveParId(m.eleve_id) || {}).classe_id === R.carnetClasse);
    return `${msg()}<div class="carte"><h2>Écrire dans le carnet de correspondance</h2>
      <div class="barre"><select id="k-dest" style="max-width:300px"><option value="">Élève ou classe…</option>${dest}</select><select id="k-cat">${categories().map(c => opt(c, c)).join('')}</select></div>
      <input id="k-objet" placeholder="Objet" maxlength="120" style="width:100%;margin-bottom:6px">
      <textarea id="k-texte" placeholder="Message" maxlength="2000" style="min-height:90px"></textarea>
      <div class="barre" style="margin-top:6px"><label class="petit"><input type="checkbox" id="k-visible" checked> pour la famille</label><button class="b" id="k-ok">Enregistrer</button></div>
      <p class="petit">Coché : le message sera visible par la famille dès l’ouverture de l’espace familles (phase 2), qui pourra indiquer l’avoir vu. Décoché : note interne au personnel. Un message à toute la classe est copié dans le carnet de chaque élève.</p></div>
      <div class="carte"><div class="barre"><h2 style="margin:0;flex:1">Derniers messages</h2><select id="k-classe">${opt('', 'Toutes les classes', !R.carnetClasse)}${S.classes.map(c => opt(c.id, c.nom, R.carnetClasse === c.id)).join('')}</select></div>
      ${liste.length ? liste.slice(0, 100).map(m => messageHtml(m, true)).join('') : '<p class="doux">Aucun message.</p>'}</div>`;
  }
  async function ecrireCarnet(dest, champs) {
    const ids = dest.startsWith('classe:') ? S.eleves.filter(e => e.classe_id === dest.slice(7)).map(e => e.id) : [dest];
    if (!ids.length) throw new Error('Aucun élève dans cette classe.');
    const r = await sb.from('carnet_messages').insert(ids.map(eleve_id => ({ eleve_id, ...champs })));
    if (r.error) throw r.error; return ids.length;
  }
  const lireChamps = (p) => ({ categorie: $(`#${p}-cat`).value, objet: $(`#${p}-objet`).value.trim(), texte: $(`#${p}-texte`).value.trim(), visible_famille: $(`#${p}-visible`).checked });
  function liensSuppr(recharger) {
    document.querySelectorAll('[data-ksuppr]').forEach(b => b.onclick = async () => {
      if (b.dataset.conf !== '1') { b.dataset.conf = '1'; b.textContent = 'Confirmer'; return; }
      const r = await sb.from('carnet_messages').delete().eq('id', b.dataset.ksuppr); dire(r.error ? 'err' : 'ok', r.error ? r.error.message : 'Message supprimé (trace gardée au journal).'); await recharger(); refaire();
    });
  }
  function liensCarnet() {
    lienFiche();
    const kc = $('#k-classe'); if (kc) kc.onchange = () => { R.carnetClasse = kc.value; refaire(); };
    $('#k-ok').onclick = async () => {
      const dest = $('#k-dest').value, ch = lireChamps('k');
      if (!dest || !ch.objet || !ch.texte) { dire('err', 'Choisis l’élève ou la classe, puis écris l’objet et le message.'); return refaire(); }
      try { const n = await ecrireCarnet(dest, ch); dire('ok', n > 1 ? `Message enregistré dans le carnet de ${n} élèves.` : 'Message enregistré.'); }
      catch (e) { dire('err', estReseau(e) ? 'Pas de connexion : le message n’est pas enregistré.' : e.message); }
      await chargerCarnet(); refaire();
    };
    liensSuppr(chargerCarnet);
  }

  // ---------- Suivi du jour : exclusions de cours ----------
  async function chargerExclusions() {
    const debut = new Date(jourParis(new Date()) + 'T00:00:00').toISOString();
    const r = await sb.from('punitions').select('id,eleve_id,motif,created_at,accueil_vs_a,cours_id').eq('exclusion_cours', true).gte('created_at', debut).order('created_at');
    R.exclusions = r.data || [];
  }
  function carteExclusions() {
    const delai = Number(P('exclusion_delai_accueil_min', 10));
    const l = R.exclusions.map(x => { const e = eleveParId(x.eleve_id); if (!e) return '';
      const c = V.cours.find(k => k.id === x.cours_id), m = Math.floor((Date.now() - new Date(x.created_at)) / 60000);
      const etat = x.accueil_vs_a ? `<span class="tag ok">Arrivé à ${heure(x.accueil_vs_a)}</span>`
        : `<span class="tag ${m >= delai ? 'err' : 'att'}">${m >= delai ? `Pas arrivé depuis ${m} min` : 'En route vers la vie scolaire'}</span>${vs() ? ` <button class="b" style="padding:6px 10px" data-accueil="${x.id}">Arrivé</button>` : ''}`;
      return `<tr><td>${heure(x.created_at)}</td><td><button class="lien" data-fiche="${e.id}">${esc(nomEleve(e))}</button></td><td>${esc(nomClasse(e.classe_id))}${c ? ' · ' + esc(nomMatiere(c.enseignements.matiere_id)) : ''}</td><td>${esc(x.motif)}</td><td>${etat}</td></tr>`; }).join('');
    return `<div class="carte"><h2>Exclusions de cours du jour</h2>${l ? `<div class="tablewrap"><table><tr><th>Heure</th><th>Élève</th><th>Cours</th><th>Faits</th><th>Vie scolaire</th></tr>${l}</table></div>` : '<p class="doux">Aucune exclusion aujourd’hui.</p>'}
      <p class="petit">L’élève exclu doit être pris en charge par la vie scolaire : note son arrivée. Signalé en rouge après ${delai} min (réglable).</p></div>`;
  }

  // ---------- Tableau de bord : punitions et sanctions ----------
  async function chargerPunTdb() {
    if (!W.du) return;
    const [a, b] = await Promise.all([sb.rpc('recap_punitions', { p_debut: W.du, p_fin: W.au }), sb.rpc('cumul_punitions', { p_debut: W.du, p_fin: W.au })]);
    R.pun = a.data || []; R.cumul = b.data || [];
  }
  function cartesPunTdb() {
    const t = R.pun.map(x => `<tr><td>${x.nature === 'sanction' ? '<span class="tag err">Sanction</span>' : 'Punition'}</td><td>${esc(x.type)}</td><td><strong>${x.nb}</strong></td><td>${x.eleves}</td><td>${x.a_faire}</td><td>${x.faites}</td><td>${x.non_faites}</td><td>${x.annulees}</td></tr>`).join('');
    const c = R.cumul.slice(0, 15).map(x => { const e = eleveParId(x.eleve_id); if (!e) return '';
      return `<tr><td><button class="lien" data-fiche="${e.id}">${esc(nomEleve(e))}</button></td><td>${esc(nomClasse(e.classe_id))}</td><td>${x.nb_punitions}</td><td>${x.nb_exclusions ? `<span class="tag err">${x.nb_exclusions}</span>` : 0}</td><td>${x.nb_retenues}${Number(x.heures_retenue) ? ` <span class="petit">(${heuresTxt(x.heures_retenue)})</span>` : ''}</td><td>${x.nb_sanctions ? `<span class="tag err">${x.nb_sanctions}</span>` : 0}</td></tr>`; }).join('');
    return `<div class="carte"><h2>Punitions et sanctions par type</h2>${t ? `<div class="tablewrap"><table><tr><th>Nature</th><th>Type</th><th>Nombre</th><th>Élèves</th><th>À faire</th><th>Faites</th><th>Non faites</th><th>Annulées</th></tr>${t}</table></div>` : '<p class="doux">Aucune sur cette période.</p>'}</div>
      <div class="carte"><h2>Élèves qui cumulent</h2>${c ? `<div class="tablewrap"><table><tr><th>Élève</th><th>Classe</th><th>Punitions</th><th>dont exclusions de cours</th><th>Retenues</th><th>Sanctions</th></tr>${c}</table></div>` : '<p class="doux">Aucun.</p>'}
      <p class="petit">Même période que l’absentéisme ci-dessus ; les punitions annulées ne comptent pas.</p></div>`;
  }

  // ---------- Fiche élève : rubriques et valorisations, carnet, suivi de l'absentéisme ----------
  async function chargerFicheExtra() {
    const id = W.ficheId; if (!id) { R.fiche = null; return; }
    await chargerBase();
    const [k, s, l, c, u] = await Promise.all([sb.rpc('compteurs_rubriques', { p_eleves: [id] }),
      sb.from('saisies_rubriques').select('id,rubrique_id,cours_id,jour,commentaire,created_at').eq('eleve_id', id).order('created_at', { ascending: false }).limit(40),
      sb.from('rubriques_appel').select('*').order('ordre'), sb.from('carnet_messages').select('*').eq('eleve_id', id).order('created_at', { ascending: false }),
      cpe() ? sb.from('suivis_absenteisme').select('*').eq('eleve_id', id).order('created_at', { ascending: false }) : { data: [], error: { message: 'réservé' } }]);
    R.toutes = l.data || [];
    R.fiche = { id, compteurs: k.data || [], depuis: (k.data || [])[0]?.depuis || null, saisies: s.data || [], carnet: c.data || [], suivis: u.data || [], suiviVisible: !u.error };
  }
  function cartesFiche() {
    const F = R.fiche, rub = id => R.toutes.find(r => r.id === id) || { libelle: '?', sens: 'negatif' };
    const chips = F.compteurs.map(x => { const r = rub(x.rubrique_id); const cl = r.sens === 'positif' ? 'ok' : r.seuil && x.nb >= r.seuil ? 'err' : 'att';
      return `<span class="tag ${cl}">${esc(r.libelle)} : ${x.nb}${r.sens !== 'positif' && r.seuil ? '/' + r.seuil : ''}</span>`; }).join('');
    const sais = F.saisies.map(x => { const r = rub(x.rubrique_id);
      return `<tr><td>${fr(x.jour)}</td><td><span class="tag ${r.sens === 'positif' ? 'ok' : 'att'}">${esc(r.libelle)}</span></td><td>${x.cours_id ? 'Pendant un cours' : 'Hors cours'}</td><td>${esc(x.commentaire || '')}</td></tr>`; }).join('');
    const choix = R.toutes.filter(r => r.actif && (r.sens === 'positif' || vs()));
    const carnet = F.carnet.map(m => messageHtml(m, false)).join('');
    const suivis = F.suivis.map(x => `<tr><td>${jourFr(x.created_at)}</td><td>${esc(ACTIONS[x.action] || x.action)}</td><td>${esc(x.commentaire || '')}</td></tr>`).join('');
    return `<div class="carte"><h2>Rubriques, encouragements et valorisations</h2>
        <p>${chips || '<span class="doux">Aucune saisie depuis le début du compteur.</span>'} ${dateOk(F.depuis) ? `<span class="petit">depuis le ${fr(F.depuis)}</span>` : ''}</p>
        ${sais ? `<div class="tablewrap"><table><tr><th>Jour</th><th>Rubrique</th><th>Quand</th><th>Remarque</th></tr>${sais}</table></div>` : ''}
        <div class="barre" style="margin-top:8px"><select id="fr-rub">${choix.map(r => opt(r.id, r.libelle + (r.sens === 'positif' ? ' ★' : ''))).join('')}</select><input id="fr-comm" placeholder="Remarque (facultatif)" maxlength="300" style="flex:1;min-width:150px"><button class="b" id="fr-ok">Ajouter hors cours</button></div>
        <p class="petit">★ : encouragement ou valorisation (tout le personnel). Hors d’un cours, les autres rubriques sont réservées à la vie scolaire ; pendant un cours, elles se saisissent depuis l’appel.</p></div>
      <div class="carte"><h2>Carnet de correspondance</h2>${carnet || '<p class="doux">Aucun message.</p>'}
        <div class="barre" style="margin-top:8px"><select id="fk-cat">${categories().map(c => opt(c, c)).join('')}</select><input id="fk-objet" placeholder="Objet" maxlength="120" style="flex:1;min-width:150px"></div>
        <textarea id="fk-texte" placeholder="Message" maxlength="2000" style="min-height:70px"></textarea>
        <div class="barre" style="margin-top:6px"><label class="petit"><input type="checkbox" id="fk-visible" checked> pour la famille (phase 2)</label><button class="b" id="fk-ok">Enregistrer</button></div></div>
      ${F.suiviVisible ? `<div class="carte"><h2>Suivi de l’absentéisme</h2>${suivis ? `<div class="tablewrap"><table><tr><th>Date</th><th>Action</th><th>Commentaire</th></tr>${suivis}</table></div>` : '<p class="doux">Aucune action enregistrée.</p>'}
        <div class="barre" style="margin-top:8px"><select id="fs-action">${Object.entries(ACTIONS).map(([k, v]) => opt(k, v)).join('')}</select><input id="fs-comm" placeholder="Commentaire" maxlength="1000" style="flex:1;min-width:150px"><button class="b" id="fs-ok">Enregistrer</button></div>
        <p class="petit">Réservé à la vie scolaire et à la direction. La dernière action apparaît dans Récapitulatifs › Absences.</p></div>` : ''}`;
  }
  function liensFicheExtra() {
    const recharger = async () => { await chargerFicheExtra(); };
    const fr_ = $('#fr-ok'); if (fr_) fr_.onclick = async () => {
      const rub = $('#fr-rub').value; if (!rub) return;
      const r = await sb.from('saisies_rubriques').insert({ rubrique_id: rub, eleve_id: W.ficheId, commentaire: $('#fr-comm').value.trim() || null });
      dire(r.error ? 'err' : 'ok', r.error ? (estReseau(r.error) ? 'Pas de connexion.' : r.error.message) : 'Ajouté.'); await recharger(); refaire();
    };
    const fk = $('#fk-ok'); if (fk) fk.onclick = async () => {
      const ch = lireChamps('fk'); if (!ch.objet || !ch.texte) { dire('err', 'Écris l’objet et le message.'); return refaire(); }
      try { await ecrireCarnet(W.ficheId, ch); dire('ok', 'Message enregistré dans le carnet.'); } catch (e) { dire('err', estReseau(e) ? 'Pas de connexion.' : e.message); }
      await recharger(); refaire();
    };
    const fs = $('#fs-ok'); if (fs) fs.onclick = async () => {
      const r = await sb.from('suivis_absenteisme').insert({ eleve_id: W.ficheId, action: $('#fs-action').value, commentaire: $('#fs-comm').value.trim() || null });
      dire(r.error ? 'err' : 'ok', r.error ? r.error.message : 'Action enregistrée.'); await recharger(); refaire();
    };
    liensSuppr(recharger);
  }

  // ---------- Branchement (les écrans de vie-scolaire-2.js sont complétés, pas remplacés) ----------
  insererOnglet('recap', 'Récapitulatifs', 'fiche');
  insererOnglet('carnet', 'Carnet', 'recap');
  Object.assign(VUES, { recap: vueRecap, carnet: vueCarnet });
  Object.assign(LIENS, { recap: liensRecap, carnet: liensCarnet });
  Object.assign(LOAD, { recap: chargerRecap, carnet: chargerCarnet });

  const base = { vs: VUES.suivi, ls: LIENS.suivi, cs: LOAD.suivi, vt: VUES.tdb, lt: LIENS.tdb, ct: LOAD.tdb, vf: VUES.fiche, lf: LIENS.fiche, cf: LOAD.fiche };
  LOAD.suivi = async () => { await base.cs(); await chargerBase(); await chargerExclusions(); };
  VUES.suivi = () => base.vs().replace('<div class="carte">', carteExclusions() + '<div class="carte">');
  LIENS.suivi = () => {
    base.ls();
    document.querySelectorAll('[data-accueil]').forEach(b => b.onclick = async () => { const r = await rpc('accueillir_exclu', { p_punition: b.dataset.accueil }); if (!r.error) dire('ok', 'Arrivée en vie scolaire notée.'); await chargerExclusions(); refaire(); });
    const rf = $('#v-rafraichir'); if (rf) { const ancien = rf.onclick; rf.onclick = async () => { await ancien(); await chargerExclusions(); refaire(); }; }
  };
  LOAD.tdb = async () => { await base.ct(); await chargerBase(); await chargerPunTdb(); };
  VUES.tdb = () => base.vt() + cartesPunTdb();
  LIENS.tdb = () => {
    base.lt();
    $('#t-ok').onclick = async () => { W.du = $('#t-du').value; W.au = $('#t-au').value; S.message = null; await LOAD.tdb(); refaire(); };
  };
  LOAD.fiche = async () => { await base.cf(); await chargerFicheExtra(); };
  VUES.fiche = () => { const h = base.vf(); return W.ficheId && W.fiche && R.fiche && R.fiche.id === W.ficheId ? h + cartesFiche() : h; };
  LIENS.fiche = () => { base.lf(); if (R.fiche && R.fiche.id === W.ficheId) liensFicheExtra(); };
})();
