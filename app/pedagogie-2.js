// Luqmân Campus — étape 12 : travaux à rendre (mode de rendu, suivi des rendus), ressources pour les élèves, banque de QCM, visas du cahier de textes.
// Chargé après le script principal : il ajoute ses onglets (ONGLETS, VUES, LIENS, LOAD). Tout est réservé au personnel.
// Les élèves ne voient rien ici pour l'instant : dépôt de la copie en ligne, passage des QCM et résultats viendront avec l'espace élèves (phase 2).
(function () {
  const { LOAD, insererOnglet } = window.LCVS;
  const { refaire, estReseau } = window.LCVS.outils;
  const O = window.LCVS.notesOutils, N = O.N;
  const css = document.createElement('style');
  css.textContent = `
    .p2-ligne { display:flex; flex-wrap:wrap; gap:6px 12px; align-items:center; padding:8px 0; border-bottom:1px solid var(--filet); font-size:14px; } .p2-ligne:last-child { border-bottom:0; }
    .p2-ligne .p2-t { flex:1 1 220px; } .p2-ligne small { display:block; color:var(--doux); }
    .p2-form { background:#faf7ef; border:1px solid var(--filet); border-radius:12px; padding:12px; margin:10px 0; } .p2-form textarea { width:100%; min-height:90px; font-family:inherit; font-size:14px; }
    .p2-mini { padding:4px 9px !important; font-size:12.5px !important; font-weight:600 !important; }
    .p2-q { border:1px solid var(--filet); border-radius:10px; padding:8px 10px; margin-bottom:8px; background:#fff; } .p2-q h4 { margin:0 0 4px; font-size:14px; }
    .p2-q ul { margin:4px 0; padding-left:20px; } .p2-q li.bon { color:var(--ok); font-weight:700; }
  `;
  document.head.appendChild(css);

  // ---------- Outils ----------
  const jourP = iso => new Date(iso).toLocaleDateString('sv', { timeZone: 'Europe/Paris' });
  const jjmmaa = iso => iso ? String(iso).slice(0, 10).split('-').reverse().join('/') : '';
  const quand = iso => new Date(iso).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  const erreurMsg = e => estReseau(e) ? 'Pas de connexion : cet écran a besoin du réseau.' : (e.message || String(e));
  const tag = (t, c) => `<span class="tag ${c || ''}">${esc(t)}</span>`;
  const mesEns = () => S.ens.filter(e => N.droits.admin || (N.droits.ens || []).includes(e.id)).sort((a, b) => (nomClasse(a.classe_id) + nomMatiere(a.matiere_id)).localeCompare(nomClasse(b.classe_id) + nomMatiere(b.matiere_id), 'fr'));
  const nomEns = e => `${nomClasse(e.classe_id)} · ${nomMatiere(e.matiere_id)}`;
  const optionsEns = sel => mesEns().map(e => `<option value="${esc(e.id)}" ${e.id === sel ? 'selected' : ''}>${esc(nomEns(e))}</option>`).join('');
  const lienSur = u => /^https?:\/\/\S+$/i.test(String(u || '')) ? String(u) : '';   // jamais de lien « javascript: » ou autre schéma
  const MODES = { aucun: 'Rien à rendre', papier: 'Copie papier', en_ligne: 'En ligne' };
  const STATUTS = { rendu: ['Rendu', 'ok'], en_retard: ['En retard', 'att'], non_rendu: ['Non rendu', 'err'] };
  const TYPES_RES = { document: 'Document', site: 'Site web', sujet: 'Sujet', corrige: 'Corrigé', autre: 'Autre' };
  const court = (t, n) => { t = String(t || ''); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
  let moi;
  async function monId() { if (moi !== undefined) return moi; const r = await sb.rpc('mes_droits_edt'); moi = r.error || !r.data ? null : r.data.profil_id || null; return moi; }
  const P12 = {};
  window.__LC.P12 = P12;

  // =====================================================================
  // 1) Travaux à rendre
  // =====================================================================
  const R2 = { liste: [], ouvert: null, det: null, ens: '', cours: [] };
  P12.R2 = R2;
  async function chargerRendus() {
    await O.chargerBase();
    if (!mesEns().some(e => e.id === R2.ens)) R2.ens = (mesEns()[0] || {}).id || '';
    const t = await sb.rpc('travaux_a_rendre', {});
    if (t.error) { dire('err', erreurMsg(t.error)); R2.liste = []; } else R2.liste = t.data || [];
    R2.cours = [];
    if (R2.ens) { const d = await sb.rpc('donnees_pedagogie', { p_ens: R2.ens }); if (!d.error && d.data) R2.cours = (d.data.cours || []).filter(c => c.cahier && !c.annule).sort((a, b) => String(b.debut).localeCompare(String(a.debut))); }
    R2.det = null;
    if (R2.ouvert) { const r = await sb.rpc('rendus_cours', { p_cours: R2.ouvert }); if (r.error) { dire('err', erreurMsg(r.error)); R2.ouvert = null; } else R2.det = r.data; }
  }
  function vueRendus() {
    const lignes = R2.liste.map(c => `<div class="p2-ligne"><span class="p2-t"><b>${esc(quand(c.debut))} · ${esc(c.classe)}${c.groupe ? ' (' + esc(c.groupe) + ')' : ''} · ${esc(c.matiere)}</b>
        <small>${esc(court(c.devoirs || '(pas de devoirs écrits)', 90))}${c.pour ? ' · pour le ' + esc(jjmmaa(c.pour)) : ''}</small></span>
      ${tag(MODES[c.mode] || c.mode)} <span class="doux">${Number(c.rendus)} / ${Number(c.eleves)} rendus${Number(c.en_retard) ? ' (dont ' + Number(c.en_retard) + ' en retard)' : ''}${Number(c.non_rendus) ? ' · ' + Number(c.non_rendus) + ' non rendus' : ''}</span>
      <button class="b sec p2-mini" data-r2-suivre="${esc(c.cours_id)}">${R2.ouvert === c.cours_id ? 'Fermer' : 'Suivre'}</button></div>`).join('');
    let det = '';
    if (R2.ouvert && R2.det) {
      const d = R2.det;
      det = `<div class="p2-form"><h3>Suivi du rendu</h3><p class="doux">${esc(d.devoirs || 'Pas de devoirs écrits.')}${d.pour ? ' · pour le ' + esc(jjmmaa(d.pour)) : ''}</p>
        <div class="barre"><label class="doux">Mode de rendu <select id="r2-mode">${Object.entries(MODES).map(([k, l]) => `<option value="${k}" ${d.mode === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
          ${d.mode === 'en_ligne' ? '<span class="doux">Le dépôt de la copie par les élèves viendra avec l’espace élèves : en attendant, tu marques les rendus ici.</span>' : ''}</div>
        <div class="tablewrap"><table><thead><tr><th>Élève</th><th>Rendu</th></tr></thead><tbody>${d.eleves.map(e => `<tr><td>${esc(e.nom)} ${esc(e.prenom)}</td><td>
          <select data-r2-el="${esc(e.id)}"><option value="">—</option>${Object.entries(STATUTS).map(([k, [l]]) => `<option value="${k}" ${e.statut === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table></div>
        ${d.mode === 'aucun' ? '' : '<div class="barre"><button class="b sec" id="r2-tous">Tous les élèves non marqués : rendu</button></div>'}</div>`;
    }
    const regle = R2.ens ? R2.cours.length ? R2.cours.map(c => `<div class="p2-ligne"><span class="p2-t"><b>${esc(quand(c.debut))}</b><small>${esc(court((c.cahier.devoirs || c.cahier.contenu || ''), 90))}</small></span>
        <select data-r2-regle="${esc(c.id)}">${Object.entries(MODES).map(([k, l]) => `<option value="${k}" ${(c.cahier.rendu_mode || 'aucun') === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>`).join('')
      : '<p class="doux">Aucun cours avec un cahier de textes écrit sur cette période. Écris d’abord le cahier de textes (Pédagogie › Cahier de textes).</p>' : '<p class="doux">Aucun enseignement.</p>';
    return `${msg()}<div class="carte"><h2>Travaux à rendre</h2><p class="doux">Les travaux des 45 derniers jours et des 30 prochains. Choisis le mode de rendu d’un cours plus bas, puis marque qui a rendu son travail.</p>
      ${lignes || '<p class="doux">Aucun travail à rendre pour le moment.</p>'}${det}</div>
      <div class="carte"><h3>Régler le rendu d’un cours</h3><div class="barre"><select id="r2-ens">${optionsEns(R2.ens)}</select></div>${regle}</div>`;
  }
  function liensRendus() {
    const rech = async () => { await chargerRendus(); refaire(); };
    document.querySelectorAll('[data-r2-suivre]').forEach(b => b.onclick = async () => { R2.ouvert = R2.ouvert === b.dataset.r2Suivre ? null : b.dataset.r2Suivre; S.message = null; await rech(); });
    const ens = $('#r2-ens'); if (ens) ens.onchange = async () => { R2.ens = ens.value; await rech(); };
    document.querySelectorAll('[data-r2-regle]').forEach(s => s.onchange = async () => {
      const r = await sb.rpc('definir_rendu', { p_cours: s.dataset.r2Regle, p_mode: s.value });
      dire(r.error ? 'err' : 'ok', r.error ? erreurMsg(r.error) : 'Mode de rendu enregistré.'); await rech(); });
    const mode = $('#r2-mode'); if (mode) mode.onchange = async () => {
      if (mode.value === 'aucun' && R2.det && R2.det.eleves.some(e => e.statut) && !R2.confirmeAucun) { R2.confirmeAucun = true; dire('err', 'Les marques de rendu de ce cours seront effacées. Choisis « Rien à rendre » une seconde fois pour confirmer.'); mode.value = R2.det.mode; return refaire(); }
      R2.confirmeAucun = false;
      const r = await sb.rpc('definir_rendu', { p_cours: R2.ouvert, p_mode: mode.value });
      dire(r.error ? 'err' : 'ok', r.error ? erreurMsg(r.error) : 'Mode de rendu enregistré.'); await rech(); };
    document.querySelectorAll('[data-r2-el]').forEach(s => s.onchange = async () => {
      const r = await sb.rpc('marquer_rendu', { p_cours: R2.ouvert, p_eleve: s.dataset.r2El, p_statut: s.value || null });
      if (r.error) dire('err', erreurMsg(r.error)); else S.message = null; await rech(); });
    const tous = $('#r2-tous'); if (tous) tous.onclick = async () => {
      let n = 0, err = null;
      for (const e of R2.det.eleves.filter(x => !x.statut)) { const r = await sb.rpc('marquer_rendu', { p_cours: R2.ouvert, p_eleve: e.id, p_statut: 'rendu' }); if (r.error) { err = r.error; break; } n++; }
      dire(err ? 'err' : 'ok', err ? erreurMsg(err) : `${n} élève${n > 1 ? 's' : ''} marqué${n > 1 ? 's' : ''} « rendu ».`); await rech(); };
  }

  // =====================================================================
  // 2) Ressources pour les élèves
  // =====================================================================
  const RS = { ens: '', liste: [], edit: null, confirmer: '', err: '', br: null };
  P12.RS = RS;
  async function chargerRessources() {
    await O.chargerBase();
    if (!mesEns().some(e => e.id === RS.ens)) RS.ens = (mesEns()[0] || {}).id || '';
    RS.liste = [];
    if (RS.ens) {
      const r = await sb.from('ressources_pedagogiques').select('id,titre,type,url,description,pour_eleves,publie_le,created_at').eq('enseignement_id', RS.ens).order('created_at', { ascending: false });
      if (r.error) dire('err', erreurMsg(r.error)); else RS.liste = r.data || [];
    }
  }
  const formRes = () => {
    const x = RS.edit && RS.edit !== 'nouveau' ? RS.liste.find(r => r.id === RS.edit) : null, b = RS.br || {};
    return `<div class="p2-form"><h3>${x ? 'Modifier la ressource' : 'Nouvelle ressource'}</h3>${RS.err ? `<div class="msg err">${esc(RS.err)}</div>` : ''}
      <div class="barre"><input id="rs-titre" placeholder="Titre" maxlength="120" value="${esc(b.titre ?? (x ? x.titre : ''))}" style="flex:1 1 220px">
        <select id="rs-type">${Object.entries(TYPES_RES).map(([k, l]) => `<option value="${k}" ${(b.type ?? (x ? x.type : 'document')) === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>
      <div class="barre"><input id="rs-url" placeholder="Adresse du lien (https://…)" maxlength="2000" value="${esc(b.url ?? (x ? x.url : ''))}" style="flex:1 1 300px"></div>
      <div class="barre"><input id="rs-desc" placeholder="Précisions (facultatif)" maxlength="500" value="${esc(b.desc ?? (x ? x.description || '' : ''))}" style="flex:1 1 300px"></div>
      <div class="barre"><label class="doux"><input type="checkbox" id="rs-eleves" ${(b.eleves ?? (x && x.pour_eleves)) ? 'checked' : ''}> Visible par les élèves</label>
        <label class="doux">à partir du <input type="date" id="rs-date" value="${esc(b.date ?? (x && x.pour_eleves ? jourP(x.publie_le) : ''))}"></label></div>
      <p class="doux">Pour un corrigé, choisis la date à laquelle les élèves pourront le voir. Les élèves n’ont pas encore d’espace : ils verront ces liens plus tard.</p>
      <div class="barre"><button class="b" id="rs-ok">${x ? 'Enregistrer' : 'Ajouter'}</button><button class="b sec" id="rs-annul">Annuler</button></div></div>`;
  };
  function vueRessources() {
    const liste = RS.liste.map(r => { const futur = r.pour_eleves && new Date(r.publie_le) > new Date();
      return `<div class="p2-ligne"><span class="p2-t"><b>${lienSur(r.url) ? `<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.titre)}</a>` : esc(r.titre)}</b>
        <small>${esc(TYPES_RES[r.type] || r.type)}${r.description ? ' · ' + esc(r.description) : ''}</small></span>
        ${r.pour_eleves ? tag(futur ? 'Élèves à partir du ' + jjmmaa(jourP(r.publie_le)) : 'Visible par les élèves', futur ? 'att' : 'ok') : tag('Réservé aux professeurs')}
        <button class="b sec p2-mini" data-rs-edit="${esc(r.id)}">Modifier</button>
        <button class="b danger p2-mini" data-rs-suppr="${esc(r.id)}">${RS.confirmer === r.id ? 'Confirmer ?' : 'Supprimer'}</button></div>`; }).join('');
    return `${msg()}<div class="carte"><h2>Ressources pour les élèves</h2><p class="doux">Documents, sites, sujets et corrigés : des liens vers des pages web, classés par enseignement.</p>
      <div class="barre"><select id="rs-ens">${optionsEns(RS.ens)}</select>${RS.ens && !RS.edit ? '<button class="b" id="rs-nouveau">＋ Ressource</button>' : ''}</div>
      ${RS.edit ? formRes() : ''}${liste || (RS.ens ? '<p class="doux">Aucune ressource pour cet enseignement.</p>' : '<p class="doux">Aucun enseignement.</p>')}</div>`;
  }
  function liensRessources() {
    const rech = async () => { await chargerRessources(); refaire(); };
    $('#rs-ens').onchange = async e => { RS.ens = e.target.value; RS.edit = null; RS.br = null; await rech(); };
    const nv = $('#rs-nouveau'); if (nv) nv.onclick = () => { RS.edit = 'nouveau'; RS.br = null; RS.err = ''; refaire(); };
    document.querySelectorAll('[data-rs-edit]').forEach(b => b.onclick = () => { RS.edit = b.dataset.rsEdit; RS.br = null; RS.err = ''; refaire(); });
    document.querySelectorAll('[data-rs-suppr]').forEach(b => b.onclick = async () => {
      if (RS.confirmer !== b.dataset.rsSuppr) { RS.confirmer = b.dataset.rsSuppr; return refaire(); }
      RS.confirmer = ''; const r = await sb.from('ressources_pedagogiques').delete().eq('id', b.dataset.rsSuppr);
      dire(r.error ? 'err' : 'ok', r.error ? erreurMsg(r.error) : 'Ressource supprimée.'); await rech(); });
    const an = $('#rs-annul'); if (an) an.onclick = () => { RS.edit = null; RS.br = null; RS.err = ''; refaire(); };
    const ok = $('#rs-ok'); if (ok) ok.onclick = async () => {
      const titre = $('#rs-titre').value.trim(), url = $('#rs-url').value.trim(), eleves = $('#rs-eleves').checked, date = $('#rs-date').value;
      RS.br = { titre: $('#rs-titre').value, type: $('#rs-type').value, url: $('#rs-url').value, desc: $('#rs-desc').value, eleves, date };
      if (!titre) { RS.err = 'Indiquez un titre.'; return refaire(); }
      if (!lienSur(url)) { RS.err = 'L’adresse doit commencer par http:// ou https:// et ne pas contenir d’espace.'; return refaire(); }
      const ligne = { titre, type: $('#rs-type').value, url, description: $('#rs-desc').value.trim() || null, pour_eleves: eleves, publie_le: eleves && date ? new Date(date + 'T08:00:00').toISOString() : new Date().toISOString() };
      const r = RS.edit === 'nouveau' ? await sb.from('ressources_pedagogiques').insert({ ...ligne, enseignement_id: RS.ens }) : await sb.from('ressources_pedagogiques').update(ligne).eq('id', RS.edit);
      if (r.error) { RS.err = erreurMsg(r.error); return refaire(); }
      RS.edit = null; RS.br = null; RS.err = ''; dire('ok', 'Ressource enregistrée.'); await rech(); };
  }

  // =====================================================================
  // 3) Banque de QCM
  // =====================================================================
  const Q = { liste: [], id: null, qcm: null, qs: [], moi: null, editQ: null, confirmer: '', err: '', br: null, brq: null, nouveau: false };
  P12.Q = Q;
  // Un choix par ligne ; une étoile devant les bonnes réponses.
  const lireChoix = t => String(t || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => l.startsWith('*') ? { texte: l.slice(1).trim(), correct: true } : { texte: l, correct: false });
  const ecrireChoix = c => (c || []).map(x => (x.correct ? '* ' : '') + x.texte).join('\n');
  const verifChoix = c => c.length < 2 || c.length > 6 ? 'Une question a de 2 à 6 choix (un par ligne).' : c.some(x => !x.texte || x.texte.length > 200) ? 'Chaque choix doit avoir un texte de 200 caractères au plus.' : !c.some(x => x.correct) ? 'Marque au moins une bonne réponse avec une étoile (*) devant la ligne.' : '';
  function htmlQcm(q, qs, corrige) {
    const lib = n => String.fromCharCode(65 + n);
    return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>${esc(q.titre)}</title><style>body{font-family:system-ui,sans-serif;margin:24px;color:#111}h1{font-size:20px;margin:0 0 4px}.info{color:#555;font-size:13px;margin-bottom:14px}
      .q{margin:0 0 14px;break-inside:avoid}.q b{display:block;margin-bottom:4px}.c{margin-left:18px;font-size:14px}.bon{font-weight:700}.ex{margin:4px 0 0 18px;font-size:12.5px;color:#444;font-style:italic}</style></head><body>
      <h1>${esc(q.titre)}${corrige ? ' — corrigé' : ''}</h1><div class="info">${esc([q.niveau, q.description].filter(Boolean).join(' · '))}</div>
      ${corrige ? '' : '<p>Nom : ____________________ Prénom : ____________________ Date : ____________</p>'}
      ${qs.map((k, i) => `<div class="q"><b>${i + 1}. ${esc(k.enonce)}</b>${k.choix.map((c, j) => `<div class="c ${corrige && c.correct ? 'bon' : ''}">${corrige ? (c.correct ? '☑' : '☐') : '☐'} ${lib(j)}. ${esc(c.texte)}</div>`).join('')}${corrige && k.explication ? `<div class="ex">${esc(k.explication)}</div>` : ''}</div>`).join('')}
      </body></html>`;
  }
  async function chargerQcm() {
    await O.chargerBase(); Q.moi = await monId();
    const l = await sb.from('qcm_banque').select('id,titre,matiere_id,niveau,description,partage,auteur,auteur_nom,copie_de,updated_at').order('updated_at', { ascending: false });
    if (l.error) { dire('err', erreurMsg(l.error)); Q.liste = []; } else Q.liste = l.data || [];
    Q.qcm = null; Q.qs = [];
    if (Q.id) {
      Q.qcm = Q.liste.find(x => x.id === Q.id) || null;
      if (!Q.qcm) Q.id = null;
      else { const k = await sb.from('qcm_questions').select('id,ordre,enonce,choix,explication').eq('qcm_id', Q.id).order('ordre').order('created_at'); Q.qs = k.error ? [] : k.data || []; if (k.error) dire('err', erreurMsg(k.error)); }
    }
  }
  const monQcm = q => (q.auteur || null) === (Q.moi || null) || !!N.droits.admin;
  const carteQcm = q => `<div class="p2-ligne"><span class="p2-t"><b>${esc(q.titre)}</b><small>${esc([q.matiere_id ? nomMatiere(q.matiere_id) : '', q.niveau || '', q.auteur_nom && !monQcm(q) ? 'par ' + q.auteur_nom : ''].filter(Boolean).join(' · '))}</small></span>
    ${q.partage ? tag('Partagé', 'ok') : tag('Privé')}<button class="b sec p2-mini" data-q-ouvrir="${esc(q.id)}">Ouvrir</button>
    ${monQcm(q) ? '' : `<button class="b p2-mini" data-q-copier="${esc(q.id)}">Copier dans ma banque</button>`}</div>`;
  function vueQcm() {
    if (Q.id && Q.qcm) {
      const q = Q.qcm, b = Q.br || {}, mien = monQcm(q), qs = Q.qs;
      const fq = Q.editQ ? (() => { const x = Q.editQ !== 'nouveau' ? qs.find(k => k.id === Q.editQ) : null, bq = Q.brq || {};
        return `<div class="p2-form"><h3>${x ? 'Modifier la question' : 'Nouvelle question'}</h3>${Q.err ? `<div class="msg err">${esc(Q.err)}</div>` : ''}
          <textarea id="q-enonce" maxlength="500" placeholder="Énoncé">${esc(bq.enonce ?? (x ? x.enonce : ''))}</textarea>
          <textarea id="q-choix" placeholder="Un choix par ligne. Mets une étoile (*) devant les bonnes réponses.">${esc(bq.choix ?? (x ? ecrireChoix(x.choix) : ''))}</textarea>
          <input id="q-expl" maxlength="300" placeholder="Explication de la réponse (facultatif)" value="${esc(bq.expl ?? (x ? x.explication || '' : ''))}" style="width:100%">
          <div class="barre"><button class="b" id="q-ok">${x ? 'Enregistrer' : 'Ajouter'}</button><button class="b sec" id="q-annul">Annuler</button></div></div>`; })() : '';
      return `${msg()}<div class="carte"><div class="barre"><button class="b sec" id="q-retour">‹ Banque de QCM</button><h2 style="margin:0">${esc(q.titre)}</h2></div>
        ${mien ? `<div class="p2-form">${Q.err && !Q.editQ ? `<div class="msg err">${esc(Q.err)}</div>` : ''}<div class="barre"><input id="qb-titre" maxlength="120" placeholder="Titre" value="${esc(b.titre ?? q.titre)}" style="flex:1 1 220px">
          <select id="qb-matiere"><option value="">Toutes matières</option>${S.matieres.map(m => `<option value="${esc(m.id)}" ${(b.matiere ?? q.matiere_id) === m.id ? 'selected' : ''}>${esc(m.nom)}</option>`).join('')}</select>
          <select id="qb-niveau"><option value="">Tous niveaux</option>${['6e', '5e', '4e', '3e'].map(n => `<option ${(b.niveau ?? q.niveau) === n ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
          <div class="barre"><input id="qb-desc" maxlength="500" placeholder="Description (facultatif)" value="${esc(b.desc ?? q.description ?? '')}" style="flex:1 1 300px"></div>
          <div class="barre"><label class="doux"><input type="checkbox" id="qb-partage" ${(b.partage ?? q.partage) ? 'checked' : ''}> Partagé avec les autres professeurs (ils peuvent le lire et le copier, pas le modifier)</label><button class="b" id="qb-ok">Enregistrer</button>
            <button class="b danger" id="qb-suppr">${Q.confirmer === q.id ? 'Confirmer la suppression ?' : 'Supprimer ce QCM'}</button></div></div>`
          : `<p class="doux">QCM de ${esc(q.auteur_nom || 'un collègue')}, en lecture seule. <button class="b p2-mini" data-q-copier="${esc(q.id)}">Copier dans ma banque</button></p>`}
        <div class="barre"><button class="b sec" id="q-imprimer">🖨 Imprimer le QCM</button><button class="b sec" id="q-imprimer-c">🖨 Imprimer avec le corrigé</button>${mien && !Q.editQ ? '<button class="b" id="q-nouvelle">＋ Question</button>' : ''}</div>
        ${fq}${qs.length ? qs.map((k, i) => `<div class="p2-q"><h4>${i + 1}. ${esc(k.enonce)}</h4><ul>${k.choix.map(c => `<li class="${c.correct ? 'bon' : ''}">${esc(c.texte)}${c.correct ? ' ✓' : ''}</li>`).join('')}</ul>${k.explication ? `<small class="doux">${esc(k.explication)}</small>` : ''}
          ${mien ? `<div class="barre"><button class="b sec p2-mini" data-q-edit="${esc(k.id)}">Modifier</button><button class="b danger p2-mini" data-q-suppr="${esc(k.id)}">${Q.confirmer === k.id ? 'Confirmer ?' : 'Supprimer'}</button></div>` : ''}</div>`).join('') : '<p class="doux">Aucune question pour le moment.</p>'}
        <p class="doux">Le passage du QCM par les élèves et les résultats viendront avec l’espace élèves. En attendant : impression en classe.</p></div>`;
    }
    const mien = Q.liste.filter(monQcm), autres = Q.liste.filter(q => !monQcm(q));
    return `${msg()}<div class="carte"><h2>Banque de QCM</h2><p class="doux">Crée tes QCM, partage-les avec les collègues, copie les leurs pour les adapter.</p>
      ${Q.nouveau ? `<div class="p2-form"><h3>Nouveau QCM</h3>${Q.err ? `<div class="msg err">${esc(Q.err)}</div>` : ''}<div class="barre"><input id="qn-titre" maxlength="120" placeholder="Titre" style="flex:1 1 220px" value="${esc((Q.br || {}).titre || '')}">
        <select id="qn-matiere"><option value="">Toutes matières</option>${S.matieres.map(m => `<option value="${esc(m.id)}">${esc(m.nom)}</option>`).join('')}</select>
        <select id="qn-niveau"><option value="">Tous niveaux</option>${['6e', '5e', '4e', '3e'].map(n => `<option>${n}</option>`).join('')}</select>
        <button class="b" id="qn-ok">Créer</button><button class="b sec" id="qn-annul">Annuler</button></div></div>` : '<div class="barre"><button class="b" id="q-nouveau">＋ Nouveau QCM</button></div>'}
      <h3>Mes QCM</h3>${mien.length ? mien.map(carteQcm).join('') : '<p class="doux">Aucun QCM pour le moment.</p>'}
      <h3>Partagés par les collègues</h3>${autres.length ? autres.map(carteQcm).join('') : '<p class="doux">Aucun QCM partagé.</p>'}</div>`;
  }
  function liensQcm() {
    const rech = async () => { await chargerQcm(); refaire(); };
    const nv = $('#q-nouveau'); if (nv) nv.onclick = () => { Q.nouveau = true; Q.err = ''; Q.br = null; refaire(); };
    const nan = $('#qn-annul'); if (nan) nan.onclick = () => { Q.nouveau = false; Q.err = ''; refaire(); };
    const nok = $('#qn-ok'); if (nok) nok.onclick = async () => {
      const titre = $('#qn-titre').value.trim(); Q.br = { titre: $('#qn-titre').value };
      if (!titre) { Q.err = 'Indiquez un titre.'; return refaire(); }
      const r = await sb.from('qcm_banque').insert({ titre, matiere_id: $('#qn-matiere').value || null, niveau: $('#qn-niveau').value || null }).select('id').maybeSingle();
      if (r.error) { Q.err = erreurMsg(r.error); return refaire(); }
      Q.nouveau = false; Q.err = ''; Q.br = null; Q.id = r.data ? r.data.id : null; dire('ok', 'QCM créé : ajoute tes questions.'); await rech(); };
    document.querySelectorAll('[data-q-ouvrir]').forEach(b => b.onclick = async () => { Q.id = b.dataset.qOuvrir; Q.editQ = null; Q.err = ''; Q.br = null; Q.confirmer = ''; S.message = null; await rech(); });
    document.querySelectorAll('[data-q-copier]').forEach(b => b.onclick = async () => {
      const r = await sb.rpc('copier_qcm', { p_id: b.dataset.qCopier });
      if (r.error) dire('err', erreurMsg(r.error)); else { Q.id = r.data; dire('ok', 'QCM copié dans ta banque (privé).'); } await rech(); });
    const ret = $('#q-retour'); if (ret) ret.onclick = async () => { Q.id = null; Q.editQ = null; Q.err = ''; S.message = null; await rech(); };
    const imp = (c) => { const w = window.open('', '_blank'); if (!w) { dire('err', 'Fenêtre bloquée par le navigateur : autorise-la pour imprimer.'); return refaire(); } w.document.write(htmlQcm(Q.qcm, Q.qs, c)); w.document.close(); w.focus(); setTimeout(() => w.print(), 300); };
    const i1 = $('#q-imprimer'); if (i1) i1.onclick = () => imp(false);
    const i2 = $('#q-imprimer-c'); if (i2) i2.onclick = () => imp(true);
    const okb = $('#qb-ok'); if (okb) okb.onclick = async () => {
      const titre = $('#qb-titre').value.trim(); Q.br = { titre: $('#qb-titre').value, matiere: $('#qb-matiere').value, niveau: $('#qb-niveau').value, desc: $('#qb-desc').value, partage: $('#qb-partage').checked };
      if (!titre) { Q.err = 'Indiquez un titre.'; return refaire(); }
      const r = await sb.from('qcm_banque').update({ titre, matiere_id: $('#qb-matiere').value || null, niveau: $('#qb-niveau').value || null, description: $('#qb-desc').value.trim() || null, partage: $('#qb-partage').checked }).eq('id', Q.id);
      if (r.error) { Q.err = erreurMsg(r.error); return refaire(); }
      Q.err = ''; Q.br = null; dire('ok', 'QCM enregistré.'); await rech(); };
    const sup = $('#qb-suppr'); if (sup) sup.onclick = async () => {
      if (Q.confirmer !== Q.id) { Q.confirmer = Q.id; return refaire(); }
      Q.confirmer = ''; const r = await sb.from('qcm_banque').delete().eq('id', Q.id);
      if (r.error) dire('err', erreurMsg(r.error)); else { Q.id = null; dire('ok', 'QCM supprimé.'); } await rech(); };
    const qn = $('#q-nouvelle'); if (qn) qn.onclick = () => { Q.editQ = 'nouveau'; Q.brq = null; Q.err = ''; refaire(); };
    document.querySelectorAll('[data-q-edit]').forEach(b => b.onclick = () => { Q.editQ = b.dataset.qEdit; Q.brq = null; Q.err = ''; refaire(); });
    document.querySelectorAll('[data-q-suppr]').forEach(b => b.onclick = async () => {
      if (Q.confirmer !== b.dataset.qSuppr) { Q.confirmer = b.dataset.qSuppr; return refaire(); }
      Q.confirmer = ''; const r = await sb.from('qcm_questions').delete().eq('id', b.dataset.qSuppr);
      dire(r.error ? 'err' : 'ok', r.error ? erreurMsg(r.error) : 'Question supprimée.'); await rech(); });
    const qa = $('#q-annul'); if (qa) qa.onclick = () => { Q.editQ = null; Q.brq = null; Q.err = ''; refaire(); };
    const qok = $('#q-ok'); if (qok) qok.onclick = async () => {
      const enonce = $('#q-enonce').value.trim(), choix = lireChoix($('#q-choix').value);
      Q.brq = { enonce: $('#q-enonce').value, choix: $('#q-choix').value, expl: $('#q-expl').value };
      if (!enonce) { Q.err = 'Écrivez l’énoncé de la question.'; return refaire(); }
      const v = verifChoix(choix); if (v) { Q.err = v; return refaire(); }
      const ligne = { enonce, choix, explication: $('#q-expl').value.trim() || null };
      const r = Q.editQ === 'nouveau' ? await sb.from('qcm_questions').insert({ ...ligne, qcm_id: Q.id, ordre: Q.qs.reduce((m, k) => Math.max(m, k.ordre || 0), 0) + 1 }) : await sb.from('qcm_questions').update(ligne).eq('id', Q.editQ);
      if (r.error) { Q.err = erreurMsg(r.error); return refaire(); }
      Q.editQ = null; Q.brq = null; Q.err = ''; dire('ok', 'Question enregistrée.'); await rech(); };
  }

  // =====================================================================
  // 4) Visas du cahier de textes
  // =====================================================================
  const VI = { liste: [], form: null, confirmer: '', err: '', admin: false };
  P12.VI = VI;
  async function chargerVisas() {
    await O.chargerBase(); VI.admin = !!N.droits.admin;
    const r = await sb.rpc('etat_visas', {});
    if (r.error) { dire('err', erreurMsg(r.error)); VI.liste = []; } else VI.liste = r.data || [];
  }
  const celluleVisa = v => v ? `${esc(jjmmaa(v.date))} · ${esc(v.nom)}${v.remarque ? `<small class="doux" style="display:block">${esc(v.remarque)}</small>` : ''}${VI.admin ? ` <button class="b danger p2-mini" data-vi-retirer="${esc(v.id)}">${VI.confirmer === v.id ? 'Confirmer ?' : 'Retirer'}</button>` : ''}` : '<span class="doux">—</span>';
  function vueVisas() {
    const f = VI.form;
    const form = f ? `<div class="p2-form"><h3>${f.type === 'direction' ? 'Visa de la direction' : 'Visa de l’inspecteur'} — ${esc((VI.liste.find(x => x.id === f.ens) || {}).classe || '')} · ${esc((VI.liste.find(x => x.id === f.ens) || {}).matiere || '')}</h3>${VI.err ? `<div class="msg err">${esc(VI.err)}</div>` : ''}
      <div class="barre">${f.type === 'inspecteur' ? `<input id="vi-nom" maxlength="120" placeholder="Nom de l’inspecteur" value="${esc(f.nom || '')}">` : ''}<label class="doux">Date <input type="date" id="vi-date" value="${esc(f.date || '')}" max="${esc(jourP(new Date()))}"></label></div>
      <div class="barre"><input id="vi-rem" maxlength="500" placeholder="Remarque (facultatif)" value="${esc(f.rem || '')}" style="flex:1 1 300px"></div>
      <div class="barre"><button class="b" id="vi-ok">Enregistrer le visa</button><button class="b sec" id="vi-annul">Annuler</button></div></div>` : '';
    const lignes = VI.liste.map(e => `<tr><td>${esc(e.classe)}${e.groupe ? ' (' + esc(e.groupe) + ')' : ''}</td><td>${esc(e.matiere)}</td><td>${esc(e.professeur || '')}</td><td>${Number(e.cahiers)}${e.dernier_cahier ? `<small class="doux" style="display:block">dernier : ${esc(jjmmaa(jourP(e.dernier_cahier)))}</small>` : ''}</td>
      <td>${celluleVisa(e.direction)}${VI.admin ? `<div><button class="b sec p2-mini" data-vi-viser="${esc(e.id)}" data-type="direction">Viser</button></div>` : ''}</td>
      <td>${celluleVisa(e.inspecteur)}${VI.admin ? `<div><button class="b sec p2-mini" data-vi-viser="${esc(e.id)}" data-type="inspecteur">Noter un visa</button></div>` : ''}</td></tr>`).join('');
    return `${msg()}<div class="carte"><h2>Visas du cahier de textes</h2><p class="doux">${VI.admin ? 'La direction appose son visa et note celui de l’inspecteur (qui n’a pas de compte) avec la date.' : 'Voici les visas apposés sur tes cahiers de textes.'}</p>${form}
      ${lignes ? `<div class="tablewrap"><table><thead><tr><th>Classe</th><th>Matière</th><th>Professeur</th><th>Cahiers saisis</th><th>Visa de la direction</th><th>Visa de l’inspecteur</th></tr></thead><tbody>${lignes}</tbody></table></div>` : '<p class="doux">Aucun enseignement.</p>'}</div>`;
  }
  function liensVisas() {
    const rech = async () => { await chargerVisas(); refaire(); };
    document.querySelectorAll('[data-vi-viser]').forEach(b => b.onclick = () => { VI.form = { ens: b.dataset.viViser, type: b.dataset.type, date: jourP(new Date()) }; VI.err = ''; refaire(); });
    const an = $('#vi-annul'); if (an) an.onclick = () => { VI.form = null; VI.err = ''; refaire(); };
    const ok = $('#vi-ok'); if (ok) ok.onclick = async () => {
      const f = VI.form, nomI = f.type === 'inspecteur' ? $('#vi-nom').value.trim() : '', date = $('#vi-date').value;
      VI.form = { ...f, nom: f.type === 'inspecteur' ? $('#vi-nom').value : '', date, rem: $('#vi-rem').value };
      if (f.type === 'inspecteur' && !nomI) { VI.err = 'Indiquez le nom de l’inspecteur.'; return refaire(); }
      if (!date) { VI.err = 'Indiquez la date du visa.'; return refaire(); }
      const r = await sb.rpc('viser_cahier', { p_ens: f.ens, p_type: f.type, p_nom: nomI || null, p_date: date, p_remarque: $('#vi-rem').value.trim() || null });
      if (r.error) { VI.err = erreurMsg(r.error); return refaire(); }
      VI.form = null; VI.err = ''; dire('ok', 'Visa enregistré.'); await rech(); };
    document.querySelectorAll('[data-vi-retirer]').forEach(b => b.onclick = async () => {
      if (VI.confirmer !== b.dataset.viRetirer) { VI.confirmer = b.dataset.viRetirer; return refaire(); }
      VI.confirmer = ''; const r = await sb.rpc('retirer_visa', { p_id: b.dataset.viRetirer });
      dire(r.error ? 'err' : 'ok', r.error ? erreurMsg(r.error) : 'Visa retiré.'); await rech(); });
  }

  // ---------- Branchement ----------
  insererOnglet('rendus', 'Travaux à rendre', 'pedagogie'); insererOnglet('ressources', 'Ressources', 'rendus'); insererOnglet('qcm', 'Banque de QCM', 'ressources'); insererOnglet('visas', 'Visas du cahier', 'qcm');
  Object.assign(VUES, { rendus: vueRendus, ressources: vueRessources, qcm: vueQcm, visas: vueVisas });
  Object.assign(LIENS, { rendus: liensRendus, ressources: liensRessources, qcm: liensQcm, visas: liensVisas });
  Object.assign(LOAD, { rendus: chargerRendus, ressources: chargerRessources, qcm: chargerQcm, visas: chargerVisas });
  window.LCVS.pedagogie2Outils = { htmlQcm, lireChoix, ecrireChoix, verifChoix, lienSur };
})();
