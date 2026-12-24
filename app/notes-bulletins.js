// Luqmân Campus — étape 10 : notes et bulletins (reprise des fonctions de Pronote).
// Bulletins › Relevé de notes (aperçu, impression, PDF) ; Bulletins › Parcours et engagements ; Bulletins › Anciens bulletins ;
// Appréciations › Relevé de notes (appréciation du relevé, par matière) ; « Copier la liste » sur les tableaux ; dictée vocale.
// Le serveur applique les droits dans tous les cas.
(function () {
  const BO = window.LCVS.bulletinsOutils, EXT = window.LCVS.bulletinsExt, O = window.LCVS.notesOutils;
  const { estReseau, refaire } = window.LCVS.outils;
  const { B } = BO, N = O.N, { fmt, opt } = O;
  const R = { releve: null, releveEleve: '', apprRel: {}, moyRel: {}, parcours: [], engagements: [], anciens: [], fichiers: [], uid: null, confirmer: null, choix: new Set() };
  window.__LC.R10 = R;
  const PARCOURS = BO.PARCOURS;
  const LIB_P = Object.fromEntries(PARCOURS);
  const nomEl = e => `${e.nom} ${e.prenom}`;
  const erreur = e => estReseau(e) ? 'Pas de connexion : cette action a besoin du réseau.' : e.message;
  async function monId() { if (R.uid !== null) return R.uid; try { const u = await sb.auth.getUser(); R.uid = (u && u.data && u.data.user && u.data.user.id) || ''; } catch (e) { R.uid = ''; } return R.uid; }

  const css = document.createElement('style');
  css.textContent = `
    .lc-copier { font-size:12px; margin:4px 0; }
    .rl-notes { display:flex; flex-wrap:wrap; gap:3px 8px; } .rl-notes span { white-space:nowrap; } .rl-notes small { color:#666; }
    .bulletin .rl-sm td { background:#faf8f2; }
    .ab-l td { vertical-align:middle; }
  `;
  document.head.appendChild(css);

  // ---------- « Copier la liste » : chaque tableau de données se copie pour un tableur ----------
  // Copie en texte tabulé (se colle dans Excel ou LibreOffice) ; si le presse-papiers est refusé : téléchargement en CSV.
  // Une cellule qui commence par = + - @ (sauf un nombre) est neutralisée : pas de formule exécutée à l'ouverture.
  const neutre = window.LCCellule;
  function lignesTableau(table) {
    return [...table.querySelectorAll('tr')].map(tr => [...tr.children].filter(c => /^T[DH]$/.test(c.tagName))
      .map(c => neutre((c.innerText || c.textContent || '').replace(/\s+/g, ' ').trim()))).filter(l => l.some(x => x));
  }
  async function copier(table, bouton) {
    const l = lignesTableau(table);
    const tsv = l.map(x => x.map(c => { c = c.replace(/\t/g, ' '); return c.includes('"') ? '"' + c.replace(/"/g, '""') + '"' : c; }).join('\t')).join('\r\n');
    try { await navigator.clipboard.writeText(tsv); bouton.textContent = `✓ ${l.length} ligne(s) copiée(s)`; }
    catch (e) {
      const csv = '﻿' + l.map(x => x.map(c => `"${c.replace(/"/g, '""')}"`).join(';')).join('\r\n');
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = 'liste.csv'; a.click();
      bouton.textContent = `✓ ${l.length} ligne(s) en CSV`;
    }
    window.__LC.dernierCopie = tsv;
    setTimeout(() => { bouton.textContent = '📋 Copier la liste'; }, 2500);
  }
  function enrichir() {
    const vue = document.getElementById('vue'); if (!vue) return;
    vue.querySelectorAll('.tablewrap').forEach(w => {
      if (w.dataset.copier || w.closest('.bulletin') || !w.querySelector('table')) return;
      w.dataset.copier = '1';
      const b = document.createElement('button'); b.type = 'button'; b.className = 'lien lc-copier'; b.textContent = '📋 Copier la liste';
      b.onclick = () => copier(w.querySelector('table'), b);
      w.parentNode.insertBefore(b, w);
    });
    vue.querySelectorAll('textarea[data-dictee]').forEach(ajouterMicro);
  }
  let attente = false;
  const obs = new MutationObserver(() => { if (attente) return; attente = true; Promise.resolve().then(() => { attente = false; enrichir(); }); });
  const vue0 = document.getElementById('vue'); if (vue0) obs.observe(vue0, { childList: true, subtree: true });

  // ---------- Dictée vocale des appréciations ----------
  // Désactivée par défaut (réglage de la direction, point 63) : selon le navigateur, le son part vers le service de reconnaissance
  // vocale de Google ou d'Apple. Quand le navigateur sait reconnaître sur l'appareil (processLocally), rien ne sort.
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let enCours = null;
  const dicteeActive = () => String(BO.valParam('dictee_vocale_active', false)) === 'true';
  function ponctuer(t) {
    t = t.replace(/\s*\bvirgule\b/gi, ',').replace(/\s*\bpoint d'interrogation\b/gi, ' ?').replace(/\s*\bpoint d'exclamation\b/gi, ' !').replace(/\s*\bpoint final\b/gi, '.');
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  function ajouterMicro(ta) {
    if (ta.dataset.micro || !SR || !dicteeActive() || ta.disabled) return;
    ta.dataset.micro = '1';
    const b = document.createElement('button'); b.type = 'button'; b.className = 'lien lc-micro'; b.textContent = '🎤 Dicter'; b.title = 'Dictée vocale (relire avant d’enregistrer)';
    b.onclick = () => dicter(ta, b);
    const pied = ta.parentElement.querySelector('.ap-pied'); if (pied) pied.appendChild(b); else ta.insertAdjacentElement('afterend', b);
  }
  function dicter(ta, b) {
    if (enCours) { enCours.stop(); return; }
    let rec; try { rec = new SR(); } catch (e) { b.textContent = 'Dictée indisponible'; return; }
    rec.lang = 'fr-FR'; rec.continuous = true; rec.interimResults = false;
    let local = false; if ('processLocally' in rec) { try { rec.processLocally = true; local = true; } catch (e) { local = false; } }
    rec.onresult = ev => { for (let i = ev.resultIndex; i < ev.results.length; i++) if (ev.results[i].isFinal) {
      const t = ponctuer(ev.results[i][0].transcript.trim()); if (!t) continue;
      ta.value = (ta.value.trim() ? ta.value.trimEnd() + ' ' : '') + t; ta.dispatchEvent(new Event('input', { bubbles: true })); } };
    rec.onerror = ev => { b.title = 'Dictée interrompue : ' + ev.error; };
    rec.onend = () => { enCours = null; b.textContent = '🎤 Dicter'; ta.dispatchEvent(new Event('change', { bubbles: true })); };
    try { rec.start(); } catch (e) { b.textContent = 'Dictée indisponible'; return; }
    enCours = rec; b.textContent = local ? '⏹ Arrêter (sur l’appareil)' : '⏹ Arrêter';
  }
  window.__LC.dictee = { ponctuer };

  // ---------- Notes affichées dans le relevé ----------
  const STATUT = { absent: 'Abs', dispense: 'Disp', non_rendu: 'NR' };
  const MODE_C = { facultatif: 'F', bonus: 'B', malus: 'M' };
  function noteTxt(ev, n) {
    if (!n) return '';
    const v = n.statut === 'note' ? `<strong>${fmt(n.valeur)}</strong>${Number(ev.bareme) !== 20 ? `<small>/${fmt(ev.bareme)}</small>` : ''}` : `<small>${STATUT[n.statut] || ''}</small>`;
    return `<span title="${esc(ev.titre)} · ${BO.jourFr(ev.date)}${MODE_C[ev.mode] ? ' · ' + ev.mode : ''}">${v}${Number(ev.coefficient) !== 1 ? `<small>×${fmt(ev.coefficient)}</small>` : ''}${MODE_C[ev.mode] ? `<small>(${MODE_C[ev.mode]})</small>` : ''}</span>`;
  }
  function htmlReleve(D, el) {
    const cellNotes = (evs, el) => `<div class="rl-notes">${evs.map(ev => noteTxt(ev, el.notes[ev.id])).filter(Boolean).join('') || '<small>—</small>'}</div>`;
    const lignes = D.enseignements.map(en => {
      const r = el.resultats[en.id] || {}, sms = en.sous_matieres || [];
      const sansSM = en.evaluations.filter(ev => !ev.sous_matiere_id || !sms.some(s => s.id === ev.sous_matiere_id));
      const tete = `<tr><td><div class="bu-mat">${esc(en.matiere)}</div>${en.professeur ? `<div class="bu-prof">${esc(en.professeur)}</div>` : ''}${Number(en.coefficient) !== 1 ? `<div class="bu-prof">coef. ${fmt(en.coefficient)}</div>` : ''}</td>
        <td>${sms.length ? (sansSM.length ? cellNotes(sansSM, el) : '') : cellNotes(en.evaluations, el)}</td>
        <td class="c">${r.moyenne != null ? O.pastille(Number(r.moyenne)) : '—'}</td><td class="c">${en.moyenne_classe != null ? fmt(en.moyenne_classe) : '—'}</td><td>${esc(r.appreciation || '')}</td></tr>`;
      const sous = sms.map(sm => { const v = (r.sous || {})[sm.id];
        return `<tr class="rl-sm"><td class="bu-prof" style="padding-left:14px">↳ ${esc(sm.libelle)}${Number(sm.coefficient) !== 1 ? ` (coef. ${fmt(sm.coefficient)})` : ''}</td><td>${cellNotes(en.evaluations.filter(ev => ev.sous_matiere_id === sm.id), el)}</td>
          <td class="c">${v != null ? O.pastille(Number(v)) : '—'}</td><td></td><td></td></tr>`; }).join('');
      return tete + sous;
    }).join('');
    return `<article class="bulletin"><div class="bu-tete"><div><h2>${esc(D.etablissement.nom || 'Établissement')}</h2><div class="bu-prof">${esc(D.etablissement.adresse || '')}</div></div>
        <div style="text-align:right"><strong>Relevé de notes · ${esc(D.periode.libelle)}</strong><div>Année ${esc(D.periode.annee || '')}</div><div class="bu-prof">du ${BO.jourFr(D.periode.debut)} au ${BO.jourFr(D.periode.fin)}</div></div></div>
      <div class="barre" style="justify-content:space-between;margin:0 0 8px"><strong style="font-size:15px">${esc(el.nom.toUpperCase() + ' ' + el.prenom)}</strong>
        <span>Classe : <strong>${esc(D.classe.nom)}</strong>${D.classe.prof_principal ? ` · Professeur principal : ${esc(D.classe.prof_principal)}` : ''}</span></div>
      <div class="bu-defile"><table style="min-width:640px"><thead><tr><th style="width:18%">Matière</th><th>Notes</th><th style="width:9%">Moyenne élève</th><th style="width:9%">Moyenne classe</th><th style="width:28%">Appréciation</th></tr></thead>
        <tbody>${lignes}</tbody><tfoot><tr><td><strong>Moyenne générale</strong></td><td></td><td class="c">${el.moyenne != null ? O.pastille(Number(el.moyenne)) : '—'}</td><td class="c">${D.moyenne_classe != null ? fmt(D.moyenne_classe) : '—'}</td><td></td></tr></tfoot></table></div>
      <div class="bu-pied"><span>Notes ramenées sur 20 pour les moyennes. F : facultatif (compté s’il monte la moyenne) · B : bonus · M : malus · Abs : absent · Disp : dispensé · NR : non rendu.</span><span>Édité le ${new Date().toLocaleDateString('fr-FR')}</span></div></article>`;
  }

  // ---------- Bulletins › Relevé de notes ----------
  async function chargerReleve() {
    R.releve = null; R.releveErr = '';
    if (!B.classeId || !B.periodeId) return;
    const r = await sb.rpc('donnees_releve', { p_classe: B.classeId, p_periode: B.periodeId });
    if (r.error) { if (estReseau(r.error)) throw new Error('Pas de connexion : le relevé de notes a besoin du réseau.'); R.releveErr = r.error.message; return; }
    R.releve = r.data; if (!R.releve.eleves.some(e => e.id === R.releveEleve)) R.releveEleve = (R.releve.eleves[0] || {}).id || '';
  }
  function vueReleve() {
    if (!BO.estPP()) return '<p class="doux">Le relevé de notes de la classe est consultable par le professeur principal et la direction.</p>';
    if (R.releveErr) return `<div class="msg err">${esc(R.releveErr)}</div>`;
    const D = R.releve; if (!D) return '<p class="doux">Chargement…</p>';
    if (!D.eleves.length) return '<p class="doux">Aucun élève dans cette classe.</p>';
    const el = D.eleves.find(e => e.id === R.releveEleve) || D.eleves[0];
    return `<div class="barre"><select id="rl-eleve">${D.eleves.map(e => opt(e.id, e.nom + ' ' + e.prenom, e.id === el.id)).join('')}</select>
        <button class="b" id="rl-imp1">🖨 Imprimer ce relevé</button><button class="b sec" id="rl-impc">🖨 Toute la classe (${D.eleves.length})</button>
        <button class="b sec" id="rl-pdf1">⬇ PDF de ce relevé</button><button class="b sec" id="rl-pdfc">⬇ PDF de la classe</button></div>
      <p class="petit">Le relevé reprend toutes les notes de la période, matière par matière, et les appréciations du relevé (Appréciations › Relevé de notes). Il est distinct du bulletin.</p>
      <div id="rl-rendu">${htmlReleve(D, el)}</div>`;
  }
  function liensReleve() {
    const D = R.releve; if (!D) return;
    const se = $('#rl-eleve'); if (se) se.onchange = () => { R.releveEleve = se.value; refaire(); };
    const el = () => D.eleves.find(e => e.id === R.releveEleve) || D.eleves[0];
    const b = (id, f) => { const x = $(id); if (x) x.onclick = f; };
    b('#rl-imp1', () => BO.imprimer(htmlReleve(D, el())));
    b('#rl-impc', () => BO.imprimer(D.eleves.map(e => htmlReleve(D, e)).join('')));
    b('#rl-pdf1', () => BO.telechargerPdf([htmlReleve(D, el())], `Releve_${el().nom}_${el().prenom}_${D.periode.libelle}`));
    b('#rl-pdfc', () => BO.telechargerPdf(D.eleves.map(e => htmlReleve(D, e)), `Releves_${D.classe.nom}_${D.periode.libelle}`));
  }

  // ---------- Appréciations › Relevé de notes (par matière) ----------
  async function chargerApprReleve() {
    R.apprRel = {}; R.moyRel = {};
    if (!B.ensId || !B.periodeId) return;
    const [a, m] = await Promise.all([sb.from('appreciations_releve').select('eleve_id,texte').eq('enseignement_id', B.ensId).eq('periode_id', B.periodeId),
      sb.rpc('moyennes_matieres', { p_classe: B.classeId, p_periode: B.periodeId })]);
    if (a.error) throw new Error(estReseau(a.error) ? 'Pas de connexion : les appréciations ont besoin du réseau.' : a.error.message);
    (a.data || []).forEach(x => { R.apprRel[x.eleve_id] = x.texte; });
    (m.data || []).filter(x => x.enseignement_id === B.ensId).forEach(x => { R.moyRel[x.eleve_id] = Number(x.moyenne); });
  }
  const maxRel = () => Number(BO.valParam('releve_appreciation_longueur_max', 300));
  const releveFige = () => !BO.estAdm() && !!(BO.per() && BO.per().verrouillee);
  function vueApprReleve() {
    if (!B.ensId) return '<p class="doux">Aucune matière pour cette classe.</p>';
    const ro = !BO.monEns() || releveFige(), els = BO.elevesClasse(), max = maxRel();
    const faits = els.filter(e => (R.apprRel[e.id] || '').trim()).length;
    const lignes = els.map(e => { const t = R.apprRel[e.id] || '', m = R.moyRel[e.id];
      return `<div class="ap-l" data-e="${e.id}"><span class="ap-n">${esc(nomEl(e))}</span><span>${m != null && !Number.isNaN(m) ? O.pastille(m) : '<span class="note vide">—</span>'}</span>
        <div class="ap-txt"><textarea data-rel="${e.id}" data-dictee ${ro ? 'disabled' : ''} maxlength="${max + 50}" placeholder="Appréciation du relevé de notes">${esc(t)}</textarea>
          <div class="ap-pied">${BO.compteur(t.length, max)}<span class="etat"></span></div></div></div>`; }).join('');
    return `${releveFige() ? '<div class="msg info">Période verrouillée : seule la direction peut encore modifier le relevé.</div>' : ''}
      <div class="barre"><span class="petit"><strong>${faits}/${els.length}</strong> appréciations du relevé${!BO.monEns() ? ' · lecture seule (matière d’un collègue)' : ''}</span></div>
      <p class="petit">Appréciation courte, imprimée sur le relevé de notes (pas sur le bulletin). Enregistrement automatique.</p><div>${lignes}</div>`;
  }
  async function enregistrerRel(eleve, texte, etat) {
    texte = texte.trim(); etat.className = 'etat'; etat.textContent = '…';
    if (texte.length > maxRel()) { etat.className = 'etat err'; etat.textContent = 'Trop long'; return; }
    const r = texte ? await sb.from('appreciations_releve').upsert({ eleve_id: eleve, enseignement_id: B.ensId, periode_id: B.periodeId, texte }, { onConflict: 'eleve_id,enseignement_id,periode_id' })
      : await sb.from('appreciations_releve').delete().eq('eleve_id', eleve).eq('enseignement_id', B.ensId).eq('periode_id', B.periodeId);
    if (r.error) { etat.className = 'etat err'; etat.textContent = erreur(r.error); return; }
    R.apprRel[eleve] = texte; etat.className = 'etat ok'; etat.textContent = '✓';
  }
  function liensApprReleve() {
    document.querySelectorAll('[data-rel]').forEach(ta => {
      const pied = ta.parentElement.querySelector('.ap-pied'), etat = pied.querySelector('.etat'); let minuteur;
      const sauver = () => { clearTimeout(minuteur); if (ta.value.trim() !== (R.apprRel[ta.dataset.rel] || '')) enregistrerRel(ta.dataset.rel, ta.value, etat); };
      ta.oninput = () => { pied.firstElementChild.outerHTML = BO.compteur(ta.value.length, maxRel()); clearTimeout(minuteur); minuteur = setTimeout(sauver, 1200); };
      ta.onchange = sauver;
    });
  }

  // ---------- Bulletins › Parcours et engagements ----------
  async function chargerParcours() {
    R.parcours = []; R.engagements = [];
    const ids = BO.elevesClasse().map(e => e.id); if (!ids.length || !B.periodeId) return;
    await monId();
    const [p, g] = await Promise.all([sb.from('parcours_eleves').select('*').eq('periode_id', B.periodeId).in('eleve_id', ids).order('created_at'),
      sb.from('engagements_eleves').select('*').in('eleve_id', ids).order('type')]);
    if (p.error) throw new Error(estReseau(p.error) ? 'Pas de connexion : les parcours ont besoin du réseau.' : p.error.message);
    R.parcours = p.data || []; R.engagements = g.error ? [] : (g.data || []);
    R.choix = new Set([...R.choix].filter(id => ids.includes(id)));
  }
  const typesEngagement = () => { const v = BO.valParam('engagements_types', null); return Array.isArray(v) && v.length ? v : ['Délégué de classe', 'Délégué suppléant', 'Éco-délégué', 'Membre du conseil de la vie collégienne', 'Autre engagement']; };
  const peutSuppr = x => BO.estAdm() || (R.uid && x.auteur_id === R.uid);
  function vueParcours() {
    const els = BO.elevesClasse(); if (!els.length) return '<p class="doux">Aucun élève dans cette classe.</p>';
    const ro = BO.fige();
    const lignes = els.map(e => {
      const ps = R.parcours.filter(x => x.eleve_id === e.id), gs = R.engagements.filter(x => x.eleve_id === e.id);
      return `<tr><td>${ro ? '' : `<input type="checkbox" data-pchoix="${e.id}" ${R.choix.has(e.id) ? 'checked' : ''}>`}</td><td>${esc(nomEl(e))}</td>
        <td>${ps.map(x => `<div><span class="tag">${esc(LIB_P[x.parcours] || x.parcours)}</span> ${esc(x.intitule)}${x.detail ? ` <span class="petit">(${esc(x.detail)})</span>` : ''}${!ro && peutSuppr(x) ? ` <button class="lien" data-psuppr="${x.id}">${R.confirmer === x.id ? 'confirmer' : '✕'}</button>` : ''}</div>`).join('') || '<span class="petit">—</span>'}</td>
        <td>${gs.map(x => `<div>${esc(x.type)}${x.detail ? ` <span class="petit">(${esc(x.detail)})</span>` : ''} <button class="lien" data-gsuppr="${x.id}">${R.confirmer === x.id ? 'confirmer' : '✕'}</button></div>`).join('') || '<span class="petit">—</span>'}</td></tr>`;
    }).join('');
    return `${ro ? '<div class="msg info">Bulletin validé ou période verrouillée : seule la direction peut encore modifier les parcours de cette période.</div>' : `<div class="carte" style="background:#faf7ef"><h3>Ajouter un parcours (période choisie)</h3>
        <div class="barre"><select id="p-type">${PARCOURS.map(([k, l]) => opt(k, l)).join('')}</select><input id="p-intitule" placeholder="Action ou projet (ex. Stage d’observation)" maxlength="150" style="flex:1;min-width:180px">
          <input id="p-detail" placeholder="Précision (facultatif)" maxlength="600" style="flex:1;min-width:150px"></div>
        <div class="barre"><label class="petit"><input type="checkbox" id="p-tous"> Toute la classe</label><span class="petit">sinon : les élèves cochés dans le tableau (${R.choix.size})</span><button class="b" id="p-ajout">Ajouter</button></div></div>`}
      <div class="carte" style="background:#faf7ef"><h3>Ajouter un engagement (année scolaire)</h3>
        <div class="barre"><select id="g-eleve">${opt('', 'Élève…')}${els.map(e => opt(e.id, nomEl(e))).join('')}</select><select id="g-type">${typesEngagement().map(t => opt(t, t)).join('')}</select>
          <input id="g-detail" placeholder="Précision (facultatif)" maxlength="300" style="flex:1;min-width:150px"><button class="b" id="g-ajout">Ajouter</button></div>
        <p class="petit">Délégués, éco-délégués, conseil de la vie collégienne… Saisis par la vie scolaire ou le professeur principal ; repris sur le bulletin de chaque période.</p></div>
      <div class="tablewrap"><table><tr><th></th><th>Élève</th><th>Parcours éducatifs (${esc((BO.per() || {}).libelle || '')})</th><th>Engagements</th></tr>${lignes}</table></div>
      <p class="petit">Parcours : avenir, citoyen, éducatif de santé, d’éducation artistique et culturelle (comme le bilan périodique du livret scolaire). Un professeur de la classe peut en ajouter ; seul son auteur (ou la direction) le retire.</p>`;
  }
  function liensParcours() {
    document.querySelectorAll('[data-pchoix]').forEach(c => c.onchange = () => { c.checked ? R.choix.add(c.dataset.pchoix) : R.choix.delete(c.dataset.pchoix); const s = $('#p-ajout'); if (s) s.previousElementSibling.textContent = `sinon : les élèves cochés dans le tableau (${R.choix.size})`; });
    const pa = $('#p-ajout'); if (pa) pa.onclick = async () => {
      const intitule = $('#p-intitule').value.trim(), detail = $('#p-detail').value.trim() || null, cibles = $('#p-tous').checked ? BO.elevesClasse().map(e => e.id) : [...R.choix];
      if (!intitule) { dire('err', 'Indique l’action ou le projet.'); return refaire(); }
      if (!cibles.length) { dire('err', 'Coche « Toute la classe » ou des élèves dans le tableau.'); return refaire(); }
      const r = await sb.from('parcours_eleves').insert(cibles.map(id => ({ eleve_id: id, periode_id: B.periodeId, parcours: $('#p-type').value, intitule, detail })));
      if (r.error) dire('err', erreur(r.error)); else { dire('ok', `Parcours ajouté pour ${cibles.length} élève(s).`); R.choix = new Set(); }
      BO.recharger(BO.chargerBulletins);
    };
    const ga = $('#g-ajout'); if (ga) ga.onclick = async () => {
      const el = $('#g-eleve').value; if (!el) { dire('err', 'Choisis l’élève.'); return refaire(); }
      const r = await sb.from('engagements_eleves').insert({ eleve_id: el, type: $('#g-type').value, detail: $('#g-detail').value.trim() || null });
      dire(r.error ? 'err' : 'ok', r.error ? (/duplicate|unique/i.test(r.error.message) ? 'Cet engagement est déjà noté pour cet élève.' : erreur(r.error)) : 'Engagement ajouté.');
      BO.recharger(BO.chargerBulletins);
    };
    const suppr = (attr, table) => document.querySelectorAll(`[${attr}]`).forEach(b => b.onclick = async () => {
      const id = b.getAttribute(attr); if (R.confirmer !== id) { R.confirmer = id; return refaire(); }
      R.confirmer = null; const r = await sb.from(table).delete().eq('id', id).select('id');
      dire(r.error || !(r.data || []).length ? 'err' : 'ok', r.error ? erreur(r.error) : (r.data || []).length ? 'Retiré.' : 'Retrait refusé (réservé à l’auteur, à la direction ou à la vie scolaire).');
      BO.recharger(BO.chargerBulletins);
    });
    suppr('data-psuppr', 'parcours_eleves'); suppr('data-gsuppr', 'engagements_eleves');
  }

  // ---------- Bulletins › Anciens bulletins (PDF des années précédentes) ----------
  const sansAccent = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  function devinerEleve(nom) {
    const n = sansAccent(nom).replace(/[^a-z0-9]+/g, ' ');
    const trouves = BO.elevesClasse().filter(e => { const mots = (sansAccent(e.nom) + ' ' + sansAccent(e.prenom)).split(/[^a-z0-9]+/).filter(m => m.length > 1); return mots.length && mots.every(m => n.includes(m)); });
    return trouves.length === 1 ? trouves[0].id : '';
  }
  async function chargerAnciens() {
    R.anciens = [];
    const ids = BO.elevesClasse().map(e => e.id); if (!ids.length) return;
    const r = await sb.from('anciens_bulletins').select('id,eleve_id,annee,libelle,nom,taille,created_at').in('eleve_id', ids).order('annee', { ascending: false }).order('libelle');
    if (r.error) throw new Error(estReseau(r.error) ? 'Pas de connexion : les anciens bulletins ont besoin du réseau.' : r.error.message);
    R.anciens = r.data || [];
  }
  const anneePrec = () => { const y = Number((N.periodes[0] || {}).debut?.slice(0, 4)) || new Date().getFullYear(); return `${y - 1}-${y}`; };
  function vueAnciens() {
    const els = BO.elevesClasse();
    const imp = BO.estAdm() ? `<div class="carte" style="background:#faf7ef"><h3>Importer des bulletins (PDF)</h3>
        <p class="petit">Un PDF par élève et par période (ex. exports de Pronote). L’élève est reconnu d’après le nom du fichier ; à vérifier avant d’importer. 1,5 Mo maximum par fichier.
        <strong>Avant la mise en service : uniquement des PDF fictifs</strong> (aucun vrai bulletin d’élève).</p>
        <div class="barre"><label class="petit">Année <input id="ab-annee" value="${esc(R.annee || anneePrec())}" placeholder="2025-2026" style="width:110px"></label>
          <label class="petit">Période <input id="ab-lib" value="${esc(R.libAb || '')}" placeholder="Trimestre 3" maxlength="80" style="width:160px"></label>
          <input type="file" id="ab-fichiers" accept="application/pdf,.pdf" multiple></div>
        ${R.fichiers.length ? `<div class="tablewrap"><table><tr><th>Fichier</th><th>Taille</th><th>Élève</th></tr>${R.fichiers.map((f, i) => `<tr class="ab-l"><td>${esc(f.nom)}</td><td>${Math.round(f.taille / 1024)} Ko</td>
            <td>${f.erreur ? `<span class="tag err">${esc(f.erreur)}</span>` : `<select data-ab-el="${i}">${opt('', '— à choisir —', !f.eleve)}${els.map(e => opt(e.id, nomEl(e), e.id === f.eleve)).join('')}</select>`}</td></tr>`).join('')}</table></div>
          <button class="b" id="ab-importer">Importer ${R.fichiers.filter(f => !f.erreur && f.eleve).length} fichier(s)</button> <button class="b sec" id="ab-vider">Annuler</button>` : ''}</div>` : '';
    const lignes = els.map(e => { const l = R.anciens.filter(x => x.eleve_id === e.id); if (!l.length) return '';
      return `<tr><td>${esc(nomEl(e))}</td><td>${l.map(x => `<div><button class="lien" data-ab-voir="${x.id}">📄 ${esc(x.annee)} · ${esc(x.libelle)}</button> <span class="petit">${Math.round(x.taille / 1024)} Ko</span>
        ${BO.estAdm() ? ` <button class="lien" data-ab-suppr="${x.id}">${R.confirmer === x.id ? 'confirmer la suppression' : '✕'}</button>` : ''}</div>`).join('')}</td></tr>`; }).join('');
    return `${imp}${lignes ? `<div class="tablewrap"><table><tr><th>Élève</th><th>Bulletins des années précédentes</th></tr>${lignes}</table></div>`
      : '<p class="doux">Aucun ancien bulletin pour cette classe (ou consultation réservée à la direction, au CPE et au professeur principal).</p>'}
      <p class="petit">Consultation : direction, CPE et professeur principal de l’élève. Effacés avec les autres données de l’élève après son départ (durée réglée dans Données (RGPD)).</p>`;
  }
  const lireBase64 = f => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = () => ko(r.error); r.readAsDataURL(f); });
  function liensAnciens() {
    const an = $('#ab-annee'), lib = $('#ab-lib');
    if (an) an.onchange = () => { R.annee = an.value.trim(); }; if (lib) lib.onchange = () => { R.libAb = lib.value.trim(); };
    const fi = $('#ab-fichiers'); if (fi) fi.onchange = async () => {
      R.annee = an.value.trim(); R.libAb = lib.value.trim();
      R.fichiers = await Promise.all([...fi.files].map(async f => {
        const x = { nom: f.name.replace(/[/\\<>"]/g, '_').slice(0, 200), taille: f.size, eleve: devinerEleve(f.name) };
        if (f.size > 1500000) return { ...x, erreur: 'Plus de 1,5 Mo' };
        const b64 = await lireBase64(f); if (!b64.startsWith('JVBER')) return { ...x, erreur: 'Pas un PDF' };
        return { ...x, contenu: b64 }; }));
      refaire();
    };
    document.querySelectorAll('[data-ab-el]').forEach(s => s.onchange = () => { R.fichiers[Number(s.dataset.abEl)].eleve = s.value; refaire(); });
    const vid = $('#ab-vider'); if (vid) vid.onclick = () => { R.fichiers = []; refaire(); };
    const imp = $('#ab-importer'); if (imp) imp.onclick = async () => {
      const annee = (an.value || '').trim(), libelle = (lib.value || '').trim();
      if (!/^\d{4}-\d{4}$/.test(annee)) { dire('err', 'Année au format 2025-2026.'); return refaire(); }
      if (!libelle) { dire('err', 'Indique la période (ex. Trimestre 3).'); return refaire(); }
      const ok = R.fichiers.filter(f => !f.erreur && f.eleve); if (!ok.length) { dire('err', 'Choisis l’élève de chaque fichier.'); return refaire(); }
      let n = 0, err = '';
      for (const f of ok) { const r = await sb.from('anciens_bulletins').insert({ eleve_id: f.eleve, annee, libelle, nom: f.nom, taille: f.taille, contenu: f.contenu }); if (r.error) err = erreur(r.error); else n++; }
      dire(err ? 'err' : 'ok', err ? `${n} importé(s) ; erreur : ${err}` : `${n} bulletin(s) importé(s).`); R.fichiers = [];
      BO.recharger(BO.chargerBulletins);
    };
    document.querySelectorAll('[data-ab-voir]').forEach(b => b.onclick = async () => {
      const r = await sb.from('anciens_bulletins').select('nom,contenu').eq('id', b.dataset.abVoir).single();
      if (r.error || !r.data) { dire('err', r.error ? erreur(r.error) : 'Introuvable.'); return refaire(); }
      const bin = atob(r.data.contenu), oct = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) oct[i] = bin.charCodeAt(i);
      const u = URL.createObjectURL(new Blob([oct], { type: 'application/pdf' })), a = document.createElement('a'); a.href = u; a.download = r.data.nom; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 60000);
    });
    document.querySelectorAll('[data-ab-suppr]').forEach(b => b.onclick = async () => {
      const id = b.dataset.abSuppr; if (R.confirmer !== id) { R.confirmer = id; return refaire(); }
      R.confirmer = null; const r = await sb.from('anciens_bulletins').delete().eq('id', id);
      dire(r.error ? 'err' : 'ok', r.error ? erreur(r.error) : 'Ancien bulletin supprimé.'); BO.recharger(BO.chargerBulletins);
    });
  }

  // ---------- Branchement ----------
  EXT.onglets.push({ k: 'releve', l: 'Relevé de notes' }, { k: 'parcours', l: 'Parcours et engagements' }, { k: 'anciens', l: 'Anciens bulletins' });
  Object.assign(EXT.vues, { releve: vueReleve, parcours: vueParcours, anciens: vueAnciens });
  Object.assign(EXT.liens, { releve: liensReleve, parcours: liensParcours, anciens: liensAnciens });
  Object.assign(EXT.charger, { releve: chargerReleve, parcours: chargerParcours, anciens: chargerAnciens });
  EXT.asub.push(['releve', 'Relevé de notes']);
  EXT.avues.releve = vueApprReleve; EXT.aliens.releve = liensApprReleve; EXT.acharger.releve = chargerApprReleve;
  window.LCVS.releveOutils = { htmlReleve, devinerEleve, neutre, lignesTableau };
})();
