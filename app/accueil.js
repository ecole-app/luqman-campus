// Luqmân Campus — étape 11 : accueil personnalisable, agenda, planning sur l'année, remplacements, services, export iCal.
// Chargé après le script principal : il ajoute ses onglets (ONGLETS, VUES, LIENS, LOAD). Tout est réservé au personnel.
// Les blocs de l'accueil et le pense-bête sont privés (table reglages_utilisateur) ; sans connexion (mode test), ils restent sur l'appareil.
(function () {
  const { LOAD, insererOnglet, aller } = window.LCVS;
  const { refaire, estReseau, rpc, lire, ecrire } = window.LCVS.outils;
  const css = document.createElement('style');
  css.textContent = `
    .ac-tete { display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin-bottom:12px; } .ac-tete h2 { margin:0; flex:1 1 200px; }
    .ac-bloc h2 { display:flex; align-items:center; gap:8px; flex-wrap:wrap; } .ac-bloc h2 small { font-family:'DM Sans',sans-serif; font-size:12.5px; color:var(--doux); font-weight:400; }
    .ac-mini { padding:4px 9px !important; font-size:12.5px !important; font-weight:600 !important; }
    @media (max-width:700px) { .ac-perso .ac-mini { min-width:44px; min-height:40px; font-size:16px !important; } .ac-perso label { padding:6px 0; } }
    .ac-jours { display:grid; grid-template-columns:repeat(auto-fit,minmax(170px,1fr)); gap:8px; }
    .ac-jour h4 { margin:0 0 6px; font-size:13px; color:var(--vert); text-transform:capitalize; } .ac-jour.auj h4 { background:var(--or); color:#fff; border-radius:6px; padding:2px 6px; }
    .ac-c { border-radius:8px; padding:6px 8px; margin-bottom:6px; font-size:12.5px; border-left:4px solid var(--sarcelle); background:#eef5f4; }
    .ac-c.annule { opacity:.6; border-left-color:var(--rouge); } .ac-c.annule b { text-decoration:line-through; } .ac-c.remplace { border-left-color:var(--or); background:#fff8e1; }
    .ac-c b { display:block; font-size:13px; } .ac-c small { display:block; color:var(--doux); } .ac-c .ac-go { display:flex; flex-wrap:wrap; gap:4px; margin-top:5px; }
    .ac-ferme { font-size:12.5px; color:#6a4e00; background:#fff4d6; border-radius:8px; padding:6px 8px; margin-bottom:6px; } .ac-evt { font-size:12.5px; background:#e8e3f6; color:#3a2f6b; border-radius:8px; padding:5px 8px; margin-bottom:6px; }
    .ac-liste { list-style:none; margin:0; padding:0; } .ac-liste li { display:flex; flex-wrap:wrap; gap:6px 10px; align-items:center; padding:7px 0; border-bottom:1px solid var(--filet); font-size:14px; } .ac-liste li:last-child { border-bottom:0; }
    .ac-liste .ac-quand { min-width:120px; color:var(--doux); font-size:13px; } .ac-liste .ac-sp { flex:1 1 160px; }
    .ac-perso { background:#faf7ef; border:1px solid var(--filet); border-radius:12px; padding:12px; margin-bottom:14px; } .ac-perso li { display:flex; align-items:center; gap:8px; padding:5px 0; }
    .ac-poignee { margin-left:auto; flex:none; cursor:grab; touch-action:none; user-select:none; -webkit-user-select:none; border:1px solid var(--filet); background:#fff; color:var(--doux); border-radius:8px; min-width:40px; min-height:36px; font-size:18px; line-height:1; letter-spacing:-2px; font-family:inherit; }
    .ac-poignee:hover, .ac-poignee:focus-visible { color:var(--texte); border-color:var(--sarcelle); } .ac-poignee:active { cursor:grabbing; }
    .ac-perso li.ac-glisse { background:#fff; box-shadow:0 4px 14px rgba(0,0,0,.18); border-radius:8px; outline:2px solid var(--sarcelle); position:relative; z-index:2; } .ac-perso li.ac-glisse .ac-poignee { cursor:grabbing; }
    html.lc-sombre .ac-poignee, html.lc-sombre .ac-perso li.ac-glisse { background:var(--carte); }
    .ac-postit { background:#fff3a8; border-radius:4px 4px 14px 4px; padding:10px 12px 6px; box-shadow:0 8px 14px -8px rgba(0,0,0,.35), 0 1px 2px rgba(0,0,0,.15); transform:rotate(-.6deg); max-width:560px; }
    .ac-postit textarea.ac-pense { background:transparent !important; border:0 !important; box-shadow:none !important; outline:none; resize:vertical; color:#3b3200; line-height:1.5; padding:2px !important; }
    .ac-postit textarea.ac-pense::placeholder { color:#8a7a2a; }
    .ac-postit-pied { display:flex; justify-content:space-between; align-items:center; gap:8px; font-size:12px; color:#6b5d10; } .ac-postit-pied .doux { color:#6b5d10; }
    .ac-pense { width:100%; min-height:130px; font-family:inherit !important; font-size:15px !important; } .ac-pense-vue { white-space:pre-wrap; font-size:14px; background:#fffdf4; border:1px dashed var(--or); border-radius:8px; padding:8px 10px; }
    .ac-mois { display:grid; grid-template-columns:repeat(7,minmax(0,1fr)); gap:3px; } .ac-mois .ent { font-size:11px; font-weight:700; color:var(--doux); text-align:center; text-transform:uppercase; }
    .ac-case { min-height:62px; background:#fff; border:1px solid var(--filet); border-radius:6px; padding:2px 3px; font-size:10.5px; overflow:hidden; } .ac-case.hors { background:#f6f1e7; opacity:.6; } .ac-case.auj { outline:2px solid var(--or); }
    .ac-case b { display:block; font-size:11px; } .ac-case i { display:block; font-style:normal; background:#e8e3f6; color:#3a2f6b; border-radius:4px; margin-top:1px; padding:0 3px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; } .ac-case i.f { background:#fff4d6; color:#6a4e00; }
    .ac-sem { border:1px solid var(--filet); border-radius:10px; margin-bottom:8px; background:#fff; } .ac-sem > summary { cursor:pointer; padding:8px 10px; font-weight:700; font-size:14px; color:var(--vert); }
    .ac-sem .ac-jours { padding:0 10px 10px; } .ac-p { font-size:12px; padding:2px 0; border-bottom:1px dotted var(--filet); } .ac-p.annule { text-decoration:line-through; opacity:.6; }
    .ac-bonjour { font-size:clamp(26px, 4vw, 34px) !important; margin:0 0 2px !important; } .ac-date { margin:0 0 10px; font-size:14px !important; }
    .ac-banniere { background:#fff4d6; color:#6a4e00; border-left:4px solid var(--or); border-radius:12px; padding:10px 14px; margin:0 0 14px; font-size:14px; }
    .ac-kpis { display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:12px; margin:0 0 14px; }
    .ac-kpi { font:inherit; text-align:left; background:var(--carte, #fff); border:1px solid var(--filet); border-radius:16px; padding:16px 18px; cursor:pointer; color:var(--texte); display:flex; flex-direction:column; gap:4px; }
    .ac-kpi:disabled { cursor:default; } .ac-kpi:not(:disabled):hover { border-color:var(--sarcelle); }
    .ac-kpi b { font-family:'Playfair Display', Georgia, serif !important; font-size:34px; line-height:1; color:var(--vert); } .ac-kpi b small { font-size:16px; color:var(--doux); font-family:inherit !important; } .ac-kpi span { font-size:13px; color:var(--doux); }
    .ac-raccourcis { display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:12px; margin:0 0 14px; }
    .ac-rac { font:inherit; text-align:left; background:var(--carte, #fff); border:1px solid var(--filet); border-radius:16px; padding:14px 16px; cursor:pointer; color:var(--texte); display:flex; flex-direction:column; gap:4px; min-height:44px; }
    .ac-rac:hover { border-color:var(--sarcelle); } .ac-rac b { font-size:15px; } .ac-rac span { font-size:12.5px; color:var(--doux); }
    .ac-prop { background:#faf7ef; border:1px solid var(--filet); border-radius:10px; padding:10px; margin:6px 0 10px; }
  `;
  document.head.appendChild(css);

  // ---------- Outils ----------
  const jourP = iso => new Date(iso).toLocaleDateString('sv', { timeZone: 'Europe/Paris' });
  const heureP = iso => new Date(iso).toLocaleTimeString('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' });
  const auj = () => jourP(new Date());
  const plusJ = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toLocaleDateString('sv'); };
  const lundiDe = d => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x.toLocaleDateString('sv'); };
  const jj = iso => iso ? iso.split('-').reverse().slice(0, 2).join('/') : '';
  const jjmmaa = iso => iso ? iso.split('-').reverse().join('/') : '';
  const nomJour = iso => new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long' });
  const dateLongue = iso => new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const hm = min => { min = Math.round(Number(min) || 0); const h = Math.floor(min / 60), m = min % 60; return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`; };
  const quand = c => `${jj(jourP(c.debut))} · ${heureP(c.debut)}–${heureP(c.fin)}`;
  const libCours = c => `${c.classe}${c.groupe ? ' (' + c.groupe + ')' : ''} · ${c.matiere}`;
  const compte = () => (window.__LCAuth && window.__LCAuth.compte) || null;
  const aller2 = (k) => { aller(k); };
  const recharger = k => { window.LCVS.V['pret_' + k] = false; refaire(); };
  const TYPES_EVT = { conseil: 'Conseil de classe', reunion: 'Réunion', portes_ouvertes: 'Portes ouvertes', sortie: 'Sortie', examen: 'Examen', fete: 'Fête, événement', autre: 'Autre' };
  const NATURES = { absence: 'Absence', formation: 'Formation', sortie: 'Sortie pédagogique', mission: 'Mission', autre: 'Autre' };
  const SUITES = { permanence: 'Élèves en permanence', regroupement: 'Élèves répartis dans d’autres classes', rattrapage: 'À rattraper', autre: 'Autre suite' };
  const ETATS = { a_pourvoir: ['À pourvoir', 'err'], remplace: ['Remplacé', 'ok'], non_assure: ['Non assuré', 'att'], annule: ['Annulé', 'att'] };
  const tag = (t, c) => `<span class="tag ${c || ''}">${esc(t)}</span>`;
  const erreurMsg = e => estReseau(e) ? 'Pas de connexion : cet écran a besoin du réseau.' : (e.message || String(e));

  // ---------- Droits et réglages personnels ----------
  const A = { droits: null, cpe: false, d: null, horsLigne: false, semaine: '', plan: [], fer: [], evts: [], reg: null, perso: false, aPourvoir: null };
  window.__LC.A11 = A;
  window.LCVS.persoAccueil = () => { A.perso = true; aller('accueil'); };
  async function charger_droits() {
    if (A.droits) return;
    const [a, b] = await Promise.all([sb.rpc('mes_droits_edt'), sb.rpc('mes_droits_vie_scolaire')]);
    A.droits = a.error ? { admin: false, vie_scolaire: false, personnel: true, profil_id: null } : a.data;
    A.cpe = !b.error && !!(b.data && (b.data.cpe || b.data.admin));
  }
  const CLE_REG = 'lc_reglages_accueil';
  const DEFAUT = ['chiffres', 'raccourcis', 'edt', 'cahiers', 'bulletins', 'remplacements', 'agenda', 'pense'];
  const EN_TETE = ['chiffres', 'raccourcis'];   // ajoutés après coup : placés en haut même si l'ordre a déjà été personnalisé
  async function charger_reglages() {
    if (A.reg && !A.regSecours) return;
    A.regSecours = false;
    if (compte()) {
      const r = await sb.from('reglages_utilisateur').select('accueil,pense_bete').maybeSingle();
      if (!r.error) { A.reg = { accueil: r.data ? r.data.accueil : null, pense: (r.data && r.data.pense_bete) || '' }; return; }
    }
    const l = lire(CLE_REG, { accueil: null, pense: '' });
    A.reg = { accueil: l.accueil, pense: l.pense || '', local: !compte() };
    A.regSecours = compte(); // lecture impossible (hors ligne ?) : on réessaiera au prochain affichage
  }
  async function sauver_reglages() {
    const patch = { accueil: A.reg.accueil, pense_bete: A.reg.pense || null };
    if (!compte()) { ecrire(CLE_REG, { accueil: A.reg.accueil, pense: A.reg.pense }); return true; }
    const id = A.droits && A.droits.profil_id;
    const r = await sb.from('reglages_utilisateur').upsert({ user_id: id, ...patch }, { onConflict: 'user_id' });
    if (r.error) { dire('err', erreurMsg(r.error)); return false; }
    return true;
  }
  const blocs = () => {
    const vus = new Set(), sortie = [];
    for (const b of Array.isArray(A.reg && A.reg.accueil) ? A.reg.accueil : []) if (b && DEFAUT.includes(b.id) && !vus.has(b.id)) { vus.add(b.id); sortie.push({ id: b.id, on: b.on !== false }); }
    const manquants = DEFAUT.filter(id => !vus.has(id));
    sortie.unshift(...manquants.filter(id => EN_TETE.includes(id)).map(id => ({ id, on: true })));
    for (const id of manquants) if (!EN_TETE.includes(id)) sortie.push({ id, on: true });
    return sortie;
  };

  // ---------- Export iCal (agenda du téléphone) ----------
  const icsEchap = t => String(t == null ? '' : t).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r\n|\r|\n|\u2028|\u2029/g, '\\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '');
  const icsDate = iso => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  function plier(ligne) {
    const enc = new TextEncoder(); let out = '', cur = '', n = 0;
    for (const ch of ligne) { const b = enc.encode(ch).length; if (n + b > 75) { out += cur + '\r\n'; cur = ' '; n = 1; } cur += ch; n += b; }
    return out + cur;
  }
  function genererIcs(cours) {
    const stamp = icsDate(new Date().toISOString());
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Luqmân Campus//Emploi du temps//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Emploi du temps'];
    for (const c of cours) {
      const suffixe = c.je_remplace ? ' (remplacement)' : c.remplacant ? ' (remplacé)' : '';
      L.push('BEGIN:VEVENT', 'UID:' + String(c.id).replace(/[^A-Za-z0-9-]/g, '') + '@luqman-campus', 'DTSTAMP:' + stamp, 'DTSTART:' + icsDate(c.debut), 'DTEND:' + icsDate(c.fin),
        'SUMMARY:' + icsEchap(`${c.matiere} · ${libCours(c).split(' · ')[0]}${suffixe}`));
      if (c.salle) L.push('LOCATION:' + icsEchap(c.salle));
      if (c.annule) L.push('STATUS:CANCELLED');
      L.push('END:VEVENT');
    }
    L.push('END:VCALENDAR');
    return L.map(plier).join('\r\n') + '\r\n';
  }
  function telechargerIcs(cours, nom) {
    const blob = new Blob([genererIcs(cours)], { type: 'text/calendar;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nom || 'emploi-du-temps.ics';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  // ---------- Raccourcis vers les autres écrans ----------
  function raccourci(k, d) {
    const LC = window.__LC;
    if (k === 'appel') return aller2('appel');
    if (k === 'cahier') { LC.P.ensId = d.ens; LC.P.sub = 'cahier'; return aller2('pedagogie'); }
    if (k === 'notes') { LC.N.classeId = d.classe; LC.N.ensId = d.ens; return aller2('notes'); }
    if (k === 'appr') { LC.B.classeId = d.classe; LC.B.ensId = d.ens; LC.B.sub = 'matiere'; return aller2('appreciations'); }
    return aller2(k);
  }
  const boutonsCours = c => {
    const dn = `data-ens="${esc(c.enseignement_id)}" data-classe="${esc(c.classe_id)}"`, today = jourP(c.debut) === auj() && !c.annule && !c.remplacant;
    return `<div class="ac-go">${today ? '<button class="b sec ac-mini" data-ac-go="appel">Appel</button>' : ''}
      <button class="b sec ac-mini" data-ac-go="cahier" ${dn}>Cahier</button><button class="b sec ac-mini" data-ac-go="notes" ${dn}>Notes</button><button class="b sec ac-mini" data-ac-go="appr" ${dn}>Appréciations</button></div>`;
  };
  const liensRaccourcis = () => { document.querySelectorAll('[data-ac-go]').forEach(b => b.onclick = () => raccourci(b.dataset.acGo, { ens: b.dataset.ens, classe: b.dataset.classe }));
    document.querySelectorAll('[data-ac-tab]').forEach(b => b.onclick = () => aller2(b.dataset.acTab)); };

  // ---------- Accueil ----------
  async function chargerSemaine() {
    const lundi = A.semaine, fin = plusJ(lundi, 6), jeton = A.jeton = (A.jeton || 0) + 1;
    const [p, f, e] = await Promise.all([sb.rpc('mon_planning', { p_du: lundi, p_au: fin }),
      sb.from('fermetures').select('debut,fin,motif').lte('debut', fin).gte('fin', lundi),
      sb.from('agenda_evenements').select('id,titre,type,debut,fin,journee_entiere,lieu').lt('debut', new Date(plusJ(fin, 1) + 'T00:00:00').toISOString()).gte('fin', new Date(lundi + 'T00:00:00').toISOString()).order('debut')]);
    if (jeton !== A.jeton) return;
    if (p.error) { if (estReseau(p.error)) A.plan = lire('lc_cache_semaine', { lundi: '', cours: [] }).lundi === lundi ? lire('lc_cache_semaine', { cours: [] }).cours : []; else dire('err', p.error.message); }
    else { A.plan = p.data || []; if (lundi === lundiDe(auj())) ecrire('lc_cache_semaine', { lundi, cours: A.plan }); }
    A.fer = f.error ? [] : f.data || []; A.evts = e.error ? [] : e.data || [];
  }
  async function chargerAccueil() {
    await Promise.all([charger_droits(), charger_reglages()]);
    if (!A.semaine) A.semaine = lundiDe(auj());
    const [d, ch] = await Promise.all([sb.rpc('accueil_donnees'), sb.rpc('accueil_chiffres'), chargerSemaine()]);
    A.chiffres = ch && !ch.error ? ch.data : null;
    A.horsLigne = false;
    if (d.error) { if (estReseau(d.error)) { A.horsLigne = true; A.d = lire('lc_cache_accueil', null); } else { dire('err', d.error.message); A.d = null; } }
    else { A.d = d.data; ecrire('lc_cache_accueil', d.data); }
    A.aPourvoir = null;
    if (A.droits && A.droits.vie_scolaire && !A.horsLigne) {
      const r = await sb.rpc('remplacements_a_traiter', { p_du: auj(), p_au: plusJ(auj(), 14) });
      if (!r.error) A.aPourvoir = (r.data.cours || []).filter(c => c.etat === 'a_pourvoir' && new Date(c.fin) > new Date()).length;
    }
  }
  const caseJour = iso => {
    const cours = A.plan.filter(c => jourP(c.debut) === iso), fer = A.fer.filter(f => f.debut <= iso && f.fin >= iso), ev = A.evts.filter(e => jourP(e.debut) <= iso && jourP(e.fin) >= iso);
    if (!cours.length && !fer.length && !ev.length && ['samedi', 'dimanche'].includes(nomJour(iso))) return '';
    return `<div class="ac-jour ${iso === auj() ? 'auj' : ''}"><h4>${esc(nomJour(iso))} ${jj(iso)}</h4>
      ${fer.map(f => `<div class="ac-ferme">${esc(f.motif)}</div>`).join('')}
      ${ev.map(e => `<div class="ac-evt">${e.journee_entiere ? '' : esc(heureP(e.debut)) + ' · '}${esc(e.titre)}</div>`).join('')}
      ${cours.map(c => `<div class="ac-c ${c.annule ? 'annule' : c.remplacant || c.je_remplace ? 'remplace' : ''}"><b>${esc(heureP(c.debut))}–${esc(heureP(c.fin))} · ${esc(c.matiere)}</b>
        <small>${esc(c.classe)}${c.groupe ? ' · ' + esc(c.groupe) : ''}${c.salle ? ' · ' + esc(c.salle) : ''}</small>
        ${c.annule ? `<small>${esc(c.suite ? SUITES[c.suite] || 'Non assuré' : c.motif_annulation || 'Annulé')}</small>` : ''}
        ${c.remplacant ? `<small>Remplacé par ${esc(c.remplacant)}</small>` : ''}${c.je_remplace ? `<small>Remplacement de ${esc(c.titulaire)}</small>` : ''}
        ${c.annule ? '' : boutonsCours(c)}</div>`).join('')}</div>`;
  };
  const blocEdt = () => {
    const jours = [0, 1, 2, 3, 4, 5, 6].map(i => caseJour(plusJ(A.semaine, i))).join('');
    return `<div class="carte ac-bloc"><h2>Emploi du temps <small>${A.d && A.d.semaine && A.semaine === lundiDe(auj()) ? 'Semaine ' + esc(A.d.semaine) : ''}</small></h2>
      <div class="barre"><button class="b sec ac-mini" id="ac-prec">‹ Précédente</button><strong>Semaine du ${jjmmaa(A.semaine)}</strong><button class="b sec ac-mini" id="ac-suiv">Suivante ›</button>
        ${A.semaine !== lundiDe(auj()) ? '<button class="b sec ac-mini" id="ac-cette">Cette semaine</button>' : ''}</div>
      ${A.plan.length ? '' : '<p class="doux">Aucun cours cette semaine.</p>'}${A.plan.length || A.fer.length || A.evts.length ? `<div class="ac-jours">${jours}</div>` : ''}</div>`;
  };
  const blocCahiers = () => {
    const c = A.d.cahiers || { total: 0, liste: [] };
    return `<div class="carte ac-bloc"><h2>Cahiers de textes à remplir <small>${c.total ? c.total + ' cours des 45 derniers jours' : ''}</small></h2>
      ${c.total ? `<ul class="ac-liste">${c.liste.map(x => `<li><span class="ac-quand">${esc(quand(x))}</span><span class="ac-sp">${esc(libCours(x))}</span>
        <button class="b sec ac-mini" data-ac-go="cahier" data-ens="${esc(x.enseignement_id || '')}" data-classe="${esc(x.classe_id || '')}">Remplir</button></li>`).join('')}</ul>
        ${c.total > c.liste.length ? `<p class="doux">… et ${c.total - c.liste.length} autres.</p>` : ''}` : '<p class="doux">✓ Tous vos cours terminés ont leur cahier de textes.</p>'}</div>`;
  };
  const STATUT_BUL = { ouvert: ['Ouvert', ''], valide: ['Validé', 'ok'], publie: ['Publié', 'ok'] };
  const blocBulletins = () => {
    const l = A.d.bulletins || [], p = A.d.periode;
    return `<div class="carte ac-bloc"><h2>Bulletins <small>${p ? esc(p.libelle) + ' · fin le ' + jjmmaa(p.fin) : ''}</small></h2>
      ${l.length ? `<div class="tablewrap"><table><thead><tr><th>Classe · matière</th><th>Appréciations</th><th>Devoirs</th><th>Bulletin</th><th>Conseil de classe</th><th></th></tr></thead><tbody>
        ${l.map(b => { const manque = b.appreciations < b.attendues, st = STATUT_BUL[b.statut] || [b.statut, ''];
          return `<tr><td>${esc(libCours(b))}</td><td>${tag(`${b.appreciations} / ${b.attendues}`, manque ? 'att' : 'ok')}</td><td>${b.evaluations}</td><td>${tag(st[0], st[1])}</td>
          <td>${b.conseil ? esc(jjmmaa(jourP(b.conseil)) + ' à ' + heureP(b.conseil)) : '<span class="doux">non planifié</span>'}</td>
          <td><button class="b sec ac-mini" data-ac-go="appr" data-ens="${esc(b.enseignement_id)}" data-classe="${esc(b.classe_id)}">Appréciations</button> <button class="b sec ac-mini" data-ac-go="notes" data-ens="${esc(b.enseignement_id)}" data-classe="${esc(b.classe_id)}">Notes</button></td></tr>`; }).join('')}</tbody></table></div>`
        : '<p class="doux">Aucun enseignement à votre nom pour cette période.</p>'}</div>`;
  };
  const blocRemplacements = () => {
    const l = A.d.remplacements || [], vs = A.droits && A.droits.vie_scolaire;
    const txt = c => c.etat === 'assure' ? tag('Je remplace ' + (c.autre || ''), 'ok') : c.etat === 'remplace' ? tag('Remplacé par ' + (c.autre || ''), 'att') : tag('Non assuré' + (SUITES[c.autre] ? ' · ' + SUITES[c.autre] : ''), 'err');
    return `<div class="carte ac-bloc"><h2>Remplacements <small>15 prochains jours</small>${vs ? '<button class="b sec ac-mini" data-ac-go="remplacements">Gérer les remplacements</button>' : ''}</h2>
      ${vs && A.aPourvoir ? `<div class="msg err">${A.aPourvoir} cours à pourvoir dans les 15 jours.</div>` : ''}
      ${l.length ? `<ul class="ac-liste">${l.map(c => `<li><span class="ac-quand">${esc(quand(c))}</span><span class="ac-sp">${esc(c.classe)} · ${esc(c.matiere)}</span>${txt(c)}</li>`).join('')}</ul>` : '<p class="doux">Aucun remplacement ni cours non assuré dans les 15 jours.</p>'}</div>`;
  };
  const blocAgenda = () => {
    const evts = (A.d.agenda || []).map(e => ({ d: e.debut, t: e.titre, type: e.type, lieu: e.lieu, classe: e.classe, journee: e.journee_entiere })), fer = (A.d.fermetures || []).map(f => ({ d: f.debut + 'T00:00:00', t: f.motif, fer: true, fin: f.fin }));
    const l = evts.concat(fer).sort((a, b) => String(a.d).localeCompare(String(b.d))).slice(0, 10);
    return `<div class="carte ac-bloc"><h2>Agenda <small>à venir</small><button class="b sec ac-mini" data-ac-go="agenda">Agenda complet</button></h2>
      ${l.length ? `<ul class="ac-liste">${l.map(e => e.fer ? `<li><span class="ac-quand">${jjmmaa(e.d.slice(0, 10))}${e.fin !== e.d.slice(0, 10) ? ' → ' + jjmmaa(e.fin) : ''}</span><span class="ac-sp">${esc(e.t)}</span>${tag('Fermé', 'att')}</li>`
        : `<li><span class="ac-quand">${jjmmaa(jourP(e.d))}${e.journee ? '' : ' · ' + esc(heureP(e.d))}</span><span class="ac-sp">${esc(e.t)}${e.classe ? ' · ' + esc(e.classe) : ''}${e.lieu ? ' · ' + esc(e.lieu) : ''}</span>${tag(TYPES_EVT[e.type] || e.type)}</li>`).join('')}</ul>`
        : '<p class="doux">Rien de prévu pour le moment.</p>'}</div>`;
  };
  const blocPense = () => `<div class="carte ac-bloc ac-postit-carte"><h2>Pense-bête <small>privé : vous seul le voyez</small></h2>
      <div class="ac-postit"><textarea class="ac-pense" id="ac-pense" maxlength="3000" aria-label="Pense-bête : écrivez directement sur le post-it" placeholder="Écrivez ici : une idée, un rappel, une liste…">${esc(A.reg.pense)}</textarea>
      <div class="ac-postit-pied"><span id="ac-pense-etat" class="doux" role="status">${A.reg.local ? 'Gardé sur cet appareil (mode test).' : 'Enregistré automatiquement.'}</span><button class="lien" id="ac-pense-ok">Enregistrer</button></div></div></div>`;
  // Visuel final (comme la démo) : chiffres du jour et raccourcis
  const blocChiffres = () => {
    const c = A.chiffres; if (!c) return `<div class="carte ac-bloc"><h2>Aujourd’hui</h2><p class="doux">${A.horsLigne ? 'Hors ligne : chiffres indisponibles.' : 'Chiffres du jour indisponibles pour le moment.'}</p></div>`;
    const ap = c.appels_manquants || [], a1 = ap[0];
    const kpi = (n, l, k) => `<button type="button" class="ac-kpi" ${k && onglet(k) ? `data-ac-tab="${k}"` : 'disabled'}><b>${n}</b><span>${l}</span></button>`;
    return `${ap.length ? `<div class="ac-banniere" role="status">⏰ <strong>Appel ${ap.length > 1 ? 'manquants' : 'manquant'} :</strong> ${esc(a1.classe)}, ${esc(a1.matiere)} ${esc(heureP(a1.debut))}–${esc(heureP(a1.fin))}${ap.length > 1 ? ` et ${ap.length - 1} autre${ap.length > 2 ? 's' : ''}` : ''} — non validé${ap.length > 1 ? 's' : ''}. ${onglet('appel') ? '<button class="lien" data-ac-tab="appel">Faire l’appel</button>' : ''}</div>` : ''}
      <div class="ac-kpis">${kpi(c.absents, 'absent' + (c.absents > 1 ? 's' : '') + ' aujourd’hui', 'suivi')}${kpi(c.retards, 'retard' + (c.retards > 1 ? 's' : '') + ' aujourd’hui', 'suivi')}
        ${kpi(`${c.coffre}<small>/${c.eleves}</small>`, 'téléphones au coffre', 'tel')}${kpi(ap.length, ap.length > 1 ? 'appels à faire' : 'appel à faire', 'appel')}</div>`;
  };
  const RACCOURCIS = [['appel', 'Faire l’appel', 'Tous présents par défaut, retards, observations.'], ['suivi', 'Vie scolaire du jour', 'Absences, retards, justificatifs, fil de la journée.'],
    ['appreciations', 'Saisir les appréciations', 'Propositions en 3 tons, correcteur, banque de phrases.'], ['notes', 'Notes', 'Évaluations, moyennes, codes Abs, Disp, NR.'],
    ['pedagogie', 'Mon espace pédagogique', 'Progression, fiches, cahier de textes, devoirs.'], ['conseil', 'Préparer le conseil', 'Avis proposés, projection.'],
    ['edt', 'Emploi du temps', 'Grille, semaine, contraintes.'], ['preferences', 'Préférences', 'Apparence, mode sombre, notifications.']];
  const onglet = k => (window.ONGLETS || (typeof ONGLETS !== 'undefined' ? ONGLETS : [])).some(o => o[0] === k);
  const blocRaccourcis = () => {
    const l = RACCOURCIS.filter(([k]) => onglet(k)); if (!l.length) return '';
    return `<div class="ac-raccourcis">${l.map(([k, t, d]) => `<button type="button" class="ac-rac" data-ac-tab="${k}"><b>${t}</b><span>${d}</span></button>`).join('')}</div>`;
  };
  const BLOCS = { chiffres: ['Chiffres du jour', blocChiffres], raccourcis: ['Raccourcis', blocRaccourcis], edt: ['Emploi du temps de la semaine', blocEdt], cahiers: ['Cahiers de textes à remplir', blocCahiers], bulletins: ['Bulletins', blocBulletins], remplacements: ['Remplacements', blocRemplacements], agenda: ['Agenda', blocAgenda], pense: ['Pense-bête', blocPense] };

  const panneauPerso = () => {
    const l = blocs();
    return `<div class="ac-perso"><h3>Personnaliser l’accueil</h3><p class="doux">Cochez les blocs à afficher et faites glisser la poignée ⋮⋮ pour changer leur ordre (au clavier : poignée, puis flèches ↑ et ↓). ${A.reg && A.reg.local ? 'Sans connexion, ce réglage reste sur cet appareil.' : 'Ce réglage suit votre compte : même accueil sur téléphone et sur ordinateur.'}</p>
      <ul class="ac-liste">${l.map((b, i) => `<li><label><input type="checkbox" data-ac-on="${b.id}" ${b.on ? 'checked' : ''}> ${esc(BLOCS[b.id][0])}</label>
        <button type="button" class="ac-poignee" data-ac-poignee="${b.id}" title="Glisser pour déplacer" aria-label="Déplacer « ${esc(BLOCS[b.id][0])} » (position ${i + 1} sur ${l.length}) : glisser, ou flèches haut et bas">⋮⋮</button></li>`).join('')}</ul>
      <div class="barre"><button class="b sec ac-mini" id="ac-raz">Rétablir l’ordre et les blocs par défaut</button></div>
      <h3 style="margin-top:12px">Agenda de mon téléphone</h3><p class="doux">Télécharge votre emploi du temps au format iCal (fichier .ics) : ouvrez-le avec l’agenda de votre téléphone. Il contient les matières, classes et salles, pas de noms d’élèves.</p>
      <div class="barre"><select id="ac-ics-duree"><option value="semaine">La semaine affichée</option><option value="mois">Les 4 prochaines semaines</option><option value="annee">Jusqu’à la fin de l’année</option></select><button class="b sec" id="ac-ics">Télécharger (.ics)</button></div></div>`;
  };

  function vueAccueil() {
    if (!A.d) return `${msg()}<div class="carte"><h2>Accueil</h2><p class="doux">${A.horsLigne ? 'Hors ligne : l’accueil a besoin du réseau. L’appel reste utilisable hors ligne (onglet Appel).' : 'Chargement…'}</p></div>`;
    const c = compte();
    return `${msg()}${A.horsLigne ? '<div class="msg info">Hors ligne : voici la dernière version enregistrée sur cet appareil.</div>' : ''}
      <div class="ac-tete"><div><h2 class="ac-bonjour">${c ? 'Bonjour, ' + esc(c.prenom) : 'Bonjour'}</h2><p class="doux ac-date">${esc(dateLongue(auj()).replace(/^./, x => x.toUpperCase()))}${A.d && A.d.periode ? ' · ' + esc(A.d.periode.libelle) : ''}</p></div>
      <button class="b sec ac-mini" id="ac-perso">${A.perso ? 'Fermer' : '⚙ Personnaliser'}</button></div>
      ${A.perso ? panneauPerso() : ''}
      ${blocs().filter(b => b.on).map(b => BLOCS[b.id][1]()).join('') || '<div class="carte"><p class="doux">Aucun bloc affiché : ouvrez « Personnaliser » pour en choisir.</p></div>'}`;
  }
  async function exporterIcs(duree) {
    const du = duree === 'semaine' ? A.semaine : lundiDe(auj());
    let au = duree === 'semaine' ? plusJ(A.semaine, 6) : duree === 'mois' ? plusJ(du, 27) : plusJ(du, 399);
    if (duree === 'annee') { const a = await sb.from('annees_scolaires').select('fin').eq('active', true).maybeSingle(); if (a.data && a.data.fin && a.data.fin < au) au = a.data.fin; }
    const r = await rpc('mon_planning', { p_du: du, p_au: au });
    if (r.error) return refaire();
    if (!r.data.length) { dire('info', 'Aucun cours sur cette période.'); return refaire(); }
    telechargerIcs(r.data); dire('ok', `Fichier téléchargé : ${r.data.length} cours.`); refaire();
  }
  function liensAccueil() {
    liensRaccourcis();
    const garderPense = () => { const t = $('#ac-pense'); if (t && A.reg) A.reg.pense = t.value.slice(0, 3000); };
    const sem = async d => { garderPense(); A.semaine = d; S.message = null; await chargerSemaine(); refaire(); };
    const p = $('#ac-prec'); if (p) p.onclick = () => sem(plusJ(A.semaine, -7));
    const s = $('#ac-suiv'); if (s) s.onclick = () => sem(plusJ(A.semaine, 7));
    const c = $('#ac-cette'); if (c) c.onclick = () => sem(lundiDe(auj()));
    const pb = $('#ac-perso'); if (pb) pb.onclick = () => { garderPense(); A.perso = !A.perso; refaire(); };
    const maj = async nouv => { garderPense(); A.reg.accueil = nouv; await sauver_reglages(); refaire(); };
    document.querySelectorAll('[data-ac-on]').forEach(x => x.onchange = () => maj(blocs().map(b => b.id === x.dataset.acOn ? { id: b.id, on: x.checked } : b)));
    // Ordre des blocs : on glisse la poignée (souris, doigt, stylet) ; au clavier, flèches haut/bas sur la poignée
    const garderFocus = async (id, p) => { await p; const h = document.querySelector(`[data-ac-poignee="${id}"]`); if (h) h.focus(); };
    const deplacer = (id, sens) => { const l = blocs(), i = l.findIndex(b => b.id === id), j = i + sens; if (i < 0 || j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; garderFocus(id, maj(l)); };
    document.querySelectorAll('[data-ac-poignee]').forEach(h => {
      h.addEventListener('keydown', e => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); deplacer(h.dataset.acPoignee, e.key === 'ArrowUp' ? -1 : 1); } });
      h.addEventListener('pointerdown', e => {
        if (e.button) return; e.preventDefault();
        const li = h.closest('li'), ul = li.parentNode, ids0 = [...ul.querySelectorAll('[data-ac-poignee]')].map(x => x.dataset.acPoignee).join();
        li.classList.add('ac-glisse'); try { h.setPointerCapture(e.pointerId); } catch (_) {}
        const bouger = ev => {
          const y = ev.clientY; let avant = null;
          for (const r of ul.children) { if (r === li) continue; const b = r.getBoundingClientRect(); if (y < b.top + b.height / 2) { avant = r; break; } }
          if (li.nextElementSibling !== avant) ul.insertBefore(li, avant);
        };
        const fin = ev => {
          h.removeEventListener('pointermove', bouger); h.removeEventListener('pointerup', fin); h.removeEventListener('pointercancel', fin);
          try { h.releasePointerCapture(e.pointerId); } catch (_) {}
          li.classList.remove('ac-glisse');
          const ids = [...ul.querySelectorAll('[data-ac-poignee]')].map(x => x.dataset.acPoignee);
          if (ev.type === 'pointercancel' || ids.join() === ids0) { if (ids.join() !== ids0) refaire(); return; }
          const parId = Object.fromEntries(blocs().map(b => [b.id, b])); garderFocus(h.dataset.acPoignee, maj(ids.map(id => parId[id])));
        };
        h.addEventListener('pointermove', bouger); h.addEventListener('pointerup', fin); h.addEventListener('pointercancel', fin);
      });
    });
    const ps = $('#ac-pense'); if (ps) { let tm = null; const etat = t => { const e = $('#ac-pense-etat'); if (e) e.textContent = t; };
      const sauver = async () => { clearTimeout(tm); if (!A.reg) return; A.reg.pense = ps.value.slice(0, 3000); etat('Enregistrement…'); const r = await sauver_reglages(); etat(r ? (A.reg.local ? 'Gardé sur cet appareil (mode test).' : 'Enregistré ✓') : 'Échec de l’enregistrement.'); };
      ps.addEventListener('input', () => { etat('…'); clearTimeout(tm); tm = setTimeout(sauver, 900); }); ps.addEventListener('blur', () => { if (tm) sauver(); }); }
    const ok = $('#ac-pense-ok'); if (ok) ok.onclick = async () => { A.reg.pense = $('#ac-pense').value.slice(0, 3000); const r = await sauver_reglages(); if (r) dire('ok', 'Pense-bête enregistré.'); refaire(); };
    const raz = $('#ac-raz'); if (raz) raz.onclick = () => maj(DEFAUT.map(id => ({ id, on: true })));
    const ics = $('#ac-ics'); if (ics) ics.onclick = () => exporterIcs($('#ac-ics-duree').value);
  }

  // ---------- Agenda ----------
  const G = { mois: '', evts: [], fer: [], edit: null, err: '', confirmer: '', br: null };
  const moisDe = d => d.slice(0, 7);
  const moisPlus = (m, n) => { const x = new Date(m + '-15T12:00:00'); x.setMonth(x.getMonth() + n); return x.toLocaleDateString('sv').slice(0, 7); };
  async function chargerAgenda() {
    await charger_droits();
    if (!G.mois) G.mois = moisDe(auj());
    const premier = G.mois + '-01', dernier = plusJ(moisPlus(G.mois, 1) + '-01', -1);
    const [e, f] = await Promise.all([sb.from('agenda_evenements').select('id,titre,type,debut,fin,journee_entiere,lieu,description,classe_id').lt('debut', new Date(plusJ(dernier, 2) + 'T00:00:00').toISOString()).gte('fin', new Date(plusJ(premier, -1) + 'T00:00:00').toISOString()).order('debut'),
      sb.from('fermetures').select('id,debut,fin,motif').lte('debut', dernier).gte('fin', premier).order('debut')]);
    G.evts = e.error ? [] : e.data || []; G.fer = f.error ? [] : f.data || [];
    if (e.error) dire('err', erreurMsg(e.error));
  }
  const formEvt = () => {
    const x = G.edit && G.edit !== 'nouveau' ? G.evts.find(e => e.id === G.edit) : null, d1 = x ? jourP(x.debut) : auj(), d2 = x ? jourP(x.fin) : d1, b = G.br || {};
    return `<div class="carte"><h3>${x ? 'Modifier l’événement' : 'Nouvel événement'}</h3>${G.err ? `<div class="msg err">${esc(G.err)}</div>` : ''}
      <div class="barre"><input id="ag-titre" placeholder="Titre" maxlength="120" value="${esc(b.titre ?? (x ? x.titre : ''))}" style="flex:1 1 220px"><select id="ag-type">${Object.entries(TYPES_EVT).map(([k, l]) => `<option value="${k}" ${(b.type ?? (x && x.type)) === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>
        <select id="ag-classe"><option value="">Toutes les classes</option>${S.classes.map(c => `<option value="${esc(c.id)}" ${(b.classe ?? (x && x.classe_id)) === c.id ? 'selected' : ''}>${esc(c.nom)}</option>`).join('')}</select></div>
      <div class="barre"><label class="doux">Du <input type="date" id="ag-d1" value="${b.d1 ?? d1}"></label><input type="time" id="ag-h1" value="${b.h1 ?? (x ? heureP(x.debut) : '08:00')}">
        <label class="doux">au <input type="date" id="ag-d2" value="${b.d2 ?? d2}"></label><input type="time" id="ag-h2" value="${b.h2 ?? (x ? heureP(x.fin) : '09:00')}">
        <label class="doux"><input type="checkbox" id="ag-jour" ${(b.entiere ?? (x && x.journee_entiere)) ? 'checked' : ''}> Journée entière</label></div>
      <div class="barre"><input id="ag-lieu" placeholder="Lieu (facultatif)" maxlength="120" value="${esc(b.lieu ?? (x ? x.lieu || '' : ''))}"><input id="ag-desc" placeholder="Précisions (facultatif)" maxlength="1000" value="${esc(b.desc ?? (x ? x.description || '' : ''))}" style="flex:1 1 220px"></div>
      <div class="barre"><button class="b" id="ag-ok">${x ? 'Enregistrer' : 'Ajouter'}</button><button class="b sec" id="ag-annul">Annuler</button></div></div>`;
  };
  function vueAgenda() {
    const premier = G.mois + '-01', decal = (new Date(premier + 'T12:00:00').getDay() + 6) % 7, debutGrille = plusJ(premier, -decal), nbJ = Math.ceil((decal + new Date(Number(G.mois.slice(0, 4)), Number(G.mois.slice(5)), 0).getDate()) / 7) * 7;
    const nomMois = new Date(premier + 'T12:00:00').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
    const cases = Array.from({ length: nbJ }, (_, i) => plusJ(debutGrille, i)).map(iso => {
      const ev = G.evts.filter(e => jourP(e.debut) <= iso && jourP(e.fin) >= iso), fe = G.fer.filter(f => f.debut <= iso && f.fin >= iso);
      return `<div class="ac-case ${moisDe(iso) !== G.mois ? 'hors' : ''} ${iso === auj() ? 'auj' : ''}"><b>${Number(iso.slice(8))}</b>${fe.map(f => `<i class="f">${esc(f.motif)}</i>`).join('')}${ev.map(e => `<i title="${esc(e.titre)}">${esc(e.titre)}</i>`).join('')}</div>`;
    }).join('');
    const liste = G.evts.filter(e => moisDe(jourP(e.debut)) === G.mois || moisDe(jourP(e.fin)) === G.mois);
    return `${msg()}<div class="carte"><h2>Agenda de l’établissement</h2>
      <div class="barre"><button class="b sec ac-mini" id="ag-prec">‹</button><strong style="text-transform:capitalize;min-width:140px;text-align:center">${esc(nomMois)}</strong><button class="b sec ac-mini" id="ag-suiv">›</button>
        <button class="b sec ac-mini" id="ag-auj">Ce mois-ci</button>${A.cpe ? '<button class="b" id="ag-nouveau" style="margin-left:auto">＋ Événement</button>' : ''}</div>
      <div class="ac-mois">${['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'].map(j => `<div class="ent">${j}</div>`).join('')}${cases}</div>
      <p class="doux" style="margin-top:8px">Les jours fermés (vacances, fériés) se règlent dans l’onglet <a href="#" id="ag-cal">Calendrier</a>.${A.cpe ? '' : ' Les événements sont ajoutés par la CPE ou la direction.'}</p></div>
      ${G.edit && A.cpe ? formEvt() : ''}
      <div class="carte"><h3>Ce mois-ci (${liste.length + G.fer.length})</h3>${liste.length || G.fer.length ? `<ul class="ac-liste">
        ${G.fer.map(f => `<li><span class="ac-quand">${jjmmaa(f.debut)}${f.fin !== f.debut ? ' → ' + jjmmaa(f.fin) : ''}</span><span class="ac-sp">${esc(f.motif)}</span>${tag('Fermé', 'att')}</li>`).join('')}
        ${liste.map(e => `<li><span class="ac-quand">${jjmmaa(jourP(e.debut))}${jourP(e.fin) !== jourP(e.debut) ? ' → ' + jjmmaa(jourP(e.fin)) : ''}${e.journee_entiere ? '' : '<br>' + esc(heureP(e.debut)) + '–' + esc(heureP(e.fin))}</span>
          <span class="ac-sp"><b>${esc(e.titre)}</b>${e.classe_id ? ' · ' + esc((S.classes.find(c => c.id === e.classe_id) || {}).nom || '') : ''}${e.lieu ? ' · ' + esc(e.lieu) : ''}${e.description ? `<br><span class="doux">${esc(e.description)}</span>` : ''}</span>
          ${tag(TYPES_EVT[e.type] || e.type)}${A.cpe ? `<button class="b sec ac-mini" data-ag-edit="${esc(e.id)}">Modifier</button><button class="b danger" data-ag-suppr="${esc(e.id)}">${G.confirmer === e.id ? 'Confirmer ?' : 'Supprimer'}</button>` : ''}</li>`).join('')}</ul>` : '<p class="doux">Rien ce mois-ci.</p>'}</div>`;
  }
  function liensAgenda() {
    const chg = async m => { G.mois = m; G.edit = null; G.br = null; G.confirmer = ''; await chargerAgenda(); refaire(); };
    $('#ag-prec').onclick = () => chg(moisPlus(G.mois, -1)); $('#ag-suiv').onclick = () => chg(moisPlus(G.mois, 1)); $('#ag-auj').onclick = () => chg(moisDe(auj()));
    $('#ag-cal').onclick = e => { e.preventDefault(); aller2('calendrier'); };
    const nv = $('#ag-nouveau'); if (nv) nv.onclick = () => { G.edit = 'nouveau'; G.br = null; G.err = ''; refaire(); };
    document.querySelectorAll('[data-ag-edit]').forEach(b => b.onclick = () => { G.edit = b.dataset.agEdit; G.br = null; G.err = ''; refaire(); });
    document.querySelectorAll('[data-ag-suppr]').forEach(b => b.onclick = async () => {
      if (G.confirmer !== b.dataset.agSuppr) { G.confirmer = b.dataset.agSuppr; return refaire(); }
      G.confirmer = '';
      const r = await sb.from('agenda_evenements').delete().eq('id', b.dataset.agSuppr); dire(r.error ? 'err' : 'ok', r.error ? erreurMsg(r.error) : 'Événement supprimé.'); await chargerAgenda(); refaire(); });
    const an = $('#ag-annul'); if (an) an.onclick = () => { G.edit = null; G.br = null; G.err = ''; refaire(); };
    const ok = $('#ag-ok'); if (ok) ok.onclick = async () => {
      const entiere = $('#ag-jour').checked, d1 = $('#ag-d1').value, d2 = $('#ag-d2').value || d1, h1 = entiere ? '00:00' : $('#ag-h1').value, h2 = entiere ? '23:59' : $('#ag-h2').value, titre = $('#ag-titre').value.trim();
      G.br = { titre: $('#ag-titre').value, type: $('#ag-type').value, classe: $('#ag-classe').value, d1: $('#ag-d1').value, d2: $('#ag-d2').value, h1: $('#ag-h1').value, h2: $('#ag-h2').value, entiere, lieu: $('#ag-lieu').value, desc: $('#ag-desc').value };
      if (!titre) { G.err = 'Indiquez un titre.'; return refaire(); }
      if (!d1 || !h1 || !h2) { G.err = 'Indiquez les dates et les heures.'; return refaire(); }
      const debut = new Date(`${d1}T${h1}:00`), fin = new Date(`${d2}T${h2}:00`);
      if (isNaN(debut) || isNaN(fin) || fin < debut) { G.err = 'La fin doit être après le début.'; return refaire(); }
      const ligne = { titre, type: $('#ag-type').value, debut: debut.toISOString(), fin: fin.toISOString(), journee_entiere: entiere, lieu: $('#ag-lieu').value.trim() || null, description: $('#ag-desc').value.trim() || null, classe_id: $('#ag-classe').value || null };
      const r = G.edit === 'nouveau' ? await sb.from('agenda_evenements').insert(ligne) : await sb.from('agenda_evenements').update(ligne).eq('id', G.edit);
      if (r.error) { G.err = erreurMsg(r.error); return refaire(); }
      G.edit = null; G.br = null; G.err = ''; dire('ok', 'Événement enregistré.'); await chargerAgenda(); refaire();
    };
  }

  // ---------- Planning sur plusieurs semaines ----------
  const L = { du: '', au: '', cours: [], fer: [], classe: '' };
  async function chargerPlanning() {
    if (!L.du) {
      L.du = lundiDe(auj()); L.au = plusJ(L.du, 399);
      const a = await sb.from('annees_scolaires').select('fin').eq('active', true).maybeSingle(); if (a.data && a.data.fin && a.data.fin < L.au) L.au = a.data.fin;
    }
    const [p, f] = await Promise.all([sb.rpc('mon_planning', { p_du: L.du, p_au: L.au }), sb.from('fermetures').select('debut,fin,motif').lte('debut', L.au).gte('fin', L.du)]);
    if (p.error) { dire('err', erreurMsg(p.error)); L.cours = []; } else L.cours = p.data || [];
    L.fer = f.error ? [] : f.data || [];
  }
  function vuePlanning() {
    const cours = L.cours.filter(c => !L.classe || c.classe_id === L.classe), classes = [...new Map(L.cours.map(c => [c.classe_id, c.classe])).entries()].sort((a, b) => a[1].localeCompare(b[1], 'fr'));
    const semaines = []; for (let d = lundiDe(L.du); d <= L.au; d = plusJ(d, 7)) semaines.push(d);
    const ouvert = new Set(semaines.filter(s => cours.some(c => lundiDe(jourP(c.debut)) === s)).slice(0, 4));
    const bloc = s => {
      const cs = cours.filter(c => lundiDe(jourP(c.debut)) === s), fe = L.fer.filter(f => f.debut <= plusJ(s, 4) && f.fin >= s);
      if (!cs.length) return `<div class="doux" style="padding:4px 2px">Semaine du ${jjmmaa(s)} · ${fe.length ? esc(fe[0].motif) : 'aucun cours'}</div>`;
      const nb = cs.filter(c => !c.annule).length;
      return `<details class="ac-sem" ${ouvert.has(s) ? 'open' : ''}><summary>Semaine du ${jjmmaa(s)} <span class="doux" style="font-weight:400">· ${nb} cours</span></summary>
        <div class="ac-jours">${[0, 1, 2, 3, 4, 5, 6].map(i => { const iso = plusJ(s, i), cj = cs.filter(c => jourP(c.debut) === iso); if (!cj.length) return '';
          return `<div class="ac-jour"><h4>${esc(nomJour(iso))} ${jj(iso)}</h4>${cj.map(c => `<div class="ac-p ${c.annule ? 'annule' : ''}">${esc(heureP(c.debut))} · ${esc(c.classe)} · ${esc(c.matiere)}${c.je_remplace ? ' (remplacement)' : ''}${c.remplacant ? ' (remplacé)' : ''}</div>`).join('')}</div>`; }).join('')}</div></details>`;
    };
    return `${msg()}<div class="carte"><h2>Planning</h2>
      <div class="barre"><label class="doux">Du <input type="date" id="pl-du" value="${L.du}"></label><label class="doux">au <input type="date" id="pl-au" value="${L.au}"></label>
        <select id="pl-classe"><option value="">Toutes mes classes</option>${classes.map(([id, nom]) => `<option value="${esc(id)}" ${L.classe === id ? 'selected' : ''}>${esc(nom)}</option>`).join('')}</select>
        <button class="b sec" id="pl-ok">Afficher</button><button class="b sec" id="pl-ics" ${cours.length ? '' : 'disabled'}>Télécharger (.ics)</button></div>
      <p class="doux">${cours.length} cours sur ${semaines.length} semaines (400 jours au plus). Pour la semaine en cours avec les raccourcis, voir l’Accueil.</p>
      ${semaines.map(bloc).join('')}</div>`;
  }
  function liensPlanning() {
    $('#pl-ok').onclick = async () => { const du = $('#pl-du').value, au = $('#pl-au').value;
      if (!du || !au || au < du) { dire('err', 'Période invalide.'); return refaire(); }
      if (au > plusJ(du, 399)) { dire('err', 'Période trop longue : 400 jours au plus.'); return refaire(); }
      L.du = du; L.au = au; S.message = null; await chargerPlanning(); refaire(); };
    $('#pl-classe').onchange = e => { L.classe = e.target.value; refaire(); };
    $('#pl-ics').onclick = () => telechargerIcs(L.cours.filter(c => !L.classe || c.classe_id === L.classe));
  }

  // ---------- Remplacements et cours non assurés (vie scolaire) ----------
  const R = { du: '', au: '', data: null, abs: [], profs: [], ouvert: null, mode: '', propos: [], filtre: '', err: '', confirmer: '', br: null };
  async function chargerRemplacements() {
    await charger_droits();
    if (!R.du) { R.du = auj(); R.au = plusJ(auj(), 14); }
    const [d, a, p] = await Promise.all([sb.rpc('remplacements_a_traiter', { p_du: R.du, p_au: R.au }),
      sb.from('absences_professeurs').select('id,professeur_id,debut,fin,nature').gte('fin', new Date(R.du + 'T00:00:00').toISOString()).order('debut'), sb.rpc('liste_professeurs')]);
    if (d.error) { dire('err', erreurMsg(d.error)); R.data = null; } else R.data = d.data;
    R.abs = a.error ? [] : a.data || []; R.profs = p.error ? [] : p.data || [];
  }
  const nomProf = id => { const p = R.profs.find(x => x.id === id); return p ? `${p.prenom} ${p.nom}` : '—'; };
  function vueRemplacements() {
    if (!R.data) return `${msg()}<div class="carte"><h2>Remplacements</h2><p class="doux">Chargement…</p></div>`;
    const cours = R.data.cours.filter(c => !R.filtre || c.etat === R.filtre), bilan = R.data.bilan;
    const actions = c => {
      const ouv = R.ouvert === c.id;
      let h = '';
      if (c.etat === 'remplace') h += `<button class="b danger" data-rp-retirer="${esc(c.id)}">Retirer le remplaçant</button>`;
      else if (c.etat === 'non_assure') h += `<button class="b danger" data-rp-suite-off="${esc(c.id)}">Retirer la suite</button>`;
      else h += `<button class="b ac-mini" data-rp-propos="${esc(c.id)}">Proposer un remplaçant</button> <button class="b sec ac-mini" data-rp-nonassure="${esc(c.id)}">Cours non assuré</button>`;
      if (ouv && R.mode === 'propos') h += `<div class="ac-prop"><strong>Professeurs libres</strong> <span class="doux">(les moins sollicités d’abord)</span>${R.propos.length ? `<ul class="ac-liste">${R.propos.map(p => `<li><span class="ac-sp">${esc(p.prenom)} ${esc(p.nom)}</span><span class="doux">${p.remplacements} remplacement(s) · ${hm(p.minutes)}</span><button class="b ac-mini" data-rp-choisir="${esc(c.id)}" data-prof="${esc(p.id)}">Remplacer</button></li>`).join('')}</ul>` : '<p class="doux">Aucun professeur libre à cette heure.</p>'}</div>`;
      if (ouv && R.mode === 'nonassure') h += `<div class="ac-prop"><div class="barre"><select id="rp-suite">${Object.entries(SUITES).map(([k, l]) => `<option value="${k}">${esc(l)}</option>`).join('')}</select><input id="rp-note" maxlength="200" placeholder="Précision (facultatif)" style="flex:1 1 180px"><button class="b" data-rp-suite-ok="${esc(c.id)}">Valider</button></div><p class="doux">Le cours est alors annulé : aucun appel n’est attendu. Cette précision est visible de tout le personnel : n’y mettez aucun motif médical ni personnel.</p></div>`;
      return h;
    };
    return `${msg()}<div class="carte"><h2>Remplacements et cours non assurés</h2>
      <div class="barre"><label class="doux">Du <input type="date" id="rp-du" value="${R.du}"></label><label class="doux">au <input type="date" id="rp-au" value="${R.au}"></label><button class="b sec" id="rp-ok">Afficher</button>
        <button class="b sec ac-mini" id="rp-sem">15 jours</button><button class="b sec ac-mini" id="rp-an">Toute l’année</button>
        <select id="rp-filtre"><option value="">Tous les états</option>${Object.entries(ETATS).map(([k, [l]]) => `<option value="${k}" ${R.filtre === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>
      ${cours.length ? `<div class="tablewrap"><table><thead><tr><th>Quand</th><th>Cours</th><th>Professeur absent</th><th>État</th><th>Actions</th></tr></thead><tbody>
        ${cours.map(c => { const e = ETATS[c.etat] || [c.etat, '']; return `<tr><td>${esc(quand(c))}</td><td>${esc(libCours(c))}</td><td>${esc(c.professeur || '—')}${c.nature && c.nature !== 'absence' ? `<br><span class="doux">${esc(NATURES[c.nature] || c.nature)}</span>` : ''}</td>
          <td>${tag(e[0], e[1])}${c.remplacant ? `<br><span class="doux">${esc(c.remplacant)}</span>` : ''}${c.suite ? `<br><span class="doux">${esc(SUITES[c.suite] || '')}${c.note_suite ? ' · ' + esc(c.note_suite) : ''}</span>` : ''}</td><td>${actions(c)}</td></tr>`; }).join('')}</tbody></table></div>`
        : '<p class="doux">Aucun cours concerné sur cette période.</p>'}</div>
      <div class="carte"><h3>Déclarer l’absence d’un professeur</h3>${R.err ? `<div class="msg err">${esc(R.err)}</div>` : ''}
        <div class="barre"><select id="ab-prof"><option value="">Professeur…</option>${R.profs.map(p => `<option value="${esc(p.id)}" ${(R.br || {}).prof === p.id ? 'selected' : ''}>${esc(p.prenom)} ${esc(p.nom)}</option>`).join('')}</select>
          <select id="ab-nature">${Object.entries(NATURES).map(([k, l]) => `<option value="${k}" ${(R.br || {}).nature === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>
        <div class="barre"><label class="doux">Du <input type="date" id="ab-d1" value="${(R.br || {}).d1 || auj()}"></label><input type="time" id="ab-h1" value="${(R.br || {}).h1 || '08:00'}"><label class="doux">au <input type="date" id="ab-d2" value="${(R.br || {}).d2 || auj()}"></label><input type="time" id="ab-h2" value="${(R.br || {}).h2 || '18:00'}"><button class="b" id="ab-ok">Enregistrer</button></div>
        <p class="doux">N’indiquez pas de motif médical : la nature reste générale. Les cours de la période apparaissent ensuite dans la liste ci-dessus.</p>
        ${R.abs.length ? `<div class="tablewrap"><table><thead><tr><th>Professeur</th><th>Nature</th><th>Du</th><th>Au</th><th></th></tr></thead><tbody>${R.abs.map(a => `<tr><td>${esc(nomProf(a.professeur_id))}</td><td>${esc(NATURES[a.nature] || a.nature)}</td>
          <td>${jj(jourP(a.debut))} ${esc(heureP(a.debut))}</td><td>${jj(jourP(a.fin))} ${esc(heureP(a.fin))}</td><td><button class="b danger" data-ab-suppr="${esc(a.id)}">${R.confirmer === a.id ? 'Confirmer ?' : 'Supprimer'}</button></td></tr>`).join('')}</tbody></table></div>` : ''}</div>
      <div class="carte"><h3>Cumul par professeur <span class="doux" style="font-weight:400">· du ${jjmmaa(R.du)} au ${jjmmaa(R.au)}</span></h3>${bilan.length ? `<div class="tablewrap"><table><thead><tr><th>Professeur</th><th>Remplacements assurés</th><th>Durée</th><th>Cours manqués</th><th>Non assurés</th></tr></thead><tbody>
        ${bilan.map(b => `<tr><td>${esc(b.nom)}</td><td>${b.remplacements}</td><td>${hm(b.minutes)}</td><td>${b.cours_manques}</td><td>${b.non_assures}</td></tr>`).join('')}</tbody></table></div>` : '<p class="doux">Rien à compter sur cette période.</p>'}</div>`;
  }
  function liensRemplacements() {
    const rech = async () => { S.message = null; await chargerRemplacements(); refaire(); };
    $('#rp-ok').onclick = async () => { const du = $('#rp-du').value, au = $('#rp-au').value; if (!du || !au || au < du) { dire('err', 'Période invalide.'); return refaire(); } R.du = du; R.au = au; R.ouvert = null; await rech(); };
    $('#rp-sem').onclick = async () => { R.du = auj(); R.au = plusJ(auj(), 14); R.ouvert = null; await rech(); };
    $('#rp-an').onclick = async () => { R.du = lundiDe(auj()); R.au = plusJ(R.du, 399); const a = await sb.from('annees_scolaires').select('debut,fin').eq('active', true).maybeSingle(); if (a.data) { R.du = a.data.debut; if (a.data.fin < R.au) R.au = a.data.fin; if (R.au < R.du) R.au = plusJ(R.du, 399); if (R.au > plusJ(R.du, 399)) R.au = plusJ(R.du, 399); } R.ouvert = null; await rech(); };
    $('#rp-filtre').onchange = e => { R.filtre = e.target.value; refaire(); };
    document.querySelectorAll('[data-rp-propos]').forEach(b => b.onclick = async () => {
      R.ouvert = b.dataset.rpPropos; R.mode = 'propos'; const r = await rpc('profs_disponibles', { p_cours: R.ouvert }); R.propos = r.error ? [] : r.data || []; refaire(); });
    document.querySelectorAll('[data-rp-nonassure]').forEach(b => b.onclick = () => { R.ouvert = b.dataset.rpNonassure; R.mode = 'nonassure'; refaire(); });
    document.querySelectorAll('[data-rp-choisir]').forEach(b => b.onclick = async () => {
      const r = await rpc('remplacer_cours', { p_cours: b.dataset.rpChoisir, p_prof: b.dataset.prof }); if (!r.error) dire('ok', 'Remplaçant enregistré.'); R.ouvert = null; await rech(); });
    document.querySelectorAll('[data-rp-retirer]').forEach(b => b.onclick = async () => {
      const r = await rpc('remplacer_cours', { p_cours: b.dataset.rpRetirer, p_prof: null }); if (!r.error) dire('ok', 'Remplaçant retiré.'); await rech(); });
    document.querySelectorAll('[data-rp-suite-ok]').forEach(b => b.onclick = async () => {
      const r = await rpc('declarer_suite_cours', { p_cours: b.dataset.rpSuiteOk, p_suite: $('#rp-suite').value, p_note: $('#rp-note').value.trim() || null }); if (!r.error) dire('ok', 'Suite enregistrée : le cours est annulé.'); R.ouvert = null; await rech(); });
    document.querySelectorAll('[data-rp-suite-off]').forEach(b => b.onclick = async () => {
      const r = await rpc('declarer_suite_cours', { p_cours: b.dataset.rpSuiteOff, p_suite: null, p_note: null }); if (!r.error) dire('ok', 'Suite retirée.'); await rech(); });
    const ok = $('#ab-ok'); if (ok) ok.onclick = async () => {
      const prof = $('#ab-prof').value, d1 = $('#ab-d1').value, d2 = $('#ab-d2').value || d1, h1 = $('#ab-h1').value, h2 = $('#ab-h2').value;
      R.br = { prof, nature: $('#ab-nature').value, d1, d2, h1, h2 };
      if (!prof) { R.err = 'Choisissez un professeur.'; return refaire(); }
      const debut = new Date(`${d1}T${h1}:00`), fin = new Date(`${d2}T${h2}:00`);
      if (!d1 || !h1 || !h2 || isNaN(debut) || isNaN(fin) || fin <= debut) { R.err = 'La fin doit être après le début.'; return refaire(); }
      const r = await sb.from('absences_professeurs').insert({ professeur_id: prof, debut: debut.toISOString(), fin: fin.toISOString(), nature: $('#ab-nature').value });
      if (r.error) { R.err = erreurMsg(r.error); return refaire(); }
      R.err = ''; R.br = null; dire('ok', 'Absence enregistrée.'); await rech(); };
    document.querySelectorAll('[data-ab-suppr]').forEach(b => b.onclick = async () => {
      if (R.confirmer !== b.dataset.abSuppr) { R.confirmer = b.dataset.abSuppr; return refaire(); }
      R.confirmer = '';
      const r = await sb.from('absences_professeurs').delete().eq('id', b.dataset.abSuppr); dire(r.error ? 'err' : 'ok', r.error ? erreurMsg(r.error) : 'Absence supprimée.'); await rech(); });
  }

  // ---------- Services : volume horaire, devoirs, périodes, sous-services ----------
  const SV = { liste: null };
  async function chargerServices() {
    await charger_droits();
    const r = A.droits.admin ? await sb.rpc('services_professeurs') : await sb.rpc('services_professeurs', { p_prof: A.droits.profil_id });
    if (r.error) { dire('err', erreurMsg(r.error)); SV.liste = []; } else SV.liste = r.data || [];
  }
  function vueServices() {
    if (!SV.liste) return `${msg()}<div class="carte"><h2>Services</h2><p class="doux">Chargement…</p></div>`;
    const periodes = [...new Set(SV.liste.flatMap(p => p.enseignements.flatMap(e => Object.keys(e.evaluations || {}))))].sort();
    return `${msg()}<div class="carte"><h2>Services ${A.droits.admin ? '' : '<small class="doux" style="font-family:inherit;font-size:13px;font-weight:400">· le vôtre</small>'}</h2>
      <p class="doux">Volume horaire des enseignements de l’année, nombre de devoirs par période et sous-services (sous-matières). Les cours « prévus » ne comptent pas les cours annulés.</p></div>
      ${SV.liste.map(p => `<div class="carte"><h3>${esc(p.nom)} <span class="tag">${Number(p.heures_hebdo)} h / semaine</span></h3>
        ${p.enseignements.length ? `<div class="tablewrap"><table><thead><tr><th>Classe</th><th>Matière</th><th>Groupe</th><th>h / sem.</th><th>Sous-services</th>${periodes.map(n => `<th>Devoirs T${esc(n)}</th>`).join('')}</tr></thead><tbody>
          ${p.enseignements.map(e => `<tr><td>${esc(e.classe)}</td><td>${esc(e.matiere)}</td><td>${esc(e.groupe || '')}</td><td>${e.heures_hebdo == null ? '' : Number(e.heures_hebdo)}</td>
            <td>${e.sous_matieres.length ? e.sous_matieres.map(s => `${esc(s.libelle)} (coef. ${Number(s.coefficient)})`).join(', ') : '<span class="doux">—</span>'}</td>${periodes.map(n => `<td>${(e.evaluations || {})[n] || 0}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<p class="doux">Aucun enseignement cette année.</p>'}
        <p class="doux" style="margin-top:8px">Cours de l’année : <b>${hm(p.cours.prevus_min)}</b> prévus · <b>${hm(p.cours.faits_min)}</b> faits · ${hm(p.cours.annules_min)} annulés · ${hm(p.cours.remplaces_min)} remplacés par un collègue · <b>${hm(p.cours.assures_min)}</b> de remplacements assurés.</p></div>`).join('') || '<div class="carte"><p class="doux">Aucun service à afficher.</p></div>'}`;
  }

  // ---------- Branchement ----------
  ONGLETS.unshift(['accueil', 'Accueil']);
  insererOnglet('agenda', 'Agenda', 'edt'); insererOnglet('planning', 'Planning', 'agenda'); insererOnglet('remplacements', 'Remplacements', 'planning'); insererOnglet('services', 'Services', 'remplacements');
  Object.assign(VUES, { accueil: vueAccueil, agenda: vueAgenda, planning: vuePlanning, remplacements: vueRemplacements, services: vueServices });
  Object.assign(LIENS, { accueil: liensAccueil, agenda: liensAgenda, planning: liensPlanning, remplacements: liensRemplacements, services: () => {} });
  Object.assign(LOAD, { accueil: chargerAccueil, agenda: chargerAgenda, planning: chargerPlanning, remplacements: chargerRemplacements, services: chargerServices });
  window.LCVS.accueilOutils = { genererIcs, plier, icsEchap };
  // L’écran projeté du conseil (?projection=…) garde son propre onglet : on ne l’écrase pas.
  if (!new URLSearchParams(location.search).get('projection')) S.tab = 'accueil';
})();
