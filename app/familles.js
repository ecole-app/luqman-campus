// Luqmân Campus — espace familles (phase 2, étape 15).
// Parents : accueil, emploi du temps, cahier de textes, notes publiées, absences (justification en ligne), carnet, bulletins publiés.
// Direction : aperçu de ce que voit la famille d'un élève, réglages de l'espace. Vie scolaire : demandes de justification.
// Le serveur décide de tout (fonctions famille_* : lien avec l'enfant, autorité parentale, publication) ; l'écran ne fait qu'afficher.
(function () {
  const { LOAD, insererOnglet, aller } = window.LCVS;
  const { refaire, estReseau, heure } = window.LCVS.outils;
  const css = document.createElement('style');
  css.textContent = `
    .fa-tete { display:flex; flex-wrap:wrap; gap:10px; align-items:center; justify-content:space-between; margin-bottom:12px; }
    .fa-tete h2 { margin:0; } .fa-sous { color:var(--doux); font-size:14px; margin-top:2px; }
    .fa-enfants { display:flex; gap:8px; flex-wrap:wrap; } .fa-enfants button { font:inherit; font-size:14px; border:1px solid var(--filet); background:var(--carte); color:var(--texte); border-radius:999px; padding:7px 14px; cursor:pointer; min-height:40px; }
    .fa-enfants button.on { background:var(--sarcelle); border-color:var(--sarcelle); color:#fff; font-weight:700; }
    .fa-apercu { background:#fff8e1; border:1px solid #ecd38a; color:#5c4500; border-radius:12px; padding:10px 12px; margin-bottom:12px; font-size:14px; }
    .fa-apercu select { margin:4px 6px 0 0; }
    .fa-grille { display:grid; grid-template-columns:repeat(auto-fit, minmax(260px, 1fr)); gap:12px; }
    .fa-grille .carte { margin:0; } .fa-carte h3 { margin:0 0 8px; font-size:16px; display:flex; justify-content:space-between; gap:8px; align-items:center; }
    .fa-l { list-style:none; margin:0; padding:0; } .fa-l li { padding:8px 0; border-bottom:1px solid var(--filet); font-size:14px; } .fa-l li:last-child { border-bottom:0; }
    .fa-h { color:var(--doux); font-size:13px; font-variant-numeric:tabular-nums; } .fa-m { font-weight:700; }
    .fa-tag { display:inline-block; font-size:12px; font-weight:700; border-radius:999px; padding:2px 8px; margin-left:4px; background:#eef2f1; color:#30504c; vertical-align:middle; }
    .fa-tag.ok { background:#e3f4ea; color:#1b7a4b; } .fa-tag.err { background:#fdeceb; color:#b3261e; } .fa-tag.att { background:#fff3d6; color:#8a5a00; } .fa-tag.info { background:#e7f1fb; color:#1e4f86; }
    .fa-annule .fa-m, .fa-annule .fa-h { text-decoration:line-through; opacity:.7; }
    .fa-gros { font-size:28px; font-weight:800; line-height:1.1; } .fa-lien { font:inherit; color:var(--sarcelle); background:none; border:0; padding:0; cursor:pointer; font-weight:700; text-decoration:underline; }
    .fa-jour { margin:14px 0 4px; font-size:15px; }
    .fa-note { display:flex; gap:10px; align-items:baseline; justify-content:space-between; } .fa-valeur { font-weight:800; font-size:17px; white-space:nowrap; font-variant-numeric:tabular-nums; }
    .fa-msg { border:1px solid var(--filet); border-radius:12px; padding:12px; margin:10px 0; background:var(--carte); } .fa-msg.nonlu { border-color:var(--sarcelle); box-shadow:0 0 0 2px rgba(13,148,136,.15); }
    .fa-msg h3 { margin:0 0 4px; font-size:16px; } .fa-msg p { white-space:pre-wrap; margin:6px 0; }
    .fa-abs { display:flex; gap:10px; align-items:flex-start; } .fa-abs input[type=checkbox] { width:22px; height:22px; margin-top:2px; flex:none; }
    .fa-form { background:var(--sable); border:1px solid var(--filet); border-radius:12px; padding:12px; margin-top:10px; } .fa-form textarea { width:100%; min-height:70px; font:inherit; font-family:inherit; box-sizing:border-box; } .fa-form label { display:block; margin-top:6px; }
    .fa-form select { max-width:100%; } .fa-onglets { display:flex; gap:6px; margin-bottom:10px; flex-wrap:wrap; }
    .fa-onglets button { font:inherit; border:1px solid var(--filet); background:var(--carte); color:var(--texte); border-radius:8px; padding:7px 12px; cursor:pointer; } .fa-onglets button.on { background:var(--vert); color:#fff; border-color:var(--vert); }
    .fa-bu table { width:100%; border-collapse:collapse; font-size:14px; } .fa-bu th, .fa-bu td { border:1px solid var(--filet); padding:6px 8px; text-align:left; vertical-align:top; } .fa-bu td.c { text-align:center; white-space:nowrap; }
    .fa-bu h3 { margin:14px 0 6px; } .fa-reg label { display:flex; gap:10px; align-items:flex-start; padding:10px 0; border-bottom:1px solid var(--filet); font-size:14px; } .fa-reg input { width:22px; height:22px; flex:none; margin-top:1px; }
    .fa-reg small { display:block; color:var(--doux); }
    html.lc-sombre .fa-apercu { background:#3a3220; border-color:#6d5a2c; color:#f3e2b3; }
    @media print { body.fa-impression nav, body.fa-impression header, body.fa-impression .fa-tete, body.fa-impression .fa-apercu, body.fa-impression .fa-noprint, body.fa-impression #compte { display:none !important; }
      body.fa-impression .carte { border:0; padding:0; } }
  `;
  document.head.appendChild(css);

  const FA = { info: null, eleve: null, err: '', d: null, sem: '', vue: 'afaire', periode: null, sel: new Set(), motif: '', com: '', bulletin: null, reg: null, justifs: null, choix: new Set(), raison: '' };
  window.__LCFamilles = FA;
  const auj = () => new Date().toLocaleDateString('sv', { timeZone: 'Europe/Paris' });
  const plusJ = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toLocaleDateString('sv'); };
  const lundi = d => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x.toLocaleDateString('sv'); };
  const jourParis = iso => new Date(iso).toLocaleDateString('sv', { timeZone: 'Europe/Paris' });
  const dateLongue = d => new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const dateTitre = d => dateLongue(d).replace(/^./, x => x.toUpperCase());
  const dateCourte = d => new Date(String(d).length === 10 ? d + 'T12:00:00' : d).toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', weekday: 'short', day: 'numeric', month: 'short' });
  const nb = n => Number(n).toLocaleString('fr-FR', { maximumFractionDigits: 2 });
  const pluriel = (n, s, p) => `${n} ${n > 1 ? (p || s + 's') : s}`;
  const tag = (t, k) => `<span class="fa-tag ${k || ''}">${esc(t)}</span>`;
  const msgErr = e => estReseau(e) ? 'Pas de connexion : cet écran a besoin du réseau.' : /function|fonction/i.test(e.message || '') && /not find|introuvable|does not exist/i.test(e.message || '') ? 'Mise à jour du serveur en attente (migration 0037).' : (e.message || String(e));
  const compte = () => window.__LCAuth && window.__LCAuth.compte;
  const estParent = () => !!(compte() && (compte().roles || []).includes('parent'));
  const garderEleve = id => { FA.eleve = id; try { sessionStorage.setItem('lc_fa_eleve', id || ''); } catch { /* rien */ } };
  const enfants = () => estParent() ? (FA.info && FA.info.enfants) || [] : S.eleves.map(e => ({ id: e.id, nom: e.nom, prenom: e.prenom, classe: (S.classes.find(c => c.id === e.classe_id) || {}).nom || '', classe_id: e.classe_id }));
  const enfant = () => enfants().find(e => e.id === FA.eleve) || null;
  const reglages = () => (FA.info && FA.info.reglages) || {};

  // ---------- Chargement ----------
  async function base() {
    FA.err = '';
    const r = await sb.rpc('mes_enfants');
    if (r.error) { FA.info = null; FA.err = msgErr(r.error); return false; }
    FA.info = r.data || {};
    const l = enfants();
    let garde = FA.eleve; try { garde = garde || sessionStorage.getItem('lc_fa_eleve'); } catch { /* rien */ }
    garderEleve(l.some(e => e.id === garde) ? garde : (l[0] || {}).id || null);
    return !!FA.eleve && (!estParent() || FA.info.ouvert);
  }
  const charge = (nom, args) => async () => { FA.d = null; if (!(await base())) return; const r = await sb.rpc(nom, args()); if (r.error) FA.err = msgErr(r.error); else FA.d = r.data; };

  // ---------- En-tête commun : enfant choisi, aperçu de la direction ----------
  function tete(titre) {
    if (FA.err && !FA.info) return `<div class="carte"><h2>${esc(titre)}</h2><div class="msg err">${esc(FA.err)}</div></div>`;
    if (estParent() && !(FA.info || {}).ouvert) return `<div class="carte"><h2>${esc(titre)}</h2><p>L’espace familles n’est pas encore ouvert par l’établissement.</p><p class="doux">Vous recevrez un message de la vie scolaire à son ouverture.</p></div>`;
    if (!enfant()) return `<div class="carte"><h2>${esc(titre)}</h2><p>${estParent() ? 'Aucun enfant n’est rattaché à votre compte. Contactez la vie scolaire.' : 'Aucun élève.'}</p></div>`;
    const e = enfant();
    let haut = '';
    if (!estParent()) {
      const cls = S.classes.slice().sort((a, b) => String(a.nom).localeCompare(String(b.nom), 'fr', { numeric: true }));
      const elsCl = S.eleves.filter(x => x.classe_id === e.classe_id).sort((a, b) => (a.nom + a.prenom).localeCompare(b.nom + b.prenom, 'fr'));
      haut = `<div class="fa-apercu fa-noprint"><strong>Aperçu de la direction</strong> : vous voyez ce que voit la famille de cet élève (seulement ce qui est publié)${(FA.info || {}).ouvert ? '.' : ' — l’espace est encore <strong>fermé</strong> aux parents (Espace familles › Réglages).'}<br>
        <select id="fa-ap-cl" aria-label="Classe">${cls.map(c => `<option value="${esc(c.id)}" ${c.id === e.classe_id ? 'selected' : ''}>${esc(c.nom)}</option>`).join('')}</select><select id="fa-ap-el" aria-label="Élève">${elsCl.map(x => `<option value="${esc(x.id)}" ${x.id === e.id ? 'selected' : ''}>${esc(x.nom + ' ' + x.prenom)}</option>`).join('')}</select></div>`;
    } else if (enfants().length > 1) {
      haut = `<div class="fa-enfants fa-noprint" role="group" aria-label="Choisir l’enfant">${enfants().map(x => `<button data-fa-enfant="${esc(x.id)}" class="${x.id === e.id ? 'on' : ''}" aria-pressed="${x.id === e.id}">${esc(x.prenom)} · ${esc(x.classe || '')}</button>`).join('')}</div>`;
    }
    return `${haut}<div class="fa-tete"><div><h2>${esc(titre)}</h2><div class="fa-sous">${esc(e.prenom + ' ' + e.nom)}${e.classe ? ' · ' + esc(e.classe) : ''}</div></div></div>${FA.err ? `<div class="msg err">${esc(FA.err)}</div>` : ''}`;
  }
  const pret = () => FA.info && enfant() && (!estParent() || FA.info.ouvert) && FA.d;
  function liensTete() {
    document.querySelectorAll('[data-fa-enfant]').forEach(b => b.onclick = () => { garderEleve(b.dataset.faEnfant); recharger(); });
    const c = $('#fa-ap-cl'); if (c) c.onchange = () => { const x = S.eleves.filter(e => e.classe_id === c.value).sort((a, b) => (a.nom + a.prenom).localeCompare(b.nom + b.prenom, 'fr'))[0]; if (x) { garderEleve(x.id); recharger(); } };
    const el = $('#fa-ap-el'); if (el) el.onchange = () => { garderEleve(el.value); recharger(); };
  }
  const recharger = () => { FA.bulletin = null; FA.sel = new Set(); aller(S.tab); };

  // ---------- Accueil ----------
  const ligneCours = c => `<li class="${c.annule ? 'fa-annule' : ''}"><span class="fa-h">${heure(c.debut)}–${heure(c.fin)}</span> <span class="fa-m">${esc(c.matiere)}</span>
      ${c.annule ? tag('Annulé', 'err') : ''}${c.remplace ? tag('Remplacé', 'info') : ''}${c.devoirs ? tag('Devoirs', 'att') : ''}
      <div class="fa-h">${esc([c.professeur, c.salle].filter(Boolean).join(' · '))}</div></li>`;
  const valeurNote = n => n.statut === 'note' ? `${nb(n.valeur)}<small>/${nb(n.bareme)}</small>` : ({ absent: 'Abs.', dispense: 'Disp.', non_rendu: 'Non rendu' }[n.statut] || '—');
  function vueAccueil() {
    const h = tete('Accueil'); if (!pret()) return h;
    const d = FA.d, jour = d.jour;
    return `${h}<div class="fa-grille">
      <div class="carte fa-carte"><h3>${jour ? (jour === auj() ? 'Aujourd’hui' : esc(dateTitre(jour))) : 'Cours'}<button class="fa-lien" data-fa-go="f-edt">Semaine</button></h3>
        ${d.cours.length ? `<ul class="fa-l">${d.cours.map(ligneCours).join('')}</ul>` : '<p class="doux">Aucun cours dans les 7 prochains jours.</p>'}</div>
      <div class="carte fa-carte"><h3>Devoirs à faire<button class="fa-lien" data-fa-go="f-cahier">Cahier de textes</button></h3>
        ${d.devoirs.length ? `<ul class="fa-l">${d.devoirs.slice(0, 6).map(x => `<li><span class="fa-h">Pour ${esc(dateCourte(x.pour))}</span> · <span class="fa-m">${esc(x.matiere)}</span>${x.fait_le ? tag('Fait', 'ok') : ''}<div>${esc(x.devoirs)}</div></li>`).join('')}</ul>` : '<p class="doux">Rien à faire pour les prochains jours.</p>'}</div>
      <div class="carte fa-carte"><h3>Dernières notes<button class="fa-lien" data-fa-go="f-notes">Toutes les notes</button></h3>
        ${d.notes.length ? `<ul class="fa-l">${d.notes.map(n => `<li class="fa-note"><span><span class="fa-m">${esc(n.matiere)}</span> · ${esc(n.titre)}<div class="fa-h">${esc(dateCourte(n.date))}</div></span><span class="fa-valeur">${valeurNote(n)}</span></li>`).join('')}</ul>` : '<p class="doux">Aucune note publiée pour le moment.</p>'}</div>
      <div class="carte fa-carte"><h3>Absences et retards</h3>
        ${d.a_justifier ? `<p><span class="fa-gros">${d.a_justifier}</span> à justifier</p><button class="b" data-fa-go="f-vs">${reglages().justification ? 'Justifier en ligne' : 'Voir le détail'}</button>` : '<p>Rien à justifier.</p>'}
        ${d.demandes_en_attente ? `<p class="doux">${pluriel(d.demandes_en_attente, 'justification envoyée', 'justifications envoyées')}, en attente de la vie scolaire.</p>` : ''}
        ${d.a_justifier ? '' : '<button class="fa-lien" data-fa-go="f-vs">Voir le détail</button>'}</div>
      <div class="carte fa-carte"><h3>Carnet de correspondance</h3>
        ${d.carnet_non_lus ? `<p><span class="fa-gros">${d.carnet_non_lus}</span> ${d.carnet_non_lus > 1 ? 'messages non lus' : 'message non lu'}</p><button class="b" data-fa-go="f-carnet">Lire</button>` : '<p>Aucun nouveau message.</p><button class="fa-lien" data-fa-go="f-carnet">Ouvrir le carnet</button>'}</div>
      <div class="carte fa-carte"><h3>Bulletins</h3>
        ${d.bulletins ? `<p>${pluriel(d.bulletins, 'bulletin disponible', 'bulletins disponibles')}</p><button class="b sec" data-fa-go="f-bulletins">Voir</button>` : '<p class="doux">Aucun bulletin publié pour le moment.</p>'}</div>
    </div>`;
  }
  const liensGo = () => document.querySelectorAll('[data-fa-go]').forEach(b => b.onclick = () => aller(b.dataset.faGo));

  // ---------- Emploi du temps ----------
  function vueEdt() {
    const h = tete('Emploi du temps'); if (!pret()) return h;
    const jours = [...new Set(FA.d.map(c => jourParis(c.debut)))].sort();
    return `${h}<div class="carte"><div class="barre fa-noprint"><button class="b sec" id="fa-prec" aria-label="Semaine précédente">◀</button><strong>Semaine du ${esc(dateLongue(FA.sem))}</strong>
        <button class="b sec" id="fa-suiv" aria-label="Semaine suivante">▶</button>${FA.sem !== lundi(auj()) ? '<button class="b sec" id="fa-cette">Cette semaine</button>' : ''}</div>
      ${jours.length ? jours.map(j => `<h3 class="fa-jour">${esc(dateTitre(j))}</h3><ul class="fa-l">${FA.d.filter(c => jourParis(c.debut) === j).map(ligneCours).join('')}</ul>`).join('') : '<p class="doux">Aucun cours cette semaine.</p>'}</div>`;
  }
  function liensEdt() {
    const nav = n => { FA.sem = n; aller('f-edt'); };
    const p = $('#fa-prec'); if (p) p.onclick = () => nav(plusJ(FA.sem, -7));
    const s = $('#fa-suiv'); if (s) s.onclick = () => nav(plusJ(FA.sem, 7));
    const c = $('#fa-cette'); if (c) c.onclick = () => nav(lundi(auj()));
  }

  // ---------- Cahier de textes ----------
  function vueCahier() {
    const h = tete('Cahier de textes'); if (!pret()) return h;
    const a = auj(), afaire = FA.d.filter(x => (x.devoirs || '').trim() && x.devoirs_pour && x.devoirs_pour >= a).sort((x, y) => x.devoirs_pour.localeCompare(y.devoirs_pour) || x.matiere.localeCompare(y.matiere));
    const faits = FA.d.filter(x => jourParis(x.debut) <= a).sort((x, y) => y.debut.localeCompare(x.debut));
    const dates = [...new Set(afaire.map(x => x.devoirs_pour))];
    const corps = FA.vue === 'afaire'
      ? (dates.length ? dates.map(d => `<h3 class="fa-jour">Pour ${esc(dateLongue(d))}</h3><ul class="fa-l">${afaire.filter(x => x.devoirs_pour === d).map(x => `<li><span class="fa-m">${esc(x.matiere)}</span>${x.fait_le ? tag('Fait', 'ok') : ''}<div style="white-space:pre-wrap">${esc(x.devoirs)}</div><div class="fa-h">Donné le ${esc(dateCourte(x.debut))}${x.professeur ? ' · ' + esc(x.professeur) : ''}</div></li>`).join('')}</ul>`).join('') : '<p class="doux">Aucun devoir à venir.</p>')
      : (faits.length ? `<ul class="fa-l">${faits.map(x => `<li><span class="fa-h">${esc(dateCourte(x.debut))} · ${heure(x.debut)}</span> <span class="fa-m">${esc(x.matiere)}</span>${x.professeur ? `<span class="fa-h"> · ${esc(x.professeur)}</span>` : ''}
          ${(x.contenu || '').trim() ? `<div style="white-space:pre-wrap">${esc(x.contenu)}</div>` : ''}${(x.devoirs || '').trim() ? `<div><strong>Devoirs${x.devoirs_pour ? ' pour ' + esc(dateCourte(x.devoirs_pour)) : ''} :</strong> ${esc(x.devoirs)}</div>` : ''}</li>`).join('')}</ul>` : '<p class="doux">Rien de noté sur les trois dernières semaines.</p>');
    return `${h}<div class="carte"><div class="fa-onglets fa-noprint" role="tablist"><button role="tab" data-fa-vue="afaire" class="${FA.vue === 'afaire' ? 'on' : ''}" aria-selected="${FA.vue === 'afaire'}">À faire (${afaire.length})</button>
      <button role="tab" data-fa-vue="contenu" class="${FA.vue === 'contenu' ? 'on' : ''}" aria-selected="${FA.vue === 'contenu'}">Contenu des cours</button></div>${corps}</div>`;
  }
  const liensCahier = () => document.querySelectorAll('[data-fa-vue]').forEach(b => b.onclick = () => { FA.vue = b.dataset.faVue; refaire(); });

  // ---------- Notes ----------
  function vueNotes() {
    const h = tete('Notes'); if (!pret()) return h;
    const ps = FA.d.periodes || [], a = auj();
    if (FA.periode === null) FA.periode = (ps.find(p => p.debut <= a && a <= p.fin) || {}).id || '';
    const l = (FA.d.notes || []).filter(n => !FA.periode || n.periode_id === FA.periode);
    const mats = [...new Set(l.map(n => n.matiere))].sort((x, y) => x.localeCompare(y, 'fr'));
    return `${h}<div class="carte"><div class="barre fa-noprint"><label class="doux">Période <select id="fa-per"><option value="">Toute l’année</option>${ps.map(p => `<option value="${esc(p.id)}" ${p.id === FA.periode ? 'selected' : ''}>${esc(p.libelle)}</option>`).join('')}</select></label></div>
      <p class="doux">Notes publiées par les professeurs. Les moyennes figurent sur le bulletin.</p>
      ${mats.length ? mats.map(m => `<h3 class="fa-jour">${esc(m)}</h3><ul class="fa-l">${l.filter(n => n.matiere === m).map(n => `<li class="fa-note"><span>${esc(n.titre)}${Number(n.coefficient) !== 1 ? ` <span class="fa-h">(coef. ${nb(n.coefficient)})</span>` : ''}
          <div class="fa-h">${esc(dateCourte(n.date))}${n.moyenne_classe != null ? ' · moyenne de la classe : ' + nb(n.moyenne_classe) : ''}</div></span><span class="fa-valeur">${valeurNote(n)}</span></li>`).join('')}</ul>`).join('') : '<p class="doux">Aucune note publiée sur cette période.</p>'}</div>`;
  }
  const liensNotes = () => { const p = $('#fa-per'); if (p) p.onchange = () => { FA.periode = p.value; refaire(); }; };

  // ---------- Absences et retards ----------
  const ETAT = { justifiee: ['Justifiée', 'ok'], non_justifiee: ['Non justifiée', 'err'], a_justifier: ['À justifier', 'att'] };
  const peutCocher = x => estParent() && reglages().justification && x.etat === 'a_justifier' && !(x.demande && x.demande.statut === 'en_attente');
  function vueVs() {
    const h = tete('Absences et retards'); if (!pret()) return h;
    const d = FA.d, ev = d.evenements || [], jours = [...new Set(ev.map(x => jourParis(x.debut)))];
    const cochables = ev.filter(peutCocher);
    const ligne = x => { const [t, k] = ETAT[x.etat] || ['', ''], dm = x.demande;
      return `<li><div class="fa-abs">${peutCocher(x) ? `<input type="checkbox" data-fa-sel="${esc(x.id)}" ${FA.sel.has(x.id) ? 'checked' : ''} aria-label="Justifier : ${esc(x.matiere)} ${heure(x.debut)}">` : ''}
        <div><span class="fa-h">${heure(x.debut)}–${heure(x.fin)}</span> <span class="fa-m">${esc(x.matiere)}</span> ${tag(x.statut === 'retard' ? 'Retard' + (x.minutes_retard ? ` (${x.minutes_retard} min)` : '') : 'Absence')}${tag(t, k)}
        ${x.motif ? `<div class="fa-h">Motif : ${esc(x.motif)}</div>` : ''}
        ${dm && x.etat === 'a_justifier' ? `<div class="fa-h">${dm.statut === 'en_attente' ? `Justification envoyée le ${esc(dateCourte(dm.envoye_le))} (${esc(dm.motif)}) : en attente de la vie scolaire.` : dm.statut === 'refusee' ? `Justification refusée${dm.reponse ? ' : ' + esc(dm.reponse) : ''}.` : ''}</div>` : ''}</div></div></li>`; };
    const motifs = reglages().motifs || [];
    return `${h}<div class="carte"><p><strong>${pluriel(Number(d.demi_journees || 0), 'demi-journée')} d’absence</strong> (dont ${Number(d.non_justifiees || 0)} non justifiée${d.non_justifiees > 1 ? 's' : ''}) · <strong>${pluriel(Number(d.retards || 0), 'retard')}</strong> depuis la rentrée.</p>
      ${!reglages().justification && estParent() ? '<p class="doux">Pour justifier une absence, contactez la vie scolaire (justificatif écrit).</p>' : ''}
      ${cochables.length ? `<div class="barre fa-noprint"><button class="b sec" id="fa-tout">${FA.sel.size === cochables.length ? 'Tout décocher' : 'Cocher tout ce qui est à justifier'}</button></div>` : ''}
      ${jours.length ? jours.map(j => `<h3 class="fa-jour">${esc(dateTitre(j))}</h3><ul class="fa-l">${ev.filter(x => jourParis(x.debut) === j).map(ligne).join('')}</ul>`).join('') : '<p class="doux">Aucune absence ni retard depuis la rentrée.</p>'}
      ${FA.sel.size ? `<div class="fa-form fa-noprint"><h3 style="margin-top:0">Justifier ${pluriel(FA.sel.size, 'absence ou retard', 'absences ou retards')}</h3>
        <label class="doux" for="fa-motif">Motif</label><select id="fa-motif"><option value="">Choisir…</option>${motifs.map(m => `<option ${m === FA.motif ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select>
        <label class="doux" for="fa-com" style="display:block;margin-top:8px">Précision ${FA.motif === 'Autre motif' ? '(obligatoire)' : '(facultative)'}</label><textarea id="fa-com" maxlength="500" placeholder="Ex. : rendez-vous administratif, train annulé…">${esc(FA.com)}</textarea>
        <p class="doux">N’indiquez aucun détail médical : le motif suffit. La vie scolaire accepte ou refuse la justification.</p>
        <button class="b" id="fa-envoyer">Envoyer la justification</button></div>` : ''}</div>
      ${Array.isArray(d.punitions) ? `<div class="carte"><h2>Punitions et sanctions</h2>${d.punitions.length ? `<ul class="fa-l">${d.punitions.map(p => `<li><span class="fa-h">${esc(dateCourte(p.date))}</span> <span class="fa-m">${esc(p.type)}</span> ${tag(p.nature === 'sanction' ? 'Sanction' : 'Punition', p.nature === 'sanction' ? 'err' : '')}${tag({ a_faire: 'À faire', faite: 'Faite', demandee: 'Demandée' }[p.statut] || p.statut)}
          <div>${esc(p.motif)}</div>${p.echeance ? `<div class="fa-h">Pour le ${esc(dateCourte(p.echeance))}</div>` : ''}</li>`).join('')}</ul>` : '<p class="doux">Aucune.</p>'}</div>` : ''}`;
  }
  function liensVs() {
    document.querySelectorAll('[data-fa-sel]').forEach(c => c.onchange = () => { garderForm(); c.checked ? FA.sel.add(c.dataset.faSel) : FA.sel.delete(c.dataset.faSel); refaire(); });
    const t = $('#fa-tout'); if (t) t.onclick = () => { garderForm(); const l = (FA.d.evenements || []).filter(peutCocher).map(x => x.id); FA.sel = FA.sel.size === l.length ? new Set() : new Set(l); refaire(); };
    const m = $('#fa-motif'); if (m) m.onchange = () => { garderForm(); refaire(); };
    const e = $('#fa-envoyer'); if (e) e.onclick = async () => {
      garderForm();
      if (!FA.motif) { dire('err', 'Choisissez un motif.'); return refaire(); }
      if (FA.motif === 'Autre motif' && !FA.com.trim()) { dire('err', 'Précisez le motif.'); return refaire(); }
      e.disabled = true;
      const r = await sb.rpc('demander_justification', { p_eleve: FA.eleve, p_presences: [...FA.sel], p_motif: FA.motif, p_commentaire: FA.com.trim() || null });
      if (r.error) { dire('err', msgErr(r.error)); return refaire(); }
      dire('ok', r.data ? `Justification envoyée (${pluriel(r.data, 'absence ou retard', 'absences ou retards')}). La vie scolaire va la traiter.` : 'Déjà envoyée : en attente de la vie scolaire.');
      FA.sel = new Set(); FA.motif = ''; FA.com = ''; await LOAD['f-vs'](); refaire();
    };
  }
  const garderForm = () => { const m = $('#fa-motif'), c = $('#fa-com'); if (m) FA.motif = m.value; if (c) FA.com = c.value; };

  // ---------- Carnet ----------
  function vueCarnet() {
    const h = tete('Carnet de correspondance'); if (!pret()) return h;
    return `${h}<div class="carte">${FA.d.length ? FA.d.map(m => `<div class="fa-msg ${m.vu_le ? '' : 'nonlu'}"><div class="fa-h">${esc(dateCourte(m.date))} · ${heure(m.date)}${m.auteur ? ' · ' + esc(m.auteur) : ''} ${tag(m.categorie || 'Information')}</div>
        <h3>${esc(m.objet)}</h3><p>${esc(m.texte)}</p>
        ${m.vu_le ? `<div class="fa-h">✓ Vu le ${esc(dateCourte(m.vu_le))}${m.vu_par ? ' par ' + esc(m.vu_par) : ''}</div>` : estParent() ? `<button class="b" data-fa-vu="${esc(m.id)}" data-version="${esc(m.version || '')}">J’ai pris connaissance de ce message</button>` : '<div class="fa-h">Pas encore vu par la famille.</div>'}</div>`).join('') : '<p class="doux">Aucun message.</p>'}</div>`;
  }
  const liensCarnet = () => document.querySelectorAll('[data-fa-vu]').forEach(b => b.onclick = async () => {
    b.disabled = true; const r = await sb.rpc('famille_carnet_vu', { p_message: b.dataset.faVu, p_version: b.dataset.version || null });
    if (r.error) { dire('err', msgErr(r.error)); await LOAD['f-carnet'](); return refaire(); }
    dire('ok', 'Merci : l’établissement voit que le message a été lu.'); await LOAD['f-carnet'](); refaire();
  });

  // ---------- Bulletins ----------
  function htmlBulletin(D) {
    const el = (D.eleves || [])[0]; if (!el) return '<p class="doux">Bulletin indisponible.</p>';
    const a = el.absences || {};
    const lignes = (D.enseignements || []).map(en => { const r = (el.resultats || {})[en.id] || {};
      return `<tr><td><strong>${esc(en.matiere)}</strong>${en.professeur ? `<div class="fa-h">${esc(en.professeur)}</div>` : ''}</td><td class="c">${r.moyenne != null ? nb(r.moyenne) : '—'}</td>
        <td class="c">${en.moyenne_classe != null ? nb(en.moyenne_classe) : '—'}</td><td>${esc(r.appreciation || '')}</td></tr>`; }).join('');
    const comp = (el.competences || []).filter(c => c.niveau);
    return `<article class="fa-bu"><div class="barre" style="justify-content:space-between"><div><strong>${esc((D.etablissement || {}).nom || 'Établissement')}</strong><div class="fa-h">${esc((D.etablissement || {}).adresse || '')}</div></div>
        <div style="text-align:right"><strong>Bilan périodique · ${esc(D.periode.libelle)}</strong><div class="fa-h">Année ${esc(D.periode.annee || '')}</div></div></div>
      <p><strong>${esc(el.nom.toUpperCase() + ' ' + el.prenom)}</strong> · Classe ${esc(D.classe.nom)}${D.classe.prof_principal ? ' · Professeur principal : ' + esc(D.classe.prof_principal) : ''}</p>
      <div class="tablewrap"><table><thead><tr><th>Enseignement</th><th>Moyenne</th><th>Classe</th><th>Appréciation</th></tr></thead><tbody>${lignes}</tbody>
        <tfoot><tr><td><strong>Moyenne générale</strong></td><td class="c"><strong>${el.moyenne != null ? nb(el.moyenne) : '—'}</strong></td><td class="c">${D.moyenne_classe != null ? nb(D.moyenne_classe) : '—'}</td>
        <td>${D.afficher_rang && el.rang ? `Rang : ${el.rang} / ${D.effectif}` : ''}</td></tr></tfoot></table></div>
      ${comp.length ? `<h3>Composantes du socle évaluées</h3><p>${comp.map(c => `<strong>${esc(c.code)}</strong> ${esc(c.libelle)} : niveau ${c.niveau}`).join(' · ')}</p>` : ''}
      <h3>Vie scolaire</h3><p>Demi-journées d’absence : <strong>${a.demi_journees || 0}</strong> (dont ${a.non_justifiees || 0} non justifiée${a.non_justifiees > 1 ? 's' : ''}) · Retards : <strong>${a.retards || 0}</strong></p>
      ${D.afficher_engagements !== false && (el.engagements || []).length ? `<h3>Engagements</h3><p>${el.engagements.map(g => esc(g.type) + (g.detail ? ` (${esc(g.detail)})` : '')).join(' · ')}</p>` : ''}
      ${D.afficher_parcours !== false && (el.parcours || []).length ? `<h3>Parcours éducatifs</h3><p>${el.parcours.map(p => esc(p.intitule)).join(' · ')}</p>` : ''}
      <h3>Appréciation générale${el.mention ? ' · ' + esc(el.mention) : ''}</h3><p>${esc(el.generale || '')}</p></article>`;
  }
  function vueBulletins() {
    const h = tete('Bulletins'); if (!pret()) return h;
    if (FA.bulletin) return `${h}<div class="carte"><div class="barre fa-noprint"><button class="b sec" id="fa-bu-retour">◀ Liste des bulletins</button><button class="b" id="fa-bu-imp">🖨 Imprimer</button></div>${htmlBulletin(FA.bulletin)}</div>`;
    return `${h}<div class="carte">${FA.d.length ? `<ul class="fa-l">${FA.d.map(p => `<li class="fa-note"><span><span class="fa-m">${esc(p.libelle)}</span><div class="fa-h">${p.publie_le ? 'Publié le ' + esc(dateCourte(p.publie_le)) : ''}</div></span><button class="b sec" data-fa-bu="${esc(p.id)}">Voir</button></li>`).join('')}</ul>`
      : '<p class="doux">Aucun bulletin publié pour le moment.</p>'}</div>`;
  }
  function liensBulletins() {
    document.querySelectorAll('[data-fa-bu]').forEach(b => b.onclick = async () => {
      b.disabled = true; const r = await sb.rpc('famille_bulletin', { p_eleve: FA.eleve, p_periode: b.dataset.faBu });
      if (r.error) { dire('err', msgErr(r.error)); return refaire(); }
      FA.bulletin = r.data; refaire(); });
    const ret = $('#fa-bu-retour'); if (ret) ret.onclick = () => { FA.bulletin = null; refaire(); };
    const imp = $('#fa-bu-imp'); if (imp) imp.onclick = () => { document.body.classList.add('fa-impression'); window.print(); setTimeout(() => document.body.classList.remove('fa-impression'), 500); };
  }

  // ---------- Réglages de l'espace familles (direction) ----------
  const REGLAGES = [
    ['familles_ouvert', 'Ouvrir l’espace familles', 'Les parents qui ont un accès voient les informations de leurs enfants. Fermé : ils voient seulement un message d’attente.', false],
    ['bulletin_publie_familles', 'Bulletins visibles par les familles', 'Seulement les bulletins « publiés » (onglet Bulletins), classe par classe.', false],
    ['familles_justification_en_ligne', 'Justification des absences en ligne', 'Les parents choisissent un motif ; la vie scolaire accepte ou refuse (onglet Justifications des familles).', true],
    ['familles_moyenne_classe', 'Moyenne de la classe à chaque évaluation', 'Affichée seulement à partir de 5 notes, pour qu’aucune note d’un autre élève ne se devine.', false],
    ['familles_voir_punitions', 'Punitions et sanctions visibles', 'Type, motif, statut et échéance. Attention : le motif est lu par la famille.', false]];
  async function chargerReglages() {
    const r = await sb.from('parametres').select('cle,valeur').in('cle', REGLAGES.map(x => x[0]));
    FA.err = r.error ? msgErr(r.error) : ''; FA.reg = {}; (r.data || []).forEach(p => { FA.reg[p.cle] = p.valeur === true || p.valeur === 'true'; });
    const c = await sb.rpc('mes_enfants'); FA.info = c.error ? FA.info : c.data;
  }
  function vueReglages() {
    const v = k => FA.reg && k in FA.reg ? FA.reg[k] : REGLAGES.find(x => x[0] === k)[3];
    return `<div class="carte fa-reg"><h2>Espace familles : réglages</h2>${FA.err ? `<div class="msg err">${esc(FA.err)}</div>` : ''}${msg()}
      ${REGLAGES.map(([k, l, d]) => `<label><input type="checkbox" data-fa-reg="${k}" ${v(k) ? 'checked' : ''}><span><strong>${esc(l)}</strong><small>${esc(d)}</small></span></label>`).join('')}
      <h3 style="margin-top:16px">Ce que voient les parents</h3>
      <ul class="fa-l"><li><strong>Comptes parents</strong> : créés par le CPE ou la direction depuis l’onglet Responsables (bouton « Créer l’accès parent ») ; la vie scolaire peut couper un accès. Seul un responsable qui a l’autorité parentale voit l’élève.</li>
        <li><strong>Notes</strong> : seulement les évaluations cochées « Publiée aux familles » par le professeur.</li>
        <li><strong>Carnet</strong> : seulement les messages « pour la famille ». Les parents indiquent qu’ils les ont lus ; un message lu ne se modifie plus.</li>
        <li><strong>Toujours visibles</strong> (espace ouvert) : emploi du temps, cahier de textes, absences et retards dont l’appel est validé.</li></ul>
      <p class="doux">Pour voir l’espace comme une famille : onglets Accueil famille, Emploi du temps, etc. (aperçu de la direction).</p></div>`;
  }
  const liensReglages = () => document.querySelectorAll('[data-fa-reg]').forEach(c => c.onchange = async () => {
    const r = await sb.from('parametres').update({ valeur: c.checked }).eq('cle', c.dataset.faReg).select('cle');
    if (r.error || !(r.data || []).length) { dire('err', r.error ? msgErr(r.error) : 'Réglage réservé à la direction.'); c.checked = !c.checked; return refaire(); }
    FA.reg[c.dataset.faReg] = c.checked; dire('ok', 'Réglage enregistré.'); refaire();
  });

  // ---------- Justifications des familles (vie scolaire) ----------
  async function chargerJustifs() { const r = await sb.rpc('justifications_en_attente'); FA.err = r.error ? msgErr(r.error) : ''; FA.justifs = r.data || []; FA.choix = new Set([...FA.choix].filter(id => FA.justifs.some(j => j.id === id))); }
  function vueJustifs() {
    const l = FA.justifs || [];
    return `<div class="carte"><h2>Justifications des familles</h2>${FA.err ? `<div class="msg err">${esc(FA.err)}</div>` : ''}${msg()}
      <p class="doux">Demandes envoyées en ligne par les parents. Accepter rend l’absence justifiée avec le motif de la famille. Refuser demande une raison, visible de la famille (l’absence reste « à justifier » : le CPE peut la déclarer non justifiée depuis la fiche élève).</p>
      ${l.length ? `<div class="tablewrap"><table><thead><tr><th></th><th>Élève</th><th>Cours</th><th>Motif donné</th><th>Envoyé</th></tr></thead><tbody>
        ${l.map(j => `<tr><td><input type="checkbox" data-fa-j="${esc(j.id)}" ${FA.choix.has(j.id) ? 'checked' : ''} aria-label="Choisir ${esc(j.eleve)}"></td><td><strong>${esc(j.eleve)}</strong><div class="doux">${esc(j.classe || '')}</div></td>
          <td>${esc(dateCourte(j.debut))} ${heure(j.debut)}–${heure(j.fin)}<div class="doux">${esc(j.matiere)} · ${j.statut === 'retard' ? 'retard' + (j.minutes_retard ? ` (${j.minutes_retard} min)` : '') : 'absence'}</div></td>
          <td>${esc(j.motif)}${j.commentaire ? `<div class="doux">${esc(j.commentaire)}</div>` : ''}</td><td>${esc(dateCourte(j.envoye_le))}<div class="doux">${esc(j.auteur || '')}</div></td></tr>`).join('')}</tbody></table></div>
        <div class="barre" style="margin-top:10px"><button class="b sec" id="fa-j-tout">${FA.choix.size === l.length ? 'Tout décocher' : 'Tout cocher'}</button><button class="b" id="fa-j-ok" ${FA.choix.size ? '' : 'disabled'}>Accepter (${FA.choix.size})</button>
          <input id="fa-j-raison" maxlength="300" placeholder="Raison du refus (visible de la famille)" value="${esc(FA.raison)}" style="flex:1;min-width:200px"><button class="b sec" id="fa-j-non" ${FA.choix.size ? '' : 'disabled'}>Refuser</button></div>`
      : '<p>Aucune demande en attente.</p>'}</div>`;
  }
  function liensJustifs() {
    const raison = () => { const x = $('#fa-j-raison'); if (x) FA.raison = x.value; };
    document.querySelectorAll('[data-fa-j]').forEach(c => c.onchange = () => { raison(); c.checked ? FA.choix.add(c.dataset.faJ) : FA.choix.delete(c.dataset.faJ); refaire(); });
    const t = $('#fa-j-tout'); if (t) t.onclick = () => { raison(); FA.choix = FA.choix.size === FA.justifs.length ? new Set() : new Set(FA.justifs.map(j => j.id)); refaire(); };
    const traiter = async ok => {
      raison(); if (!ok && !FA.raison.trim()) { dire('err', 'Indiquez la raison du refus (elle est visible de la famille).'); return refaire(); }
      const r = await sb.rpc('traiter_justifications', { p_ids: [...FA.choix], p_accepter: ok, p_reponse: ok ? null : FA.raison.trim() });
      if (r.error) { dire('err', msgErr(r.error)); return refaire(); }
      dire('ok', `${pluriel(r.data, 'demande')} ${ok ? (r.data > 1 ? 'acceptées' : 'acceptée') : (r.data > 1 ? 'refusées' : 'refusée')}.`); FA.choix = new Set(); FA.raison = '';
      await chargerJustifs(); refaire();
    };
    const a = $('#fa-j-ok'); if (a) a.onclick = () => traiter(true);
    const n = $('#fa-j-non'); if (n) n.onclick = () => traiter(false);
  }

  // ---------- Branchement ----------
  const avecMsg = f => () => `${msg()}${f()}`;
  const ONG = [['f-accueil', 'Accueil famille', vueAccueil, liensGo, charge('famille_accueil', () => ({ p_eleve: FA.eleve }))],
    ['f-edt', 'Emploi du temps', vueEdt, liensEdt, charge('famille_edt', () => { if (!FA.sem) FA.sem = lundi(auj()); return { p_eleve: FA.eleve, p_du: FA.sem, p_au: plusJ(FA.sem, 6) }; })],
    ['f-cahier', 'Cahier de textes', vueCahier, liensCahier, charge('cahier_eleve', () => ({ p_eleve: FA.eleve, p_du: plusJ(auj(), -21), p_au: plusJ(auj(), 28) }))],
    ['f-notes', 'Notes', vueNotes, liensNotes, charge('famille_notes', () => ({ p_eleve: FA.eleve }))],
    ['f-vs', 'Absences et retards', vueVs, liensVs, charge('famille_vie_scolaire', () => ({ p_eleve: FA.eleve }))],
    ['f-carnet', 'Carnet', vueCarnet, liensCarnet, charge('famille_carnet', () => ({ p_eleve: FA.eleve }))],
    ['f-bulletins', 'Bulletins', vueBulletins, liensBulletins, charge('famille_bulletins', () => ({ p_eleve: FA.eleve }))]];
  ONG.forEach(([k, l, v, li, ch]) => { insererOnglet(k, l); VUES[k] = avecMsg(v); LIENS[k] = () => { liensTete(); li(); }; LOAD[k] = ch; });
  insererOnglet('f-reglages', 'Réglages familles'); VUES['f-reglages'] = vueReglages; LIENS['f-reglages'] = liensReglages; LOAD['f-reglages'] = chargerReglages;
  insererOnglet('justifs', 'Justifications des familles', 'suivi'); VUES.justifs = vueJustifs; LIENS.justifs = liensJustifs; LOAD.justifs = chargerJustifs;
})();
