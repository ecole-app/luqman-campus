// Faux client Supabase en mémoire, pour tester les écrans sans base (données fictives).
(function () {
  const uid = () => crypto.randomUUID();
  const now = () => new Date().toISOString();
  const auj = new Date(); const j = auj.toISOString().slice(0, 10);
  const at = (h, m) => { const d = new Date(); d.setHours(h, m, 0, 0); return d.toISOString(); };
  const DB = { fiches_parents: [], classes: [], eleves: [], matieres: [], enseignements: [], annees_scolaires: [], periodes: [], cours: [], appels: [], presences: [], observations: [], punitions: [],
    coffre_telephone: [], corrections_presence: [], absences_prevues: [], seances_retenue: [], incidents: [], incident_eleves: [], passages_infirmerie: [], fermetures: [], groupes: [], groupe_eleves: [], modeles_evaluation: [], appreciations: [], elements_programme: [], appreciations_generales: [], bulletins_periode: [], banque_phrases: [], conseils: [], conseil_eleves: [], photos_eleves: [], salles: [], creneaux: [], edt_regles: [], edt_versions: [], edt_seances: [], programmes_officiels: [], sequences: [], fiches: [], cahier_textes: [] };
  const an = { id: uid(), libelle: '2026-2027', active: true }; DB.annees_scolaires.push(an);
  DB.periodes.push({ id: uid(), annee_id: an.id, numero: 1, libelle: 'Trimestre 1', debut: '2026-09-01', fin: '2026-11-30' }, { id: uid(), annee_id: an.id, numero: 2, libelle: 'Trimestre 2', debut: '2026-12-01', fin: '2027-03-15' });
  ['5e A', '6e A'].forEach(n => DB.classes.push({ id: uid(), annee_id: an.id, niveau: n.slice(0, 2), nom: n }));
  [['EPS', 'EPS', 'EPS'], ['MATH', 'Mathématiques', 'MA']].forEach(([c, n, d]) => DB.matieres.push({ id: uid(), code: c, nom: n, discipline: d }));
  const noms = ['Amrani', 'Benali', 'Bouzid', 'Cherif', 'Dahmani', 'Ferhat', 'Haddad', 'Kaci'];
  DB.classes.forEach((c, ci) => noms.forEach((n, k) => DB.eleves.push({ id: uid(), nom: n, prenom: ['Adam', 'Lina', 'Amir', 'Sofia', 'Yanis', 'Sarah', 'Nour', 'Ilyes'][k], date_naissance: '2014-01-01', ine: null, classe_id: c.id, deleted_at: null })));
  DB.classes.forEach(c => DB.matieres.forEach(m => DB.enseignements.push({ id: uid(), classe_id: c.id, matiere_id: m.id, coefficient: 1, heures_hebdo: 3, professeur_id: null, bloc: 1, groupe_id: null, salle_id: null })));
  [1, 2, 4, 5].forEach(j => [['08:00', '08:55'], ['09:00', '09:55'], ['10:10', '11:05'], ['11:10', '12:05'], ['13:30', '14:25'], ['14:30', '15:25'], ['15:35', '16:30']].forEach(([d, f]) => DB.creneaux.push({ id: uid(), jour: j, debut: d, fin: f })));
  [['08:00', '08:55'], ['09:00', '09:55'], ['10:10', '11:05'], ['11:10', '12:05']].forEach(([d, f]) => DB.creneaux.push({ id: uid(), jour: 3, debut: d, fin: f }));
  Object.assign(DB, { evaluations: [], notes: [], evaluation_competences: [], acquisitions: [], bilans_competences: [], competences: [], parametres: [
    { cle: 'note_seuil_haut', valeur: 18 }, { cle: 'note_seuil_bas', valeur: 8 }, { cle: 'notes_visibles_tout_personnel', valeur: false }, { cle: 'appreciation_longueur_max', valeur: 400 }, { cle: 'elements_programme_longueur_max', valeur: 600 }, { cle: 'etablissement_nom', valeur: 'Collège Luqmân' }, { cle: 'etablissement_adresse', valeur: 'Saint-Étienne' }, { cle: 'bulletin_afficher_rang', valeur: true }, { cle: 'mentions_bulletin', valeur: ['Éloges', 'Félicitations', 'Compliments', 'Encouragements', 'Avertissement travail'] }, { cle: 'avis_seuil_avertissement', valeur: 10 }, { cle: 'avis_compliments', valeur: 14 }, { cle: 'avis_felicitations', valeur: 16 }, { cle: 'avis_felicitations_min_matiere', valeur: 10 }, { cle: 'avis_eloges', valeur: 18 }, { cle: 'avis_eloges_min_matiere', valeur: 16 }, { cle: 'note_non_rendu_compte_zero', valeur: true }, { cle: 'bulletin_mise_en_page', valeur: null }, { cle: 'edt_max_matiere_jour', valeur: 2 }, { cle: 'edt_semaine_a', valeur: null }, { cle: 'edt_semaines_ab_vacances', valeur: false },
    { cle: 'niveaux_competences', valeur: ['Maîtrise insuffisante', 'Maîtrise fragile', 'Maîtrise satisfaisante', 'Très bonne maîtrise'] }] });
  [3, 4].forEach(cy => [['D1.1', 'Langue française'], ['D1.4', 'Langages des arts et du corps'], ['D2', 'Méthodes et outils pour apprendre'], ['D3', 'Formation de la personne et du citoyen']]
    .forEach(([code, lib], i) => DB.competences.push({ id: uid(), cycle: cy, code, domaine: 'Socle', libelle: lib, ordre: i, actif: true, officiel: true, source_ref: 'Décret n° 2015-372 du 31-3-2015', source_url: 'https://www.education.gouv.fr/bo/15/Hebdo17/MENE1506516D.htm' })));
  DB.banque_phrases.push(...[['Très bien', 'Excellent trimestre : travail sérieux et résultats remarquables.'], ['Progrès', 'Des progrès nets ce trimestre.'], ['Difficultés', 'Des difficultés persistent.']].map(([categorie, texte]) => ({ id: uid(), categorie, texte, partage: true, created_by: null })));
  [['EPS', '5e', 'Éducation physique et sportive — cycle 4', 'BO n° 31 du 30-7-2020', 2016, null], ['MA', '5e', 'Mathématiques — cycle 4 (nouveau programme)', 'BO n° 10 du 5-3-2026', 2026, null],
   ['EPS', '6e', 'Éducation physique et sportive — cycle 3', 'BO n° 31 du 30-7-2020', 2016, 2026], ['EPS', '6e', 'Éducation physique et sportive — cycle 3 (nouveau programme)', 'BO n° 22 du 28-5-2026', 2027, null],
   ['MA', '6e', 'Mathématiques — cycle 3', 'BO n° 16 du 17-4-2025', 2025, null]].forEach(([d, n, l, r, deb, fin]) => DB.programmes_officiels.push({ id: uid(), discipline: d, niveau: n, libelle: l, reference: r, rentree_debut: deb, rentree_fin: fin, officiel: true, actif: true, url: 'https://eduscol.education.gouv.fr/4362/enseigner-au-cycle-4', note: null, verifie_le: '2026-11-29' }));
  Object.assign(DB, { fiches_fichiers: [], suivi_cahier: [], verifications_programmes: [], user_roles: [] });
  // Étape 9 : rubriques de l'appel, suivi de l'absentéisme, carnet de correspondance
  Object.assign(DB, { rubriques_appel: [['Oubli de matériel', 'negatif', 3], ['Travail non fait', 'negatif', 3], ['Leçon non apprise', 'negatif', 3], ['Carnet oublié', 'negatif', 3], ['Tenue de sport oubliée', 'negatif', 3],
    ['Encouragement', 'positif', null], ['Participation active', 'positif', null], ['Entraide', 'positif', null], ['Progrès', 'positif', null]].map(([libelle, sens, seuil], i) => ({ id: uid(), libelle, sens, seuil, ordre: i + 1, actif: true })),
    saisies_rubriques: [], suivis_absenteisme: [], carnet_messages: [] });
  DB.parametres.push({ cle: 'rubriques_compteur_depuis', valeur: null }, { cle: 'absences_demi_journees_seuil', valeur: 4 }, { cle: 'absences_demi_journees_alerte_forte', valeur: 10 }, { cle: 'absences_demi_journee_mode', valeur: 'un_cours' }, { cle: 'exclusion_delai_accueil_min', valeur: 10 });
  // Étape 10 : sous-matières, relevé, parcours, engagements, anciens bulletins
  Object.assign(DB, { sous_matieres: [], appreciations_releve: [], parcours_eleves: [], engagements_eleves: [], anciens_bulletins: [] });
  DB.enseignements.forEach(e => { e.coef_meilleure = 1; e.coef_pire = 1; });
  DB.parametres.push({ cle: 'moyenne_arrondi_pas', valeur: 0.01 }, { cle: 'moyenne_arrondi_mode', valeur: 'proche' }, { cle: 'moyenne_reference', valeur: 'groupe' }, { cle: 'releve_appreciation_longueur_max', valeur: 300 },
    { cle: 'bulletin_afficher_parcours', valeur: true }, { cle: 'bulletin_afficher_engagements', valeur: true }, { cle: 'dictee_vocale_active', valeur: false },
    { cle: 'engagements_types', valeur: ['Délégué de classe', 'Éco-délégué', 'Autre engagement'] });
  const jourP = () => new Date().toLocaleDateString('sv', { timeZone: 'Europe/Paris' });
  const HOOKS = { saisies_rubriques: o => { const r = DB.rubriques_appel.find(x => x.id === o.rubrique_id); if (!o.cours_id && r && r.sens === 'negatif' && DB.__droitsVS && !DB.__droitsVS.vie_scolaire) throw new Error('Hors d’un cours, seule la vie scolaire saisit une rubrique de ce type'); o.jour = jourP(); return o; },
    carnet_messages: o => { if (o.visible_famille === undefined) o.visible_famille = true; o.lu_famille_a = null; return o; },
    rubriques_appel: o => { if (DB.rubriques_appel.some(x => x.libelle.trim().toLowerCase() === String(o.libelle).trim().toLowerCase())) throw new Error('duplicate key value violates unique constraint'); if (o.actif === undefined) o.actif = true; if (!o.sens) o.sens = 'negatif'; return o; },
    sequences: o => { o.statut = o.statut || 'brouillon'; o.competences = o.competences || []; o.created_at = now(); return o; },
    fiches: o => { o.documents = o.documents || []; o.partagee = !!o.partagee; o.auteur_nom = 'Prof test'; const e = DB.enseignements.find(x => x.id === o.enseignement_id); if (e) { o.matiere_id = e.matiere_id; o.niveau = DB.classes.find(c => c.id === e.classe_id).niveau; } return o; },
    programmes_officiels: o => { o.officiel = false; o.actif = true; return o; },
    engagements_eleves: o => { if (DB.engagements_eleves.some(x => x.eleve_id === o.eleve_id && x.type === o.type)) throw new Error('duplicate key value violates unique constraint'); o.annee_id = o.annee_id || an.id; o.auteur_id = null; return o; },
    parcours_eleves: o => { if (!['avenir', 'citoyen', 'sante', 'eac'].includes(o.parcours)) throw new Error('check'); o.auteur_id = null; return o; },
    anciens_bulletins: o => { if (!String(o.contenu || '').startsWith('JVBER')) throw new Error('violates check constraint'); return o; },
    sous_matieres: o => { if (DB.sous_matieres.some(x => x.id !== o.id && x.enseignement_id === o.enseignement_id && x.libelle === o.libelle)) throw new Error('duplicate key value violates unique constraint'); return o; },
    competences: o => { if (o.actif === undefined) o.actif = true; return o; }, evaluations: o => { o.mode = o.mode || 'normal'; const p = DB.periodes.find(x => o.date_eval >= x.debut && o.date_eval <= x.fin); if (!p) throw new Error('Aucune période ne couvre cette date'); o.periode_id = p.id; return o; } };
  const HOOK_ = (t, o) => HOOKS[t] ? HOOKS[t](o) : o;
  window.__DB = DB; window.__appels_rpc = [];
  if (typeof window.__avantDB === 'function') window.__avantDB(DB);

  const FK = { cours: 'cours_id', enseignements: 'enseignement_id', incidents: 'incident_id', annees_scolaires: 'annee_id' };
  function parseEmb(sel) {
    const out = []; let depth = 0, cur = '', name = null;
    for (const ch of sel) {
      if (ch === '(') { if (depth === 0) { name = cur.trim(); cur = ''; } else cur += ch; depth++; }
      else if (ch === ')') { depth--; if (depth === 0) { out.push([name.replace(/!inner/, ''), cur]); name = null; cur = ''; } else cur += ch; }
      else if (ch === ',' && depth === 0) { cur = ''; } else cur += ch;
    }
    return out;
  }
  function embed(row, sel) {
    const r = { ...row };
    for (const [name, inner] of parseEmb(sel)) { const t = DB[name]; const fk = FK[name]; const o = t && t.find(x => x.id === row[fk]); r[name] = o ? embed(o, inner) : null; }
    return r;
  }
  const get = (o, path) => path.split('.').reduce((a, k) => a == null ? a : a[k], o);
  const offline = () => !navigator.onLine;
  const ERR = { message: 'TypeError: Failed to fetch' };

  class Q {
    constructor(t) { this.t = t; this.f = []; this.op = 'select'; this.sel = '*'; this.ord = null; this.lim = null; this.single = false; }
    select(s) { if (this.op === 'select') this.sel = s || '*'; else if (this.op === 'insert') this.ret = true; return this; }
    eq(c, v) { this.f.push(r => get(r, c) === v); return this; }
    neq(c, v) { this.f.push(r => get(r, c) !== v); return this; }
    gte(c, v) { this.f.push(r => get(r, c) >= v); return this; }
    gt(c, v) { this.f.push(r => get(r, c) > v); return this; }
    lt(c, v) { this.f.push(r => get(r, c) < v); return this; }
    lte(c, v) { this.f.push(r => get(r, c) <= v); return this; }
    in(c, v) { this.f.push(r => v.includes(get(r, c))); return this; }
    match(o) { Object.entries(o).forEach(([c, v]) => this.f.push(r => get(r, c) === v)); return this; }
    like(c, pat) { const re = new RegExp('^' + pat.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.') + '$'); this.f.push(r => re.test(String(get(r, c) ?? ''))); return this; }
    is(c, v) { this.f.push(r => (get(r, c) ?? null) === v); return this; }
    or() { return this; }
    not(c, op, v) { if (op === 'is') this.f.push(r => (get(r, c) ?? null) !== v); return this; }
    order(c, o) { this.ord = [c, o && o.ascending === false ? -1 : 1]; return this; }
    limit(n) { this.lim = n; return this; }
    maybeSingle() { this.single = true; return this; }
    single() { this.single = true; return this; }
    insert(rows) { this.op = 'insert'; this.rows = [].concat(rows); return this; }
    upsert(rows, o) { const T = DB[this.t]; const ks = o && o.onConflict ? o.onConflict.split(',') : null;
      [].concat(rows).forEach(r => { const k = 'eleve_id' in r && this.t === 'photos_eleves' ? 'eleve_id' : 'id'; const i = ks ? T.findIndex(x => ks.every(c => x[c] === r[c])) : T.findIndex(x => x[k] === r[k]); if (i >= 0) T.splice(i, 1); }); return this.insert(rows); }
    update(v) { this.op = 'update'; this.vals = v; return this; }
    delete() { this.op = 'delete'; return this; }
    run() {
      (window.__lectures = window.__lectures || []).push(this.t);
      if (offline()) return { data: null, error: ERR };
      const T = DB[this.t]; if (!T) return { data: null, error: { message: 'table inconnue ' + this.t } };
      if (this.op === 'insert') { try { this.rows.map(r => HOOK_(this.t, { ...r })); } catch (e) { return { data: null, error: { message: e.message } }; }
        const ajoutees = this.rows.map(r => { const x = HOOK_(this.t, { id: uid(), created_at: now(), statut: this.t === 'punitions' ? (/retenue/i.test(r.type) ? 'demandee' : 'a_faire') : undefined, annulee: false, ...r, arrivee_a: this.t === 'passages_infirmerie' ? now() : r.arrivee_a }); T.push(x); return x; }); return { data: this.ret ? (this.single ? ajoutees[0] || null : ajoutees) : null, error: null }; }
      const emb = T.map(r => embed(r, this.sel));
      const ok = emb.map((r, i) => this.f.every(f => f(r)) ? i : -1).filter(i => i >= 0);
      if (this.op === 'update') { ok.forEach(i => { Object.assign(T[i], this.vals); if (this.t === 'presences' && this.vals.statut) T[i].heure_evenement = this.vals.statut === 'present' ? null : now(); if (this.vals.statut === 'retard') T[i].minutes_retard = 15; }); return { data: ok.map(i => T[i]), error: null }; }
      if (this.op === 'delete') { const sup = ok.map(i => T[i]); ok.sort((a, b) => b - a).forEach(i => T.splice(i, 1)); return { data: sup, error: null }; }
      let d = ok.map(i => emb[i]);
      if (this.ord) { const [c, s] = this.ord; d.sort((a, b) => String(get(a, c) ?? '').localeCompare(String(get(b, c) ?? '')) * s); }
      if (this.lim) d = d.slice(0, this.lim);
      return { data: this.single ? (d[0] || null) : d, error: null };
    }
    then(res, rej) { return Promise.resolve().then(() => this.run()).then(res, rej); }
  }
  const pres = (cours, eleve) => DB.presences.find(p => p.cours_id === cours && p.eleve_id === eleve);
  const suiviDe = id => { const e = DB.enseignements.find(x => x.id === (DB.cours.find(c => c.id === id) || {}).enseignement_id); const tot = e ? DB.eleves.filter(x => x.classe_id === e.classe_id).length : 0;
    return { total: tot, vus: DB.suivi_cahier.filter(x => x.cours_id === id && x.vu_le).length, faits: DB.suivi_cahier.filter(x => x.cours_id === id && x.fait_le).length }; };
  const RPC = {
    dev_creer_cours_du_jour() { DB.cours.length = 0; let n = 0; DB.enseignements.forEach((e, i) => [8 + (i % 2), 13 + (i % 2)].forEach(h => { DB.cours.push({ id: uid(), enseignement_id: e.id, debut: at(h, 0), fin: at(h, 55), salle: 'Salle ' + (i + 1), annule: false, groupe_id: null }); n++; })); return n; },
    ouvrir_appel({ p_cours }) {
      const c = DB.cours.find(x => x.id === p_cours); if (c.annule) throw new Error('Ce cours est annulé');
      if (!DB.appels.find(a => a.cours_id === p_cours)) DB.appels.push({ cours_id: p_cours, valide_a: null });
      const en = DB.enseignements.find(e => e.id === c.enseignement_id);
      let el = DB.eleves.filter(e => e.classe_id === en.classe_id); if (c.groupe_id) el = el.filter(e => DB.groupe_eleves.some(g => g.groupe_id === c.groupe_id && g.eleve_id === e.id));
      el.forEach(e => { if (!pres(p_cours, e.id)) { const ap = DB.absences_prevues.find(a => a.eleve_id === e.id && !a.annulee && a.debut < c.fin && a.fin > c.debut);
        DB.presences.push({ id: uid(), cours_id: p_cours, eleve_id: e.id, statut: ap ? 'absent' : 'present', justifiee: !!ap, motif: ap ? 'Prévu : ' + ap.motif : null, heure_evenement: ap ? now() : null }); } });
      return el.length;
    },
    valider_appel({ p_cours }) { const a = DB.appels.find(x => x.cours_id === p_cours) || (RPC.ouvrir_appel({ p_cours }), DB.appels.find(x => x.cours_id === p_cours)); a.valide_a = now();
      const l = DB.presences.filter(p => p.cours_id === p_cours); const n = s => l.filter(p => p.statut === s).length;
      return { valide_a: a.valide_a, presents: n('present'), absents: n('absent'), retards: n('retard'), sorties: n('sortie'), dispenses: n('dispense') }; },
    synchroniser_presences({ p_cours, p_changements }) { RPC.ouvrir_appel({ p_cours }); p_changements.forEach(ch => { const p = pres(p_cours, ch.eleve_id); Object.assign(p, { statut: ch.statut, heure_evenement: ch.heure, autorise_par: ch.autorise_par || null, recupere_par: ch.recupere_par || null, saisie_hors_ligne: true }); }); return { appliques: p_changements.length, refuses: [] }; },
    appels_manquants() { return []; },
    eleves_a_surveiller() { const e = DB.eleves[0]; return [{ eleve_id: e.id, retards_periode: 4, demi_journees_mois: 1, non_depots: 0, motifs: ['retards'] }]; },
    stats_absenteisme() { return DB.classes.map(c => ({ classe_id: c.id, classe: c.nom, saisies: 16, absences: 2, non_justifiees: 1, retards: 1, taux_absence: 12.5 })); },
    justifier_absences({ p_presences, p_justifiee, p_motif, p_justificatif }) { let n = 0; DB.presences.filter(p => p_presences.includes(p.id)).forEach(p => { p.justifiee = p_justifiee !== false; p.justifie_a = now(); p.motif = p_motif || p.motif; p.justificatif_recu = p_justificatif; n++; }); return n; },
    annuler_cours({ p_cours, p_annule, p_motif }) { if (p_annule && !p_motif.trim()) throw new Error('Indique le motif de l’annulation'); Object.assign(DB.cours.find(c => c.id === p_cours), { annule: p_annule, motif_annulation: p_annule ? p_motif : null }); return null; },
    remplacer_cours({ p_cours, p_prof }) { DB.cours.find(c => c.id === p_cours).remplacant_id = p_prof; return null; },
    liste_professeurs() { return [{ id: 'p1', nom: 'Benali', prenom: 'Karim' }, { id: 'p2', nom: 'Martin', prenom: 'Julie' }]; },
    corriger_presence({ p_presence, p_statut, p_motif }) { if (!p_motif.trim()) throw new Error('Le motif de la correction est obligatoire'); const p = DB.presences.find(x => x.id === p_presence); p.statut = p_statut; DB.corrections_presence.push({ id: uid(), presence_id: p.id, motif: p_motif, created_at: now() }); return null; },
    infirmerie_depart({ p_passage, p_suite, p_recupere_par }) { if (p_suite === 'recupere_famille' && !p_recupere_par) throw new Error('Indique qui est venu chercher l’élève'); Object.assign(DB.passages_infirmerie.find(x => x.id === p_passage), { depart_a: now(), suite: p_suite, recupere_par: p_recupere_par }); return null; },
    deposer_telephone({ p_eleve, p_casier }) { DB.coffre_telephone.push({ id: uid(), eleve_id: p_eleve, jour: new Date().toLocaleDateString('sv', { timeZone: 'Europe/Paris' }), casier: p_casier, depose_a: now() }); return null; },
    restituer_telephone({ p_eleve }) { DB.coffre_telephone.filter(x => x.eleve_id === p_eleve).forEach(x => x.restitue_a = now()); return null; },
    signaler_non_depot({ p_eleve }) { DB.coffre_telephone.push({ id: uid(), eleve_id: p_eleve, jour: new Date().toLocaleDateString('sv', { timeZone: 'Europe/Paris' }), non_depose: true }); return { total: 1, seuil: 3, sanction_a_prevoir: false }; },
  };

  // ---- Étape 9 : rubriques, exclusion de cours, récapitulatifs (règles simplifiées du serveur) ----
  const djDe = iso => new Date(iso).toLocaleDateString('sv', { timeZone: 'Europe/Paris' }) + (new Date(iso).toLocaleTimeString('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' }) < '12:30' ? 'M' : 'A');
  Object.assign(RPC, {
    mes_droits_vie_scolaire() { return DB.__droitsVS || { admin: true, cpe: true, vie_scolaire: true, personnel: true, classes_pp: [] }; },
    basculer_rubrique({ p_cours, p_eleve, p_rubrique, p_actif }) {
      const i = DB.saisies_rubriques.findIndex(x => x.cours_id === p_cours && x.eleve_id === p_eleve && x.rubrique_id === p_rubrique);
      if (p_actif && i < 0) { if (!DB.rubriques_appel.find(r => r.id === p_rubrique && r.actif)) throw new Error('Rubrique inconnue ou retirée'); DB.saisies_rubriques.push({ id: uid(), cours_id: p_cours, eleve_id: p_eleve, rubrique_id: p_rubrique, jour: jourP(), created_at: now() }); }
      if (!p_actif && i >= 0) DB.saisies_rubriques.splice(i, 1);
      return DB.saisies_rubriques.some(x => x.cours_id === p_cours && x.eleve_id === p_eleve && x.rubrique_id === p_rubrique); },
    compteurs_rubriques({ p_eleves }) { const m = {}; DB.saisies_rubriques.filter(x => p_eleves.includes(x.eleve_id)).forEach(x => { const k = x.eleve_id + '|' + x.rubrique_id; m[k] = (m[k] || 0) + 1; });
      return Object.entries(m).map(([k, nb]) => ({ eleve_id: k.split('|')[0], rubrique_id: k.split('|')[1], nb, depuis: '2026-12-01' })); },
    exclure_de_cours({ p_cours, p_eleve, p_motif }) {
      if (String(p_motif || '').trim().length < 10) throw new Error('Décris les faits (au moins 10 caractères) : c’est l’information écrite due à la vie scolaire et à la direction.');
      if (DB.punitions.some(p => p.cours_id === p_cours && p.eleve_id === p_eleve && p.exclusion_cours)) throw new Error('Cet élève est déjà exclu de ce cours.');
      const id = uid(); DB.punitions.push({ id, eleve_id: p_eleve, nature: 'punition', type: 'Exclusion ponctuelle de cours', motif: p_motif.trim(), statut: 'a_faire', cours_id: p_cours, exclusion_cours: true, accueil_vs_a: null, created_at: now() }); return id; },
    accueillir_exclu({ p_punition }) { const p = DB.punitions.find(x => x.id === p_punition && x.exclusion_cours && !x.accueil_vs_a); if (!p) throw new Error('Exclusion introuvable ou élève déjà accueilli'); p.accueil_vs_a = now(); p.statut = 'faite'; return null; },
    recap_absences({ p_debut, p_fin, p_classe }) {
      if (p_fin < p_debut) throw new Error('La date de fin précède la date de début');
      return DB.eleves.filter(e => !e.deleted_at && (!p_classe || e.classe_id === p_classe)).map(e => {
        const l = DB.presences.filter(p => p.eleve_id === e.id).map(p => ({ p, c: DB.cours.find(c => c.id === p.cours_id) })).filter(x => x.c && !x.c.annule);
        const abs = l.filter(x => x.p.statut === 'absent'), dj = new Set(abs.map(x => djDe(x.c.debut))), nj = new Set(abs.filter(x => !x.p.justifiee).map(x => djDe(x.c.debut))), nr = new Set(abs.filter(x => !x.p.justifiee && !x.p.justifie_a).map(x => djDe(x.c.debut)));
        const ret = l.filter(x => x.p.statut === 'retard'), su = DB.suivis_absenteisme.filter(s => s.eleve_id === e.id).sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
        return { eleve_id: e.id, classe_id: e.classe_id, cours_saisis: l.length, heures_absence: abs.length, demi_journees: dj.size, dj_non_justifiees: nj.size, dj_non_reglees: nr.size, retards: ret.length,
          retards_non_justifies: ret.filter(x => !x.p.justifiee).length, minutes_retard: ret.reduce((t, x) => t + (x.p.minutes_retard || 0), 0), taux_absence: l.length ? Math.round(1000 * abs.length / l.length) / 10 : null,
          max_dj_nj_mois: nj.size, mois_max: nj.size ? [...nj][0].slice(0, 7) : null, dernier_suivi: su ? su.action : null, dernier_suivi_le: su ? su.created_at : null }; }); },
    recap_rubriques({ p_classe }) { const m = {}; DB.saisies_rubriques.forEach(x => { const e = DB.eleves.find(y => y.id === x.eleve_id); if (!e || (p_classe && e.classe_id !== p_classe)) return; const k = x.eleve_id + '|' + x.rubrique_id; m[k] = m[k] || { eleve_id: x.eleve_id, classe_id: e.classe_id, rubrique_id: x.rubrique_id, nb: 0 }; m[k].nb++; }); return Object.values(m); },
    recap_punitions() { const m = {}; DB.punitions.forEach(p => { const k = p.nature + '|' + p.type; const o = m[k] = m[k] || { nature: p.nature || 'punition', type: p.type, nb: 0, el: new Set(), a_faire: 0, faites: 0, non_faites: 0, annulees: 0 };
      o.nb++; o.el.add(p.eleve_id); if (['demandee', 'a_faire'].includes(p.statut)) o.a_faire++; if (p.statut === 'faite') o.faites++; if (p.statut === 'non_faite') o.non_faites++; if (p.statut === 'annulee') o.annulees++; });
      return Object.values(m).map(o => ({ ...o, eleves: o.el.size, el: undefined })); },
    cumul_punitions() { const m = {}; DB.punitions.filter(p => p.statut !== 'annulee').forEach(p => { const o = m[p.eleve_id] = m[p.eleve_id] || { eleve_id: p.eleve_id, nb_punitions: 0, nb_sanctions: 0, nb_exclusions: 0, nb_retenues: 0, heures_retenue: 0 };
      if (p.nature === 'sanction') o.nb_sanctions++; else o.nb_punitions++; if (p.exclusion_cours) o.nb_exclusions++; if (/retenue/i.test(p.type)) { o.nb_retenues++; o.heures_retenue += Number(p.duree_heures || 0); } }); return Object.values(m); },
  });

  // ---- Étape 3 : notes et compétences (mêmes règles que le serveur) ----
  const calcMoy = (classe, periode) => {
    const out = new Map(); const zero = true;
    DB.enseignements.filter(en => en.classe_id === classe).forEach(en => DB.evaluations.filter(ev => ev.enseignement_id === en.id && (!periode || ev.periode_id === periode)).forEach(ev =>
      DB.notes.filter(n => n.evaluation_id === ev.id).forEach(n => {
        const el = DB.eleves.find(e => e.id === n.eleve_id); if (!el || el.classe_id !== classe) return;
        const k = n.eleve_id + '|' + en.id; const o = out.get(k) || { eleve_id: n.eleve_id, enseignement_id: en.id, matiere_id: en.matiere_id, s: 0, c: 0, nb: 0 };
        if (n.statut === 'note') { o.s += Number(n.valeur) / Number(ev.bareme) * 20 * Number(ev.coefficient); o.c += Number(ev.coefficient); o.nb++; }
        else if (n.statut === 'non_rendu' && zero) { o.c += Number(ev.coefficient); o.nb++; }
        out.set(k, o); })));
    return [...out.values()].filter(o => o.c > 0).map(o => ({ ...o, moy: o.s / o.c }));
  };
  const r2 = x => Math.round(x * 100) / 100;
  Object.assign(RPC, {
    historique_notes({ p_eval }) { return DB.notes.filter(n => n.evaluation_id === p_eval).map(n => ({ horodatage: now(), auteur: 'Test Professeur', operation: 'INSERT', eleve_id: n.eleve_id, avant_valeur: null, avant_statut: null, apres_valeur: n.valeur, apres_statut: n.statut, commentaire: n.commentaire })); },
    copier_evaluation({ p_eval, p_enseignement, p_date }) {
      const src = DB.evaluations.find(e => e.id === p_eval); const id = crypto.randomUUID();
      DB.evaluations.push(HOOK_('evaluations', { id, enseignement_id: p_enseignement, titre: src.titre, date_eval: p_date, type: src.type, bareme: src.bareme, coefficient: src.coefficient, visible_familles: false }));
      return id; },
    publier_modele({ p_eval, p_description, p_partage }) {
      const src = DB.evaluations.find(e => e.id === p_eval); const en = DB.enseignements.find(x => x.id === src.enseignement_id); const cl = DB.classes.find(c => c.id === en.classe_id);
      DB.modeles_evaluation.push({ id: crypto.randomUUID(), titre: src.titre, description: p_description || null, type: src.type, bareme: src.bareme, coefficient: src.coefficient, matiere_id: en.matiere_id, niveau: cl.niveau, competences_codes: [], partage: p_partage, created_at: now() });
      return null; },
    utiliser_modele({ p_modele, p_enseignement, p_date }) {
      const m = DB.modeles_evaluation.find(x => x.id === p_modele); const id = crypto.randomUUID();
      DB.evaluations.push(HOOK_('evaluations', { id, enseignement_id: p_enseignement, titre: m.titre, date_eval: p_date, type: m.type, bareme: m.bareme, coefficient: m.coefficient, visible_familles: false }));
      return id; },
    saisir_appreciations({ p_ens, p_periode, p_lignes }) {
      const en = DB.enseignements.find(e => e.id === p_ens); const st = (DB.bulletins_periode.find(b => b.classe_id === en.classe_id && b.periode_id === p_periode) || {}).statut || 'ouvert';
      const adm = !DB.__droits || DB.__droits.admin; if (st !== 'ouvert' && !adm) throw new Error('Bulletin validé ou période verrouillée : seule la direction peut encore modifier.');
      p_lignes.forEach(l => { const t = String(l.texte || '').trim(); if (t.length > 400) throw new Error('Texte trop long : 400 caractères maximum (actuellement ' + t.length + ').');
        const i = DB.appreciations.findIndex(a => a.eleve_id === l.eleve_id && a.enseignement_id === p_ens && a.periode_id === p_periode);
        if (!t) { if (i >= 0) DB.appreciations.splice(i, 1); } else if (i >= 0) DB.appreciations[i].texte = t; else DB.appreciations.push({ id: uid(), eleve_id: l.eleve_id, enseignement_id: p_ens, periode_id: p_periode, texte: t }); });
      return p_lignes.length; },
    saisir_elements_programme({ p_ens, p_periode, p_texte }) {
      const i = DB.elements_programme.findIndex(a => a.enseignement_id === p_ens && a.periode_id === p_periode); const t = String(p_texte || '').trim();
      if (!t) { if (i >= 0) DB.elements_programme.splice(i, 1); } else if (i >= 0) DB.elements_programme[i].texte = t; else DB.elements_programme.push({ id: uid(), enseignement_id: p_ens, periode_id: p_periode, texte: t }); return null; },
    saisir_appreciation_generale({ p_eleve, p_periode, p_texte, p_mention }) {
      const i = DB.appreciations_generales.findIndex(a => a.eleve_id === p_eleve && a.periode_id === p_periode); const t = String(p_texte || '').trim() || null, m = p_mention || null;
      if (!t && !m) { if (i >= 0) DB.appreciations_generales.splice(i, 1); } else if (i >= 0) Object.assign(DB.appreciations_generales[i], { texte: t, mention: m }); else DB.appreciations_generales.push({ id: uid(), eleve_id: p_eleve, periode_id: p_periode, texte: t, mention: m }); return null; },
    changer_statut_bulletin({ p_classe, p_periode, p_statut }) {
      if (DB.__droits && !DB.__droits.admin) throw new Error('Seule la direction valide ou publie les bulletins.');
      const b = DB.bulletins_periode.find(x => x.classe_id === p_classe && x.periode_id === p_periode); if (b) b.statut = p_statut; else DB.bulletins_periode.push({ classe_id: p_classe, periode_id: p_periode, statut: p_statut }); return null; },
    suivi_appreciations({ p_classe, p_periode }) {
      const els = DB.eleves.filter(e => e.classe_id === p_classe && !e.deleted_at);
      return { eleves: els.length, generales: DB.appreciations_generales.filter(a => a.periode_id === p_periode && els.some(e => e.id === a.eleve_id) && a.texte).length,
        statut: (DB.bulletins_periode.find(b => b.classe_id === p_classe && b.periode_id === p_periode) || {}).statut || 'ouvert',
        matieres: DB.enseignements.filter(en => en.classe_id === p_classe).map(en => ({ enseignement_id: en.id, matiere: DB.matieres.find(m => m.id === en.matiere_id).nom, professeur: null,
          appreciations: DB.appreciations.filter(a => a.enseignement_id === en.id && a.periode_id === p_periode).length, elements: DB.elements_programme.some(x => x.enseignement_id === en.id && x.periode_id === p_periode) })) }; },
    donnees_bilan_cycle({ p_classe }) {
      const cl = DB.classes.find(c => c.id === p_classe);
      if (cl.niveau !== '6e' && cl.niveau !== '3e') throw new Error('Le bilan de fin de cycle concerne les classes de 6e (fin du cycle 3) et de 3e (fin du cycle 4).');
      const cy = cl.niveau === '6e' ? 3 : 4, comps = DB.competences.filter(k => k.cycle === cy && k.actif).sort((a, b) => a.ordre - b.ordre), bc = RPC.bilan_competences({ p_classe, p_periode: null });
      DB.bilans_cycle = DB.bilans_cycle || []; DB.syntheses_cycle = DB.syntheses_cycle || [];
      return { etablissement: { nom: 'Collège Luqmân', adresse: 'Saint-Étienne' }, classe: { id: cl.id, nom: cl.nom, niveau: cl.niveau, prof_principal: null, annee: '2026-2027' }, cycle: cy, afficher_points: true, points: { 1: 10, 2: 25, 3: 40, 4: 50 },
        composantes: comps.map(k => ({ id: k.id, code: k.code, domaine: k.domaine, libelle: k.libelle })),
        eleves: DB.eleves.filter(e => e.classe_id === p_classe && !e.deleted_at).map(e => ({ id: e.id, nom: e.nom, prenom: e.prenom, date_naissance: e.date_naissance, synthese: (DB.syntheses_cycle.find(x => x.eleve_id === e.id) || {}).texte || null,
          niveaux: comps.map(k => { const b = bc.find(x => x.eleve_id === e.id && x.competence_id === k.id) || {}, o = DB.bilans_cycle.find(x => x.eleve_id === e.id && x.competence_id === k.id);
            return { competence_id: k.id, nb: b.nb || 0, moyenne: b.moyenne ?? null, propose: b.niveau_propose ?? null, retenu: o ? o.niveau : (b.niveau_propose ?? null), modifie: !!o }; })})) };
    },
    saisir_bilan_cycle({ p_eleve, p_niveaux, p_synthese }) {
      DB.bilans_cycle = DB.bilans_cycle || []; DB.syntheses_cycle = DB.syntheses_cycle || [];
      (p_niveaux || []).forEach(x => { const i = DB.bilans_cycle.findIndex(b => b.eleve_id === p_eleve && b.competence_id === x.competence_id); if (i >= 0) DB.bilans_cycle.splice(i, 1);
        if (x.niveau != null) DB.bilans_cycle.push({ eleve_id: p_eleve, competence_id: x.competence_id, niveau: x.niveau }); });
      if (p_synthese != null) { const i = DB.syntheses_cycle.findIndex(b => b.eleve_id === p_eleve); if (i >= 0) DB.syntheses_cycle.splice(i, 1); if (p_synthese.trim()) DB.syntheses_cycle.push({ eleve_id: p_eleve, texte: p_synthese.trim() }); }
      return null; },
    suivi_toutes_classes({ p_periode }) {
      return DB.classes.map(c => RPC.suivi_appreciations({ p_classe: c.id, p_periode })).map((x, i) => ({ ...x, classe_id: DB.classes[i].id, classe: DB.classes[i].nom, prof_principal: null })); },
    historique_appreciations({ p_eleve, p_ens, p_periode }) {
      const a = DB.appreciations.find(x => x.eleve_id === p_eleve && x.enseignement_id === p_ens && x.periode_id === p_periode);
      return a ? [{ horodatage: now(), auteur: 'Test Prof', operation: 'UPDATE', avant: 'Ancien texte de test.', apres: a.texte }] : []; },
    donnees_bulletins({ p_classe, p_periode }) {
      if (DB.__droits && !DB.__droits.admin && !(DB.__droits.classes_pp || []).includes(p_classe)) throw new Error('Les bulletins sont réservés au professeur principal et à la direction.');
      const cl = DB.classes.find(c => c.id === p_classe), per = DB.periodes.find(p => p.id === p_periode), mm = calcMoy(p_classe, p_periode);
      const ens = DB.enseignements.filter(en => en.classe_id === p_classe).map(en => { const v = mm.filter(o => o.enseignement_id === en.id).map(o => o.moy);
        return { id: en.id, matiere: DB.matieres.find(m => m.id === en.matiere_id).nom, coefficient: en.coefficient, professeur: null, elements: (DB.elements_programme.find(x => x.enseignement_id === en.id && x.periode_id === p_periode) || {}).texte || null,
          moyenne_classe: v.length ? r2(v.reduce((a, b) => a + b, 0) / v.length) : null, min: v.length ? r2(Math.min(...v)) : null, max: v.length ? r2(Math.max(...v)) : null,
          sous_matieres: DB.sous_matieres.filter(x => x.enseignement_id === en.id).map(x => ({ id: x.id, libelle: x.libelle, coefficient: x.coefficient })) }; }).sort((a, b) => a.matiere.localeCompare(b.matiere));
      const gen = RPC.moyennes_generales({ p_classe, p_periode });
      const eleves = DB.eleves.filter(e => e.classe_id === p_classe && !e.deleted_at).sort((a, b) => (a.nom + a.prenom).localeCompare(b.nom + b.prenom)).map(e => { const g = gen.find(x => x.eleve_id === e.id) || {}, ag = DB.appreciations_generales.find(a => a.eleve_id === e.id && a.periode_id === p_periode) || {};
        const res = {}; ens.forEach(en => { const o = mm.find(x => x.eleve_id === e.id && x.enseignement_id === en.id); res[en.id] = { moyenne: o ? r2(o.moy) : null, nb: o ? o.nb : 0, appreciation: (DB.appreciations.find(a => a.eleve_id === e.id && a.enseignement_id === en.id && a.periode_id === p_periode) || {}).texte || null }; });
        return { id: e.id, nom: e.nom, prenom: e.prenom, date_naissance: e.date_naissance, moyenne: g.moyenne ?? null, rang: g.rang ?? null, resultats: res, absences: { demi_journees: 1, non_justifiees: 0, retards: 2 }, generale: ag.texte || null, mention: ag.mention || null, competences: [],
          parcours: DB.parcours_eleves.filter(x => x.eleve_id === e.id && x.periode_id === p_periode).map(x => ({ parcours: x.parcours, intitule: x.intitule, detail: x.detail || null })),
          engagements: DB.engagements_eleves.filter(x => x.eleve_id === e.id).map(x => ({ type: x.type, detail: x.detail || null })) }; });
      const gm = gen.map(x => x.moyenne);
      return { etablissement: { nom: 'Collège Luqmân', adresse: 'Saint-Étienne' }, classe: { id: cl.id, nom: cl.nom, niveau: cl.niveau, prof_principal: null }, periode: { id: per.id, libelle: per.libelle, debut: per.debut, fin: per.fin, annee: '2026-2027' },
        statut: (DB.bulletins_periode.find(b => b.classe_id === p_classe && b.periode_id === p_periode) || {}).statut || 'ouvert', afficher_rang: true, moyenne_classe: gm.length ? r2(gm.reduce((a, b) => a + b, 0) / gm.length) : null, enseignements: ens, eleves }; },
    regler_calcul_enseignement({ p_ens, p_meilleure, p_pire }) { if (!(p_meilleure > 0 && p_meilleure <= 5 && p_pire >= 0 && p_pire <= 5)) throw new Error('Coefficients invalides'); Object.assign(DB.enseignements.find(e => e.id === p_ens), { coef_meilleure: p_meilleure, coef_pire: p_pire }); return null; },
    donnees_releve({ p_classe, p_periode }) {
      if (DB.__droits && !DB.__droits.admin && !(DB.__droits.classes_pp || []).includes(p_classe)) throw new Error('Le relevé de notes est réservé au professeur principal et à la direction.');
      const b = RPC.donnees_bulletins({ p_classe, p_periode }), evs = DB.evaluations.filter(ev => ev.periode_id === p_periode);
      b.enseignements.forEach(en => { en.evaluations = evs.filter(ev => ev.enseignement_id === en.id).map(ev => ({ id: ev.id, titre: ev.titre, date: ev.date_eval, bareme: ev.bareme, coefficient: ev.coefficient, mode: ev.mode || 'normal', sous_matiere_id: ev.sous_matiere_id || null, moyenne_classe: null })); });
      b.eleves.forEach(e => { e.notes = {}; DB.notes.filter(n => n.eleve_id === e.id && evs.some(v => v.id === n.evaluation_id)).forEach(n => { e.notes[n.evaluation_id] = { statut: n.statut, valeur: n.valeur }; });
        Object.entries(e.resultats).forEach(([id, r]) => { r.appreciation = (DB.appreciations_releve.find(a => a.eleve_id === e.id && a.enseignement_id === id && a.periode_id === p_periode) || {}).texte || null; r.sous = {}; }); });
      return b; },
    alertes_programmes() {
      return DB.enseignements.filter(e => !DB.sequences.some(s => s.enseignement_id === e.id)).map(e => ({ enseignement_id: e.id, classe: DB.classes.find(c => c.id === e.classe_id).nom, matiere: DB.matieres.find(m => m.id === e.matiere_id).nom, niveau: '', gravite: 'info', message: 'Pas encore de progression.' }));
    },
    donnees_pedagogie({ p_ens }) {
      const e = DB.enseignements.find(x => x.id === p_ens), cl = DB.classes.find(c => c.id === e.classe_id), m = DB.matieres.find(x => x.id === e.matiere_id), rt = 2026, d = m.discipline;
      const progs = DB.programmes_officiels.filter(p => p.actif && p.discipline === d && p.niveau === cl.niveau);
      const dr = DB.__droits, peut = !dr || dr.admin || (dr.enseignements || []).includes(p_ens);
      return { enseignement: { id: e.id, classe: cl.nom, niveau: cl.niveau, matiere: m.nom, professeur_id: e.professeur_id, professeur: null, peut_editer: peut }, discipline: d, rentree: rt,
        programme: progs.filter(p => p.rentree_debut <= rt && (p.rentree_fin == null || p.rentree_fin >= rt)).pop() || null, prochain: progs.find(p => p.rentree_debut > rt) || null, programmes: progs,
        competences: DB.competences.filter(k => k.cycle === (cl.niveau === '6e' ? 3 : 4)).map(k => ({ id: k.id, code: k.code, libelle: k.libelle })),
        sequences: DB.sequences.filter(x => x.enseignement_id === p_ens).sort((a, b) => a.ordre - b.ordre).map(x => ({ ...x })),
        fiches: DB.fiches.filter(f => f.enseignement_id === p_ens).map(f => ({ ...f, fichiers: DB.fiches_fichiers.filter(x => x.fiche_id === f.id).map(({ contenu, ...m }) => m) })),
        evaluations: DB.evaluations.filter(x => x.enseignement_id === p_ens).map(x => ({ id: x.id, titre: x.titre, date_eval: x.date_eval, type: x.type, sequence_id: x.sequence_id || null })),
        cours: DB.cours.filter(c => c.enseignement_id === p_ens && Math.abs(new Date(c.debut) - Date.now()) < 21 * 864e5).sort((a, b) => a.debut.localeCompare(b.debut)).map(c => ({ id: c.id, debut: c.debut, fin: c.fin, annule: !!c.annule, cahier: (DB.cahier_textes.find(t => t.cours_id === c.id) || null), suivi: suiviDe(c.id) })) };
    },
    ecrire_cahier({ p_cours, p_contenu, p_devoirs, p_devoirs_pour, p_fiche, p_documents }) {
      const i = DB.cahier_textes.findIndex(t => t.cours_id === p_cours), c = DB.cours.find(x => x.id === p_cours);
      if (!String(p_contenu || '').trim() && !String(p_devoirs || '').trim()) { if (i >= 0) DB.cahier_textes.splice(i, 1); return null; }
      const row = { id: i >= 0 ? DB.cahier_textes[i].id : uid(), cours_id: p_cours, contenu: String(p_contenu || '').trim() || null, devoirs: String(p_devoirs || '').trim() || null, devoirs_pour: p_devoirs_pour || null, fiche_id: p_fiche || null, documents: p_documents || [], visible_a: c.fin, devoirs_minutes: i >= 0 && String(p_devoirs || '').trim() ? DB.cahier_textes[i].devoirs_minutes || null : null };
      if (i >= 0) DB.cahier_textes[i] = row; else DB.cahier_textes.push(row); return row; },
    cahier_eleve({ p_eleve }) { const el = DB.eleves.find(e => e.id === p_eleve);
      return DB.cahier_textes.filter(t => new Date(t.visible_a) <= Date.now()).map(t => { const c = DB.cours.find(x => x.id === t.cours_id), e = DB.enseignements.find(x => x.id === c.enseignement_id); return e.classe_id === el.classe_id ? { cours_id: c.id, debut: c.debut, matiere: DB.matieres.find(m => m.id === e.matiere_id).nom, contenu: t.contenu, devoirs: t.devoirs, devoirs_pour: t.devoirs_pour, documents: t.documents,
        fichiers: DB.fiches_fichiers.filter(x => x.fiche_id === t.fiche_id && x.pour_eleves).map(({ contenu, ...m }) => m), vu_le: (DB.suivi_cahier.find(x => x.cours_id === c.id && x.eleve_id === p_eleve) || {}).vu_le || null, fait_le: (DB.suivi_cahier.find(x => x.cours_id === c.id && x.eleve_id === p_eleve) || {}).fait_le || null } : null; }).filter(Boolean); },
    suivi_cahier_cours({ p_cours }) { const c = DB.cours.find(x => x.id === p_cours), e = DB.enseignements.find(x => x.id === c.enseignement_id);
      return DB.eleves.filter(x => x.classe_id === e.classe_id).map(x => { const s = DB.suivi_cahier.find(y => y.cours_id === p_cours && y.eleve_id === x.id) || {}; return { eleve_id: x.id, nom: x.nom, prenom: x.prenom, vu_le: s.vu_le || null, fait_le: s.fait_le || null }; }); },
    marquer_cahier({ p_cours, p_eleve, p_vu, p_fait }) {
      if (!DB.cahier_textes.some(t => t.cours_id === p_cours)) throw new Error('Rien n\'est saisi dans le cahier de textes pour ce cours.');
      let s = DB.suivi_cahier.find(y => y.cours_id === p_cours && y.eleve_id === p_eleve); if (!s) { s = { cours_id: p_cours, eleve_id: p_eleve, vu_le: null, fait_le: null }; DB.suivi_cahier.push(s); }
      if (p_vu === false) { s.vu_le = null; s.fait_le = null; } if (p_fait === false) s.fait_le = null; if (p_vu === true) s.vu_le = s.vu_le || now(); if (p_fait === true) { s.fait_le = s.fait_le || now(); s.vu_le = s.vu_le || now(); }
      if (!s.vu_le && !s.fait_le) { DB.suivi_cahier.splice(DB.suivi_cahier.indexOf(s), 1); return null; } return { ...s }; },
    fixer_duree_devoirs({ p_cours, p_minutes }) {
      if (p_minutes != null && (p_minutes < 5 || p_minutes > 240)) throw new Error('Durée estimée : entre 5 et 240 minutes.');
      const t = DB.cahier_textes.find(x => x.cours_id === p_cours); if (!t) { if (p_minutes != null) throw new Error('Écrivez d\'abord les devoirs dans le cahier de textes.'); return null; }
      t.devoirs_minutes = t.devoirs ? p_minutes : null; return null; },
    devoirs_semaine({ p_du, p_au, p_classe }) {
      const dev = DB.cahier_textes.filter(t => t.devoirs).map(t => { const c = DB.cours.find(x => x.id === t.cours_id), e = DB.enseignements.find(x => x.id === c.enseignement_id), cl = DB.classes.find(x => x.id === e.classe_id);
        return { cours_id: c.id, classe_id: cl.id, classe: cl.nom, matiere: DB.matieres.find(m => m.id === e.matiere_id).nom, enseignement_id: e.id, professeur_id: null, professeur: null, debut: c.debut, devoirs: t.devoirs, pour: t.devoirs_pour || c.debut.slice(0, 10), date_precisee: !!t.devoirs_pour, minutes: t.devoirs_minutes || null,
          total: DB.eleves.filter(x => x.classe_id === e.classe_id).length, vus: DB.suivi_cahier.filter(x => x.cours_id === c.id && x.vu_le).length, faits: DB.suivi_cahier.filter(x => x.cours_id === c.id && x.fait_le).length }; })
        .filter(x => x.pour >= p_du && x.pour <= p_au && (!p_classe || x.classe_id === p_classe));
      const evs = DB.evaluations.filter(v => v.date_eval >= p_du && v.date_eval <= p_au).map(v => { const e = DB.enseignements.find(x => x.id === v.enseignement_id), cl = DB.classes.find(x => x.id === e.classe_id), sq = DB.sequences.find(x => x.id === v.sequence_id);
        return { id: v.id, classe_id: cl.id, classe: cl.nom, matiere: DB.matieres.find(m => m.id === e.matiere_id).nom, enseignement_id: e.id, titre: v.titre, date_eval: v.date_eval, type: v.type, sequence: sq ? sq.titre : null }; }).filter(x => !p_classe || x.classe_id === p_classe);
      return { devoirs: dev, evaluations: evs, charge_max: Number((DB.parametres.find(p => p.cle === 'charge_devoirs_jour_max') || {}).valeur) || 60 }; },
    veille_programmes() { const der = DB.verifications_programmes.length ? DB.verifications_programmes[DB.verifications_programmes.length - 1].fait_le : '2026-11-29', t = new Date(); let ref = new Date(Date.UTC(t.getUTCFullYear(), 5, 1)); if (ref > t) ref = new Date(Date.UTC(t.getUTCFullYear() - 1, 5, 1));
      const faire = der < ref.toISOString().slice(0, 10); const ech = new Date(Date.UTC(ref.getUTCFullYear() + (faire ? 0 : 1), 5, 1)).toISOString().slice(0, 10);
      return { derniere: der, a_faire: faire, echeance: ech, historique: DB.verifications_programmes.map(v => ({ fait_le: v.fait_le, par: 'Direction test', remarque: v.remarque })).reverse() }; },
    enregistrer_verification_programmes({ p_remarque }) { DB.verifications_programmes.push({ fait_le: new Date().toISOString().slice(0, 10), remarque: p_remarque || null }); return RPC.veille_programmes(); },
    infos_invitation_parent({ p_resp, p_email }) { const r = DB.responsables_legaux.find(x => x.id === p_resp); if (!r || r.email !== p_email) throw new Error('L’adresse de la fiche a changé.');
      return { email: r.email, nom: r.nom, prenom: r.prenom, eleves: DB.eleve_responsables.filter(l => l.responsable_id === p_resp && l.autorite_parentale !== false).map(l => { const e = DB.eleves.find(x => x.id === l.eleve_id); return { id: e.id, nom: e.nom + ' ' + e.prenom, classe: 'Test' }; }) }; },
    ine_des_eleves() { return DB.eleves.filter(e => e.ine && !e.deleted_at).map(e => ({ id: e.id, ine: e.ine })); },
    soumettre_progression({ p_ens }) { const l = DB.sequences.filter(x => x.enseignement_id === p_ens && ['brouillon', 'a_revoir'].includes(x.statut)); if (!DB.sequences.some(x => x.enseignement_id === p_ens)) throw new Error('Ajoute au moins une séquence avant de soumettre.'); l.forEach(x => { x.statut = 'soumise'; }); return l.length; },
    valider_progression({ p_ens, p_decision, p_commentaire, p_vues }) { const vues = p_vues || []; if (DB.sequences.some(x => x.enseignement_id === p_ens && x.statut === 'soumise' && !vues.some(v => v.id === x.id && (v.version || null) === (x.updated_at || null)))) throw new Error('La progression a changé depuis son affichage : relis-la avant de décider.');
      if (p_decision === 'a_revoir' && !String(p_commentaire || '').trim()) throw new Error('Indique au professeur ce qu\'il faut reprendre.');
      const l = DB.sequences.filter(x => x.enseignement_id === p_ens && x.statut === 'soumise'); l.forEach(x => { x.statut = p_decision; x.commentaire_direction = p_commentaire || null; }); return l.length; },
    copier_fiche({ p_fiche, p_enseignement }) { const f = DB.fiches.find(x => x.id === p_fiche); const n = { ...f, id: uid(), enseignement_id: p_enseignement || null, partagee: false, auteur_nom: 'Prof test' }; DB.fiches.push(n); return n.id; },
    edt_donnees() {
      const an = DB.annees_scolaires[0], mx = (DB.parametres.find(p => p.cle === 'edt_max_matiere_jour') || {}).valeur || 2;
      return { annee: { id: an.id, libelle: an.libelle, debut: '2026-09-01', fin: '2027-07-04' }, max_matiere_jour: Number(mx), semaine_courante: 'A',
        creneaux: DB.creneaux.map(c => ({ ...c })), salles: DB.salles.filter(x => x.actif !== false).map(x => ({ ...x })), classes: DB.classes.map(c => ({ id: c.id, nom: c.nom, niveau: c.niveau })),
        matieres: DB.matieres.map(m => ({ ...m })), groupes: DB.groupes.map(g => ({ ...g })), professeurs: [{ id: 'p2', nom: 'Julie Martin' }],
        enseignements: DB.enseignements.map(e => ({ id: e.id, classe_id: e.classe_id, matiere_id: e.matiere_id, professeur_id: e.professeur_id, heures_hebdo: e.heures_hebdo, bloc: e.bloc || 1, groupe_id: e.groupe_id || null, salle_id: e.salle_id || null })),
        regles: DB.edt_regles.map(r => ({ obligatoire: true, poids: 3, motif: null, jour: null, debut: null, fin: null, created_at: r.created_at || now(), saisi_par: r.saisi_par || null, ...r })),
        versions: DB.edt_versions.map(v => ({ ...v, seances: DB.edt_seances.filter(x => x.version_id === v.id).map(x => ({ ...x })) })) };
    },
    controler_edt() { return DB.__conflits || []; },
    mes_droits_edt() { return DB.__droitsEdt || { admin: true, vie_scolaire: true, personnel: true, profil_id: null }; },
    echanger_seances({ p_a, p_b }) { const a = DB.edt_seances.find(x => x.id === p_a), b = DB.edt_seances.find(x => x.id === p_b); [a.creneau_id, b.creneau_id] = [b.creneau_id, a.creneau_id]; [a.semaine, b.semaine] = [b.semaine, a.semaine]; return null; },
    reporter_cours({ p_cours, p_debut, p_motif }) { const c = DB.cours.find(x => x.id === p_cours); const d = new Date(c.fin) - new Date(c.debut);
      c.report_de = c.report_de || c.debut; c.debut = p_debut; c.fin = new Date(new Date(p_debut).getTime() + d).toISOString(); c.motif_report = p_motif || c.motif_report || null; c.updated_at = now(); return null; },
    echanger_cours({ p_a, p_b }) { const a = DB.cours.find(x => x.id === p_a), b = DB.cours.find(x => x.id === p_b); const da = a.debut, db = b.debut, la = new Date(a.fin) - new Date(a.debut), lb = new Date(b.fin) - new Date(b.debut);
      a.report_de = a.report_de || da; b.report_de = b.report_de || db; a.debut = db; a.fin = new Date(new Date(db).getTime() + la).toISOString(); b.debut = da; b.fin = new Date(new Date(da).getTime() + lb).toISOString();
      a.motif_report = b.motif_report = 'Échange de cours'; a.updated_at = b.updated_at = now(); return null; },
    enregistrer_edt({ p_version, p_nom, p_seances, p_score }) {
      let v = DB.edt_versions.find(x => x.id === p_version);
      if (!v) { v = { id: uid(), nom: p_nom, statut: 'brouillon', score: p_score, publie_du: null, publie_au: null }; DB.edt_versions.unshift(v); }
      else { v.nom = p_nom || v.nom; for (let i = DB.edt_seances.length - 1; i >= 0; i--) if (DB.edt_seances[i].version_id === v.id) DB.edt_seances.splice(i, 1); }
      (p_seances || []).forEach(x => DB.edt_seances.push({ id: uid(), version_id: v.id, enseignement_id: x.enseignement_id, creneau_id: x.creneau_id, salle_id: x.salle_id || null, duree: x.duree || null, verrouillee: !!x.verrouillee, semaine: x.semaine || null }));
      return v.id; },
    modifier_seance({ p_seance, p_creneau, p_salle, p_verrouillee, p_sans_salle }) {
      const x = DB.edt_seances.find(s => s.id === p_seance); if (!x) throw new Error('Séance introuvable');
      if (p_creneau) x.creneau_id = p_creneau; if (p_sans_salle) x.salle_id = null; else if (p_salle) x.salle_id = p_salle; if (p_verrouillee != null) x.verrouillee = p_verrouillee; return null; },
    publier_edt({ p_version, p_debut, p_fin }) {
      if (!p_debut || !p_fin || p_fin < p_debut) throw new Error('Dates de publication invalides.');
      const v = DB.edt_versions.find(x => x.id === p_version); let n = 0;
      for (let d = new Date(p_debut + 'T12:00:00'); d <= new Date(p_fin + 'T12:00:00'); d.setDate(d.getDate() + 1)) { const j = d.getDay() || 7;
        DB.edt_seances.filter(x => x.version_id === p_version).forEach(x => { const c = DB.creneaux.find(k => k.id === x.creneau_id); if (c.jour === j) { DB.cours.push({ id: uid(), enseignement_id: x.enseignement_id, debut: d.toISOString(), fin: d.toISOString(), salle: null, annule: false, groupe_id: null, edt_version_id: v.id }); n++; } }); }
      DB.edt_versions.forEach(x => { if (x.statut === 'publie') x.statut = 'brouillon'; }); Object.assign(v, { statut: 'publie', publie_du: p_debut, publie_au: p_fin }); return n; },
    ouvrir_conseil({ p_classe, p_periode }) {
      if (DB.__droits && !DB.__droits.admin && !(DB.__droits.classes_pp || []).includes(p_classe)) throw new Error('Le conseil de classe est animé par la direction ou le professeur principal.');
      let c = DB.conseils.find(x => x.classe_id === p_classe && x.periode_id === p_periode);
      if (!c) { c = { id: uid(), classe_id: p_classe, periode_id: p_periode, statut: 'en_cours', vue: 'classe', eleve_id: null, options: { rang: false, absences: true, appreciations: true }, revision: 0, debut: now(), fin: null, updated_at: now() }; DB.conseils.push(c); }
      return c.id; },
    piloter_conseil({ p_conseil, p_changements }) {
      const c = DB.conseils.find(x => x.id === p_conseil); if (!c) throw new Error('Conseil introuvable'); const j = p_changements || {};
      if ('eleve_id' in j) { if (j.eleve_id && !DB.eleves.some(e => e.id === j.eleve_id && e.classe_id === c.classe_id)) throw new Error('Cet élève n\'est pas dans la classe.'); c.eleve_id = j.eleve_id || null; }
      if (j.vue) c.vue = j.vue; if (j.options) c.options = { ...c.options, ...j.options }; if (j.statut) { c.statut = j.statut; c.fin = j.statut === 'termine' ? now() : null; }
      c.revision++; c.updated_at = now(); return { ...c }; },
    noter_conseil_eleve({ p_conseil, p_eleve, p_traite, p_a_revoir, p_remarque }) {
      let s = DB.conseil_eleves.find(x => x.conseil_id === p_conseil && x.eleve_id === p_eleve);
      if (!s) { s = { conseil_id: p_conseil, eleve_id: p_eleve, traite: false, a_revoir: false, remarque: null }; DB.conseil_eleves.push(s); }
      if (p_traite != null) s.traite = p_traite; if (p_a_revoir != null) s.a_revoir = p_a_revoir; if (p_remarque != null) s.remarque = p_remarque.trim() || null;
      DB.conseils.find(x => x.id === p_conseil).revision++; return null; },
    mes_droits_notes() { return DB.__droits || { admin: true, classes_pp: [], enseignements: [] }; },
    saisir_notes({ p_eval, p_lignes }) {
      const ev = DB.evaluations.find(e => e.id === p_eval); const per = DB.periodes.find(p => p.id === ev.periode_id);
      if (per && per.verrouillee) throw new Error('Période verrouillée : les notes ne peuvent plus être modifiées (voir la direction)');
      p_lignes.forEach(l => {
        const i = DB.notes.findIndex(n => n.evaluation_id === p_eval && n.eleve_id === l.eleve_id);
        if (!l.statut && !String(l.valeur ?? '').trim()) { if (i >= 0) DB.notes.splice(i, 1); return; }
        const st = l.statut || 'note'; let v = null;
        if (st === 'note') { v = Number(String(l.valeur).replace(',', '.')); if (Number.isNaN(v)) throw new Error('Note illisible'); if (v > Number(ev.bareme)) throw new Error('La note dépasse le barème (sur ' + ev.bareme + ')'); }
        const row = { id: uid(), evaluation_id: p_eval, eleve_id: l.eleve_id, statut: st, valeur: v, commentaire: l.commentaire || null };
        if (i >= 0) DB.notes[i] = row; else DB.notes.push(row);
      }); return p_lignes.length;
    },
    saisir_acquisitions({ p_eval, p_lignes }) {
      p_lignes.forEach(l => { const i = DB.acquisitions.findIndex(a => a.evaluation_id === p_eval && a.competence_id === l.competence_id && a.eleve_id === l.eleve_id);
        if (l.niveau == null) { if (i >= 0) DB.acquisitions.splice(i, 1); return; }
        const row = { id: uid(), evaluation_id: p_eval, competence_id: l.competence_id, eleve_id: l.eleve_id, niveau: Number(l.niveau) }; if (i >= 0) DB.acquisitions[i] = row; else DB.acquisitions.push(row); });
      return p_lignes.length;
    },
    moyennes_matieres({ p_classe, p_periode }) {
      const l = calcMoy(p_classe, p_periode); const par = {}; l.forEach(o => (par[o.enseignement_id] = par[o.enseignement_id] || []).push(o.moy));
      return l.map(o => { const v = par[o.enseignement_id]; return { eleve_id: o.eleve_id, enseignement_id: o.enseignement_id, matiere_id: o.matiere_id, moyenne: r2(o.moy), nb_notes: o.nb,
        moyenne_classe: r2(v.reduce((a, b) => a + b, 0) / v.length), minimum: r2(Math.min(...v)), maximum: r2(Math.max(...v)) }; });
    },
    moyennes_generales({ p_classe, p_periode }) {
      const g = {}; calcMoy(p_classe, p_periode).forEach(o => { const en = DB.enseignements.find(e => e.id === o.enseignement_id); const x = g[o.eleve_id] = g[o.eleve_id] || { s: 0, c: 0, nb: 0 }; x.s += o.moy * en.coefficient; x.c += en.coefficient; x.nb++; });
      const l = Object.entries(g).map(([id, x]) => ({ eleve_id: id, m: r2(x.s / x.c), nb: x.nb })).sort((a, b) => b.m - a.m);
      const ms = l.map(x => x.m); const moy = r2(ms.reduce((a, b) => a + b, 0) / (ms.length || 1));
      return l.map(x => ({ eleve_id: x.eleve_id, moyenne: x.m, nb_matieres: x.nb, rang: 1 + ms.filter(y => y > x.m).length, moyenne_classe: moy, minimum: Math.min(...ms), maximum: Math.max(...ms) }));
    },
    bilan_competences({ p_classe, p_periode }) {
      const m = {}; DB.acquisitions.forEach(a => { const ev = DB.evaluations.find(e => e.id === a.evaluation_id); const en = DB.enseignements.find(e => e.id === ev.enseignement_id);
        const el = DB.eleves.find(e => e.id === a.eleve_id); if (en.classe_id !== p_classe || el.classe_id !== p_classe || (p_periode && ev.periode_id !== p_periode)) return;
        const k = a.eleve_id + '|' + a.competence_id; (m[k] = m[k] || { eleve_id: a.eleve_id, competence_id: a.competence_id, v: [] }).v.push(a.niveau); });
      DB.bilans_competences.filter(b => b.periode_id === p_periode).forEach(b => { const k = b.eleve_id + '|' + b.competence_id; (m[k] = m[k] || { eleve_id: b.eleve_id, competence_id: b.competence_id, v: [] }).o = b.niveau; });
      return Object.values(m).map(x => { const moy = x.v.length ? x.v.reduce((a, b) => a + b, 0) / x.v.length : null; const prop = moy == null ? null : Math.round(moy);
        return { eleve_id: x.eleve_id, competence_id: x.competence_id, nb: x.v.length, moyenne: moy == null ? null : r2(moy), niveau_propose: prop, niveau_retenu: x.o ?? prop, modifie: x.o != null }; });
    },
  });
  // ---------- Faux service de connexion (comptes fictifs, mots de passe de test) ----------
  const AUTH = window.__AUTH = window.__AUTH || {};
  Object.assign(AUTH, { invocations: [], resets: [], mdp: null, opts: null,
    utilisateurs: AUTH.utilisateurs || (() => { try { return JSON.parse(localStorage.getItem('mock_auth_utilisateurs')); } catch { return null; } })() || {
      'prof@exemple.test': { id: '00000000-0000-0000-0000-0000000000c1', mdp: 'Test-Prof-2026', nom: 'Benali', prenom: 'Karim', roles: ['professeur'], facteurs: [] },
      'direction@exemple.test': { id: '00000000-0000-0000-0000-0000000000c2', mdp: 'Test-Direction-2026', nom: 'Directeur', prenom: 'Test', roles: ['direction', 'administrateur'], facteurs: [] } },
    minutes: AUTH.minutes ?? 30 });
  AUTH.comptes = AUTH.comptes || Object.values(AUTH.utilisateurs).map(u => ({ id: u.id, nom: u.nom, prenom: u.prenom, email: Object.keys(AUTH.utilisateurs).find(k => AUTH.utilisateurs[k] === u), roles: u.roles, actif: true, banni: false, double_auth: false, derniere_connexion: null }));
  const stock = () => AUTH.opts && AUTH.opts.auth && AUTH.opts.auth.storage;
  const lireSession = () => { try { return JSON.parse(stock().getItem(AUTH.opts.auth.storageKey)); } catch { return null; } };
  const ecrireSession = x => x ? stock().setItem(AUTH.opts.auth.storageKey, JSON.stringify(x)) : stock().removeItem(AUTH.opts.auth.storageKey);
  const garderMock = () => { try { localStorage.setItem('mock_auth_utilisateurs', JSON.stringify(AUTH.utilisateurs)); } catch { /* rien */ } };
  const userDe = sess => sess && Object.values(AUTH.utilisateurs).find(u => u.id === sess.user.id);
  const ok_ = data => Promise.resolve({ data, error: null }), ko_ = m => Promise.resolve({ data: null, error: { message: m } });
  const auth = {
    getSession: () => ok_({ session: lireSession() }),
    getUser: () => ok_({ user: (lireSession() || {}).user || null }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
    signInWithPassword: ({ email, password }) => { const u = AUTH.utilisateurs[email]; if (!u || u.mdp !== password) return ko_('Invalid login credentials');
      const sess = { access_token: 'jeton-test', user: { id: u.id, email }, aal: 'aal1' }; ecrireSession(sess); return ok_({ session: sess }); },
    signOut: () => { ecrireSession(null); return ok_(null); },
    resetPasswordForEmail: (email, o) => { AUTH.resets.push({ email, o }); return ok_({}); },
    updateUser: ({ password }) => { AUTH.mdp = password; return ok_({ user: (lireSession() || {}).user }); },
    mfa: {
      getAuthenticatorAssuranceLevel: () => { const sess = lireSession(), u = userDe(sess); return ok_({ currentLevel: sess ? sess.aal : null, nextLevel: u && u.facteurs.some(f => f.status === 'verified') ? 'aal2' : (sess ? sess.aal : null) }); },
      listFactors: () => { const u = userDe(lireSession()); const all = u ? u.facteurs : []; return ok_({ all, totp: all.filter(f => f.status === 'verified') }); },
      enroll: () => { const u = userDe(lireSession()); const f = { id: uid(), status: 'unverified', factor_type: 'totp' }; u.facteurs.push(f);
        return ok_({ id: f.id, type: 'totp', totp: { qr_code: 'data:image/svg+xml;utf-8,<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"></svg>', secret: 'JBSWY3DPEHPK3PXP', uri: 'otpauth://totp/test' } }); },
      unenroll: ({ factorId }) => { const u = userDe(lireSession()); u.facteurs = u.facteurs.filter(f => f.id !== factorId); return ok_({}); },
      challengeAndVerify: ({ factorId, code }) => { const sess = lireSession(), u = userDe(sess), f = u && u.facteurs.find(x => x.id === factorId);
        if (!f || code !== '123456') return ko_('Invalid TOTP code entered'); f.status = 'verified'; sess.aal = 'aal2'; ecrireSession(sess); garderMock(); return ok_({}); } } };
  const fonctions = { invoke: (nom, { body }) => { AUTH.invocations.push({ nom, body });
    if (body.email === 'existe@exemple.test') return Promise.resolve({ data: null, error: { message: 'Edge Function returned a non-2xx status code', context: { json: async () => ({ erreur: 'Un compte existe déjà avec cette adresse.' }) } } });
    const c = AUTH.comptes.find(x => x.id === body.user_id);
    if (body.action === 'inviter') { const id = uid(); AUTH.comptes.push({ id, nom: body.nom, prenom: body.prenom, email: body.email, roles: body.roles, actif: true, banni: false, double_auth: false, derniere_connexion: null }); return ok_({ ok: true, user_id: id, lien: 'https://exemple.test/auth/v1/verify?token=abc&type=invite' }); }
    if (body.action === 'desactiver' && c) c.actif = false; if (body.action === 'reactiver' && c) c.actif = true; if (body.action === 'reinitialiser_2fa' && c) c.double_auth = false;
    if (body.action === 'lien_mot_de_passe') return ok_({ ok: true, lien: 'https://exemple.test/auth/v1/verify?token=def&type=recovery' });
    return ok_({ ok: true }); } };
  Object.assign(RPC, {
    mon_compte() { const sess = lireSession(), u = userDe(sess); if (!u) return null;
      return { id: u.id, nom: u.nom, prenom: u.prenom, actif: true, roles: u.roles, double_auth_requise: u.roles.some(r => ['gestionnaire', 'administrateur', 'direction', 'cpe', 'vie_scolaire'].includes(r)), double_auth_ok: sess.aal === 'aal2', deconnexion_inactivite_min: AUTH.minutes }; },
    liste_comptes() { const sess = lireSession(), u = userDe(sess); if (!u || !u.roles.includes('direction') || sess.aal !== 'aal2') throw new Error('Réservé à l\'administration.'); return AUTH.comptes; },
    purger_donnees_expirees({ p_confirmer }) { const sess = lireSession(), u = userDe(sess); if (!u || !u.roles.includes('direction') || sess.aal !== 'aal2') throw new Error('Réservé à l\'administration (direction, administrateur).');
      const cats = AUTH.purge ? {} : { vie_scolaire: { presences: 12, absences_prevues: 2 }, notes: { notes: 30 }, journal: { journal_audit: 5 } }; const total = Object.values(cats).reduce((a, c) => a + Object.values(c).reduce((x, y) => x + y, 0), 0);
      if (p_confirmer) AUTH.purge = true;
      return { limites: { vie_scolaire: '2026-09-01', notes: '2026-09-01', journal: '2025-11-30T00:00:00Z' }, categories: cats, total, purge: !!p_confirmer }; } });
  DB.parametres.push(...[['conservation_vie_scolaire_annees', 0], ['conservation_notes_annees', 0], ['conservation_competences_annees', 2], ['conservation_punitions_annees', 0], ['conservation_sanctions_annees', 2],
    ['conservation_incidents_annees', 0], ['conservation_observations_annees', 0], ['conservation_infirmerie_annees', 0], ['conservation_eleves_partis_mois', 12], ['conservation_journal_mois', 12]].map(([cle, valeur]) => ({ cle, valeur })));

  // Étape 11 : accueil, agenda, planning, remplacements, services
  Object.assign(DB, { agenda_evenements: [], absences_professeurs: [], reglages_utilisateur: [] });
  const jourDe = iso => new Date(iso).toLocaleDateString('sv', { timeZone: 'Europe/Paris' });
  const ctx = id => { const e = DB.enseignements.find(x => x.id === id); return { e, cl: DB.classes.find(c => c.id === e.classe_id), m: DB.matieres.find(x => x.id === e.matiere_id) }; };
  const coursVue = c => { const x = ctx(c.enseignement_id); return { id: c.id, enseignement_id: x.e.id, classe_id: x.cl.id, classe: x.cl.nom, matiere: x.m.nom, groupe: null, debut: c.debut, fin: c.fin, salle: c.salle || null,
    annule: !!c.annule, motif_annulation: c.motif_annulation || null, suite: c.suite_non_assure || null, remplacant: c.remplacant_id ? 'Julie Martin' : null, je_remplace: false, titulaire: null, appel: false, cahier: false }; };
  Object.assign(RPC, {
    mon_planning({ p_du, p_au }) { if (!p_du || !p_au || p_au < p_du) throw new Error('Période invalide.');
      return DB.cours.filter(c => jourDe(c.debut) >= p_du && jourDe(c.debut) <= p_au).sort((a, b) => a.debut.localeCompare(b.debut)).map(coursVue); },
    noter_fiche_parents({ p_eleve, p_dire, p_demander, p_transmettre, p_traite }) {
      const v = x => (x || '').trim() || null, d = v(p_dire), q = v(p_demander), t = v(p_transmettre);
      DB.fiches_parents = DB.fiches_parents.filter(f => f.eleve_id !== p_eleve);
      if (d || q || t) DB.fiches_parents.push({ id: uid(), prof_id: 'moi', eleve_id: p_eleve, a_dire: d, a_demander: q, a_transmettre: t, traite: !!p_traite });
      return null; },
    accueil_chiffres() {
      const jp = iso => new Date(iso).toLocaleDateString('sv', { timeZone: 'Europe/Paris' }), auj = jp(new Date());
      const duJour = DB.cours.filter(c => !c.annule && jp(c.debut) === auj), ids = new Set(duJour.map(c => c.id));
      const nb = st => new Set(DB.presences.filter(p => ids.has(p.cours_id) && p.statut === st).map(p => p.eleve_id)).size;
      const manq = duJour.filter(c => new Date(c.debut) <= Date.now() - 600e3 && !DB.appels.some(a => a.cours_id === c.id && a.valide_a)).sort((a, b) => a.debut.localeCompare(b.debut))
        .map(c => { const e = DB.enseignements.find(x => x.id === c.enseignement_id) || {}; return { cours_id: c.id, debut: c.debut, fin: c.fin, classe: (DB.classes.find(x => x.id === e.classe_id) || {}).nom || '?', matiere: (DB.matieres.find(x => x.id === e.matiere_id) || {}).nom || '?' }; });
      return { jour: auj, absents: nb('absent'), retards: nb('retard'), coffre: DB.coffre_telephone.filter(t => t.jour === auj && t.depose_a && !t.restitue_a).length, eleves: DB.eleves.filter(e => !e.deleted_at).length, tous: true, appels_manquants: manq };
    },
    accueil_donnees() {
      const bulletins = DB.enseignements.slice(0, 2).map(e => { const x = ctx(e.id); const ev = DB.agenda_evenements.find(a => a.type === 'conseil' && a.classe_id === e.classe_id);
        return { enseignement_id: e.id, classe_id: e.classe_id, classe: x.cl.nom, matiere: x.m.nom, groupe: null, statut: 'ouvert', appreciations: 3, attendues: 8, evaluations: DB.evaluations.filter(v => v.enseignement_id === e.id).length, conseil: ev ? ev.debut : null }; });
      const cahiers = DB.cours.filter(c => !c.annule).slice(0, 3).map(c => { const v = coursVue(c); return { id: c.id, enseignement_id: v.enseignement_id, classe_id: v.classe_id, debut: c.debut, fin: c.fin, classe: v.classe, matiere: v.matiere, groupe: null }; });
      return { periode: { id: DB.periodes[0].id, libelle: 'Trimestre 1', debut: '2026-09-01', fin: '2026-11-30' }, semaine: 'A', bulletins,
        cahiers: { total: cahiers.length, liste: cahiers },
        remplacements: DB.cours.filter(c => c.remplacant_id).map(c => { const v = coursVue(c); return { id: c.id, debut: c.debut, fin: c.fin, classe: v.classe, matiere: v.matiere, etat: 'remplace', autre: 'Julie Martin' }; }),
        agenda: DB.agenda_evenements.map(e => ({ id: e.id, titre: e.titre, type: e.type, debut: e.debut, fin: e.fin, journee_entiere: e.journee_entiere, lieu: e.lieu, classe: (DB.classes.find(c => c.id === e.classe_id) || {}).nom || null })),
        fermetures: DB.fermetures.map(f => ({ debut: f.debut, fin: f.fin, motif: f.motif })) }; },
    remplacements_a_traiter({ p_du, p_au }) {
      const l = DB.cours.filter(c => jourDe(c.debut) >= p_du && jourDe(c.debut) <= p_au && (c.remplacant_id || c.suite_non_assure || c.absent_test)).map(c => { const v = coursVue(c);
        return { ...v, professeur_id: 'p1', professeur: 'Karim Benali', nature: c.absent_test ? 'formation' : null, etat: c.remplacant_id ? 'remplace' : c.suite_non_assure ? 'non_assure' : c.annule ? 'annule' : 'a_pourvoir',
          remplacant_id: c.remplacant_id || null, suite: c.suite_non_assure || null, note_suite: c.note_suite || null }; });
      return { cours: l, bilan: [{ id: 'p2', nom: 'Julie Martin', remplacements: DB.cours.filter(c => c.remplacant_id === 'p2').length, minutes: 55, cours_manques: 0, non_assures: 0 }] }; },
    profs_disponibles() { return [{ id: 'p2', nom: 'Martin', prenom: 'Julie', remplacements: 1, minutes: 55 }, { id: 'p1', nom: 'Benali', prenom: 'Karim', remplacements: 3, minutes: 165 }]; },
    declarer_suite_cours({ p_cours, p_suite, p_note }) { const c = DB.cours.find(x => x.id === p_cours);
      if (p_suite === null) { c.suite_non_assure = null; c.note_suite = null; if (/^Cours non assuré/.test(c.motif_annulation || '')) { c.annule = false; c.motif_annulation = null; } return null; }
      if (c.remplacant_id) throw new Error('Ce cours a un remplaçant : retirez d’abord le remplacement.');
      Object.assign(c, { suite_non_assure: p_suite, note_suite: p_note, annule: true, motif_annulation: 'Cours non assuré (' + p_suite + ')' }); return null; },
    services_professeurs() { return [{ id: 'p1', nom: 'Karim Benali', heures_hebdo: 6, enseignements: DB.enseignements.slice(0, 2).map(e => { const x = ctx(e.id);
      return { id: e.id, classe: x.cl.nom, matiere: x.m.nom, groupe: null, heures_hebdo: 3, sous_matieres: DB.sous_matieres.filter(s => s.enseignement_id === e.id).map(s => ({ libelle: s.libelle, coefficient: s.coefficient })), evaluations: { 1: DB.evaluations.filter(v => v.enseignement_id === e.id).length, 2: 0 } }; }),
      cours: { prevus_min: 6600, faits_min: 3300, annules_min: 55, remplaces_min: 110, assures_min: 55 } }]; } });

  // Étape 12 : rendus, visas, ressources, banque de QCM
  Object.assign(DB, { rendus_devoirs: [], visas_cahier: [], ressources_pedagogiques: [], qcm_banque: [], qcm_questions: [] });
  HOOKS.ressources_pedagogiques = o => { if (!/^https?:\/\/\S+$/.test(String(o.url || ''))) throw new Error('violates check constraint "ressources_pedagogiques_url_check"'); o.publie_le = o.publie_le || now(); return o; };
  HOOKS.qcm_banque = o => { o.auteur = o.auteur || null; o.auteur_nom = o.auteur_nom || 'Prof test'; o.partage = !!o.partage; o.updated_at = now(); return o; };
  HOOKS.qcm_questions = o => { const c = o.choix; if (!Array.isArray(c) || c.length < 2 || c.length > 6 || !c.some(x => x.correct)) throw new Error('Une question a de 2 à 6 choix.'); return o; };
  const elevesDuCours = id => { const c = DB.cours.find(x => x.id === id), e = DB.enseignements.find(x => x.id === c.enseignement_id); return DB.eleves.filter(x => x.classe_id === e.classe_id); };
  const visaDe = (ens, type) => { const v = DB.visas_cahier.filter(x => x.enseignement_id === ens && x.type === type).sort((a, b) => String(b.date_visa).localeCompare(String(a.date_visa)))[0]; return v ? { id: v.id, nom: v.nom_visa, date: v.date_visa, remarque: v.remarque || null } : null; };
  Object.assign(RPC, {
    definir_rendu({ p_cours, p_mode }) { const t = DB.cahier_textes.find(x => x.cours_id === p_cours); if (!t) throw new Error('Écris d\'abord le cahier de textes de ce cours.');
      if (!['aucun', 'papier', 'en_ligne'].includes(p_mode)) throw new Error('Mode de rendu inconnu.'); t.rendu_mode = p_mode;
      if (p_mode === 'aucun') for (let i = DB.rendus_devoirs.length - 1; i >= 0; i--) if (DB.rendus_devoirs[i].cours_id === p_cours) DB.rendus_devoirs.splice(i, 1); return null; },
    marquer_rendu({ p_cours, p_eleve, p_statut }) { const t = DB.cahier_textes.find(x => x.cours_id === p_cours); if (!t || (t.rendu_mode || 'aucun') === 'aucun') throw new Error('Le travail de ce cours n\'est pas à rendre.');
      const i = DB.rendus_devoirs.findIndex(x => x.cours_id === p_cours && x.eleve_id === p_eleve); if (!p_statut) { if (i >= 0) DB.rendus_devoirs.splice(i, 1); return null; }
      if (i >= 0) DB.rendus_devoirs[i].statut = p_statut; else DB.rendus_devoirs.push({ cours_id: p_cours, eleve_id: p_eleve, statut: p_statut }); return null; },
    rendus_cours({ p_cours }) { const t = DB.cahier_textes.find(x => x.cours_id === p_cours); if (!t) throw new Error('Rien n\'est saisi dans le cahier de textes pour ce cours.');
      return { mode: t.rendu_mode || 'aucun', devoirs: t.devoirs, pour: t.devoirs_pour, eleves: elevesDuCours(p_cours).map(e => ({ id: e.id, nom: e.nom, prenom: e.prenom, statut: (DB.rendus_devoirs.find(r => r.cours_id === p_cours && r.eleve_id === e.id) || {}).statut || null })) }; },
    travaux_a_rendre() { return DB.cahier_textes.filter(t => t.rendu_mode && t.rendu_mode !== 'aucun').map(t => { const c = DB.cours.find(x => x.id === t.cours_id), x = ctx(c.enseignement_id), r = DB.rendus_devoirs.filter(y => y.cours_id === c.id);
      return { cours_id: c.id, debut: c.debut, classe: x.cl.nom, matiere: x.m.nom, groupe: null, devoirs: t.devoirs, pour: t.devoirs_pour, mode: t.rendu_mode, eleves: elevesDuCours(c.id).length,
        rendus: r.filter(y => y.statut !== 'non_rendu').length, en_retard: r.filter(y => y.statut === 'en_retard').length, non_rendus: r.filter(y => y.statut === 'non_rendu').length }; }).sort((a, b) => b.debut.localeCompare(a.debut)); },
    etat_visas() { return DB.enseignements.map(e => { const x = ctx(e.id); const cs = DB.cahier_textes.filter(t => (DB.cours.find(c => c.id === t.cours_id) || {}).enseignement_id === e.id);
      return { id: e.id, classe: x.cl.nom, matiere: x.m.nom, groupe: null, professeur: 'Karim Benali', professeur_id: e.professeur_id, cahiers: cs.length, dernier_cahier: cs.length ? DB.cours.find(c => c.id === cs[0].cours_id).debut : null, direction: visaDe(e.id, 'direction'), inspecteur: visaDe(e.id, 'inspecteur') }; }); },
    viser_cahier({ p_ens, p_type, p_nom, p_date, p_remarque }) { if (!['direction', 'inspecteur'].includes(p_type)) throw new Error('Type de visa inconnu.');
      const d = p_date || new Date().toLocaleDateString('sv'); if (d > new Date().toLocaleDateString('sv')) throw new Error('La date du visa ne peut pas être dans le futur.');
      const nom = p_type === 'direction' ? 'Direction Test' : String(p_nom || '').trim(); if (!nom) throw new Error('Indique le nom de l\'inspecteur.');
      const id = uid(); DB.visas_cahier.push({ id, enseignement_id: p_ens, type: p_type, nom_visa: nom, date_visa: d, remarque: p_remarque || null }); return id; },
    retirer_visa({ p_id }) { const i = DB.visas_cahier.findIndex(x => x.id === p_id); if (i >= 0) DB.visas_cahier.splice(i, 1); return null; },
    copier_qcm({ p_id }) { const q = DB.qcm_banque.find(x => x.id === p_id); if (!q) throw new Error('Ce QCM n\'est pas disponible.'); const id = uid();
      DB.qcm_banque.push({ ...q, id, titre: q.titre + ' (copie)', partage: false, auteur: null, auteur_nom: 'Prof test', copie_de: q.id, updated_at: now() });
      DB.qcm_questions.filter(k => k.qcm_id === p_id).forEach(k => DB.qcm_questions.push({ ...k, id: uid(), qcm_id: id })); return id; },
  });

  // Étape 13 : résultats, orientation, stages, rencontres
  Object.assign(DB, { suivi_annuel_eleves: [], socle_brevet: [], brevet_fiches: [], pix_resultats: [], orientation_voeux: [], orientation_decisions: [], entreprises_stage: [], stages_eleves: [], rencontres_sessions: [], rencontres_rdv: [] });
  const anneeId = () => (DB.annees_scolaires.find(a => a.active) || {}).id;
  const unique = (t, o, cols) => { if (DB[t].some(x => cols.every(c => x[c] === o[c]))) throw new Error('duplicate key value violates unique constraint'); };
  const dossierHook = (t, cols) => o => { o.annee_id = o.annee_id || anneeId(); unique(t, o, cols); return o; };
  HOOKS.suivi_annuel_eleves = dossierHook('suivi_annuel_eleves', ['eleve_id', 'annee_id']);
  HOOKS.brevet_fiches = dossierHook('brevet_fiches', ['eleve_id', 'annee_id']);
  HOOKS.socle_brevet = dossierHook('socle_brevet', ['eleve_id', 'annee_id', 'composante']);
  HOOKS.orientation_voeux = dossierHook('orientation_voeux', ['eleve_id', 'annee_id', 'phase', 'rang']);
  HOOKS.orientation_decisions = dossierHook('orientation_decisions', ['eleve_id', 'annee_id', 'phase']);
  HOOKS.stages_eleves = o => { o.annee_id = o.annee_id || anneeId(); unique('stages_eleves', o, ['eleve_id', 'annee_id', 'type']); if (o.fin < o.debut || (new Date(o.fin) - new Date(o.debut)) / 864e5 > 60) throw new Error('new row for relation "stages_eleves" violates check constraint "stages_eleves_check"'); return o; };
  HOOKS.pix_resultats = o => { o.annee_id = o.annee_id || anneeId(); unique('pix_resultats', o, ['eleve_id', 'type', 'date_passage']); if (o.date_passage > new Date().toLocaleDateString('sv')) throw new Error('violates check constraint'); return o; };
  HOOKS.entreprises_stage = o => { if (o.contact_tel && !/^[0-9 +().-]{6,30}$/.test(o.contact_tel)) throw new Error('violates check constraint "contact_tel"'); if (o.contact_mail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(o.contact_mail)) throw new Error('violates check constraint "contact_mail"'); return o; };
  HOOKS.rencontres_sessions = o => { o.duree_min = o.duree_min || 10; return o; };
  const dossier = eleve => { const a = anneeId(), f = (t, c) => DB[t].filter(x => x.eleve_id === eleve && x.annee_id === a && (!c || c(x)));
    const suivi = f('suivi_annuel_eleves')[0], socle = f('socle_brevet'), brevet = f('brevet_fiches')[0];
    return [{ annee_id: a, libelle: '2026-2027', active: true, suivi: suivi ? { redoublant: suivi.redoublant, etablissement_precedent: suivi.etablissement_precedent || null, projet_accompagnement: suivi.projet_accompagnement, observations: suivi.observations || null } : null,
      brevet: brevet ? { voie: brevet.voie, observations: brevet.observations || null } : null,
      socle: socle.length ? { composantes: Object.fromEntries(socle.map(x => [x.composante, x.niveau])), total: socle.reduce((t, x) => t + ({ 1: 10, 2: 25, 3: 40, 4: 50 }[x.niveau]), 0), nb: socle.length } : null,
      pix: f('pix_resultats').sort((x, y) => x.date_passage.localeCompare(y.date_passage)).map(p => ({ id: p.id, type: p.type, date: p.date_passage, score: p.score ?? null, niveau_global: p.niveau_global ?? null, niveaux: p.niveaux || null })),
      voeux: f('orientation_voeux').map(v => ({ id: v.id, phase: v.phase, rang: v.rang, voie: v.voie, precision: v.precision || null })),
      decisions: f('orientation_decisions').map(d => ({ id: d.id, phase: d.phase, proposition_conseil: d.proposition_conseil || null, avis_conseil: d.avis_conseil || null, decision: d.decision || null, decision_le: d.decision_le || null })) }]; };
  const creneauxDe = (se, prof) => { const m = h => { const [a, b] = h.split(':'); return +a * 60 + +b; }, d = m(se.debut), f = m(se.fin), out = [];
    for (let t = d; t + se.duree_min <= f; t += se.duree_min) { const h = String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); const r = DB.rencontres_rdv.find(x => x.session_id === se.id && x.professeur_id === prof && x.creneau.slice(0, 5) === h && x.statut !== 'annule'); const e = r && DB.eleves.find(x => x.id === r.eleve_id);
      out.push({ creneau: h, rdv_id: r ? r.id : null, pris: !!r, statut: r ? r.statut : null, eleve: e ? e.nom + ' ' + e.prenom : null, note: r ? r.note || null : null }); } return out; };
  Object.assign(RPC, {
    tableau_resultats({ p_classe }) { const a = anneeId(); return DB.eleves.filter(e => e.classe_id === p_classe).map((e, i) => { const s = DB.suivi_annuel_eleves.find(x => x.eleve_id === e.id && x.annee_id === a), so = DB.socle_brevet.filter(x => x.eleve_id === e.id && x.annee_id === a);
      return { eleve_id: e.id, nom: e.nom, prenom: e.prenom, moyenne: 15 - i * 0.5, rang: i + 1, nb_matieres: 2, redoublant: !!(s && s.redoublant), etablissement_precedent: s ? s.etablissement_precedent || null : null, projet_accompagnement: s ? s.projet_accompagnement : 'aucun',
        socle_composantes: so.length, socle_total: so.length ? so.reduce((t, x) => t + ({ 1: 10, 2: 25, 3: 40, 4: 50 }[x.niveau]), 0) : null }; }); },
    fiche_suivi_eleve({ p_eleve }) { const e = DB.eleves.find(x => x.id === p_eleve), c = DB.classes.find(x => x.id === e.classe_id); return { eleve: { id: e.id, nom: e.nom, prenom: e.prenom, classe: c.nom, niveau: c.niveau }, annees: dossier(p_eleve) }; },
    planifier_rdv({ p_session, p_prof, p_eleve, p_creneau, p_statut }) { const se = DB.rencontres_sessions.find(x => x.id === p_session);
      if (!creneauxDe(se, p_prof).some(c => c.creneau === String(p_creneau).slice(0, 5))) throw new Error('Ce créneau n\'est pas dans la plage de la rencontre.');
      if (DB.rencontres_rdv.some(x => x.session_id === p_session && x.professeur_id === p_prof && x.creneau.slice(0, 5) === String(p_creneau).slice(0, 5) && x.statut !== 'annule')) throw new Error('Ce créneau est déjà pris pour ce professeur.');
      if (DB.rencontres_rdv.some(x => x.session_id === p_session && x.eleve_id === p_eleve && x.creneau.slice(0, 5) === String(p_creneau).slice(0, 5) && x.statut !== 'annule')) throw new Error('Cette famille a déjà un rendez-vous à cette heure.');
      const id = uid(); DB.rencontres_rdv.push({ id, session_id: p_session, professeur_id: p_prof, eleve_id: p_eleve, creneau: p_creneau, statut: p_statut || 'confirme', note: null }); return id; },
    changer_rdv({ p_id, p_statut, p_note }) { Object.assign(DB.rencontres_rdv.find(x => x.id === p_id), { statut: p_statut, note: p_note || null }); return null; },
    retirer_rdv({ p_id }) { const i = DB.rencontres_rdv.findIndex(x => x.id === p_id); if (i >= 0) DB.rencontres_rdv.splice(i, 1); return null; },
    creneaux_rencontre({ p_session, p_prof }) { return creneauxDe(DB.rencontres_sessions.find(x => x.id === p_session), p_prof); },
  });

  // Étape 14 : annuaire, responsables légaux, réglages de notification
  Object.assign(DB, { responsables_legaux: [], eleve_responsables: [], reglages_notifications: [] });
  HOOKS.reglages_notifications = o => { if (Array.isArray(o.jours_repos) && o.jours_repos.some(j => j < 1 || j > 7)) throw new Error('violates check constraint "reglages_notifications_jours_repos_check"'); o.actives = o.actives !== false; return o; };
  HOOKS.responsables_legaux = o => { if (o.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(o.email)) throw new Error('violates check constraint "responsables_legaux_email_check"'); return o; };
  Object.assign(RPC, {
    enregistrer_orientation({ p_eleve, p_phase, p_voeux, p_proposition, p_avis, p_decision, p_decision_le, p_avec_decision }) {
      const an = anneeId(); if (!['provisoire', 'definitif'].includes(p_phase) || !Array.isArray(p_voeux) || p_voeux.length !== 3) throw new Error('Appel invalide.');
      p_voeux.forEach((v, i) => { const k = x => x.eleve_id === p_eleve && x.annee_id === an && x.phase === p_phase && x.rang === i + 1, ix = DB.orientation_voeux.findIndex(k);
        if (!v) { if (ix >= 0) DB.orientation_voeux.splice(ix, 1); } else if (ix >= 0) DB.orientation_voeux[ix].voie = v; else DB.orientation_voeux.push({ id: uid(), eleve_id: p_eleve, annee_id: an, phase: p_phase, rang: i + 1, voie: v }); });
      const d = DB.orientation_decisions.find(x => x.eleve_id === p_eleve && x.annee_id === an && x.phase === p_phase), vide = !p_proposition && !p_avis && (!p_avec_decision || (!p_decision && !p_decision_le));
      if (d || !vide) { const v = { proposition_conseil: p_proposition || null, avis_conseil: p_avis || null }; if (p_avec_decision) { v.decision = p_decision || null; v.decision_le = p_decision_le || null; }
        if (d) Object.assign(d, v); else DB.orientation_decisions.push({ id: uid(), eleve_id: p_eleve, annee_id: an, phase: p_phase, decision: null, decision_le: null, ...v }); }
      return null; },
    annuaire_equipe() { return [{ id: 'p-1', nom: 'Martin', prenom: 'Léa', roles: ['professeur', 'professeur_principal'], matieres: ['Mathématiques'], classes: ['5e A'], pp_classes: ['5e A'] },
      { id: 'p-2', nom: 'Durand', prenom: 'Paul', roles: ['cpe'], matieres: [], classes: [], pp_classes: [] }]; },
    responsables_eleve({ p_eleve }) { return DB.eleve_responsables.filter(l => l.eleve_id === p_eleve).map(l => { const r = DB.responsables_legaux.find(x => x.id === l.responsable_id) || {};
      return { lien_id: l.id, responsable_id: r.id, nom: r.nom, prenom: r.prenom, lien: l.lien, principal: l.principal, autorite_parentale: l.autorite_parentale, contact_urgence: l.contact_urgence, telephone: r.telephone || null, telephone2: r.telephone2 || null, email: r.email || null, adresse: r.adresse || null }; })
      .sort((a, b) => Number(b.principal) - Number(a.principal)); },
    lier_responsable({ p_eleve, p_resp, p_lien, p_principal, p_autorite, p_urgence }) {
      if (!['pere', 'mere', 'tuteur', 'tutrice', 'grand_parent', 'autre'].includes(p_lien)) throw new Error('Lien inconnu.');
      if (p_principal) DB.eleve_responsables.filter(l => l.eleve_id === p_eleve && l.responsable_id !== p_resp).forEach(l => { l.principal = false; });
      const ex = DB.eleve_responsables.find(l => l.eleve_id === p_eleve && l.responsable_id === p_resp), v = { lien: p_lien, principal: !!p_principal, autorite_parentale: p_autorite !== false, contact_urgence: !!p_urgence };
      if (ex) { Object.assign(ex, v); return ex.id; } const id = uid(); DB.eleve_responsables.push({ id, eleve_id: p_eleve, responsable_id: p_resp, ...v }); return id; },
  });

  // Étape 15 : espace familles (parents)
  Object.assign(DB, { justifications_familles: [] });
  DB.parametres.push({ cle: 'familles_ouvert', valeur: false }, { cle: 'bulletin_publie_familles', valeur: false }, { cle: 'familles_justification_en_ligne', valeur: true },
    { cle: 'familles_moyenne_classe', valeur: false }, { cle: 'familles_voir_punitions', valeur: false });
  const pBool = k => { const p = DB.parametres.find(x => x.cle === k); return !!p && (p.valeur === true || p.valeur === 'true'); };
  const MOTIFS_F = ['Maladie de l’élève', 'Réunion solennelle de famille', 'Autre motif'];
  const moiF = () => userDe(lireSession());
  const parentDe = el => { const u = moiF(); return !!u && u.roles.includes('parent') && DB.responsables_legaux.some(r => r.profil_id === u.id && DB.eleve_responsables.some(l => l.responsable_id === r.id && l.eleve_id === el && l.autorite_parentale !== false)); };
  const lectureF = el => { const u = moiF(); if (!u) return true; if (u.roles.includes('parent')) { if (!pBool('familles_ouvert') || !parentDe(el)) throw new Error('Accès refusé'); return true; } return true; };
  const jpF = iso => new Date(iso).toLocaleDateString('sv', { timeZone: 'Europe/Paris' });
  const coursEleve = el => { const e = DB.eleves.find(x => x.id === el); return DB.cours.filter(c => (DB.enseignements.find(x => x.id === c.enseignement_id) || {}).classe_id === (e || {}).classe_id); };
  const matDe = c => (DB.matieres.find(m => m.id === (DB.enseignements.find(x => x.id === c.enseignement_id) || {}).matiere_id) || {}).nom || '?';
  Object.assign(RPC, {
    mes_enfants() { const u = moiF(), par = !!u && u.roles.includes('parent');
      const enfants = par && pBool('familles_ouvert') ? DB.eleves.filter(e => parentDe(e.id)).map(e => ({ id: e.id, nom: e.nom, prenom: e.prenom, classe: (DB.classes.find(c => c.id === e.classe_id) || {}).nom, niveau: null })) : [];
      return { ouvert: pBool('familles_ouvert'), apercu: !par, reglages: { justification: pBool('familles_justification_en_ligne'), moyenne_classe: pBool('familles_moyenne_classe'), punitions: pBool('familles_voir_punitions'), motifs: MOTIFS_F }, enfants }; },
    famille_edt({ p_eleve, p_du, p_au }) { lectureF(p_eleve);
      return coursEleve(p_eleve).filter(c => jpF(c.debut) >= p_du && jpF(c.debut) <= p_au).sort((a, b) => a.debut.localeCompare(b.debut))
        .map(c => ({ id: c.id, debut: c.debut, fin: c.fin, matiere: matDe(c), professeur: 'Karim Benali', remplace: !!c.remplacant_id && !c.annule, salle: c.salle || null, annule: !!c.annule, devoirs: DB.cahier_textes.some(t => t.cours_id === c.id && t.devoirs) })); },
    famille_notes({ p_eleve }) { lectureF(p_eleve);
      return { periodes: DB.periodes.map(p => ({ id: p.id, libelle: p.libelle, debut: p.debut, fin: p.fin })),
        notes: DB.notes.filter(n => n.eleve_id === p_eleve).map(n => ({ n, ev: DB.evaluations.find(e => e.id === n.evaluation_id) })).filter(x => x.ev && x.ev.visible_familles)
          .map(({ n, ev }) => ({ id: ev.id, date: ev.date_eval, periode_id: ev.periode_id, matiere: (DB.matieres.find(m => m.id === (DB.enseignements.find(e => e.id === ev.enseignement_id) || {}).matiere_id) || {}).nom, titre: ev.titre, type: ev.type || 'devoir',
            bareme: ev.bareme || 20, coefficient: ev.coefficient || 1, statut: n.statut || 'note', valeur: n.valeur, moyenne_classe: null })).sort((a, b) => String(b.date).localeCompare(String(a.date))) }; },
    famille_vie_scolaire({ p_eleve }) { lectureF(p_eleve);
      const ev = DB.presences.filter(p => p.eleve_id === p_eleve && ['absent', 'retard'].includes(p.statut) && DB.appels.some(a => a.cours_id === p.cours_id && a.valide_a)).map(p => { const c = DB.cours.find(x => x.id === p.cours_id);
        const d = DB.justifications_familles.filter(j => j.presence_id === p.id).slice(-1)[0];
        return { id: p.id, debut: c.debut, fin: c.fin, matiere: matDe(c), statut: p.statut, minutes_retard: p.minutes_retard || null, etat: p.justifiee ? 'justifiee' : p.justifie_a ? 'non_justifiee' : 'a_justifier', motif: p.justifiee || p.justifie_a ? p.motif || null : null,
          demande: d ? { statut: d.statut, motif: d.motif, reponse: d.reponse || null, envoye_le: d.created_at } : null }; }).sort((a, b) => b.debut.localeCompare(a.debut));
      return { evenements: ev, demi_journees: new Set(ev.filter(x => x.statut === 'absent').map(x => jpF(x.debut) + (new Date(x.debut).getHours() < 12 ? 'M' : 'A'))).size, non_justifiees: ev.filter(x => x.statut === 'absent' && x.etat !== 'justifiee').length,
        retards: ev.filter(x => x.statut === 'retard').length, punitions: pBool('familles_voir_punitions') ? DB.punitions.filter(p => p.eleve_id === p_eleve).map(p => ({ date: p.created_at, nature: p.nature || 'punition', type: p.type, motif: p.motif, statut: p.statut, echeance: p.echeance || null })) : null }; },
    demander_justification({ p_eleve, p_presences, p_motif, p_commentaire }) {
      if (!parentDe(p_eleve) || !pBool('familles_ouvert')) throw new Error('Réservé aux responsables légaux de l’élève.');
      if (!pBool('familles_justification_en_ligne')) throw new Error('La justification en ligne n’est pas ouverte : contactez la vie scolaire.');
      if (!MOTIFS_F.includes(p_motif)) throw new Error('Motif non reconnu.'); if (p_motif === 'Autre motif' && !String(p_commentaire || '').trim()) throw new Error('Précisez le motif.');
      let n = 0; p_presences.forEach(id => { if (DB.justifications_familles.some(j => j.presence_id === id && j.statut === 'en_attente')) return; n++;
        DB.justifications_familles.push({ id: uid(), eleve_id: p_eleve, presence_id: id, auteur_id: moiF().id, motif: p_motif, commentaire: p_commentaire || null, statut: 'en_attente', created_at: now() }); });
      return n; },
    justifications_en_attente() { return DB.justifications_familles.filter(j => j.statut === 'en_attente').map(j => { const p = DB.presences.find(x => x.id === j.presence_id), c = DB.cours.find(x => x.id === p.cours_id), e = DB.eleves.find(x => x.id === j.eleve_id);
      return { id: j.id, eleve_id: e.id, eleve: e.nom + ' ' + e.prenom, classe: (DB.classes.find(x => x.id === e.classe_id) || {}).nom, debut: c.debut, fin: c.fin, matiere: matDe(c), statut: p.statut, minutes_retard: p.minutes_retard || null, motif: j.motif, commentaire: j.commentaire, auteur: 'Parent Test', envoye_le: j.created_at }; }); },
    traiter_justifications({ p_ids, p_accepter, p_reponse }) { if (!p_accepter && !String(p_reponse || '').trim()) throw new Error('Indiquez la raison du refus (elle est visible de la famille).');
      let n = 0; DB.justifications_familles.filter(j => p_ids.includes(j.id) && j.statut === 'en_attente').forEach(j => { n++; j.statut = p_accepter ? 'acceptee' : 'refusee'; j.reponse = p_reponse || null;
        if (p_accepter) { const p = DB.presences.find(x => x.id === j.presence_id); p.justifiee = true; p.motif = j.motif; p.justifie_a = now(); } }); return n; },
    famille_carnet({ p_eleve }) { lectureF(p_eleve); return DB.carnet_messages.filter(m => m.eleve_id === p_eleve && m.visible_famille !== false).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
      .map(m => ({ id: m.id, date: m.created_at, categorie: m.categorie || 'Information', objet: m.objet, texte: m.texte, auteur: 'Prof Test', version: m.updated_at || 'v1', vu_le: m.lu_famille_a || null, vu_par: m.lu_famille_par ? 'Nadia Amrani' : null })); },
    famille_carnet_vu({ p_message, p_version }) { const m = DB.carnet_messages.find(x => x.id === p_message); if (!m || !parentDe(m.eleve_id)) throw new Error('Réservé aux responsables légaux de l’élève.');
      if (m.lu_famille_a) return false; if (p_version !== (m.updated_at || 'v1')) throw new Error('Ce message a été modifié entre-temps : relisez-le avant de confirmer.'); m.lu_famille_a = now(); m.lu_famille_par = moiF().id; return true; },
    famille_bulletins({ p_eleve }) { lectureF(p_eleve); const e = DB.eleves.find(x => x.id === p_eleve);
      return pBool('bulletin_publie_familles') ? DB.periodes.filter(p => DB.bulletins_periode.some(b => b.classe_id === e.classe_id && b.periode_id === p.id && b.statut === 'publie')).map(p => ({ id: p.id, libelle: p.libelle, debut: p.debut, fin: p.fin, publie_le: now() })) : []; },
    famille_bulletin({ p_eleve, p_periode }) { lectureF(p_eleve); const e = DB.eleves.find(x => x.id === p_eleve), cl = DB.classes.find(c => c.id === e.classe_id), per = DB.periodes.find(p => p.id === p_periode);
      const ens = DB.enseignements.filter(x => x.classe_id === e.classe_id);
      return { etablissement: { nom: 'Collège Test', adresse: '' }, classe: { id: cl.id, nom: cl.nom, prof_principal: null }, periode: { ...per, annee: '2026-2027' }, statut: 'publie', afficher_rang: true, moyenne_classe: 12, effectif: 8,
        enseignements: ens.map(x => ({ id: x.id, matiere: (DB.matieres.find(m => m.id === x.matiere_id) || {}).nom, professeur: null, moyenne_classe: 12 })),
        eleves: [{ id: e.id, nom: e.nom, prenom: e.prenom, moyenne: 13.5, rang: 3, resultats: Object.fromEntries(ens.map(x => [x.id, { moyenne: 13.5, appreciation: 'Bon trimestre.' }])), absences: { demi_journees: 2, non_justifiees: 1, retards: 1 },
          generale: 'Trimestre sérieux.', mention: 'Encouragements', competences: [], parcours: [], engagements: [] }] }; },
    famille_accueil({ p_eleve }) { lectureF(p_eleve); const a = jpF(new Date()), cs = RPC.famille_edt({ p_eleve, p_du: a, p_au: a }), vs = RPC.famille_vie_scolaire({ p_eleve });
      return { jour: cs.length ? a : null, cours: cs, devoirs: [], notes: RPC.famille_notes({ p_eleve }).notes.slice(0, 5), a_justifier: vs.evenements.filter(x => x.etat === 'a_justifier' && !(x.demande && x.demande.statut === 'en_attente')).length,
        demandes_en_attente: vs.evenements.filter(x => x.demande && x.demande.statut === 'en_attente').length, carnet_non_lus: DB.carnet_messages.filter(m => m.eleve_id === p_eleve && m.visible_famille !== false && !m.lu_famille_a).length,
        bulletins: RPC.famille_bulletins({ p_eleve }).length }; } });
  const respEleve0 = RPC.responsables_eleve;
  RPC.responsables_eleve = a => respEleve0(a).map(r => { const x = DB.responsables_legaux.find(y => y.id === r.responsable_id) || {}, c = x.profil_id && AUTH.comptes.find(k => k.id === x.profil_id);
    return { ...r, compte: x.profil_id ? { id: x.profil_id, actif: c ? c.actif !== false : true } : null }; });
  const invoquer0 = fonctions.invoke;
  fonctions.invoke = (nom, o) => { const b = o.body;
    if (b.action !== 'inviter_parent') return invoquer0(nom, o);
    AUTH.invocations.push({ nom, body: b });
    const r = DB.responsables_legaux.find(x => x.id === b.responsable_id); if (!r || r.profil_id || !r.email || b.email !== r.email) return Promise.resolve({ data: null, error: { message: 'non-2xx', context: { json: async () => ({ erreur: 'Ce responsable a déjà un accès.' }) } } });
    const id = uid(); r.profil_id = id; AUTH.comptes.push({ id, nom: r.nom, prenom: r.prenom, email: r.email, roles: ['parent'], actif: true, banni: false, double_auth: false, derniere_connexion: null });
    return ok_({ ok: true, user_id: id, lien: 'https://exemple.test/auth/v1/verify?token=parent&type=invite' }); };
  const client = {
    auth, functions: fonctions,
    from: t => new Q(t),
    rpc: (n, a) => Promise.resolve().then(() => {
      window.__appels_rpc.push(n);
      if (offline()) return { data: null, error: ERR };
      if (!RPC[n]) return { data: null, error: { message: 'rpc inconnue ' + n } };
      try { return { data: RPC[n](a || {}), error: null }; } catch (e) { return { data: null, error: { message: e.message } }; }
    }),
  };
  window.supabase = { createClient: (u, k, o) => {
    if (o.auth.persistSession === false) return { auth: { signInWithPassword: ({ email, password }) => { const x = AUTH.utilisateurs[email]; return x && x.mdp === password ? ok_({}) : ko_('Invalid login credentials'); }, signOut: () => ok_(null) } };   // vérification du mot de passe actuel
    AUTH.opts = o;
    if (o.auth.detectSessionInUrl && /access_token=/.test(location.hash)) ecrireSession({ access_token: 'jeton-lien', user: { id: '00000000-0000-0000-0000-0000000000c1', email: 'prof@exemple.test' }, aal: 'aal1' });   // comme la vraie librairie : le lien ouvre la session
    return client; } };
})();
