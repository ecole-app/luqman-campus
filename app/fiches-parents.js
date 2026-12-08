// Luqmân Campus — fiches « parents » : pour chaque élève, ce que le professeur veut dire, demander ou transmettre à la famille
// (remise des bulletins, réunion parents-professeurs). Notes personnelles : seul leur auteur les voit.
(function () {
  const { LOAD, insererOnglet } = window.LCVS;
  const { refaire, estReseau } = window.LCVS.outils;
  const css = document.createElement('style');
  css.textContent = `
    .fp-eleve { border:1px solid var(--filet); border-radius:14px; padding:12px 14px; margin:10px 0; background:var(--carte, #fff); } .fp-eleve.traite { opacity:.65; }
    .fp-eleve h3 { margin:0 0 8px; font-size:16px; display:flex; flex-wrap:wrap; gap:8px; align-items:center; justify-content:space-between; }
    .fp-grille { display:grid; grid-template-columns:repeat(auto-fit,minmax(220px,1fr)); gap:10px; } .fp-grille label { display:flex; flex-direction:column; gap:3px; font-size:13px; color:var(--doux); font-weight:600; }
    .fp-grille textarea { min-height:70px; font:inherit; font-size:14px; font-weight:400; color:var(--texte); resize:vertical; }
    .fp-etat { font-size:12px; color:var(--doux); min-height:16px; } .fp-prive { font-size:13px; }
    @media print { .fp-eleve { break-inside:avoid; } .fp-aucun-print, nav, header, .sousnav, #fp-impr, .fp-barre { display:none !important; } .fp-eleve.vide { display:none; } .fp-grille textarea { border:1px solid #999 !important; min-height:60px; } }
  `;
  document.head.appendChild(css);
  const FP = { classe: '', fiches: {}, err: '', filtre: 'tous' };
  const nomEl = e => `${e.nom} ${e.prenom}`;
  const classes = () => S.classes.slice().sort((a, b) => String(a.nom).localeCompare(String(b.nom), 'fr', { numeric: true }));
  const elevesDe = c => S.eleves.filter(e => e.classe_id === c && !e.deleted_at).sort((a, b) => nomEl(a).localeCompare(nomEl(b), 'fr'));
  const msg = e => estReseau(e) ? 'Pas de connexion : cet écran a besoin du réseau.' : (e.message || String(e));

  async function charger() {
    const r = await sb.from('fiches_parents').select('*');
    FP.err = r.error ? msg(r.error) : ''; FP.fiches = {};
    (r.data || []).forEach(f => { FP.fiches[f.eleve_id] = f; });
    if (!FP.classe || !S.classes.some(c => c.id === FP.classe)) FP.classe = (classes()[0] || {}).id || '';
  }
  function vue() {
    const els = FP.classe ? elevesDe(FP.classe) : [];
    const rempli = f => f && (f.a_dire || f.a_demander || f.a_transmettre);
    const nb = els.filter(e => rempli(FP.fiches[e.id])).length, faits = els.filter(e => (FP.fiches[e.id] || {}).traite).length;
    const liste = els.filter(e => FP.filtre === 'tous' || (FP.filtre === 'remplies' && rempli(FP.fiches[e.id])) || (FP.filtre === 'restants' && rempli(FP.fiches[e.id]) && !(FP.fiches[e.id] || {}).traite));
    return `<div class="carte"><h2>Fiches parents</h2>
      <p class="doux fp-prive">🔒 Notes personnelles : vous seul les voyez. Pour chaque élève, notez ce que vous voulez <b>dire</b>, <b>demander</b> ou <b>transmettre</b> à la famille à la remise des bulletins ou à la réunion parents-professeurs.</p>
      ${FP.err ? `<div class="msg err">${esc(FP.err)}</div>` : ''}
      <div class="barre fp-barre"><label class="doux">Classe <select id="fp-classe">${classes().map(c => `<option value="${esc(c.id)}" ${c.id === FP.classe ? 'selected' : ''}>${esc(c.nom)}</option>`).join('')}</select></label>
        <label class="doux">Afficher <select id="fp-filtre"><option value="tous" ${FP.filtre === 'tous' ? 'selected' : ''}>Tous les élèves</option><option value="remplies" ${FP.filtre === 'remplies' ? 'selected' : ''}>Fiches remplies</option><option value="restants" ${FP.filtre === 'restants' ? 'selected' : ''}>À aborder (pas encore fait)</option></select></label>
        <span class="petit doux">${nb} fiche${nb > 1 ? 's' : ''} remplie${nb > 1 ? 's' : ''} · ${faits} traitée${faits > 1 ? 's' : ''}</span>
        <button class="b sec" id="fp-impr">🖨 Imprimer la liste</button></div>
      ${liste.map(e => { const f = FP.fiches[e.id] || {}; return `<div class="fp-eleve ${f.traite ? 'traite' : ''} ${rempli(f) ? '' : 'vide'}" data-fp="${esc(e.id)}"><h3><span>${esc(nomEl(e))}</span>
        <label class="petit doux" style="font-weight:400"><input type="checkbox" data-fp-traite ${f.traite ? 'checked' : ''}> Abordé avec la famille</label></h3>
        <div class="fp-grille"><label>À dire<textarea data-fp-c="a_dire" maxlength="600" placeholder="Ex. : belle progression à l’oral…">${esc(f.a_dire || '')}</textarea></label>
        <label>À demander<textarea data-fp-c="a_demander" maxlength="600" placeholder="Ex. : le matériel est-il prêt à la maison ?">${esc(f.a_demander || '')}</textarea></label>
        <label>À transmettre<textarea data-fp-c="a_transmettre" maxlength="600" placeholder="Ex. : rencontrer la CPE, rendez-vous avec le PP…">${esc(f.a_transmettre || '')}</textarea></label></div>
        <div class="fp-etat" role="status"></div></div>`; }).join('') || '<p class="doux">Aucun élève à afficher.</p>'}</div>`;
  }
  function liens() {
    $('#fp-classe').onchange = e => { FP.classe = e.target.value; refaire(); };
    $('#fp-filtre').onchange = e => { FP.filtre = e.target.value; refaire(); };
    $('#fp-impr').onclick = () => window.print();
    document.querySelectorAll('[data-fp]').forEach(bloc => {
      const id = bloc.dataset.fp, etat = bloc.querySelector('.fp-etat'); let tm = null;
      const val = k => bloc.querySelector(`[data-fp-c="${k}"]`).value;
      const sauver = async () => {
        clearTimeout(tm); tm = null; etat.textContent = 'Enregistrement…';
        const traite = bloc.querySelector('[data-fp-traite]').checked;
        const r = await sb.rpc('noter_fiche_parents', { p_eleve: id, p_dire: val('a_dire'), p_demander: val('a_demander'), p_transmettre: val('a_transmettre'), p_traite: traite });
        if (r.error) { etat.textContent = 'Échec : ' + (/function|fonction/i.test(r.error.message || '') ? 'mise à jour du serveur en attente.' : msg(r.error)); return; }
        const vide = !val('a_dire').trim() && !val('a_demander').trim() && !val('a_transmettre').trim();
        if (vide) delete FP.fiches[id]; else FP.fiches[id] = { eleve_id: id, a_dire: val('a_dire'), a_demander: val('a_demander'), a_transmettre: val('a_transmettre'), traite };
        bloc.classList.toggle('traite', traite && !vide); bloc.classList.toggle('vide', vide); etat.textContent = 'Enregistré ✓';
      };
      bloc.querySelectorAll('textarea').forEach(t => { t.addEventListener('input', () => { etat.textContent = '…'; clearTimeout(tm); tm = setTimeout(sauver, 1000); }); t.addEventListener('blur', () => { if (tm) sauver(); }); });
      bloc.querySelector('[data-fp-traite]').onchange = sauver;
    });
  }
  insererOnglet('parents', 'Fiches parents', 'appreciations');
  Object.assign(VUES, { parents: vue }); Object.assign(LIENS, { parents: liens }); Object.assign(LOAD, { parents: charger });
})();
