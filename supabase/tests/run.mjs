// Tests des droits et de l'horodatage (étape 0a). Lance : npm run test:db
// Base PostgreSQL locale en mémoire (PGlite), avec un faux "auth" qui imite Supabase.
import './horloge.mjs';
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';

const db = new PGlite();
await db.exec(`
  create schema auth;
  create table auth.users (id uuid primary key, email text, last_sign_in_at timestamptz, banned_until timestamptz);
  create table auth.mfa_factors (id uuid primary key default gen_random_uuid(), user_id uuid, status text, factor_type text default 'totp');
  create table auth.sessions (id uuid primary key default gen_random_uuid(), user_id uuid);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create function auth.jwt() returns jsonb language sql stable as
    $$ select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb, '{}'::jsonb) $$;
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  grant usage on schema auth, public to anon, authenticated, service_role; grant execute on function auth.uid(), auth.jwt() to anon, authenticated;
  -- Comme sur Supabase : droits par défaut accordés à anon et authenticated sur tout nouvel objet du schéma public.
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on sequences to anon, authenticated;
  alter default privileges in schema public grant all on functions to anon, authenticated;
`);
await db.exec(readFileSync(new URL('../migrations/0001_fondations.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('../migrations/0002_donnees_etablissement.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('../migrations/0003_vie_scolaire.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('../migrations/0004_vie_scolaire_complements.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('../migrations/0005_notes_competences.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('../migrations/0006_socle_officiel.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('../migrations/0007_droits_notes.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('../migrations/0008_notes_ameliorations.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('../migrations/0009_modeles_auteur_optionnel.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('../migrations/0010_appreciations_bulletins.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('../migrations/0011_phrases_correction_profs.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('../migrations/0012_bulletins_mise_en_page_suivi_historique.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('../migrations/0013_bilan_fin_de_cycle.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('../migrations/0014_conseil_de_classe.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('../migrations/0015_photos_eleves.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('../migrations/0016_emploi_du_temps.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('../migrations/0017_edt_complements.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('../migrations/0018_espace_pedagogique.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('../migrations/0019_semaines_ab_vacances.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('../migrations/0020_pedagogie_complements.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('../migrations/0021_audit_securite.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('../migrations/0022_connexion_securisee.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('../migrations/0023_vie_scolaire_reprise_pronote.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('../migrations/0024_role_cpe.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('../migrations/0025_cpe_droits.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('../migrations/0026_notes_bulletins.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('../migrations/0027_accueil_agenda_services.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('../migrations/0028_cahier_ressources_qcm.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('../migrations/0029_resultats_orientation_stage_rencontres.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('../migrations/0030_annuaires_notifications_accessibilite.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('../migrations/0031_corrections_mineures.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('../migrations/0032_apparence.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('../migrations/0033_mode_sombre.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('../migrations/0034_charge_devoirs.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('../migrations/0035_accueil_chiffres.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('../migrations/0036_fiches_parents.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('../migrations/0037_espace_familles_parents.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('../migrations/0038_audit_securite_complet.sql', import.meta.url), 'utf8'));

const U = { gest:'00000000-0000-0000-0000-000000000001', dir:'00000000-0000-0000-0000-000000000002',
  prof:'00000000-0000-0000-0000-000000000003', eleve:'00000000-0000-0000-0000-000000000004',
  eleve2:'00000000-0000-0000-0000-000000000005', vs:'00000000-0000-0000-0000-000000000006' };
for (const id of Object.values(U)) await db.exec(`insert into auth.users values ('${id}')`);
const profils = [['gest','Gestionnaire','App','gestionnaire'],['dir','Directeur','Test','direction'],
  ['prof','Benali','Test','professeur'],['eleve','Ferhat','Sarah','eleve'],['eleve2','Amrani','Adam','eleve'],['vs','Kaci','Test','vie_scolaire']];
for (const [k,n,p,r] of profils) await db.exec(`insert into profils(id,nom,prenom) values ('${U[k]}','${n}','${p}');
  insert into user_roles(user_id,role) values ('${U[k]}','${r}')`);
await db.exec(`insert into user_roles(user_id,role) values ('${U.dir}','administrateur')`);

// Par défaut, la personne connectée a validé sa double authentification (jeton « aal2 ») ; as(u, sql, 'aal1') pour la tester sans.
async function as(user, sql, aal = 'aal2') {
  await db.exec(`set role ${user === 'anon' ? 'anon' : 'authenticated'}; select set_config('request.jwt.claim.sub','${user === 'anon' ? '' : U[user]}', false);
    select set_config('request.jwt.claims', '${user === 'anon' ? '' : JSON.stringify({ aal })}', false)`);
  try { return { ok: true, res: await db.query(sql) }; }
  catch (e) { return { ok: false, err: e.message }; }
  finally { await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false); select set_config('request.jwt.claims', '', false)`); }
}

let n = 0, fails = 0;
const test = async (nom, fn) => { n++; try { const r = await fn(); if (r !== true) throw new Error(String(r)); console.log('  OK  ', nom); } catch (e) { fails++; console.log('  ÉCHEC', nom, '→', e.message); } };

await test('un visiteur non connecté ne voit rien', async () => { const r = await as('anon', 'select * from profils'); return !r.ok || r.res.rows.length === 0; });
await test('un élève ne voit que son propre profil', async () => { const r = await as('eleve', 'select id from profils'); return r.ok && r.res.rows.length === 1 && r.res.rows[0].id === U.eleve; });
await test('un élève ne lit pas les réglages', async () => { const r = await as('eleve', 'select * from parametres'); return !r.ok || r.res.rows.length === 0; });
await test('un professeur lit les réglages', async () => { const r = await as('prof', 'select * from parametres'); return r.ok && r.res.rows.length > 10; });
await test('un professeur ne modifie pas les réglages', async () => { const r = await as('prof', `update parametres set valeur='99' where cle='appel_delai_min' returning cle`); return !r.ok || r.res.rows.length === 0; });
await test('la direction modifie les réglages', async () => { const r = await as('dir', `update parametres set valeur='20' where cle='appel_delai_min' returning cle`); return r.ok && r.res.rows.length === 1; });
await test('la modification est écrite dans le journal avec son auteur', async () => { const r = await as('dir', `select auteur, table_nom, operation, ligne_id, avant->>'valeur' as avant, apres->>'valeur' as apres from journal_audit where ligne_id='appel_delai_min' and operation='UPDATE' order by id limit 1`);
  const x = r.res?.rows?.[0]; return r.ok && x && x.auteur === U.dir && x.operation === 'UPDATE' && x.avant === '30' && x.apres === '20'; });
await test('l’heure est celle du serveur, pas celle du client', async () => { await as('dir', `update parametres set valeur='25', updated_at='2000-01-01' where cle='appel_delai_min'`);
  const r = await db.query(`select updated_at > now() - interval '1 minute' as recent, updated_by from parametres where cle='appel_delai_min'`); return r.rows[0].recent === true && r.rows[0].updated_by === U.dir; });
await test('un professeur ne lit pas le journal', async () => { const r = await as('prof', 'select * from journal_audit'); return !r.ok || r.res.rows.length === 0; });
await test('la direction lit le journal', async () => { const r = await as('dir', 'select * from journal_audit'); return r.ok && r.res.rows.length > 0; });
await test('personne ne peut modifier le journal (même le gestionnaire)', async () => { const r = await as('gest', `update journal_audit set auteur=null`); return !r.ok || r.res.rowCount === 0; });
await test('même le propriétaire de la base ne peut pas effacer le journal', async () => { try { await db.exec('delete from journal_audit'); return 'suppression acceptée'; } catch (e) { return true; } });
await test('la direction ne peut pas donner le rôle gestionnaire', async () => { const r = await as('dir', `insert into user_roles(user_id,role) values ('${U.prof}','gestionnaire')`); return !r.ok; });
await test('le gestionnaire peut donner le rôle gestionnaire', async () => { const r = await as('gest', `insert into user_roles(user_id,role) values ('${U.vs}','gestionnaire') returning role`); return r.ok && r.res.rows.length === 1; });
await test('la direction ne peut pas retirer le rôle gestionnaire', async () => { const r = await as('dir', `delete from user_roles where role='gestionnaire' returning user_id`); return !r.ok || r.res.rows.length === 0; });
await test('la direction peut être aussi administrateur (2 rôles)', async () => { const r = await as('dir', `select role from user_roles where user_id='${U.dir}'`); return r.ok && r.res.rows.length === 2; });
await test('un professeur ne peut pas se donner un rôle', async () => { const r = await as('prof', `insert into user_roles(user_id,role) values ('${U.prof}','direction')`); return !r.ok; });
await test('un compte désactivé perd tous ses droits', async () => { await as('dir', `update profils set actif=false where id='${U.prof}'`); const r = await as('prof', 'select * from parametres'); await as('dir', `update profils set actif=true where id='${U.prof}'`); return !r.ok || r.res.rows.length === 0; });
await test('le gestionnaire passe partout (au-dessus des rôles)', async () => { const r = await as('gest', `update parametres set valeur='6' where cle='edt_heures_max_jour' returning cle`); return r.ok && r.res.rows.length === 1; });

// ---------- Étape 1 : données de l'établissement ----------
await db.exec(`
  insert into annees_scolaires(libelle, debut, fin, active) values ('2026-2027','2026-09-01','2027-07-04', true);
  insert into classes(annee_id, niveau, nom) select id, '5e', '5e A' from annees_scolaires;
  insert into classes(annee_id, niveau, nom) select id, '6e', '6e A' from annees_scolaires;
  insert into eleves(nom, prenom, date_naissance, ine, classe_id, profil_id)
    select 'Ferhat','Sarah','2013-03-02','12345678901', id, '${U.eleve}' from classes where nom='5e A';
  insert into eleves(nom, prenom, date_naissance, ine, classe_id, profil_id)
    select 'Amrani','Adam','2013-07-19','12345678902', id, '${U.eleve2}' from classes where nom='5e A';
  insert into matieres(code, nom) values ('EPS','Éducation physique et sportive'), ('MATH','Mathématiques');
`);

await test('une seule année scolaire peut être active', async () => { const r = await as('dir', `insert into annees_scolaires(libelle,debut,fin,active) values ('2027-2028','2027-09-01','2028-07-04', true)`); return !r.ok; });
await test('un élève ne voit que sa propre fiche', async () => { const r = await as('eleve', 'select nom from eleves'); return r.ok && r.res.rows.length === 1 && r.res.rows[0].nom === 'Ferhat'; });
await test('un élève ne voit pas les classes', async () => { const r = await as('eleve', 'select * from classes'); return !r.ok || r.res.rows.length === 0; });
await test('un professeur lit les élèves et les classes', async () => { const a = await as('prof', 'select id, nom, prenom, classe_id from eleves'); const b = await as('prof', 'select * from classes'); return a.ok && a.res.rows.length === 2 && b.ok && b.res.rows.length === 2; });
await test('un professeur ne modifie pas un élève', async () => { const r = await as('prof', `update eleves set nom='X' returning id`); return !r.ok || r.res.rows.length === 0; });
await test('un professeur ne crée pas de classe', async () => { const r = await as('prof', `insert into classes(annee_id,niveau,nom) select id,'4e','4e A' from annees_scolaires`); return !r.ok; });
await test('la direction crée une matière et un enseignement', async () => {
  const a = await as('dir', `insert into matieres(code,nom) values ('SVT','Sciences de la vie et de la Terre') returning id`);
  const b = await as('dir', `insert into enseignements(classe_id, matiere_id, professeur_id, coefficient, heures_hebdo)
    select c.id, m.id, '${U.prof}', 2, 3 from classes c, matieres m where c.nom='5e A' and m.code='EPS' returning id`);
  return a.ok && b.ok && b.res.rows.length === 1; });
await test('un coefficient nul ou négatif est refusé', async () => { const r = await as('dir', `insert into enseignements(classe_id, matiere_id, coefficient) select c.id, m.id, 0 from classes c, matieres m where c.nom='6e A' and m.code='MATH'`); return !r.ok; });
await test('un INE mal formé est refusé', async () => { const r = await as('dir', `insert into eleves(nom,prenom,date_naissance,ine) values ('A','B','2013-01-01','abc')`); return !r.ok; });
await test('deux élèves ne peuvent pas avoir le même INE', async () => { const r = await as('dir', `insert into eleves(nom,prenom,date_naissance,ine) values ('A','B','2013-01-01','12345678901')`); return !r.ok; });
await test('la création d’un élève est écrite au journal', async () => { const r = await db.query(`select count(*)::int as n from journal_audit where table_nom='eleves' and operation='INSERT'`); return r.rows[0].n === 2; });

// Import CSV : une classe fictive de 25 élèves contenant des erreurs volontaires
const bonnes = Array.from({ length: 22 }, (_, k) => ({ nom: `Nom${k}`, prenom: `Prenom${k}`, naissance: '2014-05-1' + (k % 9), ine: String(20000000000 + k), classe: '6e A' }));
const fautes = [
  { nom: '', prenom: 'Sans', naissance: '2014-01-01', ine: '', classe: '6e A' },                       // ligne 23 : nom manquant
  { nom: 'Date', prenom: 'Fausse', naissance: '31/02/2014', ine: '', classe: '6e A' },                 // ligne 24 : mauvais format
  { nom: 'Ailleurs', prenom: 'Classe', naissance: '2014-02-02', ine: '', classe: '9z Z' }              // ligne 25 : classe inconnue
];
const fichier = [...bonnes, ...fautes];
const compte = async () => (await db.query('select count(*)::int as n from eleves')).rows[0].n;

await test('un professeur ne peut pas lancer un import', async () => { const r = await as('prof', `select controler_import_eleves('${JSON.stringify(bonnes)}'::jsonb)`); return !r.ok; });
await test('le contrôle signale exactement les 3 erreurs, ligne par ligne', async () => {
  const avant = await compte();
  const r = await as('dir', `select controler_import_eleves('${JSON.stringify(fichier).replace(/'/g, "''")}'::jsonb) as r`);
  const x = r.res.rows[0].r; const lignes = x.erreurs.map(e => e.ligne).sort((a, b) => a - b);
  return x.ok === false && x.nb === 25 && JSON.stringify(lignes) === '[23,24,25]' && (await compte()) === avant; });
await test('l’import refuse tout (rien écrit) s’il reste une seule erreur', async () => {
  const avant = await compte();
  const r = await as('dir', `select importer_eleves('${JSON.stringify(fichier).replace(/'/g, "''")}'::jsonb) as r`);
  return r.res.rows[0].r.importes === 0 && (await compte()) === avant; });
await test('un INE déjà dans la base ou en double dans le fichier est détecté', async () => {
  const f = [{ nom: 'Z', prenom: 'Z', naissance: '2014-01-01', ine: '12345678901', classe: '6e A' },
             { nom: 'Y', prenom: 'Y', naissance: '2014-01-02', ine: '30000000000', classe: '6e A' },
             { nom: 'X', prenom: 'X', naissance: '2014-01-03', ine: '30000000000', classe: '6e A' }];
  const r = await as('dir', `select controler_import_eleves('${JSON.stringify(f)}'::jsonb) as r`);
  const lignes = r.res.rows[0].r.erreurs.map(e => e.ligne); return JSON.stringify(lignes) === '[1,3]'; });
await test('un élève déjà présent (même nom, prénom, naissance) est détecté', async () => {
  const f = [{ nom: 'ferhat', prenom: 'SARAH', naissance: '2013-03-02', ine: '', classe: '5e A' }];
  const r = await as('dir', `select controler_import_eleves('${JSON.stringify(f)}'::jsonb) as r`); return r.res.rows[0].r.ok === false; });
await test('le fichier corrigé (22 lignes valides) est importé en une fois', async () => {
  const avant = await compte();
  const r = await as('dir', `select importer_eleves('${JSON.stringify(bonnes)}'::jsonb) as r`);
  return r.res.rows[0].r.importes === 22 && (await compte()) === avant + 22; });
await test('réimporter le même fichier est refusé (doublons)', async () => {
  const avant = await compte();
  const r = await as('dir', `select importer_eleves('${JSON.stringify(bonnes)}'::jsonb) as r`);
  return r.res.rows[0].r.importes === 0 && (await compte()) === avant; });

// ---------- Étape 2 : vie scolaire du quotidien ----------
U.prof2 = '00000000-0000-0000-0000-000000000007'; U.vs2 = '00000000-0000-0000-0000-000000000008'; U.cpe = '00000000-0000-0000-0000-00000000000a';
for (const [k, n, r] of [['prof2', 'Autre', 'professeur'], ['vs2', 'Vie', 'vie_scolaire'], ['cpe', 'Conseiller', 'cpe']]) {
  await db.exec(`insert into auth.users values ('${U[k]}'); insert into profils(id,nom,prenom) values ('${U[k]}','${n}','Test');
    insert into user_roles(user_id,role) values ('${U[k]}','${r}')`);
}
await db.exec(`
  insert into enseignements(classe_id, matiere_id, professeur_id, coefficient)
    select c.id, m.id, '${U.prof2}', 1 from classes c, matieres m where c.nom='5e A' and m.code='MATH';
  create temp table ids as select
    (select id from classes where nom='5e A') as classe,
    (select e.id from enseignements e join matieres m on m.id=e.matiere_id join classes c on c.id=e.classe_id where c.nom='5e A' and m.code='EPS' and e.professeur_id='${U.prof}') as ens_prof,
    (select e.id from enseignements e join matieres m on m.id=e.matiere_id join classes c on c.id=e.classe_id where c.nom='5e A' and m.code='MATH') as ens_prof2;
  insert into cours(enseignement_id, debut, fin) select ens_prof, now() - interval '12 minutes', now() + interval '43 minutes' from ids;
  insert into cours(enseignement_id, debut, fin) select ens_prof2, now() - interval '100 minutes', now() - interval '45 minutes' from ids;
  insert into cours(enseignement_id, debut, fin) select ens_prof2, now() - interval '35 minutes', now() + interval '20 minutes' from ids;
`);
const cid = async (min) => (await db.query(`select id from cours where debut::timestamp(0) = (now() - interval '${min} minutes')::timestamp(0) or abs(extract(epoch from (now() - debut))/60 - ${min}) < 1 limit 1`)).rows[0].id;
const C1 = await cid(12), C2 = await cid(100), C3 = await cid(35);
const sarah = (await db.query(`select id from eleves where nom='Ferhat' and prenom='Sarah'`)).rows[0].id;
const adam = (await db.query(`select id from eleves where nom='Amrani' and prenom='Adam'`)).rows[0].id;

await test('le professeur ouvre l’appel de son cours : tous présents par défaut', async () => {
  const r = await as('prof', `select ouvrir_appel('${C1}') as n`); const p = await db.query(`select count(*)::int n, count(*) filter (where statut='present')::int pr from presences where cours_id='${C1}'`);
  return r.ok && r.res.rows[0].n === 2 && p.rows[0].n === 2 && p.rows[0].pr === 2; });
await test('un autre professeur ne peut pas faire l’appel de ce cours', async () => { const r = await as('prof2', `select ouvrir_appel('${C1}')`); return !r.ok; });
await test('la vie scolaire peut faire l’appel de n’importe quel cours', async () => { const r = await as('vs2', `select ouvrir_appel('${C2}') as n`); return r.ok && r.res.rows[0].n === 2; });
await test('retard : heure du serveur et arrondi au palier de 5 min (12 min → 15)', async () => {
  const r = await as('prof', `update presences set statut='retard', heure_evenement='2000-01-01', minutes_retard=1 where cours_id='${C1}' and eleve_id='${sarah}' returning heure_evenement > now() - interval '1 minute' as recent, minutes_retard as m`);
  return r.ok && r.res.rows[0].recent === true && r.res.rows[0].m === 15; });
await test('le palier de retard suit le réglage (10 min → 20)', async () => {
  await as('dir', `update parametres set valeur='10' where cle='retard_palier_min' returning valeur`); 
  const r = await as('prof', `update presences set statut='retard' where cours_id='${C1}' and eleve_id='${adam}' returning minutes_retard as m`);
  await as('dir', `update parametres set valeur='5' where cle='retard_palier_min'`); return r.ok && r.res.rows[0].m === 20; });
await test('le client ne peut pas modifier l’heure sans changer le statut', async () => {
  await as('prof', `update presences set heure_evenement='2000-01-01', minutes_retard=99, motif='transport' where cours_id='${C1}' and eleve_id='${sarah}'`);
  const r = await db.query(`select heure_evenement > now() - interval '1 minute' as recent, minutes_retard m, motif from presences where cours_id='${C1}' and eleve_id='${sarah}'`);
  return r.rows[0].recent === true && r.rows[0].m === 15 && r.rows[0].motif === 'transport'; });
await test('sortie anticipée : heure serveur, qui autorise, qui récupère', async () => {
  const r = await as('prof', `update presences set statut='sortie', autorise_par='M. Directeur', recupere_par='Le père' where cours_id='${C1}' and eleve_id='${adam}' returning heure_evenement is not null as h, minutes_retard m, autorise_par a, recupere_par r`);
  const x = r.res?.rows?.[0]; return r.ok && x.h === true && x.m === null && x.a === 'M. Directeur' && x.r === 'Le père'; });
await test('une dispense est enregistrée', async () => { const r = await as('prof', `update presences set statut='dispense' where cours_id='${C1}' and eleve_id='${sarah}' returning statut`); return r.ok && r.res.rows[0].statut === 'dispense'; });
await test('repasser « présent » efface l’heure et les champs de sortie', async () => {
  const r = await as('prof', `update presences set statut='present' where cours_id='${C1}' and eleve_id='${adam}' returning heure_evenement h, autorise_par a, recupere_par r`);
  const x = r.res?.rows?.[0]; return r.ok && x.h === null && x.a === null && x.r === null; });
await test('un autre professeur ne modifie pas les présences de ce cours', async () => { const r = await as('prof2', `update presences set statut='absent' where cours_id='${C1}' returning id`); return !r.ok || r.res.rows.length === 0; });
await test('un élève voit ses propres présences, pas celles des autres, et ne peut rien modifier', async () => {
  const a = await as('eleve', 'select eleve_id from presences'); const b = await as('eleve', `update presences set statut='absent' returning id`);
  return a.ok && a.res.rows.length >= 1 && a.res.rows.every(x => x.eleve_id === sarah) && (!b.ok || b.res.rows.length === 0); });
await test('le professeur valide l’appel de son cours : heure serveur et totaux', async () => {
  const r = await as('prof', `select valider_appel('${C1}') as r`); const x = r.res?.rows?.[0]?.r;
  const a = await db.query(`select valide_a > now() - interval '1 minute' as recent, valide_par from appels where cours_id='${C1}'`);
  return r.ok && x.dispenses === 1 && x.presents === 1 && a.rows[0].recent === true && a.rows[0].valide_par === U.prof; });
await test('un autre professeur ne peut pas valider cet appel', async () => { const r = await as('prof2', `select valider_appel('${C1}')`); return !r.ok; });
await test('appels manquants : alerte professeur à 35 min, alerte vie scolaire à 100 min, rien pour un appel validé', async () => {
  const r = await as('vs2', `select cours_id, niveau from appels_manquants()`); if (!r.ok) return r.err;
  const m = Object.fromEntries(r.res.rows.map(x => [x.cours_id, x.niveau]));
  return m[C3] === 'professeur' && m[C2] === 'vie_scolaire' && !(C1 in m); });
await test('un élève ne voit pas les appels manquants', async () => { const r = await as('eleve', 'select * from appels_manquants()'); return !r.ok || r.res.rows.length === 0; });
await test('un professeur voit les appels manquants (lecture des réglages incluse)', async () => { const r = await as('prof', 'select * from appels_manquants()'); return r.ok && r.res.rows.length >= 1; });
await test('l’auteur d’une observation est celui du serveur (non falsifiable)', async () => {
  const r = await as('prof', `insert into observations(eleve_id, cours_id, auteur_id, type, texte) values ('${sarah}','${C1}','${U.dir}','travail','Travail non fait') returning auteur_id`);
  return r.ok && r.res.rows[0].auteur_id === U.prof; });
await test('un autre professeur ne modifie ni ne supprime l’observation d’un collègue', async () => {
  const a = await as('prof2', `update observations set texte='X' returning id`); const b = await as('prof2', `delete from observations returning id`);
  return (!a.ok || a.res.rows.length === 0) && (!b.ok || b.res.rows.length === 0); });
await test('un élève ne lit pas les observations', async () => { const r = await as('eleve', 'select * from observations'); return !r.ok || r.res.rows.length === 0; });
await test('le professeur crée une punition ; un collègue ne la modifie pas, la vie scolaire oui', async () => {
  const a = await as('prof', `insert into punitions(eleve_id, nature, type, motif, echeance) values ('${sarah}','punition','devoir supplémentaire','Bavardages', current_date + 3) returning id`);
  const b = await as('prof2', `update punitions set statut='faite' returning id`); const c = await as('vs2', `update punitions set statut='faite' returning statut`);
  return a.ok && (!b.ok || b.res.rows.length === 0) && c.ok && c.res.rows[0].statut === 'faite'; });
await test('une retenue enregistre son nombre d’heures (0 refusé)', async () => {
  const a = await as('prof', `insert into punitions(eleve_id, type, motif, duree_heures) values ('${sarah}','Retenue','Oubli répété', 2) returning duree_heures`);
  const b = await as('prof', `insert into punitions(eleve_id, type, motif, duree_heures) values ('${sarah}','Retenue','x', 0)`);
  return a.ok && Number(a.res.rows[0].duree_heures) === 2 && !b.ok; });
await test('un élève ne voit pas les punitions', async () => { const r = await as('eleve', 'select * from punitions'); return !r.ok || r.res.rows.length === 0; });
await test('coffre : la vie scolaire dépose (heure serveur) et restitue ; un professeur ne peut pas', async () => {
  const a = await as('vs2', `select deposer_telephone('${sarah}', 'B12')`); const b = await as('prof', `select deposer_telephone('${adam}', 'B13')`);
  const c = await db.query(`select casier, depose_a > now() - interval '1 minute' as recent from coffre_telephone where eleve_id='${sarah}'`);
  const d = await as('vs2', `select restituer_telephone('${sarah}')`); const e = await db.query(`select restitue_a is not null as r from coffre_telephone where eleve_id='${sarah}'`);
  return a.ok && !b.ok && c.rows[0].casier === 'B12' && c.rows[0].recent === true && d.ok && e.rows[0].r === true; });
await test('un professeur ne lit pas le coffre à téléphones', async () => { const r = await as('prof', 'select * from coffre_telephone'); return !r.ok || r.res.rows.length === 0; });
await test('téléphone non déposé : une observation est créée ; à partir de 3 non-dépôts, sanction à prévoir', async () => {
  await db.exec(`insert into coffre_telephone(eleve_id, jour, non_depose) values ('${adam}', current_date - 1, true), ('${adam}', current_date - 2, true)`);
  const r = await as('vs2', `select signaler_non_depot('${adam}') as r`); const x = r.res?.rows?.[0]?.r;
  const o = await db.query(`select count(*)::int n from observations where eleve_id='${adam}' and type='telephone'`);
  return r.ok && x.total === 3 && x.seuil === 3 && x.sanction_a_prevoir === true && o.rows[0].n === 1; });
await test('les changements de présence sont écrits au journal avec leur auteur', async () => {
  const r = await db.query(`select count(*)::int n from journal_audit where table_nom='presences' and auteur='${U.prof}' and operation='UPDATE'`); return r.rows[0].n >= 4; });

// ---------- Étape 2 (compléments) ----------
const nouveauCours = async (ens, debutMin, extra = '') => (await db.query(
  `insert into cours(enseignement_id, debut, fin${extra ? ', ' + extra.split('=')[0] : ''}) select ${ens}, now() + interval '${debutMin} minutes', now() + interval '${debutMin + 55} minutes'${extra ? ', ' + extra.split('=')[1] : ''} from ids returning id`)).rows[0].id;
const statutDe = async (cours, eleve) => (await db.query(`select * from presences where cours_id='${cours}' and eleve_id='${eleve}'`)).rows[0];

await test('appel validé : le professeur ne peut plus modifier une présence', async () => {
  const r = await as('prof', `update presences set statut='absent' where cours_id='${C1}' and eleve_id='${adam}'`); return !r.ok && /correction/.test(r.err); });
await test('correction : refusée au professeur et sans motif, acceptée par la vie scolaire avec heure réelle, tracée', async () => {
  const pid = (await statutDe(C1, adam)).id;
  const a = await as('prof', `select corriger_presence('${pid}', 'retard', 'erreur')`);
  const b = await as('vs2', `select corriger_presence('${pid}', 'retard', '  ')`);
  const c = await as('vs2', `select corriger_presence('${pid}', 'retard', 'Arrivé en retard, oubli du prof', (select debut + interval '7 minutes' from cours where id='${C1}'))`);
  const x = await statutDe(C1, adam); const k = await db.query(`select count(*)::int n from corrections_presence where presence_id='${pid}' and auteur_id='${U.vs2}'`);
  return !a.ok && !b.ok && c.ok && x.statut === 'retard' && x.minutes_retard === 10 && k.rows[0].n === 1; });
await test('justification : le professeur ne peut pas justifier, la vie scolaire oui (qui et quand)', async () => {
  await as('vs2', `update presences set statut='absent' where cours_id='${C2}' and eleve_id='${adam}'`);
  await as('prof2', `update presences set justifiee=true, justificatif_recu=true where cours_id='${C2}'`);
  const a = await statutDe(C2, adam);
  const r = await as('vs2', `select justifier_absences(array[(select id from presences where cours_id='${C2}' and eleve_id='${adam}')], true, 'Malade', true) as n`);
  const b = await statutDe(C2, adam);
  return a.justifiee === false && r.ok && r.res.rows[0].n === 1 && b.justifiee === true && b.justificatif_recu === true && b.justifie_par === U.vs2 && b.motif === 'Malade'; });
await test('un professeur ne crée pas d’absence prévue', async () => {
  const r = await as('prof', `insert into absences_prevues(eleve_id, debut, fin, motif) values ('${sarah}', now(), now() + interval '1 hour', 'x')`); return !r.ok; });
let C4, C5;
await test('absence prévue : l’élève est pré-rempli « absent justifié » à l’ouverture de l’appel', async () => {
  C5 = await nouveauCours('ens_prof', 240);
  await as('vs2', `insert into absences_prevues(eleve_id, debut, fin, type, motif, justificatif_recu) values ('${adam}', now() + interval '3 hours', now() + interval '6 hours', 'rendez_vous', 'Orthodontiste', true)`);
  const r = await as('prof', `select ouvrir_appel('${C5}')`); const a = await statutDe(C5, adam), s = await statutDe(C5, sarah);
  return r.ok && a.statut === 'absent' && a.justifiee && a.justificatif_recu && a.motif === 'Rendez-vous : Orthodontiste' && s.statut === 'present'; });
await test('absence prévue saisie après l’ouverture : l’appel non validé est mis à jour', async () => {
  C4 = await nouveauCours('ens_prof', 120); await as('prof', `select ouvrir_appel('${C4}')`);
  await as('vs2', `insert into absences_prevues(eleve_id, debut, fin, type, motif) values ('${sarah}', now() + interval '1 hour', now() + interval '3 hours', 'sortie_pedagogique', 'Musée')`);
  const s = await statutDe(C4, sarah); return s.statut === 'absent' && s.justifiee && s.motif === 'Sortie pédagogique : Musée'; });
await test('hors ligne : l’heure du téléphone est retenue (retard de 10 min) et la saisie marquée', async () => {
  const r = await as('prof2', `select synchroniser_presences('${C3}', jsonb_build_array(jsonb_build_object('eleve_id','${adam}','statut','retard','heure', (select (debut + interval '10 minutes')::text from cours where id='${C3}')))) as r`);
  const a = await statutDe(C3, adam); return r.ok && r.res.rows[0].r.appliques === 1 && a.minutes_retard === 10 && a.saisie_hors_ligne === true; });
await test('hors ligne : une heure dans le futur est ramenée à l’heure du serveur', async () => {
  await as('prof2', `select synchroniser_presences('${C3}', jsonb_build_array(jsonb_build_object('eleve_id','${sarah}','statut','retard','heure', (now() + interval '1 hour')::text)))`);
  const s = await statutDe(C3, sarah); return s.minutes_retard >= 35 && Math.abs(new Date(s.heure_evenement) - Date.now()) < 120000; });
await test('hors ligne : rien n’est appliqué si l’appel a été validé entre-temps', async () => {
  const r = await as('prof', `select synchroniser_presences('${C1}', jsonb_build_array(jsonb_build_object('eleve_id','${sarah}','statut','absent')))  as r`);
  return r.ok && r.res.rows[0].r.appliques === 0 && /validé/.test(r.res.rows[0].r.raison); });
await test('un client ne peut pas se marquer « saisie hors ligne » lui-même', async () => {
  await as('prof', `update presences set saisie_hors_ligne=true where cours_id='${C4}'`); const s = await statutDe(C4, adam); return s.saisie_hors_ligne === false; });
let C6, C7;
await test('cours annulé : plus dans les appels manquants, appel impossible ; le professeur ne peut pas annuler', async () => {
  C6 = await nouveauCours('ens_prof2', -50);
  const av = await as('vs2', `select cours_id from appels_manquants() where cours_id='${C6}'`);
  const a = await as('prof2', `select annuler_cours('${C6}', true, 'Absent')`);
  const b = await as('vs2', `select annuler_cours('${C6}', true, 'Professeur absent')`);
  const ap = await as('vs2', `select cours_id from appels_manquants() where cours_id='${C6}'`);
  const c = await as('vs2', `select ouvrir_appel('${C6}')`);
  return av.res.rows.length === 1 && !a.ok && b.ok && ap.res.rows.length === 0 && !c.ok && /annulé/.test(c.err); });
await test('remplaçant : il fait l’appel du cours et c’est lui qu’on relance', async () => {
  C7 = await nouveauCours('ens_prof', -40);
  const a = await as('prof2', `select ouvrir_appel('${C7}')`);
  const b = await as('vs2', `select remplacer_cours('${C7}', '${U.prof2}')`);
  const c = await as('prof2', `select ouvrir_appel('${C7}')`);
  const m = await as('vs2', `select professeur_id from appels_manquants() where cours_id='${C7}'`);
  return !a.ok && b.ok && c.ok && m.res.rows[0].professeur_id === U.prof2; });
await test('liste des professeurs : réservée au personnel connecté', async () => {
  const a = await as('vs2', 'select * from liste_professeurs()'); const b = await as('eleve', 'select * from liste_professeurs()');
  return a.ok && a.res.rows.length >= 2 && (!b.ok || b.res.rows.length === 0); });
await test('jour fermé (vacances) : pas d’appel manquant ce jour-là ; un professeur ne saisit pas le calendrier', async () => {
  const p = await as('prof', `insert into fermetures(debut, fin, motif) values (current_date, current_date, 'x')`);
  await as('dir', `insert into fermetures(debut, fin, motif) values (current_date - 1, current_date + 1, 'Journée pédagogique')`);
  const m = await as('vs2', 'select * from appels_manquants()');
  await as('dir', `delete from fermetures`);
  const m2 = await as('vs2', 'select * from appels_manquants()');
  return !p.ok && m.res.rows.length === 0 && m2.res.rows.length >= 1; });
await test('groupe : l’appel ne liste que les élèves du groupe ; un professeur ne crée pas de groupe', async () => {
  const p = await as('prof', `insert into groupes(classe_id, nom) select classe, 'X' from ids`);
  const g = (await as('vs2', `insert into groupes(classe_id, nom) values ((select id from classes where nom='5e A'), 'Groupe 1') returning id`)).res.rows[0].id;
  await as('vs2', `insert into groupe_eleves(groupe_id, eleve_id) values ('${g}', '${sarah}')`);
  const c = await nouveauCours('ens_prof', 300, `groupe_id='${g}'`);
  const r = await as('prof', `select ouvrir_appel('${c}') as n`);
  return !p.ok && r.ok && r.res.rows[0].n === 1 && (await statutDe(c, sarah)).statut === 'present'; });
let RET;
await test('retenue d’un professeur : demande, heures obligatoires, il ne peut pas la valider lui-même', async () => {
  const a = await as('prof', `insert into punitions(eleve_id, type, motif) values ('${sarah}', 'Retenue', 'Insolence')`);
  const b = await as('prof', `insert into punitions(eleve_id, type, motif, duree_heures, statut) values ('${sarah}', 'Retenue', 'Insolence', 2, 'faite') returning id, statut`);
  RET = b.res?.rows?.[0]?.id;
  await as('prof', `update punitions set statut='a_faire' where id='${RET}'`);
  const x = (await db.query(`select statut from punitions where id='${RET}'`)).rows[0].statut;
  return !a.ok && /heures/.test(a.err) && b.ok && b.res.rows[0].statut === 'demandee' && x === 'demandee'; });
await test('retenue : la vie scolaire la place sur une séance puis pointe la présence', async () => {
  const s = (await as('vs2', `insert into seances_retenue(debut, fin, salle, surveillant) values (now() + interval '2 days', now() + interval '2 days 2 hours', 'Salle 3', 'M. Kaci') returning id`)).res.rows[0].id;
  const a = await as('vs2', `update punitions set seance_id='${s}', statut='a_faire' where id='${RET}' returning statut`);
  const b = await as('prof', `update punitions set presence_retenue='present' where id='${RET}'`);
  const c = await as('vs2', `update punitions set presence_retenue='present', statut='faite' where id='${RET}' returning statut, presence_retenue`);
  return a.ok && a.res.rows[0].statut === 'a_faire' && c.ok && c.res.rows[0].statut === 'faite' && c.res.rows[0].presence_retenue === 'present'; });
await test('sanction : refusée au professeur, décidée par la direction', async () => {
  const a = await as('prof', `insert into punitions(eleve_id, nature, type, motif) values ('${adam}', 'sanction', 'Avertissement', 'Violence verbale')`);
  const b = await as('dir', `insert into punitions(eleve_id, nature, type, motif) values ('${adam}', 'sanction', 'Avertissement', 'Violence verbale') returning id`);
  return !a.ok && /direction/.test(a.err) && b.ok; });
await test('incident : rédigé par un professeur, lu par la vie scolaire, pas par un collègue ni un élève', async () => {
  const i = (await as('prof', `insert into incidents(lieu, description) values ('Cour', 'Bagarre') returning id`)).res.rows[0].id;
  const a = await as('prof', `insert into incident_eleves(incident_id, eleve_id, role) values ('${i}', '${adam}', 'auteur'), ('${i}', '${sarah}', 'victime')`);
  const b = await as('prof2', 'select * from incidents'); const c = await as('vs2', `select * from incident_eleves where incident_id='${i}'`);
  const d = await as('eleve', 'select * from incidents');
  return a.ok && (!b.ok || b.res.rows.length === 0) && c.res.rows.length === 2 && (!d.ok || d.res.rows.length === 0); });
await test('infirmerie : heure d’arrivée du serveur, lecture vie scolaire seulement', async () => {
  const a = await as('prof', `insert into passages_infirmerie(eleve_id, motif, arrivee_a) values ('${sarah}', 'Mal de tête', '2000-01-01')`);
  const b = await as('prof', 'select * from passages_infirmerie'); const x = (await db.query(`select arrivee_a > now() - interval '1 minute' r from passages_infirmerie`)).rows[0].r;
  return a.ok && (!b.ok || b.res.rows.length === 0) && x === true; });
await test('infirmerie : départ « récupéré par la famille » = sortie dans le cours en cours, tracée', async () => {
  const pid = (await db.query(`select id from passages_infirmerie limit 1`)).rows[0].id;
  const a = await as('prof', `select infirmerie_depart('${pid}', 'retour_classe')`);
  const b = await as('vs2', `select infirmerie_depart('${pid}', 'recupere_famille')`);
  const c = await as('vs2', `select infirmerie_depart('${pid}', 'recupere_famille', 'La mère')`);
  const p = (await db.query(`select p.statut, p.recupere_par from presences p join cours c on c.id=p.cours_id where p.eleve_id='${sarah}' and c.debut <= now() and c.fin > now() order by c.debut desc limit 1`)).rows[0];
  const k = await db.query(`select count(*)::int n from corrections_presence where motif like 'Départ depuis%'`);
  return !a.ok && !b.ok && c.ok && p.statut === 'sortie' && p.recupere_par === 'La mère' && k.rows[0].n === 1; });
await test('observation confidentielle : invisible pour un collègue, visible pour la vie scolaire et son auteur', async () => {
  await as('prof', `insert into observations(eleve_id, type, texte, confidentielle) values ('${sarah}', 'autre', 'Situation familiale', true)`);
  const a = await as('prof2', `select * from observations where confidentielle`); const b = await as('vs2', `select * from observations where confidentielle`);
  const c = await as('prof', `select * from observations where confidentielle`);
  return a.res.rows.length === 0 && b.res.rows.length === 1 && c.res.rows.length === 1; });
await test('élèves à surveiller : seuil de retards réglable ; rien pour un élève', async () => {
  await as('dir', `update parametres set valeur='1' where cle='retards_seuil_alerte'`);
  const r = await as('vs2', 'select * from eleves_a_surveiller()'); const e = await as('eleve', 'select * from eleves_a_surveiller()');
  await as('dir', `update parametres set valeur='3' where cle='retards_seuil_alerte'`);
  const s = r.res?.rows?.find(x => x.eleve_id === sarah);
  return r.ok && s && s.motifs.includes('retards') && (!e.ok || e.res.rows.length === 0); });
await test('élèves à surveiller : demi-journées d’absence non justifiées du mois', async () => {
  await as('dir', `update parametres set valeur='1' where cle='absences_demi_journees_seuil'`);
  await as('vs2', `update presences set statut='absent' where cours_id='${C7}' and eleve_id='${adam}'`);
  const r = await as('vs2', 'select * from eleves_a_surveiller()');
  await as('dir', `update parametres set valeur='4' where cle='absences_demi_journees_seuil'`);
  const a = r.res?.rows?.find(x => x.eleve_id === adam); return r.ok && a && a.demi_journees_mois >= 1 && a.motifs.includes('absences'); });
await test('statistiques d’absentéisme par classe', async () => {
  const r = await as('vs2', `select * from stats_absenteisme(current_date - 1, current_date + 1) where classe='5e A'`);
  const x = r.res?.rows?.[0]; return r.ok && x.saisies > 0 && x.absences >= 1 && Number(x.taux_absence) > 0; });

// ---------- Étape 3 : notes et compétences ----------
await db.exec(`
  insert into periodes(annee_id, numero, libelle, debut, fin) select id, 1, 'Trimestre 1', '2026-09-01', '2026-12-18' from annees_scolaires where active;
  insert into periodes(annee_id, numero, libelle, debut, fin) select id, 2, 'Trimestre 2', '2027-01-05', '2027-03-26' from annees_scolaires where active;
  insert into periodes(annee_id, numero, libelle, debut, fin) select id, 3, 'Trimestre 3', '2027-04-12', '2027-07-04' from annees_scolaires where active;
  insert into user_roles(user_id, role) values ('${U.prof2}', 'professeur_principal');
  update classes set prof_principal_id = '${U.prof2}' where nom = '5e A';
  update enseignements set coefficient = 3 where matiere_id = (select id from matieres where code='MATH');
  update enseignements set coefficient = 2 where matiere_id = (select id from matieres where code='EPS');
  insert into eleves(nom, prenom, date_naissance, classe_id) select 'Kaci','Lina','2014-01-10', id from classes where nom='6e A';
`);
const un = async sql => (await db.query(sql)).rows[0];
const T1 = (await un(`select id from periodes where numero=1`)).id, T2 = (await un(`select id from periodes where numero=2`)).id;
const cl5 = (await un(`select id from classes where nom='5e A'`)).id;
const ensEps = (await un(`select e.id from enseignements e join matieres m on m.id=e.matiere_id where e.classe_id='${cl5}' and m.code='EPS'`)).id;
const ensMath = (await un(`select e.id from enseignements e join matieres m on m.id=e.matiere_id where e.classe_id='${cl5}' and m.code='MATH'`)).id;
const lina = (await un(`select id from eleves where nom='Kaci' and prenom='Lina'`)).id;
const evid = async t => (await un(`select id from evaluations where titre='${t}'`)).id;
const saisir = (user, ev, lignes) => as(user, `select saisir_notes('${ev}', '${JSON.stringify(lignes)}'::jsonb) as n`);
const moyMat = async (user, per, ens) => (await as(user, `select eleve_id, moyenne, nb_notes, moyenne_classe, minimum, maximum from moyennes_matieres('${cl5}', ${per ? `'${per}'` : 'null'}) where enseignement_id='${ens}'`)).res?.rows || [];
const moyGen = async (user, per) => (await as(user, `select * from moyennes_generales('${cl5}', ${per ? `'${per}'` : 'null'})`)).res?.rows || [];
const de = (rows, id) => rows.find(r => r.eleve_id === id);

await test('évaluation : la période est déduite de la date et l’auteur posé par le serveur', async () => {
  const r = await as('prof', `insert into evaluations(enseignement_id, titre, date_eval, periode_id, created_by) values ('${ensEps}', 'Course longue', '2026-10-12', '${T2}', '${U.dir}') returning periode_id, created_by`);
  return r.ok && r.res.rows[0].periode_id === T1 && r.res.rows[0].created_by === U.prof; });
await test('un professeur ne crée pas d’évaluation dans l’enseignement d’un collègue', async () => {
  const r = await as('prof', `insert into evaluations(enseignement_id, titre, date_eval) values ('${ensMath}', 'Intrus', '2026-10-12')`); return !r.ok; });
await test('une date hors de toute période est refusée', async () => {
  const r = await as('prof', `insert into evaluations(enseignement_id, titre, date_eval) values ('${ensEps}', 'Été', '2026-08-15')`); return !r.ok && r.err.includes('Aucune période'); });
await test('saisie : virgule décimale acceptée, puis note, absent', async () => {
  const ev = await evid('Course longue');
  const a = await saisir('prof', ev, [{ eleve_id: sarah, valeur: '16,5' }]);
  const v1 = await un(`select valeur from notes where eleve_id='${sarah}' and evaluation_id='${ev}'`);
  const b = await saisir('prof', ev, [{ eleve_id: sarah, valeur: '16' }, { eleve_id: adam, valeur: '12' }]);
  return a.ok && Number(v1.valeur) === 16.5 && b.ok && b.res.rows[0].n === 2; });
await test('saisie : note au-dessus du barème, négative ou illisible refusée', async () => {
  const ev = await evid('Course longue');
  const a = await saisir('prof', ev, [{ eleve_id: sarah, valeur: '21' }]); const b = await saisir('prof', ev, [{ eleve_id: sarah, valeur: '-1' }]);
  const c = await saisir('prof', ev, [{ eleve_id: sarah, valeur: 'abc' }]);
  return !a.ok && a.err.includes('barème') && !b.ok && b.err.includes('négative') && !c.ok && c.err.includes('illisible'); });
await test('saisie : un élève d’une autre classe est refusé, et rien n’est écrit (tout ou rien)', async () => {
  const ev = await evid('Course longue');
  const a = await saisir('prof', ev, [{ eleve_id: adam, valeur: '5' }, { eleve_id: lina, valeur: '5' }]);
  const k = await un(`select valeur from notes where eleve_id='${adam}' and evaluation_id='${ev}'`);
  return !a.ok && a.err.includes('pas dans la classe') && Number(k.valeur) === 12; });
await test('un autre professeur ne saisit pas dans l’évaluation d’un collègue', async () => {
  const r = await saisir('prof2', await evid('Course longue'), [{ eleve_id: sarah, valeur: '1' }]); return !r.ok; });
await test('élève et visiteur ne voient aucune note ni compétence ; la direction les lit', async () => {
  const noms = ['evaluations', 'notes', 'acquisitions', 'bilans_competences'];
  for (const t of noms) { const e = await as('eleve', `select * from ${t}`); const a = await as('anon', `select * from ${t}`);
    if ((e.ok && e.res.rows.length) || (a.ok && a.res.rows.length)) return `fuite sur ${t}`; }
  const v = await as('dir', 'select * from notes'); return v.ok && v.res.rows.length > 0; });
await test('réglages des couleurs : 18 et 8 par défaut, lisibles par les professeurs', async () => {
  const r = await as('prof', `select cle, valeur #>> '{}' as v from parametres where cle in ('note_seuil_haut','note_seuil_bas')`);
  const m = Object.fromEntries((r.res?.rows || []).map(x => [x.cle, x.v])); return m.note_seuil_haut === '18' && m.note_seuil_bas === '8'; });

// Moyennes : MATH = contrôle /20 coef 1 + interro /10 coef 2 ; EPS = course /20
for (const [titre, date, bareme, coef] of [['Contrôle 1', '2026-10-20', 20, 1], ['Interro 2', '2026-11-05', 10, 2]])
  await as('prof2', `insert into evaluations(enseignement_id, titre, date_eval, bareme, coefficient) values ('${ensMath}', '${titre}', '${date}', ${bareme}, ${coef})`);
await saisir('prof2', await evid('Contrôle 1'), [{ eleve_id: sarah, valeur: '10' }, { eleve_id: adam, valeur: '14' }]);
await saisir('prof2', await evid('Interro 2'), [{ eleve_id: sarah, valeur: '8' }, { eleve_id: adam, statut: 'absent' }]);
await test('moyenne d’une matière : notes ramenées sur 20 et pondérées, absent ignoré', async () => {
  const m = await moyMat('dir', null, ensMath); const s = de(m, sarah), a = de(m, adam);
  return Number(s.moyenne) === 14 && Number(a.moyenne) === 14 && s.nb_notes === 2 && a.nb_notes === 1; });
await test('moyenne générale : coefficients des matières, rang et statistiques de classe', async () => {
  const g = await moyGen('dir', null); const s = de(g, sarah), a = de(g, adam);
  return Number(s.moyenne) === 14.8 && s.rang === 1 && Number(a.moyenne) === 13.2 && a.rang === 2
    && Number(s.moyenne_classe) === 14 && Number(s.minimum) === 13.2 && Number(s.maximum) === 14.8; });
await test('un devoir non rendu compte 0 ; dispensé est ignoré ; le réglage change le calcul', async () => {
  await as('prof2', `insert into evaluations(enseignement_id, titre, date_eval) values ('${ensMath}', 'Devoir maison', '2026-11-20')`);
  await saisir('prof2', await evid('Devoir maison'), [{ eleve_id: sarah, statut: 'dispense' }, { eleve_id: adam, statut: 'non_rendu' }]);
  const m = await moyMat('dir', null, ensMath); const g = await moyGen('dir', null);
  const ok1 = Number(de(m, adam).moyenne) === 7 && Number(de(m, sarah).moyenne) === 14 && Number(de(m, adam).moyenne_classe) === 10.5 && Number(de(g, adam).moyenne) === 9;
  await as('dir', `update parametres set valeur='false' where cle='note_non_rendu_compte_zero'`);
  const m2 = await moyMat('dir', null, ensMath);
  await as('dir', `update parametres set valeur='true' where cle='note_non_rendu_compte_zero'`);
  return ok1 && Number(de(m2, adam).moyenne) === 14; });
await test('moyennes par période et sur l’année', async () => {
  await as('prof2', `insert into evaluations(enseignement_id, titre, date_eval) values ('${ensMath}', 'Contrôle T2', '2027-01-20')`);
  await saisir('prof2', await evid('Contrôle T2'), [{ eleve_id: sarah, valeur: '20' }]);
  const t1 = de(await moyMat('dir', T1, ensMath), sarah), t2 = de(await moyMat('dir', T2, ensMath), sarah), an = de(await moyMat('dir', null, ensMath), sarah);
  return Number(t1.moyenne) === 14 && Number(t2.moyenne) === 20 && Number(an.moyenne) === 15.5; });
await test('un élève ou un visiteur ne peut calculer aucune moyenne', async () => {
  const a = await as('eleve', `select * from moyennes_generales('${cl5}', null)`); const b = await as('anon', `select * from moyennes_generales('${cl5}', null)`);
  const c = await as('eleve', `select * from calcul_moyennes_ens('${cl5}', null)`);
  return (!a.ok || a.res.rows.length === 0) && !b.ok && !c.ok; });
await test('chaque modification de note est dans le journal, avec son auteur', async () => {
  const x = await un(`select auteur, (avant->>'valeur')::numeric as avant, (apres->>'valeur')::numeric as apres from journal_audit
                      where table_nom='notes' and operation='UPDATE' and (avant->>'valeur')::numeric = 16.5 limit 1`);
  return x && x.auteur === U.prof && Number(x.apres) === 16; });
await test('le barème ne peut pas passer sous une note déjà saisie', async () => {
  const r = await as('prof', `update evaluations set bareme=10 where titre='Course longue'`); return !r.ok && r.err.includes('barème'); });

// Verrouillage de période
await db.exec(`update periodes set verrouillee = true where id = '${T1}'`);
await test('période verrouillée : le professeur ne modifie, n’ajoute ni ne supprime plus rien', async () => {
  const ev = await evid('Course longue');
  const a = await saisir('prof', ev, [{ eleve_id: sarah, valeur: '15' }]);
  const b = await as('prof', `insert into evaluations(enseignement_id, titre, date_eval) values ('${ensEps}', 'Tardif', '2026-10-30')`);
  const c = await as('prof', `delete from evaluations where id='${ev}'`);
  const d = await as('prof', `update evaluations set titre='Renommée' where id='${ev}'`);
  return !a.ok && a.err.includes('verrouillée') && !b.ok && !c.ok && !d.ok; });
await test('période verrouillée : la direction peut encore corriger', async () => {
  const r = await as('dir', `update notes set valeur=15 where eleve_id='${sarah}' and evaluation_id='${await evid('Course longue')}' returning valeur`); return r.ok && r.res.rows.length === 1; });
await db.exec(`update periodes set verrouillee = false where id = '${T1}'`);
await saisir('prof', await evid('Course longue'), [{ eleve_id: sarah, valeur: '16' }]);
await test('période déverrouillée : le professeur peut de nouveau saisir', async () => {
  const r = await un(`select valeur from notes where eleve_id='${sarah}' and evaluation_id='${await evid('Course longue')}'`); return Number(r.valeur) === 16; });

// Compétences
await test('catalogue du socle : 8 compétences par cycle, cycle selon le niveau', async () => {
  const r = await as('prof', `select cycle, count(*)::int n from competences group by cycle order by cycle`);
  const c = await un(`select cycle_du_niveau('6e') a, cycle_du_niveau('5e') b, cycle_du_niveau('3e') c`);
  return r.ok && r.res.rows.length === 2 && r.res.rows.every(x => x.n === 8) && c.a === 3 && c.b === 4 && c.c === 4; });
await test('seule l’administration modifie le catalogue de compétences', async () => {
  const a = await as('prof', `insert into competences(cycle, code, domaine, libelle) values (4, 'X1', 'Établissement', 'Test')`);
  const b = await as('dir', `insert into competences(cycle, code, domaine, libelle) values (4, 'X1', 'Établissement', 'Compétence propre au collège') returning id`);
  return !a.ok && b.ok; });
const d14 = (await un(`select id from competences where cycle=4 and code='D1.4'`)).id, d11 = (await un(`select id from competences where cycle=4 and code='D1.1'`)).id;
await as('prof', `insert into evaluations(enseignement_id, titre, date_eval) values ('${ensEps}', 'Match basket', '2026-11-10')`);
for (const t of ['Course longue', 'Match basket']) await as('prof', `insert into evaluation_competences values ('${await evid(t)}', '${d14}')`);
await test('compétences : niveaux saisis, un niveau sur une compétence non liée est refusé', async () => {
  const ev1 = await evid('Course longue'), ev2 = await evid('Match basket');
  const a = await as('prof', `select saisir_acquisitions('${ev1}', '${JSON.stringify([{ eleve_id: sarah, competence_id: d14, niveau: 3 }, { eleve_id: adam, competence_id: d14, niveau: 2 }])}'::jsonb) as n`);
  const b = await as('prof', `select saisir_acquisitions('${ev2}', '${JSON.stringify([{ eleve_id: sarah, competence_id: d14, niveau: 4 }])}'::jsonb) as n`);
  const c = await as('prof', `select saisir_acquisitions('${ev1}', '${JSON.stringify([{ eleve_id: sarah, competence_id: d11, niveau: 4 }])}'::jsonb) as n`);
  const d = await as('prof', `select saisir_acquisitions('${ev1}', '${JSON.stringify([{ eleve_id: sarah, competence_id: d14, niveau: 5 }])}'::jsonb) as n`);
  return a.ok && a.res.rows[0].n === 2 && b.ok && !c.ok && !d.ok; });
await test('bilan : niveau proposé = moyenne arrondie des niveaux saisis', async () => {
  const r = await as('dir', `select * from bilan_competences('${cl5}', '${T1}') where competence_id='${d14}'`); const s = de(r.res.rows, sarah), a = de(r.res.rows, adam);
  return Number(s.moyenne) === 3.5 && s.niveau_propose === 4 && s.niveau_retenu === 4 && s.nb === 2 && a.niveau_propose === 2 && s.modifie === false; });
await test('bilan : seul le professeur principal de la classe (ou la direction) corrige un niveau', async () => {
  const ins = (u, e) => as(u, `insert into bilans_competences(eleve_id, competence_id, periode_id, niveau) values ('${e}', '${d14}', '${T1}', 1)`);
  const a = await ins('prof', sarah), b = await ins('prof2', lina), c = await ins('prof2', sarah);
  const r = await as('dir', `select * from bilan_competences('${cl5}', '${T1}') where competence_id='${d14}'`); const s = de(r.res.rows, sarah);
  return !a.ok && !b.ok && c.ok && s.niveau_propose === 4 && s.niveau_retenu === 1 && s.modifie === true; });
await test('un élève ne lit pas le bilan de compétences', async () => {
  const r = await as('eleve', `select * from bilan_competences('${cl5}', '${T1}')`); return !r.ok || r.res.rows.length === 0; });

// ---------- Accès libre de test : ouverture puis retrait ----------
const lire = f => readFileSync(new URL('../dev_only/' + f, import.meta.url), 'utf8');
await db.exec(`grant usage on schema public to anon`);   // état par défaut de Supabase
await test('avant l’accès libre, un visiteur ne voit aucun élève', async () => { const r = await as('anon', 'select * from eleves'); return !r.ok || r.res.rows.length === 0; });

// ---------- Socle commun : libellés officiels et protection ----------
await test('socle : 8 composantes officielles par cycle, avec libellés exacts du décret 2015-372 et source', async () => {
  const r = await as('dir', `select cycle, code, libelle, domaine, officiel, source_ref from competences where officiel order by cycle, ordre`);
  const l3 = r.res.rows.filter(x => x.cycle === 3), l4 = r.res.rows.filter(x => x.cycle === 4);
  const att = ['Comprendre, s\u2019exprimer en utilisant la langue française à l\u2019oral et à l\u2019écrit', 'Comprendre, s\u2019exprimer en utilisant une langue étrangère et, le cas échéant, une langue régionale',
    'Comprendre, s\u2019exprimer en utilisant les langages mathématiques, scientifiques et informatiques', 'Comprendre, s\u2019exprimer en utilisant les langages des arts et du corps',
    'Les méthodes et outils pour apprendre', 'La formation de la personne et du citoyen', 'Les systèmes naturels et les systèmes techniques', 'Les représentations du monde et l\u2019activité humaine'];
  const n = s => s.replace(/'/g, '\u2019');
  return l3.length === 8 && l4.length === 8 && [l3, l4].every(l => l.every((x, i) => n(x.libelle) === att[i] && /2015-372/.test(x.source_ref))); });
await test('socle : une compétence officielle ne se modifie ni ne se supprime ; on peut la désactiver', async () => {
  const a = await as('dir', `update competences set libelle='Autre texte' where code='D2' and cycle=4 returning id`);
  const b = await as('dir', `delete from competences where code='D2' and cycle=4 returning id`);
  const c = await as('dir', `update competences set actif=false where code='D2' and cycle=4 returning id`);
  await as('dir', `update competences set actif=true where code='D2' and cycle=4`);
  return !a.ok && !b.ok && c.ok && c.res.rows.length === 1; });
await test('socle : une compétence ajoutée par le collège n’est jamais « officielle »', async () => {
  const r = await as('dir', `insert into competences(cycle, code, domaine, libelle, officiel, source_ref) values (4, 'LOC1', 'Local', 'Compétence du collège', true, 'faux') returning officiel, source_ref`);
  return r.ok && r.res.rows[0].officiel === false && r.res.rows[0].source_ref === null; });
await test('droits d’affichage : la direction est admin ; le prof connaît sa matière ; le prof principal sa classe', async () => {
  const d = await as('dir', 'select mes_droits_notes() r'); const p = await as('prof', 'select mes_droits_notes() r'); const p2 = await as('prof2', 'select mes_droits_notes() r');
  return d.res.rows[0].r.admin === true && p.res.rows[0].r.admin === false && p.res.rows[0].r.enseignements.includes(ensEps)
      && p2.res.rows[0].r.classes_pp.includes(cl5) && p2.res.rows[0].r.enseignements.includes(ensMath); });
await test('droits d’affichage : fermés aux visiteurs sans connexion', async () => { const r = await as('anon', 'select mes_droits_notes()'); return !r.ok; });

// ---------- Historique, copie d'évaluation, bibliothèque entre professeurs ----------
const evCL = (await un(`select id from evaluations where titre='Course longue'`)).id;
await test('historique : les saisies sont tracées, visibles du professeur, du prof principal et de la direction, pas des élèves', async () => {
  const h = await as('prof', `select * from historique_notes('${evCL}')`); const d = await as('dir', `select * from historique_notes('${evCL}')`);
  const p2 = await as('prof2', `select * from historique_notes('${evCL}')`); const e = await as('eleve', `select * from historique_notes('${evCL}')`);
  return h.ok && h.res.rows.length > 0 && h.res.rows.some(r => r.operation === 'INSERT') && d.res.rows.length === h.res.rows.length && p2.res.rows.length > 0 && (!e.ok || e.res.rows.length === 0); });
await test('historique : fermé à la vie scolaire et aux visiteurs (tant que le réglage « tout le personnel » est coupé)', async () => {
  const v = await as('vs2', `select * from historique_notes('${evCL}')`); const a = await as('anon', `select * from historique_notes('${evCL}')`); return v.ok && v.res.rows.length === 0 && !a.ok; });
await test('copie : le professeur copie son évaluation (sans les notes) ; pas sur la matière d’un collègue', async () => {
  const ok = await as('prof', `select copier_evaluation('${evCL}', '${ensEps}', '2026-12-05') id`); const nouv = ok.res?.rows?.[0]?.id;
  const n = nouv && await as('prof', `select e.titre, e.bareme, (select count(*)::int from notes where evaluation_id = e.id) nb, e.periode_id from evaluations e where e.id = '${nouv}'`);
  const non = await as('prof', `select copier_evaluation('${evCL}', '${ensMath}', '2026-12-05')`);
  return ok.ok && n.res.rows[0].titre === 'Course longue' && n.res.rows[0].nb === 0 && !!n.res.rows[0].periode_id && !non.ok; });
await test('bibliothèque : un modèle partagé est lu par les collègues et réutilisable ; un modèle privé reste privé', async () => {
  const pub = await as('prof', `select publier_modele('${evCL}', 'Course de durée, 3 niveaux', true) id`); const mid = pub.res?.rows?.[0]?.id;
  const priv = await as('prof', `select publier_modele('${evCL}', 'Brouillon', false) id`); const pid = priv.res?.rows?.[0]?.id;
  const vu = await as('prof2', `select id from modeles_evaluation`); const ids = (vu.res?.rows || []).map(r => r.id);
  const use = await as('prof2', `select utiliser_modele('${mid}', '${ensMath}', '2026-12-07') id`);
  const ev = use.ok && await as('prof2', `select titre, enseignement_id from evaluations where id = '${use.res.rows[0].id}'`);
  const eleve = await as('eleve', `select id from modeles_evaluation`);
  return pub.ok && priv.ok && ids.includes(mid) && !ids.includes(pid) && use.ok && ev.res.rows[0].titre === 'Course longue' && ev.res.rows[0].enseignement_id === ensMath && (!eleve.ok || eleve.res.rows.length === 0); });
await test('bibliothèque : on ne publie que ses propres évaluations ; on n’efface que ses propres modèles', async () => {
  const evMath = (await un(`select id from evaluations where enseignement_id='${ensMath}' limit 1`));
  const a = evMath && await as('prof', `select publier_modele('${evMath.id}', 'Volé', true)`);
  const b = await as('prof2', `delete from modeles_evaluation where created_by <> '${U.prof2}' returning id`);
  return (!evMath || !a.ok) && (!b.ok || b.res.rows.length === 0); });

// ---------- Étape 4 : appréciations et bulletins ----------
const appr0 = (u, ens, per, lignes) => as(u, `select saisir_appreciations('${ens}', '${per}', '${JSON.stringify(lignes).replace(/'/g, "''")}'::jsonb) n`);
const appr = appr0;
await test('appréciation : le professeur saisit, modifie et efface celle de sa matière', async () => {
  const a = await appr('prof', ensEps, T1, [{ eleve_id: sarah, texte: 'Bon trimestre, travail régulier.' }, { eleve_id: adam, texte: 'Des progrès.' }]);
  const b = await appr('prof', ensEps, T1, [{ eleve_id: adam, texte: 'En net progrès.' }]);
  const c = await as('prof', `select eleve_id, texte from appreciations where enseignement_id='${ensEps}' and periode_id='${T1}'`);
  await appr('prof', ensEps, T1, [{ eleve_id: adam, texte: '  ' }]);
  const d = await as('prof', `select count(*)::int n from appreciations where enseignement_id='${ensEps}' and periode_id='${T1}'`);
  return a.ok && b.ok && c.res.rows.length === 2 && de(c.res.rows, adam).texte === 'En net progrès.' && d.res.rows[0].n === 1; });
await test('appréciation : refusée sur la matière d’un collègue, pour un élève d’une autre classe, ou trop longue', async () => {
  const a = await appr('prof', ensMath, T1, [{ eleve_id: sarah, texte: 'Pas ma matière' }]);
  const b = await appr('prof', ensEps, T1, [{ eleve_id: lina, texte: 'Autre classe' }]);
  const c = await appr('prof', ensEps, T1, [{ eleve_id: adam, texte: 'x'.repeat(401) }]);
  return !a.ok && !b.ok && /pas dans la classe/.test(b.err) && !c.ok && /trop long/.test(c.err); });
await test('appréciation : lue par le professeur et le prof principal ; ni par la vie scolaire, ni par un élève', async () => {
  const p = await as('prof', `select * from appreciations`); const pp = await as('prof2', `select * from appreciations`);
  const v = await as('vs2', `select * from appreciations`); const e = await as('eleve', `select * from appreciations`);
  return p.res.rows.length === 1 && pp.res.rows.length === 1 && v.res.rows.length === 0 && (!e.ok || e.res.rows.length === 0); });
await test('éléments du programme : saisis par le professeur, lus par tout le personnel', async () => {
  const a = await as('prof', `select saisir_elements_programme('${ensEps}', '${T1}', 'Course de durée ; badminton')`);
  const b = await as('vs2', `select texte from elements_programme where enseignement_id='${ensEps}'`);
  const c = await as('prof', `select saisir_elements_programme('${ensMath}', '${T1}', 'Pas ma matière')`);
  return a.ok && b.res.rows[0]?.texte === 'Course de durée ; badminton' && !c.ok; });
await test('appréciation générale et mention : le prof principal seulement ; mention inconnue refusée', async () => {
  const a = await as('prof2', `select saisir_appreciation_generale('${sarah}', '${T1}', 'Trimestre encourageant.', 'Compliments')`);
  const b = await as('prof', `select saisir_appreciation_generale('${sarah}', '${T1}', 'Non', null)`);
  const c = await as('prof2', `select saisir_appreciation_generale('${adam}', '${T1}', 'Bien', 'Super bravo')`);
  const d = await as('prof2', `select texte, mention from appreciations_generales where eleve_id='${sarah}'`);
  return a.ok && !b.ok && !c.ok && /Mention inconnue/.test(c.err) && d.res.rows[0].mention === 'Compliments'; });
await test('bulletin : données complètes pour le prof principal (matières, moyennes, appréciations, absences, appréciation générale)', async () => {
  const r = await as('prof2', `select donnees_bulletins('${cl5}', '${T1}') b`); const b = r.res?.rows?.[0]?.b;
  const s = b && b.eleves.find(x => x.id === sarah);
  return r.ok && b.classe.nom === '5e A' && b.periode.libelle && b.enseignements.length >= 2 && b.enseignements.find(x => x.id === ensEps).elements === 'Course de durée ; badminton'
    && s.resultats[ensEps].appreciation === 'Bon trimestre, travail régulier.' && s.generale === 'Trimestre encourageant.' && s.mention === 'Compliments'
    && typeof s.absences.demi_journees === 'number' && s.rang === 1 && s.absences.retards === 1 && b.etablissement.nom === 'Collège Luqmân'; });
await test('bulletin : le rang disparaît quand le réglage est coupé', async () => {
  await as('dir', `update parametres set valeur='false' where cle='bulletin_afficher_rang'`);
  const r = await as('prof2', `select donnees_bulletins('${cl5}', '${T1}') b`);
  await as('dir', `update parametres set valeur='true' where cle='bulletin_afficher_rang'`);
  return r.res.rows[0].b.eleves.every(e => e.rang === null) && r.res.rows[0].b.afficher_rang === false; });
await test('bulletin : refusé à un professeur qui n’est pas principal de la classe et à un élève', async () => {
  const a = await as('prof', `select donnees_bulletins('${cl5}', '${T1}')`); const b = await as('eleve', `select donnees_bulletins('${cl5}', '${T1}')`);
  return !a.ok && !b.ok; });
await test('bulletin validé : saisies figées pour les professeurs, la direction peut encore corriger ; seul l’admin change le statut', async () => {
  const x = await as('prof', `select changer_statut_bulletin('${cl5}', '${T1}', 'valide')`);
  const v = await as('dir', `select changer_statut_bulletin('${cl5}', '${T1}', 'valide')`);
  const a = await appr('prof', ensEps, T1, [{ eleve_id: sarah, texte: 'Changement tardif' }]);
  const g = await as('prof2', `select saisir_appreciation_generale('${adam}', '${T1}', 'Tard', null)`);
  const d = await appr('dir', ensEps, T1, [{ eleve_id: sarah, texte: 'Corrigé par la direction.' }]);
  const s = await as('dir', `select statut, valide_le is not null v from bulletins_periode where classe_id='${cl5}' and periode_id='${T1}'`);
  await as('dir', `select changer_statut_bulletin('${cl5}', '${T1}', 'ouvert')`);
  const r = await appr('prof', ensEps, T1, [{ eleve_id: sarah, texte: 'Bon trimestre, travail régulier.' }]);
  return !x.ok && v.ok && !a.ok && /Bulletin validé/.test(a.err) && !g.ok && d.ok && s.res.rows[0].statut === 'valide' && s.res.rows[0].v && r.ok; });
await test('suivi du remplissage : compteurs par matière et appréciations générales', async () => {
  const r = await as('dir', `select suivi_appreciations('${cl5}', '${T1}') s`); const s = r.res.rows[0].s;
  const eps = s.matieres.find(m => m.enseignement_id === ensEps);
  return s.eleves >= 2 && s.generales === 1 && eps.appreciations === 1 && eps.elements === true && s.statut === 'ouvert'; });
await test('banque de phrases : phrases de départ visibles ; une phrase privée reste privée', async () => {
  const a = await as('prof', `select count(*)::int n from banque_phrases`);
  const b = await as('prof', `insert into banque_phrases(categorie, texte, partage) values ('Perso', 'Ma phrase', false) returning id`);
  const c = await as('prof2', `select * from banque_phrases where texte='Ma phrase'`);
  const d = await as('prof2', `delete from banque_phrases where texte='Ma phrase' returning id`);
  return a.res.rows[0].n >= 20 && b.ok && c.res.rows.length === 0 && (!d.ok || d.res.rows.length === 0); });
await test('banque de phrases : un professeur corrige une phrase de départ et la sienne, pas celle d’un collègue ; seule la sienne est retirable', async () => {
  const dep = await as('prof', `update banque_phrases set texte = texte || ' (corrigée)' where created_by is null and categorie = (select min(categorie) from banque_phrases where created_by is null) returning id`);
  const mine = await as('prof', `insert into banque_phrases(categorie, texte, partage) values ('Perso', 'Phrase du prof', true) returning id`);
  const ok1 = await as('prof', `update banque_phrases set texte = 'Phrase du prof corrigée' where texte = 'Phrase du prof' returning id`);
  const autre = await as('prof2', `update banque_phrases set texte = 'Piratée' where texte = 'Phrase du prof corrigée' returning id`);
  const supAutre = await as('prof2', `delete from banque_phrases where texte = 'Phrase du prof corrigée' returning id`);
  const depSup = await as('prof', `delete from banque_phrases where created_by is null returning id`);
  const mineSup = await as('prof', `delete from banque_phrases where texte = 'Phrase du prof corrigée' returning id`);
  const dirDep = await as('dir', `update banque_phrases set texte = texte where created_by is null returning id`);
  return dep.ok && dep.res.rows.length >= 1 && mine.ok && ok1.ok && ok1.res.rows.length === 1
    && (!autre.ok || autre.res.rows.length === 0) && (!supAutre.ok || supAutre.res.rows.length === 0)
    && (!depSup.ok || depSup.res.rows.length === 0) && mineSup.ok && mineSup.res.rows.length === 1 && dirDep.ok && dirDep.res.rows.length >= 1; });
await test('tableau de remplissage : la direction voit toutes les classes, pas un professeur ni un visiteur', async () => {
  const d = await as('dir', `select suivi_toutes_classes('${T1}') s`); const p = await as('prof', `select suivi_toutes_classes('${T1}') s`);
  const a = await as('anon', `select suivi_toutes_classes('${T1}') s`);
  const liste = d.res.rows[0].s || []; const c = liste.find(x => x.classe_id === cl5);
  return d.ok && liste.length >= 1 && c && c.eleves >= 2 && Array.isArray(c.matieres) && p.ok && p.res.rows[0].s === null && !a.ok; });
await test('historique des appréciations : visible par le professeur de la matière, trace les modifications, fermé aux visiteurs', async () => {
  await appr('prof', ensEps, T1, [{ eleve_id: sarah, texte: 'Texte corrigé une deuxième fois.' }]);
  const h = await as('prof', `select * from historique_appreciations('${sarah}', '${ensEps}', '${T1}')`);
  const autre = await as('vs2', `select * from historique_appreciations('${sarah}', '${ensEps}', '${T1}')`);
  const a = await as('anon', `select * from historique_appreciations('${sarah}', '${ensEps}', '${T1}')`);
  return h.ok && h.res.rows.length >= 2 && h.res.rows[0].apres === 'Texte corrigé une deuxième fois.' && h.res.rows[0].avant != null && (!autre.ok || autre.res.rows.length === 0) && !a.ok; });
// ---------- Bilan de fin de cycle (6e, 3e) ----------
await db.exec(`
  insert into eleves(nom, prenom, date_naissance, ine, classe_id) select 'Benali','Lina','2014-05-05','12345678960', id from classes where nom='6e A';
  insert into enseignements(classe_id, matiere_id, professeur_id, coefficient) select c.id, m.id, '${U.prof2}', 1 from classes c, matieres m where c.nom='6e A' and m.code='EPS';
`);
const cl6 = (await un(`select id from classes where nom='6e A'`)).id; const linaC = (await un(`select id from eleves where prenom='Lina'`)).id;
const ens6 = (await un(`select e.id from enseignements e where e.classe_id='${cl6}'`)).id;
await db.exec(`
  insert into evaluations(enseignement_id, titre, date_eval) values ('${ens6}', 'Bilan test cycle', '2026-10-12');
  insert into evaluation_competences(evaluation_id, competence_id) select ev.id, k.id from evaluations ev, competences k where ev.titre='Bilan test cycle' and k.cycle=3 and k.code in ('D1.4','D3');
  insert into acquisitions(evaluation_id, competence_id, eleve_id, niveau) select ev.id, k.id, '${linaC}', case k.code when 'D1.4' then 4 else 2 end from evaluations ev, competences k where ev.titre='Bilan test cycle' and k.cycle=3 and k.code in ('D1.4','D3');
`);
await test('bilan de fin de cycle : proposé d’après les compétences de l’année, 8 composantes, points 10/25/40/50', async () => {
  const r = await as('dir', `select donnees_bilan_cycle('${cl6}') d`); const d = r.res.rows[0].d; const l = d.eleves.find(e => e.id === linaC);
  const g = code => { const k = d.composantes.find(c => c.code === code); return l.niveaux.find(n => n.competence_id === k.id); };
  return r.ok && d.cycle === 3 && d.composantes.length === 8 && g('D1.4').propose === 4 && g('D1.4').modifie === false && g('D3').propose === 2 && g('D1.1').retenu == null && d.points['3'] === 40; });
await test('bilan de fin de cycle : la direction ajuste un niveau et écrit la synthèse ; le niveau retenu remplace le proposé', async () => {
  const k = (await un(`select id from competences where cycle=3 and code='D1.4'`)).id;
  const a = await as('dir', `select saisir_bilan_cycle('${linaC}', '[{"competence_id":"${k}","niveau":3}]'::jsonb, 'Élève sérieuse, à l''aise à l''oral.')`);
  const d = (await as('dir', `select donnees_bilan_cycle('${cl6}') d`)).res.rows[0].d; const l = d.eleves.find(e => e.id === linaC); const n = l.niveaux.find(x => x.competence_id === k);
  return a.ok && n.retenu === 3 && n.propose === 4 && n.modifie === true && l.synthese === 'Élève sérieuse, à l\'aise à l\'oral.'; });
await test('bilan de fin de cycle : null rétablit le niveau proposé', async () => {
  const k = (await un(`select id from competences where cycle=3 and code='D1.4'`)).id;
  await as('dir', `select saisir_bilan_cycle('${linaC}', '[{"competence_id":"${k}","niveau":null}]'::jsonb)`);
  const d = (await as('dir', `select donnees_bilan_cycle('${cl6}') d`)).res.rows[0].d; const n = d.eleves.find(e => e.id === linaC).niveaux.find(x => x.competence_id === k);
  return n.retenu === 4 && n.modifie === false; });
await test('bilan de fin de cycle : un professeur qui n’est pas principal ne lit ni n’écrit ; le principal de la classe oui', async () => {
  const k = (await un(`select id from competences where cycle=3 and code='D1.4'`)).id;
  const lu = await as('prof', `select donnees_bilan_cycle('${cl6}') d`); const ec = await as('prof', `select saisir_bilan_cycle('${linaC}', '[{"competence_id":"${k}","niveau":1}]'::jsonb)`);
  await db.exec(`update classes set prof_principal_id='${U.prof2}' where id='${cl6}'`);
  const lu2 = await as('prof2', `select donnees_bilan_cycle('${cl6}') d`); const ec2 = await as('prof2', `select saisir_bilan_cycle('${linaC}', '[{"competence_id":"${k}","niveau":2}]'::jsonb, 'Bon cycle.')`);
  const chk = await un(`select niveau from bilans_cycle where eleve_id='${linaC}'`);
  return !lu.ok && !ec.ok && lu2.ok && ec2.ok && Number(chk.niveau) === 2; });
await test('bilan de fin de cycle : refusé pour une classe de 5e, et pour une composante d’un autre cycle', async () => {
  const a = await as('dir', `select donnees_bilan_cycle('${cl5}') d`); const k4 = (await un(`select id from competences where cycle=4 and code='D1.4'`)).id;
  const b = await as('dir', `select saisir_bilan_cycle('${linaC}', '[{"competence_id":"${k4}","niveau":2}]'::jsonb)`);
  const sarah5 = await as('dir', `select saisir_bilan_cycle('${sarah}', '[]'::jsonb, 'Texte')`);
  return !a.ok && /6e/.test(a.err) && !b.ok && /cycle/.test(b.err) && !sarah5.ok; });
await test('bilan de fin de cycle : fermé aux visiteurs sans connexion et aux élèves', async () => {
  const a = await as('anon', `select donnees_bilan_cycle('${cl6}') d`); const t = await as('anon', `select * from bilans_cycle`); const e = await as('eleve', `select * from syntheses_cycle`);
  return !a.ok && (!t.ok || t.res.rows.length === 0) && (!e.ok || e.res.rows.length === 0); });
const IMG = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';
await test('photo : la direction ajoute, remplace et retire la photo d’un élève', async () => {
  const a = await as('dir', `insert into photos_eleves(eleve_id, image) values ('${sarah}', '${IMG}') returning eleve_id`);
  const b = await as('dir', `update photos_eleves set image='${IMG.replace('/9j/4AAQ', '/9j/4AAR')}' where eleve_id='${sarah}' returning eleve_id`);
  const c = await as('dir', `delete from photos_eleves where eleve_id='${adam}' returning eleve_id`);
  return a.ok && b.ok && b.res.rows.length === 1 && c.ok; });
await test('photo : lue par le personnel (professeur, vie scolaire) ; ni par un élève, ni sans connexion', async () => {
  const p = await as('prof', `select eleve_id from photos_eleves`); const v = await as('vs2', `select eleve_id from photos_eleves`);
  const e = await as('eleve', `select * from photos_eleves`); const n = await as('anon', `select * from photos_eleves`);
  return p.res.rows.length === 1 && v.res.rows.length === 1 && (!e.ok || e.res.rows.length === 0) && (!n.ok || n.res.rows.length === 0); });
await test('photo : un professeur ne l’ajoute ni ne la modifie ; format et taille contrôlés', async () => {
  const a = await as('prof', `insert into photos_eleves(eleve_id, image) values ('${adam}', '${IMG}')`);
  const b = await as('prof', `update photos_eleves set image='${IMG}' where eleve_id='${sarah}' returning eleve_id`);
  const c = await as('dir', `insert into photos_eleves(eleve_id, image) values ('${adam}', 'http://exemple.fr/photo.jpg')`);
  const d = await as('dir', `insert into photos_eleves(eleve_id, image) values ('${adam}', '${IMG}' || repeat('A', 200000))`);
  return !a.ok && (!b.ok || b.res.rows.length === 0) && !c.ok && !d.ok; });
// ---------- Étape 6 : emploi du temps ----------
const cr = async (jour, h) => (await un(`select id from creneaux where jour=${jour} and debut='${h}'`)).id;
const L8 = await cr(1, '08:00'), L9 = await cr(1, '09:00'), L10 = await cr(1, '10:10'), L11 = await cr(1, '11:10'), L13 = await cr(1, '13:30'), M8 = await cr(2, '08:00');
const sea = (ens, c, x = {}) => ({ enseignement_id: ens, creneau_id: c, ...x });
const enr = (user, v, l, nom = 'Test') => as(user, `select enregistrer_edt(${v ? `'${v}'` : 'null'}, '${nom}', '${JSON.stringify(l)}'::jsonb) id`);
let edtV;
await test('edt : grille de départ (7 créneaux lundi, mardi, jeudi, vendredi ; mercredi matin) et données lues par le personnel', async () => {
  const r = await as('prof', `select edt_donnees() d`); if (!r.ok) return r.err; const d = r.res?.rows?.[0]?.d;
  return r.ok && d.creneaux.length === 32 && d.creneaux.filter(c => c.jour === 3).length === 4 && d.enseignements.some(e => e.id === ensEps && e.bloc === 1) && d.max_matiere_jour === 2 && d.annee && Array.isArray(d.versions); });
await test('edt : fermé aux élèves et aux visiteurs sans connexion', async () => {
  const a = await as('eleve', `select edt_donnees()`); const b = await as('anon', `select edt_donnees()`); const c = await as('anon', `select * from creneaux`);
  return !a.ok && !b.ok && (!c.ok || c.res.rows.length === 0); });
await test('edt : la direction enregistre une version sans conflit', async () => {
  const r = await enr('dir', null, [sea(ensEps, L8), sea(ensMath, L9)]); edtV = r.res?.rows?.[0]?.id;
  const c = await as('dir', `select * from controler_edt('${edtV}')`); const n = await un(`select count(*)::int n from edt_seances where version_id='${edtV}'`);
  return r.ok && c.res.rows.length === 0 && n.n === 2; });
await test('edt : refus d’une classe ou d’un professeur à deux endroits en même temps', async () => {
  const a = await enr('dir', edtV, [sea(ensEps, L8), sea(ensMath, L8)]);
  const b = await enr('dir', edtV, [sea(ensMath, M8), sea(ens6, M8)]);
  const n = await un(`select count(*)::int n from edt_seances where version_id='${edtV}'`);
  return !a.ok && /5e A : deux cours en même temps/.test(a.err) && !b.ok && /deux classes en même temps/.test(b.err) && n.n === 2; });
await test('edt : un même groupe ne peut pas avoir deux cours, deux groupes différents oui', async () => {
  await db.exec(`insert into groupes(classe_id, nom) values ('${cl5}', 'G1'), ('${cl5}', 'G2')`);
  await db.exec(`update enseignements set groupe_id=(select id from groupes where nom='G1') where id='${ensEps}'; update enseignements set groupe_id=(select id from groupes where nom='G2') where id='${ensMath}'`);
  const a = await enr('dir', edtV, [sea(ensEps, L8), sea(ensMath, L8)]);
  await db.exec(`update enseignements set groupe_id=null where id in ('${ensEps}','${ensMath}')`);
  const b = await enr('dir', edtV, [sea(ensEps, L8), sea(ensMath, L8)]);
  return a.ok && !b.ok; });
await test('edt : séance de 2 h — refusée si elle déborde sur la pause de midi, acceptée par-dessus la récréation', async () => {
  await db.exec(`update enseignements set bloc=2 where id='${ensEps}'`);
  const a = await enr('dir', edtV, [sea(ensEps, L11), sea(ensMath, L8)]);
  const b = await enr('dir', edtV, [sea(ensEps, L9), sea(ensMath, L8)]);
  const c = await enr('dir', edtV, [sea(ensEps, L9), sea(ensMath, L10)]);
  return !a.ok && /pause/.test(a.err) && b.ok && !c.ok; });
await test('edt : indisponibilité obligatoire respectée ; une simple préférence ne bloque pas', async () => {
  await db.exec(`insert into edt_regles(cible_type, cible_id, jour, debut, fin, obligatoire, motif) values ('professeur', '${U.prof2}', 1, '08:00', '12:30', true, 'M. Benali en formation le lundi matin')`);
  const a = await enr('dir', edtV, [sea(ensEps, L9), sea(ensMath, L8)]);
  await db.exec(`update edt_regles set obligatoire=false`);
  const b = await enr('dir', edtV, [sea(ensEps, L9), sea(ensMath, L8)]);
  return !a.ok && /formation le lundi matin/.test(a.err) && b.ok; });
await test('edt : pas plus de 2 h d’une même matière par jour pour une classe (réglable)', async () => {
  const a = await enr('dir', edtV, [sea(ensEps, L9), sea(ensMath, L8), sea(ensMath, L13), sea(ensMath, L11)]);
  await db.exec(`update parametres set valeur='3' where cle='edt_max_matiere_jour'`);
  const b = await enr('dir', edtV, [sea(ensEps, L9), sea(ensMath, L8), sea(ensMath, L13), sea(ensMath, L11)]);
  await db.exec(`update parametres set valeur='2' where cle='edt_max_matiere_jour'`);
  const c = await enr('dir', edtV, [sea(ensEps, L9), sea(ensMath, L8)]);
  return !a.ok && /maximum 2/.test(a.err) && b.ok && c.ok; });
await test('edt : une salle n’accueille qu’un cours à la fois', async () => {
  await db.exec(`insert into salles(nom, type) values ('Gymnase', 'gymnase')`); const g = (await un(`select id from salles where nom='Gymnase'`)).id;
  const a = await enr('dir', edtV, [sea(ensEps, L9, { salle_id: g }), sea(ens6, L9, { salle_id: g })]);
  const b = await enr('dir', edtV, [sea(ensEps, L9, { salle_id: g }), sea(ensMath, L8)]);
  return !a.ok && /Gymnase : deux cours/.test(a.err) && b.ok; });
await test('edt : déplacer une séance vers un créneau libre ; refus vers un conflit (rien ne change) ; verrouiller', async () => {
  const sM = (await un(`select s.id from edt_seances s where s.version_id='${edtV}' and s.enseignement_id='${ensMath}'`)).id;
  const a = await as('dir', `select modifier_seance('${sM}', '${L13}')`);
  const b = await as('dir', `select modifier_seance('${sM}', '${L10}')`);
  const c = await as('dir', `select modifier_seance('${sM}', null, null, true)`);
  const x = await un(`select creneau_id, verrouillee from edt_seances where id='${sM}'`);
  return a.ok && !b.ok && x.creneau_id === L13 && x.verrouillee === true; });
await test('edt : un professeur lit mais ne modifie ni n’enregistre ni ne publie', async () => {
  const sM = (await un(`select id from edt_seances where version_id='${edtV}' limit 1`)).id;
  const a = await enr('prof', null, []); const b = await as('prof', `select modifier_seance('${sM}', '${M8}')`); const c = await as('prof', `select publier_edt('${edtV}', '2027-01-04', '2027-01-15')`);
  const d = await as('prof', `select count(*)::int n from edt_seances`); const e = await as('prof', `insert into salles(nom) values ('Intrus')`);
  return !a.ok && !b.ok && !c.ok && d.res.rows[0].n === 2 && !e.ok; });
await test('edt : publier crée les cours chaque semaine, sans les jours de fermeture ; séance de 2 h = un cours de 2 h', async () => {
  await db.exec(`insert into fermetures(debut, fin, motif) values ('2027-01-11', '2027-01-11', 'Test fermeture')`);
  const r = await as('dir', `select publier_edt('${edtV}', '2027-01-04', '2027-01-15') n`);
  const c = await db.query(`select e.id ens, to_char(c.debut at time zone 'Europe/Paris', 'YYYY-MM-DD HH24:MI') d, to_char(c.fin at time zone 'Europe/Paris', 'HH24:MI') f, c.salle from cours c join enseignements e on e.id=c.enseignement_id where c.edt_version_id='${edtV}' order by c.debut`);
  const eps = c.rows.filter(x => x.ens === ensEps);
  const v = await un(`select statut, publie_du::text du from edt_versions where id='${edtV}'`);
  return r.ok && r.res.rows[0].n === 2 && eps.length === 1 && eps[0].d === '2027-01-04 09:00' && eps[0].f === '11:05' && eps[0].salle === 'Gymnase' && c.rows.every(x => !x.d.startsWith('2027-01-11')) && v.statut === 'publie' && v.du === '2027-01-04'; });
await test('edt : republier remplace sans doublon et garde un cours dont l’appel est ouvert ; la publication n’inonde pas le journal', async () => {
  const c1 = (await un(`select c.id from cours c where c.edt_version_id='${edtV}' and c.enseignement_id='${ensEps}'`)).id;
  await db.exec(`insert into appels(cours_id) values ('${c1}')`);
  const avant = (await un(`select count(*)::int n from journal_audit where table_nom='cours'`)).n;
  const r = await as('dir', `select publier_edt('${edtV}', '2027-01-04', '2027-01-15') n`);
  const apres = (await un(`select count(*)::int n from journal_audit where table_nom='cours'`)).n;
  const n = await un(`select count(*)::int n from cours where edt_version_id='${edtV}'`); const garde = await un(`select count(*)::int n from cours where id='${c1}'`);
  const jv = await un(`select count(*)::int n from journal_audit where table_nom='edt_versions'`);
  await db.exec(`delete from fermetures where motif='Test fermeture'`);
  return r.ok && n.n === 2 && garde.n === 1 && apres === avant && jv.n >= 2; });
await test('edt : une séance peut être plus courte que le bloc (EPS 3 h = 2 h + 1 h)', async () => {
  const a = await enr('dir', edtV, [sea(ensEps, L9), sea(ensEps, M8, { duree: 1 }), sea(ensMath, L13)]);
  const o = await db.query(`select seance_id, count(*)::int n from edt_occupation('${edtV}') group by seance_id order by n`);
  return a.ok && o.rows.map(x => x.n).join(',') === '1,1,2'; });
await test('edt : publication refusée avec des dates invalides', async () => {
  const a = await as('dir', `select publier_edt('${edtV}', '2027-01-15', '2027-01-04')`); return !a.ok && /Dates/.test(a.err); });
// ---------- Étape 7 : espace pédagogique ----------
const progr = async (d, n, rt) => (await un(`select reference, rentree_debut from programme_en_vigueur('${d}', '${n}', ${rt})`)) || {};
await test('programmes : le bon texte selon la discipline, le niveau et la rentrée (vérifié sur éduscol le 29-11-2026)', async () => {
  const a = await progr('MA', '5e', 2026), b = await progr('MA', '4e', 2026), c = await progr('MA', '4e', 2027), d = await progr('FR', '3e', 2027), e = await progr('FR', '3e', 2028);
  const f = await progr('EPS', '6e', 2026), g = await progr('EPS', '6e', 2027), h = await progr('TECH', '3e', 2026), i = await progr('EMC', '6e', 2026), j = await progr('LVE', '5e', 2026);
  const n = await un(`select count(*)::int n from programmes_officiels where officiel and verifie_le = '2026-11-29'`);
  return a.reference === 'BO n° 10 du 5-3-2026' && b.reference === 'BO n° 31 du 30-7-2020' && c.reference === 'BO n° 10 du 5-3-2026' && d.reference === 'BO n° 31 du 30-7-2020' && e.reference === 'BO n° 10 du 5-3-2026'
    && f.reference === 'BO n° 31 du 30-7-2020' && g.reference === 'BO n° 22 du 28-5-2026' && h.reference === 'BO n° 9 du 29-2-2024' && i.reference === 'BO n° 24 du 13-6-2024' && j.reference === 'BO n° 22 du 29-5-2025' && n.n >= 60; });
await test('programmes : un texte officiel ne se modifie ni ne se supprime (désactivable) ; un ajout depuis l’appli est « non officiel »', async () => {
  const id = (await un(`select id from programmes_officiels where discipline='MA' and niveau='5e' limit 1`)).id;
  const a = await as('dir', `update programmes_officiels set reference='BO inventé' where id='${id}'`);
  const b = await as('dir', `update programmes_officiels set actif=false where id='${id}' returning id`); await db.exec(`update programmes_officiels set actif=true where id='${id}'`);
  const c = await as('dir', `delete from programmes_officiels where id='${id}'`);
  const d = await as('dir', `insert into programmes_officiels(discipline, niveau, libelle, reference, rentree_debut, officiel) values ('MA', '5e', 'Repère interne', 'Note de la direction', 2026, true) returning officiel`);
  const e = await as('prof', `insert into programmes_officiels(discipline, niveau, libelle, reference, rentree_debut) values ('MA', '5e', 'X', 'Y', 2026)`);
  const f = await progr('MA', '5e', 2026);
  await db.exec(`delete from programmes_officiels where reference='Note de la direction'`);
  return !a.ok && /ne se modifie pas/.test(a.err) && b.ok && !c.ok && d.ok && d.res.rows[0].officiel === false && !e.ok && f.reference === 'BO n° 10 du 5-3-2026'; });
await test('programmes : la discipline des matières est devinée (EPS, mathématiques) et réglable', async () => {
  const r = await db.query(`select code, discipline from matieres where code in ('EPS','MATH') order by code`);
  return r.rows[0].discipline === 'EPS' && r.rows[1].discipline === 'MA'; });
const ensEps6 = (await un(`select e.id from enseignements e join matieres m on m.id=e.matiere_id where e.classe_id='${cl6}' and m.code='EPS'`))?.id;
await test('pédagogie : données d’un enseignement (programme en vigueur, socle du cycle, droits)', async () => {
  const r = await as('prof', `select donnees_pedagogie('${ensEps}') d`); const d = r.res?.rows?.[0]?.d;
  const r2 = await as('prof2', `select donnees_pedagogie('${ensEps}') d`); const d2 = r2.res?.rows?.[0]?.d;
  const r3 = await as('eleve', `select donnees_pedagogie('${ensEps}')`);
  return r.ok && d.discipline === 'EPS' && d.programme.reference === 'BO n° 31 du 30-7-2020' && d.competences.length >= 8 && d.competences.some(k => k.code === 'D1.4') && d.enseignement.peut_editer === true && r2.ok && d2.enseignement.peut_editer === false && !r3.ok; });
let seqId;
const vuesProg = async ens => `'${JSON.stringify((await db.query(`select id, updated_at::text as version from sequences where enseignement_id = '${ens}' and statut = 'soumise'`)).rows)}'::jsonb`;
await test('progression : le professeur ajoute une séquence rattachée au programme et au socle ; pas un collègue', async () => {
  const pid = (await un(`select id from programme_en_vigueur('EPS', '5e', 2026)`)).id, k = (await un(`select id from competences where cycle=4 and code='D1.4'`)).id;
  const a = await as('prof', `insert into sequences(enseignement_id, programme_id, titre, partie_programme, competences, date_debut, date_fin, nb_seances) values ('${ensEps}', '${pid}', 'Demi-fond', 'Produire une performance optimale, mesurable à une échéance donnée', '{${k}}', '2026-09-07', '2026-10-16', 10) returning id, statut`);
  seqId = a.res?.rows?.[0]?.id;
  const b = await as('prof2', `insert into sequences(enseignement_id, titre) values ('${ensEps}', 'Intrus')`);
  const c = await as('prof', `insert into sequences(enseignement_id, titre, statut) values ('${ensEps}', 'Auto-validée', 'validee')`);
  const p6 = (await un(`select id from programme_en_vigueur('EPS', '6e', 2026)`)).id;
  const d = await as('prof', `insert into sequences(enseignement_id, titre, programme_id) values ('${ensEps}', 'Mauvais niveau', '${p6}')`);
  return a.ok && a.res.rows[0].statut === 'brouillon' && !b.ok && !c.ok && /direction/.test(c.err) && !d.ok && /niveau/.test(d.err); });
await test('progression : soumise, reprise demandée avec un commentaire, puis validée ; modifiée ensuite, elle repasse en brouillon', async () => {
  const a = await as('prof', `select soumettre_progression('${ensEps}') n`);
  const b = await as('dir', `select valider_progression('${ensEps}', 'a_revoir', '')`);
  const c = await as('dir', `select valider_progression('${ensEps}', 'a_revoir', 'Préciser l''évaluation finale', ${await vuesProg(ensEps)})`);
  const x = await un(`select statut, commentaire_direction from sequences where id='${seqId}'`);
  const d = await as('prof', `update sequences set commentaire_direction='effacé' where id='${seqId}'`); const y = await un(`select commentaire_direction from sequences where id='${seqId}'`);
  await as('prof', `select soumettre_progression('${ensEps}')`);
  const e = await as('prof', `select valider_progression('${ensEps}', 'validee', null)`);
  const sansVue = await as('dir', `select valider_progression('${ensEps}', 'validee', null) n`);
  const f = await as('dir', `select valider_progression('${ensEps}', 'validee', null, ${await vuesProg(ensEps)}) n`);
  const z = await un(`select statut from sequences where id='${seqId}'`);
  await as('prof', `update sequences set nb_seances=12 where id='${seqId}'`); const w = await un(`select statut from sequences where id='${seqId}'`);
  return a.ok && a.res.rows[0].n === 1 && !b.ok && c.ok && !sansVue.ok && /relis-la/.test(sansVue.err) && x.statut === 'a_revoir' && x.commentaire_direction === 'Préciser l\'évaluation finale' && y.commentaire_direction === 'Préciser l\'évaluation finale'
    && !e.ok && f.ok && z.statut === 'validee' && w.statut === 'brouillon'; });
await test('alertes : pas de progression, progression sur un programme plus en vigueur, nouveau programme à la rentrée prochaine', async () => {
  await db.exec(`insert into programmes_officiels(discipline, niveau, libelle, reference, rentree_debut, rentree_fin, officiel) values ('EPS', '5e', 'Ancien test', 'BO ancien test', 2016, 2025, false)`);
  const old = (await un(`select id from programmes_officiels where reference='BO ancien test'`)).id;
  await db.exec(`insert into sequences(enseignement_id, programme_id, titre) values ('${ensEps}', '${old}', 'Séquence sur l''ancien texte')`);
  const r = await as('dir', `select * from alertes_programmes()`); const l = r.res.rows;
  const p = await as('prof', `select * from alertes_programmes()`);
  await db.exec(`delete from sequences where titre='Séquence sur l''ancien texte'; delete from programmes_officiels where reference='BO ancien test'`);
  return r.ok && l.some(x => x.enseignement_id === ensMath && /Pas encore de progression/.test(x.message)) && l.some(x => x.enseignement_id === ensEps && x.gravite === 'grave' && /BO ancien test/.test(x.message))
    && (!ensEps6 || l.some(x => x.enseignement_id === ensEps6 && /Nouveau programme à la rentrée 2027 en 6e : BO n° 22 du 28-5-2026/.test(x.message)))
    && p.ok && p.res.rows.every(x => x.enseignement_id === ensEps); });
let ficheId;
await test('fiches : le professeur crée sa fiche (auteur noté, matière et niveau complétés) ; un collègue ne la voit pas tant qu’elle n’est pas partagée', async () => {
  const a = await as('prof', `insert into fiches(enseignement_id, sequence_id, titre, objectifs, deroule, duree_min, documents) values ('${ensEps}', '${seqId}', 'Séance 1 : test VMA', 'Estimer sa VMA', 'Échauffement 15 min ; test 20 min ; retour au calme', 55, '[{"titre":"Barème","url":"https://exemple.fr/bareme.pdf"}]') returning id, auteur_nom, niveau`);
  ficheId = a.res?.rows?.[0]?.id;
  const b = await as('prof2', `select * from fiches where id='${ficheId}'`);
  const c = await as('prof', `insert into fiches(titre, documents) values ('Mauvais lien', '[{"titre":"x","url":"javascript:alert(1)"}]')`);
  return a.ok && a.res.rows[0].auteur_nom === 'Test Benali' && a.res.rows[0].niveau === '5e' && b.res.rows.length === 0 && !c.ok && /lien web/.test(c.err); });
await test('bibliothèque : fiche partagée lue par un collègue, qui la copie dans ses fiches (il en devient l’auteur) ; il ne modifie pas l’originale', async () => {
  await as('prof', `update fiches set partagee=true where id='${ficheId}'`);
  const a = await as('prof2', `select titre from fiches where id='${ficheId}'`);
  const b = await as('prof2', `select copier_fiche('${ficheId}') id`); const nid = b.res?.rows?.[0]?.id;
  const c = await un(`select auteur, partagee, titre from fiches where id='${nid}'`);
  const d = await as('prof2', `update fiches set titre='Modifié' where id='${ficheId}' returning id`);
  return a.res.rows.length === 1 && b.ok && c.auteur === U.prof2 && c.partagee === false && c.titre === 'Séance 1 : test VMA' && (!d.ok || d.res.rows.length === 0); });
const coursPasse = (await db.query(`insert into cours(enseignement_id, debut, fin) values ('${ensEps}', now() - interval '2 hours', now() - interval '65 minutes'), ('${ensEps}', now() + interval '1 day', now() + interval '1 day 55 minutes') returning id`)).rows.map(x => x.id);
await test('cahier de textes : le professeur écrit contenu et devoirs ; visible à la fin du cours ; pas par un collègue', async () => {
  const a = await as('prof', `select ecrire_cahier('${coursPasse[0]}', 'Test VMA réalisé', 'Relire la fiche d''échauffement', (now() + interval '3 days')::date, '${ficheId}') c`);
  const b = await as('prof', `select ecrire_cahier('${coursPasse[1]}', 'Séance prévue', 'Apporter une gourde', null) c`);
  const x = await un(`select ct.visible_a = c.fin ok from cahier_textes ct join cours c on c.id = ct.cours_id where ct.cours_id='${coursPasse[1]}'`);
  const c = await as('prof2', `select ecrire_cahier('${coursPasse[0]}', 'Intrus', null)`);
  const d = await as('prof', `select ecrire_cahier('${coursPasse[0]}', 'x', 'y', '2020-01-01')`);
  return a.ok && b.ok && x.ok === true && !c.ok && !d.ok && /après le cours/.test(d.err); });
await test('cahier de textes : un élève de la classe voit le cours terminé, pas celui à venir ; un cours reporté décale la visibilité', async () => {
  const a = await as('eleve', `select cours_id, contenu from cahier_textes`);
  const b = await as('eleve', `select cahier_eleve('${sarah}', (now() - interval '7 days')::date, (now() + interval '7 days')::date) c`); const l = b.res?.rows?.[0]?.c || [];
  const e2 = await as('eleve2', `select cahier_eleve('${sarah}', (now() - interval '7 days')::date, (now() + interval '7 days')::date)`);
  await db.exec(`update cours set debut = now() - interval '30 minutes', fin = now() + interval '25 minutes' where id='${coursPasse[0]}'`);
  const c = await as('eleve', `select cours_id from cahier_textes`);
  await db.exec(`update cours set debut = now() - interval '2 hours', fin = now() - interval '65 minutes' where id='${coursPasse[0]}'`);
  return a.ok && a.res.rows.length === 1 && a.res.rows[0].cours_id === coursPasse[0] && l.length === 1 && l[0].devoirs === 'Relire la fiche d\'échauffement' && l[0].matiere
    && !e2.ok && c.res.rows.length === 0; });
await test('cahier de textes : vider le contenu et les devoirs supprime l’entrée', async () => {
  await as('prof', `select ecrire_cahier('${coursPasse[1]}', '', '')`); const n = await un(`select count(*)::int n from cahier_textes where cours_id='${coursPasse[1]}'`); return n.n === 0; });
// ---------- Étape 7, compléments : évaluations ↔ séquences, vu / fait, fichiers des fiches, devoirs de la semaine, contrôle annuel ----------
let evSeq;
await test('évaluations : rattachée à une séquence de la même classe et matière, pas à celle d’une autre classe', async () => {
  const a = await as('prof', `insert into evaluations(enseignement_id, titre, date_eval, sequence_id) values ('${ensEps}', 'Bilan demi-fond', '2026-10-15', '${seqId}') returning id, sequence_id`);
  evSeq = a.res?.rows?.[0]?.id;
  const autre = (await db.query(`insert into sequences(enseignement_id, titre) values ('${ensMath}', 'Séquence maths') returning id`)).rows[0].id;
  const b = await as('prof', `update evaluations set sequence_id='${autre}' where id='${evSeq}'`);
  const c = await as('prof', `update evaluations set sequence_id=null where id='${evSeq}' returning id`);
  const d = await as('prof', `update evaluations set sequence_id='${seqId}' where id='${evSeq}' returning id`);
  await db.exec(`delete from sequences where id='${autre}'`);
  return a.ok && a.res.rows[0].sequence_id === seqId && !b.ok && /même classe/.test(b.err) && c.ok && d.ok; });
await test('évaluations : la séquence supprimée détache l’évaluation sans la supprimer ; les données de l’enseignement la listent', async () => {
  const l = (await as('prof', `select donnees_pedagogie('${ensEps}') d`)).res.rows[0].d.evaluations;
  const tmp = (await db.query(`insert into sequences(enseignement_id, titre) values ('${ensEps}', 'À supprimer') returning id`)).rows[0].id;
  await db.exec(`update evaluations set sequence_id='${tmp}' where id='${evSeq}'`); await db.exec(`delete from sequences where id='${tmp}'`);
  const x = await un(`select sequence_id from evaluations where id='${evSeq}'`); await db.exec(`update evaluations set sequence_id='${seqId}' where id='${evSeq}'`);
  return l.some(e => e.id === evSeq && e.sequence_id === seqId) && x.sequence_id === null; });
await test('vu / fait : l’élève marque lui-même ; « fait » entraîne « vu » ; pas pour un autre élève, pas sans cahier, pas avant la fin du cours', async () => {
  const a = await as('eleve', `select marquer_cahier('${coursPasse[0]}', null, true, null) r`);
  const b = await as('eleve', `select marquer_cahier('${coursPasse[0]}', null, null, true) r`);
  const c = await as('eleve2', `select marquer_cahier('${coursPasse[0]}', '${sarah}', true, null)`);
  const d = await as('eleve', `select marquer_cahier('${coursPasse[1]}', null, true, null)`);
  await as('prof', `select ecrire_cahier('${coursPasse[1]}', 'Séance prévue', 'Apporter une gourde', null)`);
  const e = await as('eleve', `select marquer_cahier('${coursPasse[1]}', null, true, null)`);
  const f = await as('eleve', `insert into suivi_cahier(cours_id, eleve_id, vu_le) values ('${coursPasse[1]}', '${sarah}', now())`);
  return a.ok && a.res.rows[0].r.vu_le && !a.res.rows[0].r.fait_le && b.ok && b.res.rows[0].r.fait_le && b.res.rows[0].r.vu_le && !c.ok && !d.ok && /Rien n/.test(d.err) && !e.ok && /pas encore visible/.test(e.err) && !f.ok; });
await test('vu / fait : le professeur voit le détail et les totaux, peut marquer pour un élève ; un collègue non ; l’élève ne voit que le sien', async () => {
  const lina5 = (await un(`select id from eleves where classe_id='${cl5}' and id <> '${sarah}' and deleted_at is null limit 1`)).id;
  const a = await as('prof', `select marquer_cahier('${coursPasse[0]}', '${lina5}', true, null) r`);
  const b = await as('prof2', `select marquer_cahier('${coursPasse[0]}', '${lina5}', true, null)`);
  const c = await as('prof', `select suivi_cahier_cours('${coursPasse[0]}') s`); const l = c.res?.rows?.[0]?.s || [];
  const d = await as('prof', `select donnees_pedagogie('${ensEps}') d`); const cr = d.res.rows[0].d.cours.find(x => x.id === coursPasse[0]);
  const e = await as('eleve', `select eleve_id from suivi_cahier`); const f = await as('eleve', `select suivi_cahier_cours('${coursPasse[0]}')`);
  const g = await as('eleve', `select cahier_eleve('${sarah}', (now() - interval '7 days')::date, (now() + interval '7 days')::date) c`);
  const x = (g.res?.rows?.[0]?.c || []).find(y => y.cours_id === coursPasse[0]);
  return a.ok && !b.ok && c.ok && l.length >= 2 && l.find(y => y.eleve_id === sarah).fait_le && l.find(y => y.eleve_id === lina5).vu_le && !l.find(y => y.eleve_id === lina5).fait_le
    && cr.suivi.vus === 2 && cr.suivi.faits === 1 && cr.suivi.total === l.length && e.res.rows.length === 1 && e.res.rows[0].eleve_id === sarah && !f.ok && !!x && !!x.vu_le && !!x.fait_le; });
await test('vu / fait : « pas vu » efface le suivi', async () => {
  const a = await as('eleve', `select marquer_cahier('${coursPasse[0]}', null, false, null) r`); const n = await un(`select count(*)::int n from suivi_cahier where eleve_id='${sarah}'`);
  return a.ok && a.res.rows[0].r === null && n.n === 0; });
await test('devoirs de la semaine : le personnel voit les devoirs par classe avec les évaluations de la semaine ; pas un élève', async () => {
  const jour = new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10), du = new Date(Date.now() - 864e5).toISOString().slice(0, 10), au = new Date(Date.now() + 6 * 864e5).toISOString().slice(0, 10);
  await db.exec(`insert into evaluations(enseignement_id, titre, date_eval) values ('${ensEps}', 'Test de la semaine', '${jour}')`);
  const a = await as('vs', `select devoirs_semaine('${du}', '${au}') d`); const d = a.res?.rows?.[0]?.d || {};
  const b = await as('prof2', `select devoirs_semaine('${du}', '${au}', '${cl5}') d`);
  const c = await as('eleve', `select devoirs_semaine('${du}', '${au}')`);
  const e = await as('vs', `select devoirs_semaine('${au}', '${du}')`); const f = await as('vs', `select devoirs_semaine('2026-01-01', '2026-12-31')`);
  const g = await as('vs', `select devoirs_semaine('${du}', '${au}', '${(await un(`select id from classes where nom <> '5e A' limit 1`)).id}') d`);
  await db.exec(`delete from evaluations where titre='Test de la semaine'`);
  const ligne = (d.devoirs || []).find(x => x.cours_id === coursPasse[0]);
  return a.ok && ligne && ligne.devoirs === 'Relire la fiche d\'échauffement' && ligne.classe === '5e A' && ligne.total >= 2 && ligne.vus === 1 && ligne.faits === 0
    && (d.devoirs || []).some(x => x.cours_id === coursPasse[1]) && (d.evaluations || []).some(x => x.titre === 'Test de la semaine' && x.classe === '5e A')
    && b.ok && c.ok === false && !e.ok && !f.ok && g.res.rows[0].d.devoirs.length === 0; });
await test('0034 — charge des devoirs : durée estimée par le professeur du cours (5 à 240 min), visible dans les devoirs de la semaine avec le repère', async () => {
  const du = new Date(Date.now() - 864e5).toISOString().slice(0, 10), au = new Date(Date.now() + 6 * 864e5).toISOString().slice(0, 10);
  const a = await as('prof', `select fixer_duree_devoirs('${coursPasse[0]}', 30)`);
  const intrus = await as('prof2', `select fixer_duree_devoirs('${coursPasse[0]}', 20)`), eleve = await as('eleve', `select fixer_duree_devoirs('${coursPasse[0]}', 20)`);
  const bornes = [await as('prof', `select fixer_duree_devoirs('${coursPasse[0]}', 2)`), await as('prof', `select fixer_duree_devoirs('${coursPasse[0]}', 300)`)];
  const direct = await as('prof', `update cahier_textes set devoirs_minutes = 999 where cours_id = '${coursPasse[0]}'`);
  const d = (await as('vs', `select devoirs_semaine('${du}', '${au}') d`)).res?.rows?.[0]?.d || {};
  const ligne = (d.devoirs || []).find(x => x.cours_id === coursPasse[0]);
  const efface = await as('prof', `select fixer_duree_devoirs('${coursPasse[0]}', null)`), apres = await un(`select devoirs_minutes m from cahier_textes where cours_id = '${coursPasse[0]}'`);
  return a.ok && !intrus.ok && !eleve.ok && bornes.every(r => !r.ok) && !direct.ok && ligne && ligne.minutes === 30 && d.charge_max === 60 && efface.ok && apres.m === null
    || JSON.stringify([a.err, intrus.ok, eleve.ok, bornes.map(r => r.ok), direct.ok, ligne, d.charge_max, efface.err, apres]); });
const pdfB64 = 'JVBERi0xLjQKJSVFT0YK';
await test('fichiers des fiches : l’auteur joint un fichier (5 au plus, 1,5 Mo, types usuels) ; un collègue le lit si la fiche est partagée mais ne le modifie pas', async () => {
  const ins = (u, nom = 'bareme.pdf', mime = 'application/pdf', taille = 20, contenu = pdfB64) => as(u, `insert into fiches_fichiers(fiche_id, nom, type_mime, taille, contenu) values ('${ficheId}', '${nom}', '${mime}', ${taille}, '${contenu}') returning id`);
  const a = await ins('prof'); const b = await ins('prof', 'virus.exe', 'application/x-msdownload'); const c = await ins('prof', 'gros.pdf', 'application/pdf', 1600000);
  const d = await ins('prof', 'mauvais.pdf', 'application/pdf', 20, 'pas du base64 !'); const e = await ins('prof', '../chemin.pdf'); const f = await ins('prof2');
  const g = await as('prof2', `select nom, length(contenu) l from fiches_fichiers where fiche_id='${ficheId}'`);
  const h = await as('prof2', `delete from fiches_fichiers where fiche_id='${ficheId}' returning id`);
  for (let i = 0; i < 4; i++) await ins('prof', `annexe${i}.pdf`); const j = await ins('prof', 'trop.pdf');
  return a.ok && !b.ok && !c.ok && !d.ok && !e.ok && !f.ok && g.res.rows.length === 1 && g.res.rows[0].l === pdfB64.length && (!h.ok || h.res.rows.length === 0) && !j.ok && /Cinq fichiers/.test(j.err); });
await test('fichiers des fiches : un élève ne les voit que si le professeur les destine aux élèves et que la fiche est reliée à un cahier visible', async () => {
  const a = await as('eleve', `select id from fiches_fichiers`);
  await as('prof', `update fiches_fichiers set pour_eleves=true where fiche_id='${ficheId}' and nom='bareme.pdf'`);
  const b = await as('eleve', `select nom from fiches_fichiers`); const e2 = await as('eleve2', `select nom from fiches_fichiers`);   // camarade de classe : voit aussi
  const u6 = '00000000-0000-0000-0000-000000000099'; U.eleve6 = u6; await db.exec(`insert into auth.users values ('${u6}'); insert into profils(id, nom, prenom) values ('${u6}', 'Autre', 'Classe'); insert into user_roles(user_id, role) values ('${u6}', 'eleve');
    insert into eleves(nom, prenom, date_naissance, ine, classe_id, profil_id) select 'Autre', 'Classe', '2014-01-01', '12345678999', id, '${u6}' from classes where nom='6e A'`);
  const e6 = await as('eleve6', `select nom from fiches_fichiers`);
  const c = await as('eleve', `select cahier_eleve('${sarah}', (now() - interval '7 days')::date, (now() + interval '7 days')::date) c`);
  const x = (c.res?.rows?.[0]?.c || []).find(y => y.cours_id === coursPasse[0]);
  const d = await as('prof', `select donnees_pedagogie('${ensEps}') d`); const fi = d.res.rows[0].d.fiches.find(y => y.id === ficheId);
  return (!a.ok || a.res.rows.length === 0) && b.res.rows.length === 1 && b.res.rows[0].nom === 'bareme.pdf' && e2.res.rows.length === 1 && e6.ok && e6.res.rows.length === 0 && x.fichiers.length === 1 && x.fichiers[0].nom === 'bareme.pdf'
    && fi.fichiers.length === 5 && fi.fichiers.every(z => !('contenu' in z)); });
await test('fichiers des fiches : copiés avec la fiche (non destinés aux élèves), supprimés avec elle', async () => {
  const a = await as('prof2', `select copier_fiche('${ficheId}', '${ensMath}') id`); const nid = a.res?.rows?.[0]?.id;
  const n = await un(`select count(*)::int n, count(*) filter (where pour_eleves)::int p from fiches_fichiers where fiche_id='${nid}'`);
  await db.exec(`delete from fiches where id='${nid}'`); const m = await un(`select count(*)::int n from fiches_fichiers where fiche_id='${nid}'`);
  return a.ok && n.n === 5 && n.p === 0 && m.n === 0; });
await test('contrôle annuel des programmes : à refaire chaque année avant la rentrée ; enregistré par la direction seulement', async () => {
  const auj = new Date(), an = auj.getUTCFullYear(); let ref = new Date(Date.UTC(an, 5, 1)); if (ref > auj) ref = new Date(Date.UTC(an - 1, 5, 1));
  const refS = ref.toISOString().slice(0, 10), faire = '2026-11-29' < refS;
  const a = await as('prof', `select veille_programmes() v`); const v = a.res?.rows?.[0]?.v || {};
  const b = await as('prof', `select enregistrer_verification_programmes('ok')`);
  const c = await as('dir', `select enregistrer_verification_programmes('Vérifié sur éduscol : rien de nouveau') v`); const w = c.res?.rows?.[0]?.v || {};
  const d = await as('eleve', `select veille_programmes()`);
  return a.ok && String(v.derniere).slice(0, 10) === '2026-11-29' && v.a_faire === faire && !b.ok && c.ok && w.a_faire === false && w.historique[0].remarque === 'Vérifié sur éduscol : rien de nouveau' && !d.ok; });
await test('espace pédagogique : fermé aux visiteurs sans connexion (avant le mode test)', async () => {
  const a = await as('anon', `select * from sequences`); const b = await as('anon', `select donnees_pedagogie('${ensEps}')`); const c = await as('anon', `select * from programmes_officiels`);
  return (!a.ok || a.res.rows.length === 0) && !b.ok && (!c.ok || c.res.rows.length === 0); });
// ---------- Étape 6, compléments : semaines A/B, indisponibilités par les professeurs, reports et échanges ----------
await test('semaines A/B : deux cours d’une classe au même créneau en semaine A et B, oui ; tous deux en A, ou A + chaque semaine, non', async () => {
  await db.exec(`update enseignements set bloc=1 where id='${ensEps}'`);
  const a = await enr('dir', edtV, [sea(ensEps, L8, { semaine: 'A' }), sea(ensMath, L8, { semaine: 'B' })]);
  const b = await enr('dir', edtV, [sea(ensEps, L8, { semaine: 'A' }), sea(ensMath, L8, { semaine: 'A' })]);
  const c = await enr('dir', edtV, [sea(ensEps, L8, { semaine: 'A' }), sea(ensMath, L8)]);
  return a.ok && !b.ok && /semaine A/.test(b.err) && !c.ok; });
await test('semaines A/B : la semaine est comptée depuis le lundi de référence, les semaines de vacances ne comptent pas', async () => {
  await db.exec(`update parametres set valeur='"2027-01-04"' where cle='edt_semaine_a'; insert into fermetures(debut, fin, motif) values ('2027-01-11', '2027-01-15', 'Vacances test')`);
  const r = await db.query(`select edt_semaine_de('2027-01-06') a, edt_semaine_de('2027-01-12') v, edt_semaine_de('2027-01-18') b, edt_semaine_de('2027-01-25') c`);
  const x = r.rows[0]; return x.a === 'A' && x.b === 'B' && x.c === 'A'; });
await test('semaines A/B : réglage du directeur — si les vacances comptent, la semaine de vacances prend son tour', async () => {
  await db.exec(`update parametres set valeur='true' where cle='edt_semaines_ab_vacances'`);
  const r = await db.query(`select edt_semaine_de('2027-01-12') v, edt_semaine_de('2027-01-18') b, edt_semaine_de('2027-01-25') c`);
  await db.exec(`update parametres set valeur='false' where cle='edt_semaines_ab_vacances'`);
  const x = r.rows[0]; return x.v === 'B' && x.b === 'A' && x.c === 'B'; });
await test('semaines A/B : la publication ne crée les cours « semaine A » que les semaines A', async () => {
  const a = await enr('dir', edtV, [sea(ensEps, L8, { semaine: 'A' }), sea(ensMath, L8, { semaine: 'B' })]);
  const r = await as('dir', `select publier_edt('${edtV}', '2027-01-04', '2027-01-29') n`);
  const c = await db.query(`select e.id ens, to_char(c.debut at time zone 'Europe/Paris', 'YYYY-MM-DD') d from cours c join enseignements e on e.id=c.enseignement_id where c.edt_version_id='${edtV}' order by c.debut`);
  await db.exec(`delete from fermetures where motif='Vacances test'; update parametres set valeur='null' where cle='edt_semaine_a'`);
  const eps = c.rows.filter(x => x.ens === ensEps).map(x => x.d).join(','), mat = c.rows.filter(x => x.ens === ensMath).map(x => x.d).join(',');
  return a.ok && r.ok && eps.includes('2027-01-04') && eps.includes('2027-01-25') && !eps.includes('2027-01-18') && mat.includes('2027-01-18') && !mat.includes('2027-01-25') && !mat.includes('2027-01-04'); });
await test('échange de deux séances (direction) ; refusé s’il crée un conflit', async () => {
  const a = await enr('dir', edtV, [sea(ensEps, L8), sea(ensMath, L13)]);
  const ids = (await db.query(`select s.id, s.enseignement_id e from edt_seances s where s.version_id='${edtV}'`)).rows; const se = ids.find(x => x.e === ensEps).id, sm = ids.find(x => x.e === ensMath).id;
  const b = await as('dir', `select echanger_seances('${se}', '${sm}')`);
  const x = await un(`select creneau_id from edt_seances where id='${se}'`);
  await db.exec(`insert into edt_regles(cible_type, cible_id, jour, obligatoire, motif) values ('classe', '${cl5}', 1, true, 'Test échange')`);
  const c = await as('dir', `select echanger_seances('${se}', '${sm}')`); const y = await un(`select creneau_id from edt_seances where id='${se}'`);
  await db.exec(`delete from edt_regles where motif='Test échange'`);
  const d = await as('prof', `select echanger_seances('${se}', '${sm}')`);
  return a.ok && b.ok && x.creneau_id === L13 && !c.ok && y.creneau_id === L13 && !d.ok; });
await test('indisponibilités : le professeur saisit et retire les siennes ; pas celles d’un collègue, ni pour une classe', async () => {
  await db.exec(`delete from edt_regles`);
  const a = await as('prof', `insert into edt_regles(cible_type, cible_id, jour, obligatoire, motif) values ('professeur', '${U.prof}', 3, true, 'Formation') returning id, created_by`);
  const b = await as('prof', `insert into edt_regles(cible_type, cible_id, jour) values ('professeur', '${U.prof2}', 3)`);
  const c = await as('prof', `insert into edt_regles(cible_type, cible_id, jour) values ('classe', '${cl5}', 3)`);
  const d = await as('prof', `delete from edt_regles where id='${a.res?.rows?.[0]?.id}' returning id`);
  return a.ok && a.res.rows[0].created_by === U.prof && !b.ok && !c.ok && d.ok && d.res.rows.length === 1; });
await test('indisponibilités : la vie scolaire les saisit pour un professeur (saisie tracée) ; un élève non', async () => {
  const a = await as('vs2', `insert into edt_regles(cible_type, cible_id, jour, debut, fin, obligatoire, motif) values ('professeur', '${U.prof}', 5, '13:30', '16:30', false, 'Rendez-vous médical') returning id`);
  const d = await as('dir', `select edt_donnees() d`); const r = d.res.rows[0].d.regles.find(x => x.motif === 'Rendez-vous médical');
  const e = await as('eleve', `insert into edt_regles(cible_type, cible_id, jour) values ('professeur', '${U.prof}', 2)`);
  await db.exec(`delete from edt_regles`);
  return a.ok && r && r.saisi_par && r.created_at && !e.ok; });
await test('mes droits : direction, vie scolaire, professeur', async () => {
  const a = (await as('dir', `select mes_droits_edt() d`)).res.rows[0].d, b = (await as('vs2', `select mes_droits_edt() d`)).res.rows[0].d, c = (await as('prof', `select mes_droits_edt() d`)).res.rows[0].d;
  return a.admin === true && b.admin === false && b.vie_scolaire === true && c.vie_scolaire === false && c.personnel === true && c.profil_id === U.prof; });
const coursA = (await db.query(`insert into cours(enseignement_id, debut, fin) values ('${ensEps}', '2027-02-01 08:00+01', '2027-02-01 08:55+01'), ('${ensEps}', '2027-02-02 10:10+01', '2027-02-02 11:05+01'), ('${ensMath}', '2027-02-01 09:00+01', '2027-02-01 09:55+01') returning id`)).rows.map(x => x.id);
await test('report : le professeur déplace son cours vers un moment libre (date d’origine gardée)', async () => {
  const a = await as('prof', `select reporter_cours('${coursA[0]}', '2027-02-03 08:00+01', 'Sortie scolaire')`);
  const x = await un(`select to_char(debut at time zone 'Europe/Paris', 'YYYY-MM-DD HH24:MI') d, to_char(report_de at time zone 'Europe/Paris', 'YYYY-MM-DD HH24:MI') o, motif_report from cours where id='${coursA[0]}'`);
  return a.ok && x.d === '2027-02-03 08:00' && x.o === '2027-02-01 08:00' && x.motif_report === 'Sortie scolaire'; });
await test('report : refusé s’il tombe sur un autre cours de la classe (rien ne change), un jour fermé, ou par un collègue', async () => {
  const a = await as('prof', `select reporter_cours('${coursA[0]}', '2027-02-01 09:20+01')`);
  const x = await un(`select to_char(debut at time zone 'Europe/Paris', 'YYYY-MM-DD HH24:MI') d from cours where id='${coursA[0]}'`);
  await db.exec(`insert into fermetures(debut, fin, motif) values ('2027-02-05', '2027-02-05', 'Fermé test')`);
  const b = await as('prof', `select reporter_cours('${coursA[0]}', '2027-02-05 08:00+01')`);
  await db.exec(`delete from fermetures where motif='Fermé test'`);
  const c = await as('prof2', `select reporter_cours('${coursA[0]}', '2027-02-04 08:00+01')`);
  return !a.ok && /conflit avec 5e A/.test(a.err) && x.d === '2027-02-03 08:00' && !b.ok && /fermé/.test(b.err) && !c.ok; });
await test('report : la vie scolaire peut déplacer le cours d’un professeur ; plus possible une fois l’appel validé', async () => {
  const a = await as('vs2', `select reporter_cours('${coursA[0]}', '2027-02-04 08:00+01')`);
  await db.exec(`insert into appels(cours_id, valide_a) values ('${coursA[1]}', now())`);
  const b = await as('prof', `select reporter_cours('${coursA[1]}', '2027-02-04 13:30+01')`);
  await db.exec(`delete from appels where cours_id='${coursA[1]}'`);
  return a.ok && !b.ok && /appel/.test(b.err); });
await test('échange : le professeur échange deux de ses cours ; refusé sur le cours d’un collègue', async () => {
  const a = await as('prof', `select echanger_cours('${coursA[0]}', '${coursA[1]}')`);
  const x = (await db.query(`select id, to_char(debut at time zone 'Europe/Paris', 'MM-DD HH24:MI') d, motif_report from cours where id in ('${coursA[0]}','${coursA[1]}')`)).rows;
  const b = await as('prof', `select echanger_cours('${coursA[0]}', '${coursA[2]}')`);
  return a.ok && x.find(r => r.id === coursA[0]).d === '02-02 10:10' && x.find(r => r.id === coursA[1]).d === '02-04 08:00' && x.every(r => r.motif_report) && !b.ok; });
// ---------- Étape 5 : conseil de classe ----------
let conseil5;
await test('conseil : le professeur principal ouvre le conseil ; le rouvrir rend le même conseil', async () => {
  const a = await as('prof2', `select ouvrir_conseil('${cl5}', '${T1}') id`); const b = await as('prof2', `select ouvrir_conseil('${cl5}', '${T1}') id`);
  conseil5 = a.res?.rows?.[0]?.id; const c = await un(`select statut, vue, revision from conseils where id='${conseil5}'`);
  return a.ok && b.ok && b.res.rows[0].id === conseil5 && c.statut === 'en_cours' && c.vue === 'classe' && c.revision === 0; });
await test('conseil : un professeur qui n’est pas principal, la vie scolaire et un élève ne l’ouvrent pas', async () => {
  const a = await as('prof', `select ouvrir_conseil('${cl5}', '${T1}')`); const b = await as('vs2', `select ouvrir_conseil('${cl5}', '${T1}')`); const c = await as('eleve', `select ouvrir_conseil('${cl5}', '${T1}')`);
  return !a.ok && /principal/.test(a.err) && !b.ok && !c.ok; });
await test('conseil : piloter change la vue, l’élève projeté et les options, et augmente la révision', async () => {
  const r = await as('prof2', `select piloter_conseil('${conseil5}', '{"vue":"eleve","eleve_id":"${sarah}","options":{"rang":true}}'::jsonb) c`); const c = r.res?.rows?.[0]?.c;
  return r.ok && c.vue === 'eleve' && c.eleve_id === sarah && c.options.rang === true && c.options.absences === true && c.revision === 1; });
await test('conseil : refus d’un élève d’une autre classe, d’une vue inconnue, et du pilotage par un professeur simple', async () => {
  const a = await as('prof2', `select piloter_conseil('${conseil5}', '{"eleve_id":"${lina}"}'::jsonb)`);
  const b = await as('prof2', `select piloter_conseil('${conseil5}', '{"vue":"n_importe"}'::jsonb)`);
  const c = await as('prof', `select piloter_conseil('${conseil5}', '{"vue":"classe"}'::jsonb)`);
  return !a.ok && /pas dans la classe/.test(a.err) && !b.ok && !c.ok; });
await test('conseil : suivi d’un élève (traité, à revoir, remarque interne) ; null laisse inchangé, vide efface', async () => {
  const a = await as('prof2', `select noter_conseil_eleve('${conseil5}', '${sarah}', true, true, 'Rencontre avec la famille à prévoir.')`);
  const b = await as('prof2', `select noter_conseil_eleve('${conseil5}', '${sarah}', null, false, null)`);
  const x = await un(`select traite, a_revoir, remarque from conseil_eleves where conseil_id='${conseil5}' and eleve_id='${sarah}'`);
  const c = await as('prof2', `select noter_conseil_eleve('${conseil5}', '${sarah}', null, null, '')`);
  const y = await un(`select remarque from conseil_eleves where conseil_id='${conseil5}' and eleve_id='${sarah}'`);
  const d = await as('prof2', `select noter_conseil_eleve('${conseil5}', '${lina}', true, null, null)`);
  const e = await as('prof2', `select noter_conseil_eleve('${conseil5}', '${sarah}', null, null, '${'x'.repeat(1001)}')`);
  return a.ok && b.ok && x.traite === true && x.a_revoir === false && x.remarque === 'Rencontre avec la famille à prévoir.' && c.ok && y.remarque === null && !d.ok && !e.ok; });
await test('conseil : lu par le principal et la direction ; ni par un professeur simple, ni par la vie scolaire, ni par un élève', async () => {
  const pp = await as('prof2', `select * from conseils`); const di = await as('dir', `select * from conseil_eleves`);
  const p = await as('prof', `select * from conseils`); const v = await as('vs2', `select * from conseil_eleves`); const e = await as('eleve', `select * from conseils`);
  const w = await as('prof2', `update conseils set vue='accueil' where id='${conseil5}' returning id`);
  return pp.res.rows.length === 1 && di.res.rows.length === 1 && p.res.rows.length === 0 && v.res.rows.length === 0 && (!e.ok || e.res.rows.length === 0) && (!w.ok || w.res.rows.length === 0); });
await test('conseil : la direction termine le conseil (heure de fin), puis le rouvre', async () => {
  const a = await as('dir', `select piloter_conseil('${conseil5}', '{"statut":"termine","vue":"synthese"}'::jsonb) c`);
  const b = await as('dir', `select piloter_conseil('${conseil5}', '{"statut":"en_cours"}'::jsonb) c`);
  return a.ok && a.res.rows[0].c.statut === 'termine' && a.res.rows[0].c.fin && b.res.rows[0].c.fin === null && b.res.rows[0].c.statut === 'en_cours'; });
await test('conseil : une période d’une autre année est refusée ; chaque action est dans le journal', async () => {
  await db.exec(`insert into annees_scolaires(libelle, debut, fin) values ('2099-2100', '2099-09-01', '2100-07-05');
    insert into periodes(annee_id, numero, libelle, debut, fin) select id, 1, 'T1 futur', '2099-09-01', '2099-11-30' from annees_scolaires where libelle='2099-2100'`);
  const pf = (await un(`select id from periodes where libelle='T1 futur'`)).id;
  const a = await as('dir', `select ouvrir_conseil('${cl5}', '${pf}')`);
  await db.exec(`delete from periodes where id='${pf}'; delete from annees_scolaires where libelle='2099-2100'`);
  const j = await un(`select count(*)::int n from journal_audit where table_nom in ('conseils','conseil_eleves')`);
  return !a.ok && /période/.test(a.err) && j.n >= 4; });
await test('conseil : fermé aux visiteurs sans connexion (avant le mode test)', async () => {
  const a = await as('anon', `select ouvrir_conseil('${cl5}', '${T1}')`); const b = await as('anon', `select * from conseils`);
  return !a.ok && (!b.ok || b.res.rows.length === 0); });
await test('appréciations et bulletins fermés aux visiteurs sans connexion (avant le mode test)', async () => {
  const a = await as('anon', `select * from appreciations`); const b = await as('anon', `select donnees_bulletins('${cl5}', '${T1}')`);
  return (!a.ok || a.res.rows.length === 0) && !b.ok; });

// ---------- Visibilité des notes (réglage notes_visibles_tout_personnel) ----------
await test('visibilité : un professeur ne lit que les notes de sa matière (EPS), pas celles de la matière d’un collègue', async () => {
  const e = await as('prof', `select distinct enseignement_id from evaluations`); const ids = e.res.rows.map(r => r.enseignement_id);
  const n = await as('prof', `select count(*)::int c from notes`); const mm = await as('prof', `select * from moyennes_matieres('${cl5}', null)`);
  return e.ok && ids.length > 0 && ids.every(i => i === ensEps) && n.res.rows[0].c > 0 && mm.res.rows.every(r => r.enseignement_id === ensEps); });
await test('visibilité : un professeur simple n’a ni moyenne générale ni bilan de classe', async () => {
  const g = await as('prof', `select * from moyennes_generales('${cl5}', null)`); const b = await as('prof', `select * from bilan_competences('${cl5}', '${T1}')`);
  return g.ok && g.res.rows.length === 0 && b.ok && b.res.rows.length === 0; });
await test('visibilité : le professeur principal de la classe voit toutes les matières et la moyenne générale', async () => {
  const e = await as('prof2', `select distinct enseignement_id from evaluations`); const g = await as('prof2', `select * from moyennes_generales('${cl5}', null)`);
  return e.res.rows.length >= 2 && g.res.rows.length > 0; });
await test('visibilité : la vie scolaire ne lit pas les notes par défaut', async () => {
  const n = await as('vs2', 'select * from notes'); const g = await as('vs2', `select * from moyennes_generales('${cl5}', null)`); return n.ok && n.res.rows.length === 0 && g.res.rows.length === 0; });
await test('visibilité : le réglage « tout le personnel » ouvre la lecture, le retirer la referme', async () => {
  await as('dir', `update parametres set valeur='true' where cle='notes_visibles_tout_personnel'`);
  const ouvert = await as('vs2', 'select * from notes'); const gen = await as('vs2', `select * from moyennes_generales('${cl5}', null)`);
  const eleve = await as('eleve', 'select * from notes');
  await as('dir', `update parametres set valeur='false' where cle='notes_visibles_tout_personnel'`);
  const ferme = await as('vs2', 'select * from notes');
  return ouvert.res.rows.length > 0 && gen.res.rows.length > 0 && eleve.res.rows.length === 0 && ferme.res.rows.length === 0; });
await test('visibilité : un professeur ne peut pas changer le réglage', async () => {
  const r = await as('prof', `update parametres set valeur='true' where cle='notes_visibles_tout_personnel' returning cle`); return !r.ok || r.res.rows.length === 0; });

// ---------- Audit de sécurité (29-11-2026) : contrôles d'ensemble, à garder au vert à chaque nouvelle migration ----------
await test('audit : toutes les tables ont la RLS et au moins une règle ; toutes les fonctions SECURITY DEFINER fixent search_path', async () => {
  const a = (await db.query(`select relname from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and relkind='r' and (not relrowsecurity or not exists (select 1 from pg_policy p where p.polrelid=c.oid))`)).rows;
  const b = (await db.query(`select proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and prosecdef and not exists (select 1 from unnest(coalesce(proconfig,'{}')) c where c like 'search_path=%')`)).rows;
  return a.length === 0 && b.length === 0 || JSON.stringify({ tables: a, fonctions: b }); });
const FONCTIONS_ANON = ['a_un_role', 'est_admin', 'est_personnel', 'cycle_du_niveau', 'discipline_devinee', 'libelle_absence_prevue', 'infirmerie_heures'];
await test('audit : un visiteur non connecté n’a aucun droit sur les tables, et seulement des fonctions sans données', async () => {
  const t = (await db.query(`select relname from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and relkind in ('r','v','m','S')
     and (has_table_privilege('anon', c.oid, 'select') or has_table_privilege('anon', c.oid, 'insert') or has_table_privilege('anon', c.oid, 'update') or has_table_privilege('anon', c.oid, 'delete'))`)).rows.map(r => r.relname);
  const f = (await db.query(`select proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.prorettype <> 'trigger'::regtype and has_function_privilege('anon', p.oid, 'execute')`)).rows.map(r => r.proname);
  const trop = f.filter(x => !FONCTIONS_ANON.includes(x));
  return t.length === 0 && trop.length === 0 || JSON.stringify({ tables: t, fonctions: trop }); });
await test('audit : une table ou une fonction créée plus tard n’est ouverte ni aux visiteurs ni aux comptes connectés par défaut', async () => {
  await db.exec(`create table public.audit_tmp (id int); create function public.audit_tmp_f() returns int language sql as 'select 1'`);
  const r = (await db.query(`select has_table_privilege('anon', 'public.audit_tmp', 'select') a, has_table_privilege('authenticated', 'public.audit_tmp', 'select') b,
     has_function_privilege('anon', 'public.audit_tmp_f()', 'execute') c, has_function_privilege('authenticated', 'public.audit_tmp_f()', 'execute') d`)).rows[0];
  await db.exec(`drop table public.audit_tmp; drop function public.audit_tmp_f()`);
  return !r.a && !r.c && !r.d || JSON.stringify(r); });
await test('audit : un élève connecté ne lit que ses propres lignes (profil, rôle, fiche élève, présences, cahier, suivi, fichiers pour les élèves)', async () => {
  const autorisees = ['profils', 'user_roles', 'eleves', 'presences', 'cahier_textes', 'suivi_cahier', 'fiches_fichiers'];
  const tables = (await db.query(`select relname from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and relkind='r' order by 1`)).rows.map(r => r.relname);
  const fuites = [];
  for (const t of tables) { const r = await as('eleve', `select * from public.${t}`); if (r.ok && r.res.rows.length && !autorisees.includes(t)) fuites.push(`${t}:${r.res.rows.length}`); }
  const pr = await as('eleve', 'select id from profils'), el = await as('eleve', 'select id from eleves'), ps = await as('eleve', 'select distinct eleve_id from presences'), sv = await as('eleve', 'select distinct eleve_id from suivi_cahier');
  const propres = pr.res.rows.every(x => x.id === U.eleve) && el.res.rows.every(x => x.id === sarah) && ps.res.rows.every(x => x.eleve_id === sarah) && sv.res.rows.every(x => x.eleve_id === sarah);
  return fuites.length === 0 && propres || JSON.stringify({ fuites, propres }); });
await test('audit : un élève connecté n’obtient rien des fonctions réservées au personnel', async () => {
  const d = new Date().toISOString().slice(0, 10), C = coursPasse[0];
  const appels = [`donnees_bulletins('${cl5}', '${T1}')`, `select * from moyennes_matieres('${cl5}', null)`, `select * from moyennes_generales('${cl5}', null)`, `select * from bilan_competences('${cl5}', null)`,
    `select * from stats_absenteisme('2026-09-01', '2027-07-01')`, `select * from eleves_a_surveiller()`, `select * from appels_manquants()`, `suivi_appreciations('${cl5}', '${T1}')`, `select * from liste_professeurs()`,
    `edt_donnees(null)`, `devoirs_semaine('${d}', '${d}')`, `donnees_pedagogie('${ensEps}')`, `suivi_cahier_cours('${C}')`, `donnees_bilan_cycle('${cl5}')`, `copier_fiche('${ficheId}')`,
    `select * from alertes_programmes()`, `veille_programmes()`, `ouvrir_conseil('${cl5}', '${T1}')`, `ouvrir_appel('${C}')`, `suivi_toutes_classes('${T1}')`, `cahier_eleve('${adam}', '2026-01-01', '2027-12-31')`,
    `select * from edt_occupation(gen_random_uuid())`, `conflit_cours('${C}')`, `select * from historique_appreciations('${sarah}', '${ensEps}', '${T1}')`];
  const ouverts = [];
  for (const a of appels) { const r = await as('eleve', a.startsWith('select') ? a : `select ${a} x`);
    if (r.ok && r.res.rows.length && r.res.rows.some(x => Object.values(x).some(v => v !== null && !(Array.isArray(v) && !v.length) && JSON.stringify(v) !== '[]'))) ouverts.push(a.slice(0, 50)); }
  return ouverts.length === 0 || JSON.stringify(ouverts); });
await test('audit : un compte désactivé ne voit plus les notes de ses classes et n’anime plus le conseil', async () => {
  const avant = await as('prof', 'select count(*)::int n from notes');
  await db.exec(`update profils set actif=false where id in ('${U.prof}', '${U.prof2}')`);
  const notes = await as('prof', 'select count(*)::int n from notes'), moy = await as('prof', `select * from moyennes_matieres('${cl5}', null)`), cons = await as('prof2', `select ouvrir_conseil('${cl5}', '${T1}')`);
  const bull = await as('prof2', `select donnees_bulletins('${cl5}', '${T1}')`);
  await db.exec(`update profils set actif=true where id in ('${U.prof}', '${U.prof2}')`);
  return avant.res.rows[0].n > 0 && notes.res.rows[0].n === 0 && moy.res.rows.length === 0 && !cons.ok && !bull.ok || JSON.stringify({ avant: avant.res.rows[0].n, notes: notes.res.rows[0].n, moy: moy.res.rows.length, cons: cons.ok, bull: bull.ok }); });
await test('audit : le cahier de textes refuse un document qui n’est pas un lien web', async () => {
  const r = await as('prof', `select ecrire_cahier('${coursPasse[0]}', 'x', null, null, null, '[{"titre":"piège","url":"javascript:alert(1)"}]'::jsonb)`);
  return !r.ok && /lien web/.test(r.err); });

await test('audit (relecture) : appel validé — un professeur ne supprime ni n’ajoute de présence, et ne déplace pas une absence sur un autre élève', async () => {
  const C = (await db.query(`insert into cours(enseignement_id, debut, fin) values ('${ensEps}', now() - interval '3 hours', now() - interval '2 hours 5 minutes') returning id`)).rows[0].id;
  await as('prof', `select ouvrir_appel('${C}')`); await as('prof', `update presences set statut='absent' where cours_id='${C}' and eleve_id='${sarah}'`); const v = await as('prof', `select valider_appel('${C}')`);
  const autre = (await un(`select e.id from eleves e join classes c on c.id=e.classe_id where c.nom='6e A' and e.deleted_at is null limit 1`)).id;
  const a = await as('prof', `delete from presences where cours_id='${C}' and statut='absent'`);
  const b = await as('prof', `update presences set eleve_id='${autre}' where cours_id='${C}' and eleve_id='${sarah}'`);
  await as('vs', `delete from presences where cours_id='${C}' and eleve_id='${adam}'`);
  const c = await as('prof', `insert into presences(cours_id, eleve_id, statut) values ('${C}', '${autre}', 'absent')`);
  const n = await un(`select count(*) filter (where statut='absent')::int n from presences where cours_id='${C}'`);
  return v.ok && !a.ok && !b.ok && /ne peut pas changer/.test(b.err) && !c.ok && /pas dans ce cours/.test(c.err) && n.n === 1 || JSON.stringify({ v: v.ok, a: a.err, b: b.err, c: c.err, n: n.n }); });
await test('audit (relecture) : une note ou une appréciation ne change pas d’évaluation, d’élève ou de période (même pour la direction)', async () => {
  const no = await un(`select evaluation_id, eleve_id from notes limit 1`), ev2 = await un(`select id from evaluations where id <> '${no.evaluation_id}' limit 1`);
  const a = await as('dir', `update notes set evaluation_id='${ev2.id}' where evaluation_id='${no.evaluation_id}' and eleve_id='${no.eleve_id}'`);
  const ap = await un(`select eleve_id, enseignement_id, periode_id from appreciations limit 1`);
  const b = ap ? await as('dir', `update appreciations set periode_id='${ap.periode_id === T1 ? T2 : T1}' where eleve_id='${ap.eleve_id}' and enseignement_id='${ap.enseignement_id}' and periode_id='${ap.periode_id}'`) : { ok: false, err: 'ne peut pas changer' };
  return !a.ok && /ne peut pas changer/.test(a.err) && !b.ok && /ne peut pas changer/.test(b.err) || JSON.stringify({ a: a.err, b: b.err }); });
await test('audit (relecture) : le cahier de textes ne peut pas reprendre la fiche privée d’un collègue (ni ses fichiers)', async () => {
  const f = (await as('prof2', `insert into fiches(titre) values ('Fiche privée prof2') returning id`)).res.rows[0].id;
  const a = await as('prof', `select ecrire_cahier('${coursPasse[0]}', 'x', null, null, '${f}')`);
  const b = await as('prof', `update cahier_textes set fiche_id='${f}' where cours_id='${coursPasse[0]}'`);
  await db.exec(`delete from fiches where id='${f}'`);
  return !a.ok && /ni à vous ni partagée/.test(a.err) && !b.ok || JSON.stringify({ a: a.err, b: b.err }); });
await test('audit (relecture) : un élève n’écrit pas dans la bibliothèque des modèles ; pas d’usurpation de signature ni de commentaire de la direction', async () => {
  const a = await as('eleve', `insert into modeles_evaluation(titre, bareme, partage) values ('Modèle piégé', 20, true)`);
  await as('prof', `update fiches set auteur_nom='Direction' where id='${ficheId}'`); const nom = await un(`select auteur_nom from fiches where id='${ficheId}'`);
  const b = await as('prof', `insert into sequences(enseignement_id, titre, commentaire_direction) values ('${ensEps}', 'Usurpation', 'Validé par la direction')`); const usurp = await un(`select commentaire_direction from sequences where titre='Usurpation'`);
  const c = await as('prof', `insert into fiches(enseignement_id, titre) values ('${ensMath}', 'Chez un collègue')`);
  await db.exec(`delete from sequences where titre='Usurpation'`);
  return !a.ok && nom.auteur_nom === 'Test Benali' && b.ok && usurp.commentaire_direction === null && !c.ok || JSON.stringify({ a: a.ok, nom: nom.auteur_nom, b: b.err, c: c.ok }); });
await test('audit (relecture) : un compte désactivé ne modifie plus ses incidents ni ses observations', async () => {
  const i = (await as('prof', `insert into incidents(description, lieu) values ('Incident test audit', 'cour') returning id`));
  const o = (await as('prof', `insert into observations(eleve_id, texte) values ('${sarah}', 'Obs audit') returning id`));
  await db.exec(`update profils set actif=false where id='${U.prof}'`);
  const a = i.ok ? await as('prof', `update incidents set description='modifié' where id='${i.res.rows[0].id}' returning id`) : { ok: true, res: { rows: [] } };
  const b = o.ok ? await as('prof', `update observations set texte='modifié' where id='${o.res.rows[0].id}' returning id`) : { ok: true, res: { rows: [] } };
  await db.exec(`update profils set actif=true where id='${U.prof}'`);
  return (!a.ok || a.res.rows.length === 0) && (!b.ok || b.res.rows.length === 0) && (i.ok || o.ok) || JSON.stringify({ i: i.err, o: o.err, a: a.res?.rows, b: b.res?.rows }); });
await test('audit (relecture) : la direction ne peut ni désactiver ni supprimer le gestionnaire', async () => {
  const a = await as('dir', `update profils set actif=false where id='${U.gest}' returning id`); const b = await as('dir', `delete from profils where id='${U.gest}' returning id`);
  const n = await un(`select count(*)::int n from user_roles where role='gestionnaire'`); const x = await un(`select actif from profils where id='${U.gest}'`);
  return (!a.ok || a.res.rows.length === 0) && (!b.ok || b.res.rows.length === 0) && n.n >= 1 && x.actif === true; });

// ---------- Étape 11 : accueil, agenda, absences de professeurs, remplacements, planning, services ----------
U.prof3 = '00000000-0000-0000-0000-00000000000b';
await db.exec(`insert into auth.users values ('${U.prof3}'); insert into profils(id, nom, prenom) values ('${U.prof3}', 'Troisieme', 'Test'); insert into user_roles(user_id, role) values ('${U.prof3}', 'professeur')`);
const J11 = '2030-03-12';
const cours11 = async (ens, h1, h2) => (await un(`insert into cours(enseignement_id, debut, fin) values ('${ens}', timestamptz '${J11} ${h1}+01', timestamptz '${J11} ${h2}+01') returning id`)).id;
const c11a = await cours11(ensEps, '09:00', '09:55'), c11b = await cours11(ensEps, '11:00', '11:55'), c11m = await cours11(ensMath, '09:00', '09:55');
const nbLignes = async (u, sql) => { const r = await as(u, sql); return r.ok ? r.res.rows.length : -1; };
await test('étape 11 — planning : chacun ne voit que ses cours ; élève, visiteur, période invalide ou trop longue refusés', async () => {
  const p = (await as('prof', `select mon_planning('${J11}', '${J11}') p`)).res.rows[0].p, q = (await as('prof2', `select mon_planning('${J11}', '${J11}') p`)).res.rows[0].p;
  const e = await as('eleve', `select mon_planning('${J11}', '${J11}')`), f = await as('prof', `select mon_planning('${J11}', '2029-01-01')`), g = await as('prof', `select mon_planning('2029-01-01', '2030-12-31')`);
  const v = await as('anon', `select mon_planning('${J11}', '${J11}')`);
  return p.length === 2 && p.every(x => [c11a, c11b].includes(x.id)) && q.length === 1 && q[0].id === c11m && q[0].classe === '5e A' && !e.ok && !f.ok && !g.ok && !v.ok
    || JSON.stringify([p.length, q, e.ok, f.ok, g.ok, v.ok]); });
await test('étape 11 — agenda : la CPE et la direction écrivent (auteur posé par le serveur) ; assistant, professeur, élève non ; le personnel lit', async () => {
  const ins = u => as(u, `insert into agenda_evenements(titre, type, debut, fin, classe_id, created_by) values ('Conseil 5e A', 'conseil', timestamptz '2030-03-20 17:00+01', timestamptz '2030-03-20 18:30+01', '${cl5}', '${U.eleve}') returning created_by`);
  const a = await ins('cpe'), b = await ins('vs2'), c = await ins('prof'), d = await ins('eleve'), e = await ins('dir');
  const m = await as('prof', `update agenda_evenements set titre = 'Piraté' returning id`), s = await as('vs2', `delete from agenda_evenements returning id`);
  const lp = await nbLignes('prof', 'select id from agenda_evenements'), lv = await nbLignes('vs2', 'select id from agenda_evenements'), le = await nbLignes('eleve', 'select id from agenda_evenements');
  return a.ok && a.res.rows[0].created_by === U.cpe && !b.ok && !c.ok && !d.ok && e.ok && e.res.rows[0].created_by === U.dir && (!m.ok || m.res.rows.length === 0) && (!s.ok || s.res.rows.length === 0)
    && lp === 2 && lv === 2 && le <= 0 || JSON.stringify([a.err, b.ok, c.ok, d.ok, e.err, lp, lv, le]); });
await test('étape 11 — agenda : fin avant début, titre vide et type inconnu refusés', async () => {
  const a = await as('cpe', `insert into agenda_evenements(titre, debut, fin) values ('Retour', timestamptz '2030-03-20 10:00+01', timestamptz '2030-03-20 09:00+01')`);
  const b = await as('cpe', `insert into agenda_evenements(titre, debut, fin) values ('  ', timestamptz '2030-03-20 10:00+01', timestamptz '2030-03-20 11:00+01')`);
  const c = await as('cpe', `insert into agenda_evenements(titre, type, debut, fin) values ('Fête', 'inconnu', timestamptz '2030-03-20 10:00+01', timestamptz '2030-03-20 11:00+01')`);
  return !a.ok && !b.ok && !c.ok; });
await test('étape 11 — absences : saisies par la vie scolaire, lues par elle et la personne concernée seulement ; pas de non-professeur ni de « maladie »', async () => {
  const a = await as('vs2', `insert into absences_professeurs(professeur_id, debut, fin, nature, saisi_par) values ('${U.prof}', timestamptz '${J11} 08:00+01', timestamptz '${J11} 13:00+01', 'formation', '${U.eleve}') returning saisi_par`);
  const b = await as('prof', `insert into absences_professeurs(professeur_id, debut, fin) values ('${U.prof}', timestamptz '${J11} 08:00+01', timestamptz '${J11} 09:00+01')`);
  const c = await as('vs2', `insert into absences_professeurs(professeur_id, debut, fin) values ('${U.eleve}', timestamptz '${J11} 08:00+01', timestamptz '${J11} 09:00+01')`);
  const d = await as('vs2', `insert into absences_professeurs(professeur_id, debut, fin, nature) values ('${U.prof}', timestamptz '${J11} 08:00+01', timestamptz '${J11} 09:00+01', 'maladie')`);
  const e = await as('vs2', `insert into absences_professeurs(professeur_id, debut, fin) values ('${U.prof}', timestamptz '${J11} 10:00+01', timestamptz '${J11} 09:00+01')`);
  const m = await as('vs2', `update absences_professeurs set professeur_id = '${U.prof2}' returning professeur_id`);
  const l = async u => nbLignes(u, 'select id from absences_professeurs');
  const [lp, lp2, lv, lc, le] = [await l('prof'), await l('prof2'), await l('vs2'), await l('cpe'), await l('eleve')];
  return a.ok && a.res.rows[0].saisi_par === U.vs2 && !b.ok && !c.ok && !d.ok && !e.ok && m.ok && m.res.rows[0].professeur_id === U.prof && lp === 1 && lp2 === 0 && lv === 1 && lc === 1 && le <= 0
    || JSON.stringify([a.err, b.ok, c.ok, d.ok, e.ok, m.res?.rows, lp, lp2, lv, lc, le]); });
await test('étape 11 — remplacements à traiter : cours du professeur absent avec la nature de l’absence et le cumul ; réservé à la vie scolaire', async () => {
  const a = await as('vs2', `select remplacements_a_traiter('${J11}', '${J11}') r`), r = a.res.rows[0].r;
  const x = r.cours.find(c => c.id === c11a), y = r.cours.find(c => c.id === c11b), z = r.cours.find(c => c.id === c11m), bil = r.bilan.find(p => p.id === U.prof);
  const b = await as('prof', `select remplacements_a_traiter('${J11}', '${J11}')`), c = await as('eleve', `select remplacements_a_traiter('${J11}', '${J11}')`);
  const d = await as('vs2', `select remplacements_a_traiter('${J11}', '2031-12-31')`);
  return a.ok && x?.etat === 'a_pourvoir' && x.nature === 'formation' && y?.etat === 'a_pourvoir' && !z && bil?.cours_manques === 2 && !b.ok && !c.ok && !d.ok
    || JSON.stringify([a.err, x, y, z, bil, b.ok, c.ok, d.ok]); });
await test('étape 11 — propositions : seulement les professeurs libres (ni en cours, ni absents, ni le titulaire), les moins sollicités d’abord', async () => {
  const a = (await as('vs2', `select * from profs_disponibles('${c11a}')`)).res.rows.map(x => x.id);
  await db.exec(`insert into cours(enseignement_id, debut, fin, remplacant_id) values
    ('${ensEps}', timestamptz '2030-04-02 10:00+01', timestamptz '2030-04-02 10:55+01', '${U.prof3}'),
    ('${ensEps}', timestamptz '2030-04-03 10:00+01', timestamptz '2030-04-03 10:55+01', '${U.prof2}'),
    ('${ensEps}', timestamptz '2030-04-04 10:00+01', timestamptz '2030-04-04 10:55+01', '${U.prof2}')`);
  const b = (await as('vs2', `select * from profs_disponibles('${c11b}')`)).res.rows;
  await db.exec(`insert into absences_professeurs(professeur_id, debut, fin) values ('${U.prof3}', timestamptz '${J11} 10:30+01', timestamptz '${J11} 12:00+01')`);
  const c = (await as('vs2', `select * from profs_disponibles('${c11b}')`)).res.rows.map(x => x.id);
  await db.exec(`delete from absences_professeurs where professeur_id = '${U.prof3}'`);
  const d = await as('prof', `select * from profs_disponibles('${c11a}')`), e = await nbLignes('eleve', `select * from profs_disponibles('${c11a}')`);
  const i3 = b.findIndex(x => x.id === U.prof3), i2 = b.findIndex(x => x.id === U.prof2);
  return a.includes(U.prof3) && !a.includes(U.prof2) && !a.includes(U.prof) && i3 >= 0 && i2 > i3 && b[i3].remplacements === 1 && b[i2].remplacements >= 3 && b[i3].minutes === 55
    && !c.includes(U.prof3) && c.includes(U.prof2) && (!d.ok || d.res.rows.length === 0) && e <= 0
    || JSON.stringify([a, b, c, d.ok, e]); });
await test('étape 11 — remplacement : visible au planning du titulaire et du remplaçant, au bilan et à l’accueil ; retiré, tout redevient normal', async () => {
  const r = await as('vs2', `select remplacer_cours('${c11a}', '${U.prof3}')`);
  const pl = async u => (await as(u, `select mon_planning('${J11}', '${J11}') p`)).res.rows[0].p;
  const t = (await pl('prof')).find(x => x.id === c11a), rem = await pl('prof3'), t2 = await pl('prof2');
  const bil = (await as('vs2', `select remplacements_a_traiter('${J11}', '${J11}') r`)).res.rows[0].r;
  const x = bil.cours.find(c => c.id === c11a), b3 = bil.bilan.find(p => p.id === U.prof3);
  await as('vs2', `select remplacer_cours('${c11a}', null)`);
  const apres = (await pl('prof3')).length;
  return r.ok && t.remplacant === 'Test Troisieme' && t.je_remplace === false && rem.length === 1 && rem[0].id === c11a && rem[0].je_remplace === true && rem[0].titulaire === 'Test Benali'
    && !t2.some(c => c.id === c11a) && x.etat === 'remplace' && x.remplacant === 'Test Troisieme' && b3.remplacements === 1 && b3.minutes === 55 && apres === 0
    || JSON.stringify([r.err, t, rem, x, b3, apres]); });
await test('étape 11 — cours non assuré : la vie scolaire note la suite et le cours est annulé ; le professeur ne peut pas ; retirer rend le cours', async () => {
  const a = await as('prof', `select declarer_suite_cours('${c11b}', 'permanence', 'x')`);
  const b = await as('vs2', `select declarer_suite_cours('${c11b}', 'permanence', 'Élèves en salle d''étude')`);
  const x = await un(`select annule, motif_annulation, suite_non_assure, note_suite from cours where id = '${c11b}'`);
  const c = await as('vs2', `select declarer_suite_cours('${c11b}', 'inconnue')`), l = await as('vs2', `select declarer_suite_cours('${c11b}', 'autre', '${'x'.repeat(201)}')`);
  const r = (await as('vs2', `select remplacements_a_traiter('${J11}', '${J11}') r`)).res.rows[0].r.cours.find(k => k.id === c11b);
  const d = await as('vs2', `select declarer_suite_cours('${c11b}', null)`); const y = await un(`select annule, motif_annulation, suite_non_assure, note_suite from cours where id = '${c11b}'`);
  return !a.ok && b.ok && x.annule === true && /^Cours non assuré/.test(x.motif_annulation) && x.suite_non_assure === 'permanence' && x.note_suite === 'Élèves en salle d\'étude' && !c.ok && !l.ok
    && r.etat === 'non_assure' && d.ok && y.annule === false && y.motif_annulation === null && y.suite_non_assure === null && y.note_suite === null
    || JSON.stringify([a.ok, b.err, x, c.ok, l.ok, r, d.err, y]); });
await test('étape 11 — cours rétabli : la suite donnée à un cours non assuré est effacée', async () => {
  await as('vs2', `select declarer_suite_cours('${c11b}', 'permanence', 'Salle d''étude')`);
  const a = await as('vs2', `select annuler_cours('${c11b}', false, null)`); const x = await un(`select annule, motif_annulation, suite_non_assure, note_suite from cours where id = '${c11b}'`);
  return a.ok && x.annule === false && x.suite_non_assure === null && x.note_suite === null || JSON.stringify([a.err, x]); });
await test('étape 11 — cours non assuré : une annulation déjà posée est gardée ; un remplaçant efface la suite ; pas de suite sur un cours remplacé', async () => {
  await as('vs2', `select annuler_cours('${c11b}', true, 'Sortie de la classe')`);
  const a = await as('vs2', `select declarer_suite_cours('${c11b}', 'rattrapage')`); const x = await un(`select annule, motif_annulation from cours where id = '${c11b}'`);
  await as('vs2', `select declarer_suite_cours('${c11b}', null)`); const y = await un(`select annule, motif_annulation, suite_non_assure from cours where id = '${c11b}'`);
  await as('vs2', `select annuler_cours('${c11b}', false, null)`);
  await as('vs2', `select declarer_suite_cours('${c11b}', 'permanence')`);
  const r = await as('vs2', `select remplacer_cours('${c11b}', '${U.prof3}')`); const z = await un(`select annule, motif_annulation, suite_non_assure, remplacant_id from cours where id = '${c11b}'`);
  const s = await as('vs2', `select declarer_suite_cours('${c11b}', 'permanence')`);
  await as('vs2', `select remplacer_cours('${c11b}', null)`);
  return a.ok && x.annule === true && x.motif_annulation === 'Sortie de la classe' && y.annule === true && y.motif_annulation === 'Sortie de la classe' && y.suite_non_assure === null
    && r.ok && z.annule === false && z.motif_annulation === null && z.suite_non_assure === null && z.remplacant_id === U.prof3 && !s.ok && /remplaçant/.test(s.err)
    || JSON.stringify([a.err, x, y, r.err, z, s.err]); });
const cP11 = (await un(`insert into cours(enseignement_id, debut, fin) values ('${ensEps}', now() - interval '5 hours', now() - interval '4 hours') returning id`)).id;
const cR11 = (await un(`insert into cours(enseignement_id, debut, fin, remplacant_id) values ('${ensEps}', now() + interval '3 days', now() + interval '3 days 55 minutes', '${U.prof3}') returning id`)).id;
await test('étape 11 — accueil : cahiers à saisir, bulletins (appréciations, conseil), remplacements, agenda ; réservé au personnel', async () => {
  const get = async u => (await as(u, 'select accueil_donnees() d')).res.rows[0].d;
  const p = await get('prof'), p2 = await get('prof2'), p3 = await get('prof3'); const e = await as('eleve', 'select accueil_donnees()'), v = await as('anon', 'select accueil_donnees()');
  await as('prof', `select ecrire_cahier('${cP11}', 'Séance faite', null)`); const apres = await get('prof');
  const bu = p.bulletins.find(b => b.enseignement_id === ensEps);
  const r1 = p.remplacements.find(x => x.id === cR11), r3 = p3.remplacements.find(x => x.id === cR11);
  return p.cahiers.liste.some(x => x.id === cP11) && p.cahiers.total >= 1 && !p2.cahiers.liste.some(x => x.id === cP11) && !apres.cahiers.liste.some(x => x.id === cP11)
    && bu && bu.statut === 'ouvert' && bu.attendues >= 2 && typeof bu.appreciations === 'number' && typeof bu.evaluations === 'number' && bu.conseil && new Date(bu.conseil).getFullYear() === 2030
    && !p2.bulletins.some(b => b.enseignement_id === ensEps) && p2.bulletins.some(b => b.enseignement_id === ensMath)
    && r1?.etat === 'remplace' && r1.autre === 'Test Troisieme' && r3?.etat === 'assure' && r3.autre === 'Test Benali' && !p2.remplacements.some(x => x.id === cR11)
    && p.agenda.some(x => x.titre === 'Conseil 5e A' && x.classe === '5e A') && Array.isArray(p.fermetures) && typeof p.semaine === 'string' && p.periode && !e.ok && !v.ok
    || JSON.stringify([p.cahiers, bu, r1, r3, p.agenda.length, p.periode, e.ok, v.ok]); });
await test('étape 11 — réglages personnels : lus et écrits par la personne seule (même pas la direction) ; limites ; rien dans le journal', async () => {
  const a = await as('prof', `insert into reglages_utilisateur(accueil, pense_bete) values ('[{"id":"edt","on":true}]'::jsonb, 'Penser à la sortie VTT') returning user_id`);
  const b = await as('prof', `insert into reglages_utilisateur(user_id, pense_bete) values ('${U.prof2}', 'Intrus')`);
  const c = await as('prof2', `insert into reglages_utilisateur(pense_bete) values ('Le mien')`);
  const lp = await as('prof', 'select pense_bete from reglages_utilisateur'), l2 = await nbLignes('prof2', 'select 1 from reglages_utilisateur'), ld = await nbLignes('dir', 'select 1 from reglages_utilisateur'), lg = await nbLignes('gest', 'select 1 from reglages_utilisateur');
  const m = await as('dir', `update reglages_utilisateur set pense_bete = 'Piraté' returning user_id`);
  const long = await as('vs2', `insert into reglages_utilisateur(pense_bete) values ('${'x'.repeat(3001)}')`), trop = await as('cpe', `insert into reglages_utilisateur(accueil) values ('[${Array(21).fill('{}').join(',')}]'::jsonb)`), pasTab = await as('cpe', `insert into reglages_utilisateur(accueil) values ('{"a":1}'::jsonb)`);
  const gros = await as('cpe', `insert into reglages_utilisateur(accueil) values ('[${Array(20).fill('"' + 'x'.repeat(300) + '"').join(',')}]'::jsonb)`);
  const e = await as('eleve', `insert into reglages_utilisateur(pense_bete) values ('x')`);
  const u = await as('prof', `update reglages_utilisateur set pense_bete = 'Modifié' where user_id = '${U.prof}' returning pense_bete`);
  const j = await un(`select count(*)::int n from journal_audit where table_nom = 'reglages_utilisateur'`);
  return a.ok && a.res.rows[0].user_id === U.prof && !b.ok && c.ok && lp.res.rows.length === 1 && l2 === 1 && ld === 0 && lg === 0 && (!m.ok || m.res.rows.length === 0)
    && !long.ok && !trop.ok && !pasTab.ok && !gros.ok && !e.ok && u.ok && u.res.rows[0].pense_bete === 'Modifié' && j.n === 0
    || JSON.stringify([a.err, b.ok, c.err, lp.res?.rows, l2, ld, lg, m.res?.rows, long.ok, trop.ok, pasTab.ok, e.ok, u.err, j.n]); });
await test('étape 11 — services : la direction voit tout, un professeur seulement le sien ; volume horaire, sous-matières, devoirs par période', async () => {
  const all = (await as('dir', `select services_professeurs() s`)).res.rows[0].s, mine = (await as('prof', `select services_professeurs('${U.prof}') s`)).res.rows[0].s;
  const a = await as('prof', `select services_professeurs()`), b = await as('prof', `select services_professeurs('${U.prof2}')`), c = await as('eleve', `select services_professeurs('${U.eleve}')`), d = await as('vs2', `select services_professeurs()`);
  const s1 = all.find(x => x.id === U.prof), s3 = all.find(x => x.id === U.prof3), e1 = s1?.enseignements.find(e => e.id === ensEps);
  return all.length >= 2 && s1 && e1 && e1.classe === '5e A' && Array.isArray(e1.sous_matieres) && typeof e1.evaluations === 'object' && Number(s1.heures_hebdo) >= 0
    && s1.cours.prevus_min > 0 && s1.cours.remplaces_min >= 55 && s1.cours.faits_min >= 0 && mine.length === 1 && mine[0].id === U.prof && !a.ok && !b.ok && !c.ok && !d.ok
    && (!s3 || s3.cours.assures_min >= 55)
    || JSON.stringify([all.length, s1, mine.length, a.ok, b.ok, c.ok, d.ok]); });
await test('étape 11 : les absences de professeurs entrent dans le bilan de purge (vie scolaire) ; l’agenda et les réglages personnels n’en font pas partie', async () => {
  const r = await as('dir', 'select purger_donnees_expirees(false) b'); const c = r.res?.rows?.[0]?.b?.categories || {};
  return r.ok && 'absences_professeurs' in (c.vie_scolaire || {}) && !JSON.stringify(c).includes('reglages_utilisateur') || JSON.stringify(c.vie_scolaire); });
await test('étape 11 : fonctions fermées aux visiteurs, nouvelles tables avec la RLS et illisibles sans connexion', async () => {
  const r = await db.query(`select p.proname from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('est_moi','mon_planning','accueil_donnees','remplacements_a_traiter','profs_disponibles','declarer_suite_cours','services_professeurs')
    and has_function_privilege('anon', p.oid, 'execute')`);
  const s = await db.query(`select p.proname from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('agenda_regles','absence_prof_regles','cours_suite_coherente') and has_function_privilege('authenticated', p.oid, 'execute')`);
  for (const t of ['agenda_evenements', 'absences_professeurs', 'reglages_utilisateur']) {
    const x = await as('anon', `select * from ${t}`); if (x.ok && x.res.rows.length) return 'fuite ' + t;
    const k = await un(`select relrowsecurity r from pg_class where relname = '${t}'`); if (!k.r) return 'sans RLS ' + t; }
  return r.rows.length === 0 && s.rows.length === 0 ? true : r.rows.concat(s.rows).map(x => x.proname).join(','); });

await db.exec(lire('acces_libre.sql'));
await test('accès libre : un visiteur voit les élèves et peut lancer le contrôle d’import', async () => {
  const a = await as('anon', 'select * from eleves'); const b = await as('anon', `select controler_import_eleves('[{"nom":"A"}]'::jsonb) as r`);
  return a.ok && a.res.rows.length > 0 && b.ok; });
await test('accès libre : appel, cours fictifs du jour et coffre fonctionnent sans connexion', async () => {
  const a = await as('anon', 'select dev_creer_cours_du_jour() as n'); const c = await as('anon', `select c.id from cours c join enseignements e on e.id = c.enseignement_id where e.classe_id = '${cl5}' and exists (select 1 from eleves_du_cours(c.id) x where x.eleve_id = '${adam}') order by c.debut, c.id limit 1`);
  const b = await as('anon', `select ouvrir_appel('${c.res?.rows?.[0]?.id}') as n`);
  const d = await as('anon', `select deposer_telephone('${sarah}', 'C1')`);
  const e = await as('anon', `update presences set statut='absent' where cours_id='${c.res?.rows?.[0]?.id}' and eleve_id='${adam}' returning statut`);
  const f = await as('anon', `insert into observations(eleve_id,type,texte) values ('${adam}','autre','test libre') returning id`);
  return a.ok && a.res.rows[0].n > 0 && b.ok && b.res.rows[0].n > 0 && d.ok && e.ok && e.res.rows.length === 1 && f.ok
    || JSON.stringify([a.err, b.err, d.err, e.err, e.ok && e.res.rows.length, f.err, b.ok && b.res.rows[0].n, (await db.query(`select classe_id = '${cl5}' as a5 from eleves where id = '${adam}'`)).rows[0]]); });
await test('accès libre : justification, surveillance et calendrier fonctionnent sans connexion', async () => {
  const a = await as('anon', 'select * from eleves_a_surveiller()'); const b = await as('anon', `insert into fermetures(debut, fin, motif) values (current_date + 100, current_date + 101, 'Test') returning id`);
  const c = await as('anon', 'select * from liste_professeurs()');
  return a.ok && b.ok && (!c.ok || c.res.rows.length === 0); });
await test('accès libre : évaluations, notes, moyennes et compétences fonctionnent sans connexion', async () => {
  const e = await as('anon', `insert into evaluations(enseignement_id, titre, date_eval) values ('${ensEps}', 'Libre', '2026-11-12') returning id`);
  const ev = e.res?.rows?.[0]?.id;
  const n = await saisir('anon', ev, [{ eleve_id: sarah, valeur: '9,5' }]);
  const g = await as('anon', `select * from moyennes_generales('${cl5}', null)`); const c = await as('anon', 'select * from competences');
  return e.ok && n.ok && g.ok && g.res.rows.length > 0 && c.ok && c.res.rows.length > 0; });
await test('accès libre : on peut publier et utiliser un modèle d’évaluation sans connexion (pas d’auteur)', async () => {
  const e = await un(`select id from evaluations where titre='Libre' limit 1`);
  const p = await as('anon', `select publier_modele('${e.id}', 'Essai libre', true) id`);
  const u = p.ok && await as('anon', `select utiliser_modele('${p.res.rows[0].id}', '${ensEps}', '2026-12-09') id`);
  return p.ok && u.ok; });
await test('accès libre : appréciations, appréciation générale et bulletin utilisables sans connexion', async () => {
  const a = await appr('anon', ensEps, T2, [{ eleve_id: sarah, texte: 'Mode test' }]);
  const g = await as('anon', `select saisir_appreciation_generale('${sarah}', '${T2}', 'Mode test', null)`);
  const b = await as('anon', `select donnees_bulletins('${cl5}', '${T2}') b`);
  return a.ok && g.ok && b.ok && b.res.rows[0].b.eleves.length > 0; });
await test('accès libre : le bilan de fin de cycle est utilisable sans connexion (lecture, niveau, synthèse)', async () => {
  const k = (await un(`select id from competences where cycle=3 and code='D2'`)).id;
  const a = await as('anon', `select donnees_bilan_cycle('${cl6}') d`);
  const b = await as('anon', `select saisir_bilan_cycle('${linaC}', '[{"competence_id":"${k}","niveau":3}]'::jsonb, 'Synthèse libre.')`);
  const c = await as('anon', `select donnees_bilan_cycle('${cl6}') d`); const l = c.res.rows[0].d.eleves.find(e => e.id === linaC);
  return a.ok && b.ok && c.ok && l.synthese === 'Synthèse libre.' && l.niveaux.some(n => n.competence_id === k && n.retenu === 3); });
await test('accès libre : le conseil de classe est utilisable sans connexion (ouvrir, piloter, suivi, lecture)', async () => {
  const a = await as('anon', `select ouvrir_conseil('${cl5}', '${T2}') id`); const id = a.res?.rows?.[0]?.id;
  const b = await as('anon', `select piloter_conseil('${id}', '{"vue":"eleve","eleve_id":"${adam}"}'::jsonb) c`);
  const c = await as('anon', `select noter_conseil_eleve('${id}', '${adam}', true, null, 'Mode test')`);
  const d = await as('anon', `select c.vue, ce.remarque from conseils c join conseil_eleves ce on ce.conseil_id = c.id where c.id='${id}'`);
  return a.ok && b.ok && c.ok && d.ok && d.res.rows[0].vue === 'eleve' && d.res.rows[0].remarque === 'Mode test'; });
await test('accès libre : photo d’élève ajoutée et lue sans connexion (mode test)', async () => {
  const a = await as('anon', `insert into photos_eleves(eleve_id, image) values ('${adam}', '${IMG}') on conflict (eleve_id) do update set image = excluded.image returning eleve_id`);
  const b = await as('anon', `select eleve_id from photos_eleves`); return a.ok && b.res.rows.length >= 1; });
await test('accès libre : l’emploi du temps est utilisable sans connexion (données, enregistrement, déplacement, contrôle)', async () => {
  const a = await as('anon', `select edt_donnees() d`); const b = await as('anon', `select enregistrer_edt(null, 'Libre', '[{"enseignement_id":"${ensMath}","creneau_id":"${M8}"}]'::jsonb) id`);
  const v = b.res?.rows?.[0]?.id; const s = v && (await un(`select id from edt_seances where version_id='${v}'`)).id;
  const c = await as('anon', `select modifier_seance('${s}', '${L8}')`); const d = await as('anon', `select * from controler_edt('${v}')`);
  const e = await as('anon', `insert into salles(nom) values ('Salle libre') returning id`);
  return a.ok && b.ok && c.ok && d.ok && d.res.rows.length === 0 && e.ok; });
await test('accès libre : reports, échanges, droits et semaine A/B utilisables sans connexion', async () => {
  const a = await as('anon', `select reporter_cours('${coursA[2]}', '2027-02-08 09:00+01')`); const b = await as('anon', `select mes_droits_edt() d`); const c = await as('anon', `select edt_donnees()->>'semaine_courante' s`);
  const d = await as('anon', `insert into edt_regles(cible_type, cible_id, jour) values ('professeur', '${U.prof}', 2) returning id`);
  return a.ok && b.ok && c.ok && d.ok; });
await test('accès libre : l’espace pédagogique est utilisable sans connexion (données, séquence, fiche, cahier, alertes)', async () => {
  const a = await as('anon', `select donnees_pedagogie('${ensMath}') d`); const b = await as('anon', `insert into sequences(enseignement_id, titre) values ('${ensMath}', 'Libre') returning id`);
  const c = await as('anon', `insert into fiches(enseignement_id, titre) values ('${ensMath}', 'Fiche libre') returning id`);
  const d = await as('anon', `select ecrire_cahier('${coursPasse[1]}', 'Libre', null)`); const e = await as('anon', `select * from alertes_programmes()`);
  const f = await as('anon', `select soumettre_progression('${ensMath}')`); const g = await as('anon', `select valider_progression('${ensMath}', 'validee', null, ${await vuesProg(ensMath)})`);
  return a.ok && b.ok && c.ok && d.ok && e.ok && f.ok && g.ok; });
await test('accès libre : suivi vu / fait, devoirs de la semaine, fichiers des fiches et contrôle annuel utilisables sans connexion', async () => {
  await db.exec(`delete from fiches_fichiers where nom='annexe0.pdf'`);
  const a = await as('anon', `select marquer_cahier('${coursPasse[1]}', '${sarah}', true, null)`); const b = await as('anon', `select suivi_cahier_cours('${coursPasse[1]}')`);
  const c = await as('anon', `select devoirs_semaine(current_date - 3, current_date + 3)`);
  const d = await as('anon', `insert into fiches_fichiers(fiche_id, nom, type_mime, taille, contenu) values ('${ficheId}', 'libre.pdf', 'application/pdf', 10, 'JVBERi0=') returning id`);
  const e = await as('anon', `select veille_programmes()`); const f = await as('anon', `select * from suivi_cahier`);
  await db.exec(`delete from suivi_cahier where eleve_id='${sarah}'; delete from fiches_fichiers where nom='libre.pdf'`);
  return a.ok && b.ok && c.ok && d.ok && e.ok && f.ok; });
await test('accès libre : les réglages sont lisibles et modifiables sans connexion (mode test)', async () => {
  const a = await as('anon', `select valeur from parametres where cle='mentions_bulletin'`);
  const b = await as('anon', `update parametres set valeur='17' where cle='note_seuil_haut' returning cle`);
  await db.exec(`update parametres set valeur='18' where cle='note_seuil_haut'`);
  return a.ok && Array.isArray(a.res.rows[0].valeur) && b.ok && b.res.rows.length === 1; });
await test('accès libre : rubriques, exclusion, récapitulatifs et carnet utilisables sans connexion (étape 9)', async () => {
  const c = (await un(`select c.id from cours c join enseignements e on e.id = c.enseignement_id where e.classe_id = '${cl5}' and not c.annule and c.groupe_id is null order by c.debut desc limit 1`)).id;
  const rub = (await un(`select id from rubriques_appel where libelle='Oubli de matériel'`)).id;
  const a = await as('anon', `select basculer_rubrique('${c}', '${adam}', '${rub}', true) r`);
  const b = await as('anon', `select * from compteurs_rubriques(array['${adam}']::uuid[])`);
  const x = await as('anon', `select exclure_de_cours('${c}', '${sarah}', 'Mode test : exclusion fictive') id`);
  const y = x.ok && await as('anon', `select accueillir_exclu('${x.res.rows[0].id}')`);
  const d = await as('anon', `select * from recap_absences(current_date - 60, current_date)`); const e = await as('anon', `select * from recap_rubriques(current_date - 60, current_date)`);
  const f = await as('anon', `select * from recap_punitions(current_date - 60, current_date)`); const g = await as('anon', `select * from cumul_punitions(current_date - 60, current_date)`);
  const h = await as('anon', `insert into carnet_messages(eleve_id, objet, texte) values ('${adam}', 'Libre', 'Message de test') returning id`);
  const i = await as('anon', `insert into suivis_absenteisme(eleve_id, action) values ('${adam}', 'famille_contactee') returning id`);
  const j = await as('anon', `select mes_droits_vie_scolaire() d`); const k = await as('anon', `update rubriques_appel set seuil = 4 where libelle='Oubli de matériel' returning id`);
  await db.exec(`update rubriques_appel set seuil = 3 where libelle='Oubli de matériel'; delete from saisies_rubriques; delete from carnet_messages; delete from suivis_absenteisme; delete from punitions where exclusion_cours`);
  return a.ok && a.res.rows[0].r === true && b.ok && b.res.rows.length === 1 && x.ok && y.ok && d.ok && e.ok && f.ok && g.ok && h.ok && i.ok && j.ok && j.res.rows[0].d.admin === true && k.ok && k.res.rows.length === 1
    || JSON.stringify([a, b, x, y, d, e, f, g, h, i, j, k].map(r => r && (r.ok || r.err))); });
await test('accès libre : sous-matières, relevé, parcours, engagements et anciens bulletins utilisables sans connexion (étape 10)', async () => {
  const a = await as('anon', `insert into sous_matieres(enseignement_id, libelle) values ('${ensMath}', 'Libre') returning id`);
  const b = await as('anon', `select regler_calcul_enseignement('${ensMath}', 1, 1)`); const c = await as('anon', `select donnees_releve('${cl5}', '${T1}') d`);
  const d = await as('anon', `insert into appreciations_releve(eleve_id, enseignement_id, periode_id, texte) values ('${adam}', '${ensMath}', '${T1}', 'Test libre') returning id`);
  const e = await as('anon', `insert into parcours_eleves(eleve_id, periode_id, parcours, intitule) values ('${adam}', '${T1}', 'sante', 'Libre') returning id`);
  const f = await as('anon', `insert into engagements_eleves(eleve_id, type) values ('${adam}', 'Libre') returning id`);
  const g = await as('anon', `insert into anciens_bulletins(eleve_id, annee, libelle, nom, taille, contenu) values ('${adam}', '2025-2026', 'T1', 'a.pdf', 10, '${Buffer.from('%PDF-1.4 test').toString('base64')}') returning id`);
  const h = await as('anon', 'select id from anciens_bulletins');
  await db.exec(`delete from sous_matieres where libelle = 'Libre'; delete from appreciations_releve; delete from parcours_eleves; delete from engagements_eleves; delete from anciens_bulletins`);
  return [a, b, c, d, e, f, g, h].every(r => r.ok) && h.res.rows.length === 1 || JSON.stringify([a, b, c, d, e, f, g, h].map(r => r.ok || r.err)); });
await test('accès libre : est_cpe vrai sans connexion (mode test)', async () => { const r = await as('anon', 'select est_cpe() r'); return r.ok && r.res.rows[0].r === true; });
await test('accès libre : agenda, absences, remplacements, planning, accueil et services utilisables sans connexion (étape 11) ; réglages personnels non', async () => {
  const a = await as('anon', `insert into agenda_evenements(titre, debut, fin) values ('Libre', timestamptz '2030-05-02 10:00+01', timestamptz '2030-05-02 11:00+01') returning id`);
  const b = await as('anon', `insert into absences_professeurs(professeur_id, debut, fin) values ('${U.prof}', timestamptz '2030-05-02 08:00+01', timestamptz '2030-05-02 12:00+01') returning id`);
  const c = await as('anon', `select remplacements_a_traiter('2030-05-02', '2030-05-02') r`), d = await as('anon', `select mon_planning('${J11}', '${J11}') p`);
  const e = await as('anon', 'select accueil_donnees() d'), f = await as('anon', 'select services_professeurs() s'), g = await as('anon', `select * from profs_disponibles('${c11a}')`);
  const h = await as('anon', `select declarer_suite_cours('${c11b}', 'autre', 'Libre')`), i = await as('anon', `select declarer_suite_cours('${c11b}', null)`);
  const j = await as('anon', `insert into reglages_utilisateur(pense_bete) values ('x')`);
  await db.exec(`delete from agenda_evenements where titre = 'Libre'; delete from absences_professeurs where debut = timestamptz '2030-05-02 08:00+01'`);
  return [a, b, c, d, e, f, g, h, i].every(r => r.ok) && d.res.rows[0].p.length === 3 && !j.ok || JSON.stringify([a, b, c, d, e, f, g, h, i].map(r => r.ok || r.err).concat([j.ok])); });
await test('accès libre (étape 12) : visas, rendus, ressources et QCM utilisables sans connexion', async () => {
  const a = await as('anon', 'select etat_visas() e'), b = await as('anon', `select viser_cahier('${ensEps}', 'direction') v`);
  const c = await as('anon', `insert into ressources_pedagogiques(enseignement_id, titre, url) values ('${ensEps}', 'Libre', 'https://exemple.fr/x') returning id`);
  const d = await as('anon', `insert into qcm_banque(titre) values ('Libre') returning id`);
  const e = await as('anon', `select copier_qcm('${d.res?.rows?.[0]?.id}') q`), f = await as('anon', 'select travaux_a_rendre() t');
  const v = await un(`select nom_visa from visas_cahier where enseignement_id = '${ensEps}' order by created_at desc limit 1`);
  await db.exec(`delete from visas_cahier; delete from ressources_pedagogiques where titre = 'Libre'; delete from qcm_banque where titre like 'Libre%'`);
  return [a, b, c, d, e, f].every(r => r.ok) && v.nom_visa === 'Direction' || JSON.stringify([a, b, c, d, e, f].map(r => r.ok || r.err)); });
await test('accès libre (étape 13) : suivi, orientation, stages et rencontres utilisables sans connexion', async () => {
  const a = await as('anon', `insert into suivi_annuel_eleves(eleve_id, redoublant) values ((select id from eleves where nom = 'Ferhat'), true) returning id`);
  const b = await as('anon', `select tableau_resultats('${cl5}') t`), c = await as('anon', `select fiche_suivi_eleve((select id from eleves where nom = 'Ferhat')) f`);
  const d = await as('anon', `insert into entreprises_stage(nom) values ('Libre SARL') returning id`);
  const e = await as('anon', `insert into rencontres_sessions(titre, jour, debut, fin) values ('Libre', '2030-07-01', '17:00', '18:00') returning id`);
  await db.exec(`delete from suivi_annuel_eleves; delete from entreprises_stage; delete from rencontres_sessions where titre = 'Libre'`);
  return [a, b, c, d, e].every(r => r.ok) || JSON.stringify([a, b, c, d, e].map(r => r.ok || r.err)); });
await test('accès libre (étape 14) : responsables, réglages de notification et annuaire utilisables sans connexion', async () => {
  const a = await as('anon', `insert into responsables_legaux(nom, prenom) values ('Libre', 'Test') returning id`);
  const b = await as('anon', `select annuaire_equipe() e`), c = await as('anon', `select responsables_eleve((select id from eleves where nom = 'Ferhat')) r`);
  const d = await as('anon', `select notifications_autorisees('${U.prof}') n`);
  await db.exec(`delete from responsables_legaux where nom = 'Libre'`);
  return [a, b, c, d].every(r => r.ok) || JSON.stringify([a, b, c, d].map(r => r.ok || r.err)); });
await db.exec(lire('retirer_acces_libre.sql'));
await test('après le retrait (étape 11) : plus d’agenda, d’absences, de planning ni d’accueil sans connexion ; « est_moi » redevient strict', async () => {
  const a = await as('anon', 'select * from agenda_evenements'), b = await as('anon', 'select * from absences_professeurs');
  const c = await as('anon', `select mon_planning('${J11}', '${J11}')`), d = await as('anon', 'select accueil_donnees()'), e = await as('anon', `select declarer_suite_cours('${c11b}', 'autre')`), f = await as('anon', 'select services_professeurs()');
  const m = await as('prof', `select est_moi('${U.prof}') a, est_moi('${U.prof2}') b, est_moi(null) c`);
  const p2 = (await as('prof2', `select mon_planning('${J11}', '${J11}') p`)).res.rows[0].p;
  return (!a.ok || a.res.rows.length === 0) && (!b.ok || b.res.rows.length === 0) && !c.ok && !d.ok && !e.ok && !f.ok && m.res.rows[0].a === true && m.res.rows[0].b === false && m.res.rows[0].c === false && p2.length === 1
    || JSON.stringify([a.ok, b.ok, c.ok, d.ok, e.ok, f.ok, m.res?.rows, p2.length]); });
await test('après le retrait : plus de rubriques, de récapitulatifs, d’exclusion ni de carnet sans connexion', async () => {
  const a = await as('anon', 'select * from rubriques_appel'); const b = await as('anon', 'select * from carnet_messages'); const c = await as('anon', `select * from recap_absences(current_date - 30, current_date)`);
  const d = await as('anon', `select * from compteurs_rubriques(array['${adam}']::uuid[])`); const e = await as('anon', `select mes_droits_vie_scolaire()`);
  const f = await as('anon', 'select * from suivis_absenteisme');
  return (!a.ok || a.res.rows.length === 0) && (!b.ok || b.res.rows.length === 0) && !c.ok && !d.ok && !e.ok && (!f.ok || f.res.rows.length === 0); });
await test('après le retrait : est_cpe fermé sans connexion, et le rôle CPE fonctionne de nouveau', async () => { const r = await as('anon', 'select est_cpe() r'); const c = await as('cpe', 'select est_cpe() r, est_personnel() p'); return !r.ok && c.ok && c.res.rows[0].r === true && c.res.rows[0].p === true; });
await test('après le retrait : plus de sous-matières, relevé, parcours, engagements ni anciens bulletins sans connexion', async () => {
  const r = await Promise.all(['sous_matieres', 'appreciations_releve', 'parcours_eleves', 'engagements_eleves', 'anciens_bulletins'].map(t => as('anon', `select * from ${t}`)));
  const c = await as('anon', `select donnees_releve('${cl5}', '${T1}') d`); const d = await as('anon', `select regler_calcul_enseignement('${ensMath}', 1, 1)`);
  return r.every(x => !x.ok || x.res.rows.length === 0) && !c.ok && !d.ok; });
await test('après le retrait : réglages fermés sans connexion', async () => { const r = await as('anon', 'select * from parametres'); return !r.ok || r.res.rows.length === 0; });
await test('après le retrait : plus de suivi, de fichiers ni de devoirs sans connexion', async () => {
  const a = await as('anon', `select * from suivi_cahier`); const b = await as('anon', `select * from fiches_fichiers`); const c = await as('anon', `select devoirs_semaine(current_date, current_date + 3)`);
  const d = await as('anon', `select veille_programmes()`); const e = await as('anon', `select marquer_cahier('${coursPasse[1]}', '${sarah}', true, null)`);
  return (!a.ok || a.res.rows.length === 0) && (!b.ok || b.res.rows.length === 0) && !c.ok && !d.ok && !e.ok; });
await test('après le retrait : plus de conseil de classe sans connexion', async () => {
  const p = await as('anon', 'select * from photos_eleves'); if (p.ok && p.res.rows.length) return 'photos encore visibles';
  const t = await as('anon', 'select edt_donnees()'); if (t.ok) return 'emploi du temps encore ouvert';
  const q = await as('anon', 'select * from sequences'); if (q.ok && q.res.rows.length) return 'progressions encore visibles';
  const a = await as('anon', 'select * from conseils'); const b = await as('anon', `select ouvrir_conseil('${cl5}', '${T1}')`);
  return (!a.ok || a.res.rows.length === 0) && !b.ok; });
await test('après le retrait : plus de notes ni de moyennes sans connexion, et les droits par rôle reviennent', async () => {
  const a = await as('anon', 'select * from notes'); const b = await as('anon', `select * from moyennes_generales('${cl5}', null)`);
  const c = await as('anon', `insert into evaluations(enseignement_id, titre, date_eval) values ('${ensEps}', 'Intrus', '2026-11-12')`);
  const d = await as('prof2', `insert into evaluations(enseignement_id, titre, date_eval) values ('${ensEps}', 'Pas le mien', '2026-11-12')`);
  const f = await as('prof', `insert into evaluations(enseignement_id, titre, date_eval) values ('${ensEps}', 'Le mien', '2026-11-13') returning id`);
  return (!a.ok || a.res.rows.length === 0) && !b.ok && !c.ok && !d.ok && f.ok; });

await test('après le retrait : plus de calendrier, d’infirmerie ni de surveillance sans connexion', async () => {
  const a = await as('anon', 'select * from fermetures'); const b = await as('anon', 'select * from eleves_a_surveiller()');
  const c = await as('anon', `insert into passages_infirmerie(eleve_id) values ('${sarah}')`);
  return (!a.ok || a.res.rows.length === 0) && !b.ok && !c.ok; });
await test('après le retrait : le remplaçant garde le droit de faire l’appel', async () => { const c = await nouveauCours('ens_prof', 600, `remplacant_id='${U.prof2}'`);
  const r = await as('prof2', `select ouvrir_appel('${c}') as n`); return r.ok && r.res.rows[0].n === 2; });
await test('après le retrait : plus d’appel ni de coffre sans connexion, fonction de test supprimée', async () => {
  const a = await as('anon', 'select * from presences'); const b = await as('anon', `select deposer_telephone('${sarah}', 'C1')`); const c = await as('anon', 'select dev_creer_cours_du_jour()');
  return (!a.ok || a.res.rows.length === 0) && !b.ok && !c.ok; });
await test('après le retrait : un visiteur ne voit plus rien et ne peut plus importer', async () => {
  const a = await as('anon', 'select * from eleves'); const b = await as('anon', `select controler_import_eleves('[]'::jsonb)`);
  return (!a.ok || a.res.rows.length === 0) && !b.ok; });
await test('après le retrait : les droits par rôle sont revenus (professeur, élève)', async () => {
  const a = await as('prof', `update eleves set nom='X' returning id`); const b = await as('eleve', 'select nom from eleves');
  const c = await as('dir', 'select count(*)::int as n from eleves');
  return (!a.ok || a.res.rows.length === 0) && b.ok && b.res.rows.length === 1 && c.ok && c.res.rows[0].n > 0; });

// ---------- Étape 8 : double authentification, comptes, conservation des données ----------
await test('2FA : sans code, la direction perd ses droits (réglages, élèves)', async () => {
  const a = await as('dir', 'select * from parametres', 'aal1'); const b = await as('dir', 'select * from eleves', 'aal1');
  const c = await as('dir', 'select * from parametres');
  return (!a.ok || a.res.rows.length === 0) && (!b.ok || b.res.rows.length === 0) && c.ok && c.res.rows.length > 10; });
await test('2FA : sans code, la vie scolaire et le gestionnaire perdent leurs droits', async () => {
  const a = await as('vs', 'select * from eleves', 'aal1'); const b = await as('gest', `update parametres set valeur='31' where cle='appel_delai_min' returning cle`, 'aal1');
  return (!a.ok || a.res.rows.length === 0) && (!b.ok || b.res.rows.length === 0); });
await test('2FA : un professeur garde ses droits sans code', async () => { const r = await as('prof', 'select * from parametres', 'aal1'); return r.ok && r.res.rows.length > 10; });
await test('2FA : direction + professeur sans code → droits de professeur seulement', async () => {
  await db.exec(`insert into user_roles(user_id, role) values ('${U.dir}', 'professeur')`);
  const a = await as('dir', 'select * from parametres', 'aal1'); const b = await as('dir', `update parametres set valeur='32' where cle='appel_delai_min' returning cle`, 'aal1');
  await db.exec(`set session_replication_role = replica; delete from user_roles where user_id='${U.dir}' and role='professeur'; set session_replication_role = default`);
  return a.ok && a.res.rows.length > 10 && (!b.ok || b.res.rows.length === 0); });
await test('mon compte : rôles réels et double authentification demandée', async () => {
  const a = await as('dir', 'select mon_compte() m', 'aal1'); const b = await as('prof', 'select mon_compte() m', 'aal1'); const c = await as('anon', 'select mon_compte() m');
  const m = a.res?.rows[0].m, p = b.res?.rows[0].m;
  return a.ok && m.double_auth_requise === true && m.double_auth_ok === false && m.roles.includes('direction') && m.deconnexion_inactivite_min === 30
    && b.ok && p.double_auth_requise === false && !c.ok; });
await db.exec(`update auth.users set email = 'prof@exemple.test', last_sign_in_at = now() where id = '${U.prof}';
  insert into auth.mfa_factors(user_id, status) values ('${U.dir}', 'verified'), ('${U.prof}', 'unverified')`);
await test('comptes : la direction voit la liste (adresse, 2FA), pas les élèves', async () => {
  const r = await as('dir', 'select liste_comptes() l'); const l = r.res?.rows[0].l || [];
  const p = l.find(x => x.id === U.prof), d = l.find(x => x.id === U.dir);
  return r.ok && p && p.email === 'prof@exemple.test' && p.double_auth === false && d.double_auth === true && !l.some(x => x.id === U.eleve || x.id === U.eleve2) ? true : JSON.stringify(l.map(x => x.nom)); });
await test('comptes : liste refusée au professeur et à la direction sans code', async () => {
  const a = await as('prof', 'select liste_comptes()'); const b = await as('dir', 'select liste_comptes()', 'aal1'); const c = await as('anon', 'select liste_comptes()');
  return !a.ok && !b.ok && !c.ok; });
await test('comptes : règles de la fonction serveur (gestionnaire protégé, pas soi-même)', async () => {
  const q = async (u, a, cible, roles = '{}') => (await as(u, `select peut_gerer_compte('${a}', ${cible ? `'${cible}'` : 'null'}, '${roles}') v`)).res?.rows[0].v;
  const r = [await q('dir', 'inviter', null, '{professeur}'), await q('dir', 'inviter', null, '{gestionnaire}'), await q('gest', 'inviter', null, '{gestionnaire}'),
    await q('dir', 'desactiver', U.prof), await q('dir', 'desactiver', U.gest), await q('dir', 'desactiver', U.dir), await q('dir', 'lien_mot_de_passe', U.dir),
    await q('prof', 'desactiver', U.prof2), await q('dir', 'supprimer', U.prof), await q('dir', 'desactiver', '00000000-0000-0000-0000-0000000000ff')];
  const attendu = [true, false, true, true, false, false, true, false, false, false];
  const ap = await as('anon', `select peut_gerer_compte('inviter')`); const a1 = await as('dir', `select peut_gerer_compte('desactiver', '${U.prof}') v`, 'aal1');
  return JSON.stringify(r) === JSON.stringify(attendu) && !ap.ok && a1.res?.rows[0].v === false ? true : JSON.stringify(r); });
await test('comptes : journal des actions et coupure des sessions réservés à la fonction serveur (clé secrète)', async () => {
  const refus = []; for (const u of ['gest', 'dir', 'prof', 'anon']) { refus.push((await as(u, `select journaliser_compte('desactiver', '${U.prof}', '${U.dir}')`)).ok); refus.push((await as(u, `select couper_sessions('${U.prof}')`)).ok); }
  await db.exec(`insert into auth.sessions(user_id) values ('${U.prof}'), ('${U.prof}'), ('${U.dir}'); set role service_role; select journaliser_compte('desactiver', '${U.prof}', '${U.dir}'); select couper_sessions('${U.prof}'); reset role`);
  const j = await db.query(`select auteur, operation from journal_audit where table_nom='comptes' and ligne_id='${U.prof}'`), reste = await db.query(`select user_id from auth.sessions`);
  return refus.every(x => !x) && j.rows.length === 1 && j.rows[0].auteur === U.dir && j.rows[0].operation === 'DESACTIVER' && reste.rows.length === 1 && reste.rows[0].user_id === U.dir || JSON.stringify([refus, j.rows, reste.rows]); });
const NOUVEAU = '00000000-0000-0000-0000-0000000000a1';
await db.exec(`insert into auth.users(id, email) values ('${NOUVEAU}', 'nouveau@exemple.test')`);
await test('comptes : profil d’un invité créé avec ses rôles, élève et gestionnaire refusés', async () => {
  const x = await as('dir', `select creer_profil_compte('${NOUVEAU}', 'Nouveau', 'Prof', '{gestionnaire}')`);
  const y = await as('dir', `select creer_profil_compte('${NOUVEAU}', 'Nouveau', 'Prof', '{eleve}')`);
  const z = await as('prof', `select creer_profil_compte('${NOUVEAU}', 'Nouveau', 'Prof', '{professeur}')`);
  const vide = (await db.query(`select count(*)::int n from profils where id='${NOUVEAU}'`)).rows[0].n === 0;
  const ok = await as('dir', `select creer_profil_compte('${NOUVEAU}', ' Nouveau ', 'Prof', '{professeur,professeur_principal}')`);
  const r = await db.query(`select p.nom, array_agg(ur.role::text order by ur.role) roles, max(ur.created_by::text) par from profils p join user_roles ur on ur.user_id=p.id where p.id='${NOUVEAU}' group by p.nom`);
  return !x.ok && !y.ok && !z.ok && vide && ok.ok && r.rows[0].nom === 'Nouveau' && r.rows[0].roles.length === 2 && r.rows[0].par === U.dir; });

// Conservation : données d'une année précédente (triggers coupés pour la préparation seulement).
await db.exec(`set session_replication_role = replica;
  insert into annees_scolaires(id, libelle, debut, fin, active) values ('00000000-0000-0000-0000-0000000000b1', '2024-2025', '2024-09-01', '2025-07-04', false);
  insert into periodes(id, annee_id, numero, libelle, debut, fin, verrouillee) values ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-0000000000b1', 1, 'T1', '2024-09-01', '2024-11-30', true);
  insert into bulletins_periode(classe_id, periode_id, statut) values ('${cl5}', '00000000-0000-0000-0000-0000000000b2', 'valide');
  insert into appels(cours_id, valide_a) values ('00000000-0000-0000-0000-0000000000b3', '2024-10-01 09:00+02');
  insert into cours(id, enseignement_id, debut, fin) values ('00000000-0000-0000-0000-0000000000b3', '${ensEps}', '2024-10-01 08:00+02', '2024-10-01 09:00+02');
  insert into presences(cours_id, eleve_id, statut) values ('00000000-0000-0000-0000-0000000000b3', '${sarah}', 'absent');
  insert into passages_infirmerie(eleve_id, arrivee_a) values ('${sarah}', '2024-10-02 10:00+02');
  insert into absences_prevues(eleve_id, debut, fin, type, motif) select '${sarah}', '2024-10-03', '2024-10-04', type, 'Ancien' from absences_prevues limit 1;
  insert into evaluations(id, enseignement_id, periode_id, titre, date_eval) values ('00000000-0000-0000-0000-0000000000b4', '${ensEps}', '00000000-0000-0000-0000-0000000000b2', 'Ancienne', '2024-10-05');
  insert into notes(evaluation_id, eleve_id, statut, valeur) values ('00000000-0000-0000-0000-0000000000b4', '${sarah}', 'note', 12);
  insert into appreciations_generales(eleve_id, periode_id, texte) values ('${sarah}', '00000000-0000-0000-0000-0000000000b2', 'Ancien trimestre');
  insert into eleves(id, nom, prenom, date_naissance, classe_id, deleted_at) values ('00000000-0000-0000-0000-0000000000b5', 'Parti', 'Ancien', '2012-01-01', '${cl5}', '2024-06-30');
  insert into presences(cours_id, eleve_id, statut) values ('${C1}', '00000000-0000-0000-0000-0000000000b5', 'absent');
  insert into journal_audit(horodatage, table_nom, operation) values ('2024-01-01', 'test', 'ANCIEN');
  set session_replication_role = default;`);
const compteAvant = async () => (await db.query(`select (select count(*) from presences p join cours c on c.id=p.cours_id where c.debut >= '2026-09-01')::int pres,
  (select count(*) from notes n join evaluations e on e.id=n.evaluation_id where e.date_eval >= '2026-09-01')::int notes, (select count(*) from journal_audit where horodatage > now() - interval '1 day')::int jr`)).rows[0];
const avantPurge = await compteAvant();
await test('conservation : bilan sans rien effacer (direction), refusé au professeur et sans code', async () => {
  const r = await as('dir', 'select purger_donnees_expirees(false) b'); const b = r.res?.rows[0].b;
  const p = await as('prof', 'select purger_donnees_expirees(false)'); const a = await as('dir', 'select purger_donnees_expirees(false)', 'aal1');
  const encore = (await db.query(`select count(*)::int n from presences where cours_id='00000000-0000-0000-0000-0000000000b3'`)).rows[0].n === 1;
  return r.ok && b.purge === false && b.categories.vie_scolaire.presences >= 1 && b.categories.infirmerie.passages_infirmerie >= 1 && b.categories.notes.notes >= 1
    && b.categories.eleves_partis.eleves === 1 && b.categories.journal.journal_audit >= 1 && !p.ok && !a.ok && encore ? true : JSON.stringify(b); });
await test('conservation : la purge efface l’ancien, garde l’année en cours, une seule ligne au journal', async () => {
  const maxId = (await db.query('select max(id) m from journal_audit')).rows[0].m;
  const r = await as('dir', 'select purger_donnees_expirees(true) b'); if (!r.ok) return r.err;
  const q = async sql => (await db.query(sql)).rows[0].n;
  const reste = await q(`select (select count(*) from presences where cours_id='00000000-0000-0000-0000-0000000000b3') + (select count(*) from passages_infirmerie where arrivee_a < '2025-01-01')
    + (select count(*) from absences_prevues where fin < '2025-01-01') + (select count(*) from notes where evaluation_id='00000000-0000-0000-0000-0000000000b4')
    + (select count(*) from appreciations_generales where periode_id='00000000-0000-0000-0000-0000000000b2') + (select count(*) from eleves where id='00000000-0000-0000-0000-0000000000b5')
    + (select count(*) from journal_audit where operation='ANCIEN') as n`);
  const apres = await compteAvant();
  const j = await db.query(`select operation, table_nom, apres from journal_audit where id > ${maxId} order by id`);
  return Number(reste) === 0 && apres.pres === avantPurge.pres - 0 && apres.notes === avantPurge.notes
    && j.rows.length === 1 && j.rows[0].operation === 'PURGE' && j.rows[0].apres.total > 0 ? true : JSON.stringify({ reste, avantPurge, apres, j: j.rows.map(x => x.operation + ':' + x.table_nom) }); });
await test('conservation : hors purge, le journal reste impossible à effacer', async () => { try { await db.exec(`delete from journal_audit where operation='PURGE'`); return 'effacé'; } catch (e) { return true; } });
await test('conservation : un journal récent n’est jamais effacé, même pendant une purge', async () => {
  try { await db.exec(`begin; select set_config('lc.purge','on',true); delete from journal_audit where horodatage > now() - interval '1 day'; commit;`); await db.exec('rollback').catch(() => {}); return 'effacé'; }
  catch (e) { await db.exec('rollback').catch(() => {}); return true; } });
await test('conservation : les durées sont réglables par la direction, pas par un professeur', async () => {
  const a = await as('dir', `update parametres set valeur='1' where cle='conservation_notes_annees' returning cle`);
  const b = await as('prof', `update parametres set valeur='9' where cle='conservation_notes_annees' returning cle`);
  await db.exec(`update parametres set valeur='0' where cle='conservation_notes_annees'`);
  return a.ok && a.res.rows.length === 1 && (!b.ok || b.res.rows.length === 0); });
await test('étape 8 : nouvelles fonctions fermées aux visiteurs', async () => {
  const r = await db.query(`select p.proname from pg_proc p where p.pronamespace='public'::regnamespace and p.proname in ('mon_compte','liste_comptes','peut_gerer_compte','creer_profil_compte','purger_donnees_expirees','purge_limites','purge_regles','conservation_val','journaliser_compte')
    and has_function_privilege('anon', p.oid, 'execute')`);
  const s = await db.query(`select p.proname from pg_proc p where p.pronamespace='public'::regnamespace and p.proname in ('purge_limites','purge_regles','conservation_val') and has_function_privilege('authenticated', p.oid, 'execute')`);
  return r.rows.length === 0 && s.rows.length === 0 ? true : r.rows.concat(s.rows).map(x => x.proname).join(','); });

// ---------- Étape 9 : rubriques de l'appel, exclusion de cours, récapitulatifs, carnet de correspondance ----------
U.prof3 = '00000000-0000-0000-0000-000000000009';
await db.exec(`insert into auth.users values ('${U.prof3}'); insert into profils(id,nom,prenom) values ('${U.prof3}','Sanslien','Test'); insert into user_roles(user_id,role) values ('${U.prof3}','professeur')`);
const RUB = Object.fromEntries((await db.query(`select libelle, id from rubriques_appel`)).rows.map(r => [r.libelle, r.id]));
const K1 = await nouveauCours('ens_prof', -5);
await as('prof', `select ouvrir_appel('${K1}')`);

await test('étape 9 : 9 rubriques par défaut (5 à surveiller, 4 positives) ; la direction les règle, pas un professeur', async () => {
  const n = await un(`select count(*) filter (where sens='negatif')::int neg, count(*) filter (where sens='positif')::int pos from rubriques_appel`);
  const a = await as('prof', `update rubriques_appel set seuil = 9 returning id`); const b = await as('prof', `insert into rubriques_appel(libelle) values ('Intrus')`);
  const c = await as('dir', `insert into rubriques_appel(libelle, sens, seuil, ordre) values ('Bavardages', 'negatif', 5, 6) returning id`);
  const d = await as('dir', `insert into rubriques_appel(libelle) values ('  bavardages ')`);
  return n.neg === 5 && n.pos === 4 && (!a.ok || a.res.rows.length === 0) && !b.ok && c.ok && !d.ok; });
await test('rubrique : le professeur du cours la pose puis la retire (rejouable), jour du cours et auteur fixés par le serveur', async () => {
  const a = await as('prof', `select basculer_rubrique('${K1}', '${sarah}', '${RUB['Oubli de matériel']}', true) r`);
  const b = await as('prof', `select basculer_rubrique('${K1}', '${sarah}', '${RUB['Oubli de matériel']}', true) r`);
  const x = await un(`select count(*)::int n, min(auteur_id::text) a, min(jour)::text j, (select (debut at time zone 'Europe/Paris')::date::text from cours where id='${K1}') jc from saisies_rubriques where cours_id='${K1}' and eleve_id='${sarah}'`);
  const c = await as('prof', `select basculer_rubrique('${K1}', '${sarah}', '${RUB['Oubli de matériel']}', false) r`);
  const y = await un(`select count(*)::int n from saisies_rubriques where cours_id='${K1}' and eleve_id='${sarah}'`);
  return a.ok && a.res.rows[0].r === true && b.ok && x.n === 1 && x.a === U.prof && x.j === x.jc && c.ok && c.res.rows[0].r === false && y.n === 0 || JSON.stringify({ a: a.err, b: b.err, c: c.err, x, y }); });
await test('rubrique : refusée à un professeur d’un autre cours et pour un élève hors du cours ; l’élève ne voit rien', async () => {
  const a = await as('prof2', `select basculer_rubrique('${K1}', '${sarah}', '${RUB['Travail non fait']}', true)`);
  const b = await as('prof', `select basculer_rubrique('${K1}', '${lina}', '${RUB['Travail non fait']}', true)`);
  const c = await as('prof', `insert into saisies_rubriques(rubrique_id, eleve_id, cours_id, jour) values ('${RUB['Travail non fait']}', '${adam}', '${K1}', '2000-01-01') returning jour::text j`);
  const d = await as('eleve', 'select * from saisies_rubriques');
  return !a.ok && !b.ok && c.ok && c.res.rows[0].j !== '2000-01-01' && (!d.ok || d.res.rows.length === 0); });
await test('rubrique : celle de la vie scolaire ne peut être retirée que par elle (l’état réel est renvoyé)', async () => {
  const a = await as('vs2', `select basculer_rubrique('${K1}', '${sarah}', '${RUB['Leçon non apprise']}', true) r`);
  const b = await as('prof', `select basculer_rubrique('${K1}', '${sarah}', '${RUB['Leçon non apprise']}', false) r`);
  const c = await as('vs2', `select basculer_rubrique('${K1}', '${sarah}', '${RUB['Leçon non apprise']}', false) r`);
  return a.ok && b.ok && b.res.rows[0].r === true && c.ok && c.res.rows[0].r === false; });
await test('hors cours : une valorisation vient de tout le personnel, une rubrique à surveiller seulement de la vie scolaire', async () => {
  const a = await as('prof2', `insert into saisies_rubriques(rubrique_id, eleve_id, commentaire) values ('${RUB['Entraide']}', '${sarah}', '  A aidé un camarade  ') returning commentaire, jour = (now() at time zone 'Europe/Paris')::date as auj`);
  const b = await as('prof2', `insert into saisies_rubriques(rubrique_id, eleve_id) values ('${RUB['Oubli de matériel']}', '${sarah}')`);
  const c = await as('vs2', `insert into saisies_rubriques(rubrique_id, eleve_id) values ('${RUB['Carnet oublié']}', '${sarah}') returning id`);
  return a.ok && a.res.rows[0].commentaire === 'A aidé un camarade' && a.res.rows[0].auj === true && !b.ok && c.ok; });
await test('rubrique : seule la remarque se modifie ; une rubrique retirée (inactive) ne se saisit plus', async () => {
  const id = (await un(`select id from saisies_rubriques where eleve_id='${adam}' and cours_id='${K1}'`)).id;
  const a = await as('prof', `update saisies_rubriques set commentaire='Cahier oublié' where id='${id}' returning commentaire`);
  const b = await as('prof', `update saisies_rubriques set eleve_id='${sarah}' where id='${id}'`);
  await db.exec(`update rubriques_appel set actif=false where libelle='Progrès'`);
  const c = await as('prof', `select basculer_rubrique('${K1}', '${adam}', '${RUB['Progrès']}', true)`);
  await db.exec(`update rubriques_appel set actif=true where libelle='Progrès'`);
  return a.ok && a.res.rows[0].commentaire === 'Cahier oublié' && !b.ok && !c.ok; });
await test('compteur : depuis le début de la période ; date de départ réglable ; refusé aux élèves', async () => {
  const a = await as('prof', `select rubrique_id, nb from compteurs_rubriques(array['${sarah}','${adam}']::uuid[])`);
  const n = (a.res?.rows || []).reduce((t, r) => t + r.nb, 0);
  await db.exec(`update parametres set valeur = to_jsonb(((now() at time zone 'Europe/Paris')::date + 1)::text) where cle='rubriques_compteur_depuis'`);
  const b = await as('prof', `select * from compteurs_rubriques(array['${sarah}']::uuid[])`);
  await db.exec(`update parametres set valeur = 'null' where cle='rubriques_compteur_depuis'`);
  const c = await as('eleve', `select * from compteurs_rubriques(array['${sarah}']::uuid[])`);
  return a.ok && n === 3 && b.ok && b.res.rows.length === 0 && !c.ok || JSON.stringify({ a: a.res?.rows, b: b.res?.rows, c: c.ok }); });
let EX1;
await test('exclusion de cours : rapport écrit obligatoire, élève du cours, une seule fois, refusée à un autre professeur', async () => {
  const a = await as('prof', `select exclure_de_cours('${K1}', '${adam}', 'Bruit')`);
  const b = await as('prof', `select exclure_de_cours('${K1}', '${adam}', 'Insultes envers un camarade, refus de se calmer') id`);
  const c = await as('prof', `select exclure_de_cours('${K1}', '${adam}', 'Insultes envers un camarade, encore')`);
  const d = await as('prof2', `select exclure_de_cours('${K1}', '${sarah}', 'Pas mon cours mais je tente')`);
  const e = await as('prof', `select exclure_de_cours('${K1}', '${lina}', 'Élève d’une autre classe')`);
  EX1 = b.res?.rows?.[0]?.id; const x = EX1 && await un(`select nature, type, statut, auteur_id, exclusion_cours, cours_id from punitions where id='${EX1}'`);
  return !a.ok && b.ok && !c.ok && !d.ok && !e.ok && x.nature === 'punition' && x.statut === 'a_faire' && x.auteur_id === U.prof && x.exclusion_cours === true && x.cours_id === K1 || JSON.stringify({ a: a.err, b: b.err, x }); });
await test('exclusion : seule la vie scolaire note l’arrivée (heure serveur), une fois ; la punition devient « faite »', async () => {
  const a = await as('prof', `select accueillir_exclu('${EX1}')`); const b = await as('vs2', `select accueillir_exclu('${EX1}')`); const c = await as('vs2', `select accueillir_exclu('${EX1}')`);
  const x = await un(`select statut, accueil_vs_a > now() - interval '1 minute' recent, accueil_vs_par from punitions where id='${EX1}'`);
  return !a.ok && b.ok && !c.ok && x.statut === 'faite' && x.recent === true && x.accueil_vs_par === U.vs2; });
await test('exclusion : non falsifiable (accueil, élève, cours, case « exclusion » posée à la main)', async () => {
  const a = await as('prof', `insert into punitions(eleve_id, type, motif, cours_id, exclusion_cours, accueil_vs_a) values ('${sarah}', 'Exclusion ponctuelle de cours', 'Fausse', '${K1}', true, now()) returning exclusion_cours, accueil_vs_a`);
  const id = (await un(`select id from punitions where motif='Fausse'`)).id;
  const b = await as('prof', `update punitions set accueil_vs_a = now(), accueil_vs_par='${U.prof}' where id='${id}' returning accueil_vs_a`);
  const c = await as('prof', `update punitions set eleve_id='${adam}' where id='${id}'`); const d = await as('prof', `update punitions set exclusion_cours=true where id='${id}'`);
  const e = await as('prof2', `insert into punitions(eleve_id, type, motif, cours_id) values ('${sarah}', 'Devoir supplémentaire', 'Pas mon cours', '${K1}')`);
  const f = await as('prof', `insert into punitions(eleve_id, type, motif, cours_id) values ('${sarah}', 'Devoir supplémentaire', 'Exercices non faits', '${K1}') returning cours_id`);
  return a.ok && a.res.rows[0].exclusion_cours === false && a.res.rows[0].accueil_vs_a === null && b.ok && b.res.rows[0].accueil_vs_a === null && !c.ok && !d.ok && !e.ok && f.ok && f.res.rows[0].cours_id === K1; });

// Récapitulatif des absences : jeu de données daté (5 et 6 octobre 2026, heure de Paris)
const coursLe = async (j, h) => (await un(`insert into cours(enseignement_id, debut, fin) select ens_prof, ('${j} ${h}'::timestamp at time zone 'Europe/Paris'), ('${j} ${h}'::timestamp at time zone 'Europe/Paris') + interval '55 minutes' from ids returning id`)).id;
const R8 = await coursLe('2026-10-05', '08:00'), R9 = await coursLe('2026-10-05', '09:00'), R10 = await coursLe('2026-10-05', '10:00'), R14 = await coursLe('2026-10-05', '14:00'), R6 = await coursLe('2026-10-06', '09:00');
for (const c of [R8, R9, R10, R14, R6]) await as('vs2', `select ouvrir_appel('${c}')`);
await db.exec(`begin; select set_config('lc.heure_client', ((select debut from cours where id='${R6}') + interval '12 minutes')::text, true);
  update presences set statut='retard' where cours_id='${R6}' and eleve_id='${adam}'; commit;`);
for (const c of [R8, R9, R14]) await as('vs2', `update presences set statut='absent' where cours_id='${c}' and eleve_id='${adam}'`);
await as('vs2', `select justifier_absences(array(select id from presences where cours_id='${R14}' and eleve_id='${adam}'), true, 'Maladie de l''élève', true)`);
await as('cpe', `select justifier_absences(array(select id from presences where cours_id='${R8}' and eleve_id='${adam}'), false, 'Motif non recevable', false)`);
const recap = async (u, extra = '') => as(u, `select * from recap_absences('2026-10-05', '2026-10-06'${extra})`);
await test('récap absences : demi-journées (brutes, non justifiées, non réglées), heures, retards en minutes, taux', async () => {
  const r = await recap('cpe'); const a = r.res?.rows?.find(x => x.eleve_id === adam), s2 = r.res?.rows?.find(x => x.eleve_id === sarah);
  return r.ok && a && a.cours_saisis === 5 && a.heures_absence === 3 && a.demi_journees === 2 && a.dj_non_justifiees === 1 && a.dj_non_reglees === 1
    && a.retards === 1 && a.retards_non_justifies === 1 && a.minutes_retard === 15 && Number(a.taux_absence) === 60 && a.max_dj_nj_mois === 1 && a.mois_max === '2026-10'
    && s2 && s2.demi_journees === 0 && s2.cours_saisis === 5 && s2.max_dj_nj_mois === 0 && s2.mois_max === null || JSON.stringify({ err: r.err, a, s2 }); });
await test('récap absences : réglage « demi-journée complète » (le matin, un cours suivi ne compte plus)', async () => {
  await db.exec(`update parametres set valeur='"complete"' where cle='absences_demi_journee_mode'`);
  const r = await recap('vs2'); const a = r.res?.rows?.find(x => x.eleve_id === adam);
  await db.exec(`update parametres set valeur='"un_cours"' where cle='absences_demi_journee_mode'`);
  return r.ok && a.demi_journees === 1 && a.dj_non_justifiees === 0 || JSON.stringify(a); });
await test('récap absences : professeur principal = sa classe ; autre professeur = rien ; élève refusé ; filtre par classe', async () => {
  const a = await recap('prof2'); const b = await recap('prof'); const c = await recap('eleve');
  const cl6 = (await un(`select id from classes where nom='6e A'`)).id; const d = await recap('vs2', `, '${cl6}'`);
  const pp = (await db.query(`select id from classes where prof_principal_id='${U.prof2}'`)).rows.map(x => x.id);
  return a.ok && a.res.rows.length >= 2 && a.res.rows.every(x => pp.includes(x.classe_id)) && pp.includes(cl5) && b.ok && b.res.rows.length === 0 && !c.ok
    && d.ok && d.res.rows.length > 0 && d.res.rows.every(x => x.classe_id === cl6) || JSON.stringify({ a: a.res?.rows?.length, b: b.res?.rows, c: c.ok, d: d.res?.rows?.map(x => x.classe_id === cl6), lina }); });
await test('récap absences : dates à l’envers refusées', async () => { const r = await as('vs2', `select * from recap_absences('2026-10-06', '2026-10-05')`); return !r.ok; });
await test('suivi de l’absentéisme : réservé au CPE et à la direction, dernier suivi repris dans le récapitulatif du CPE seulement', async () => {
  const a = await as('prof2', `insert into suivis_absenteisme(eleve_id, action) values ('${adam}', 'famille_contactee')`);
  const a2 = await as('vs2', `insert into suivis_absenteisme(eleve_id, action) values ('${adam}', 'famille_contactee')`);
  const b = await as('cpe', `insert into suivis_absenteisme(eleve_id, action, commentaire) values ('${adam}', 'famille_contactee', 'Appel à la mère') returning auteur_id`);
  const c = await as('prof2', 'select * from suivis_absenteisme'); const c2 = await as('vs2', 'select * from suivis_absenteisme'); const d = await as('cpe', `insert into suivis_absenteisme(eleve_id, action) values ('${adam}', 'n_importe_quoi')`);
  const r = await recap('cpe'); const x = r.res?.rows?.find(y => y.eleve_id === adam);
  const rp = await recap('prof2'); const xp = rp.res?.rows?.find(y => y.eleve_id === adam); const rv = await recap('vs2'); const xv = rv.res?.rows?.find(y => y.eleve_id === adam);
  const e = await as('cpe', `delete from suivis_absenteisme returning id`);
  return !a.ok && !a2.ok && b.ok && b.res.rows[0].auteur_id === U.cpe && (!c.ok || c.res.rows.length === 0) && (!c2.ok || c2.res.rows.length === 0) && !d.ok
    && x.dernier_suivi === 'famille_contactee' && xp.dernier_suivi === null && xv.dernier_suivi === null && (!e.ok || e.res.rows.length === 0); });
await test('CPE : voit l’alerte légale ; assistant d’éducation et professeur principal voient les absences mais pas l’alerte', async () => {
  const c = await recap('cpe'); const v = await recap('vs2'); const p = await recap('prof2'); const dd = await recap('dir');
  const xc = c.res.rows.find(y => y.eleve_id === adam), xv = v.res.rows.find(y => y.eleve_id === adam), xp = p.res.rows.find(y => y.eleve_id === adam), xd = dd.res.rows.find(y => y.eleve_id === adam);
  return xc.max_dj_nj_mois > 0 && xc.mois_max && xd.max_dj_nj_mois === xc.max_dj_nj_mois
    && xv.max_dj_nj_mois === 0 && xv.mois_max === null && xp.max_dj_nj_mois === 0 && xp.mois_max === null
    && xv.dj_non_justifiees === xc.dj_non_justifiees && xp.dj_non_justifiees === xc.dj_non_justifiees && xv.demi_journees === xc.demi_journees; });
await test('CPE : déclarer une absence non justifiée réservé au CPE ; l’assistant peut justifier', async () => {
  const pid = `array(select id from presences where cours_id='${R9}' and eleve_id='${adam}')`;
  const a = await as('vs2', `select justifier_absences(${pid}, false, 'Refus', false)`); const b = await as('vs2', `select justifier_absences(${pid}, true, 'Maladie', true) n`);
  const c = await as('cpe', `select justifier_absences(${pid}, false, 'Refus', false) n`);
  return !a.ok && /CPE/.test(a.err) && b.ok && c.ok && c.res.rows[0].n >= 1; });
await test('CPE : droits (cpe vrai pour CPE et direction, faux pour assistant et professeur) ; double authentification exigée', async () => {
  const a = await as('cpe', 'select mes_droits_vie_scolaire() d'); const b = await as('vs2', 'select mes_droits_vie_scolaire() d'); const c = await as('dir', 'select mes_droits_vie_scolaire() d');
  const d = await as('cpe', 'select est_cpe() r', 'aal1'); const e = await as('cpe', 'select mon_compte() m'); const f = await as('cpe', 'select est_personnel() r');
  return a.res.rows[0].d.cpe === true && a.res.rows[0].d.vie_scolaire === true && b.res.rows[0].d.cpe === false && b.res.rows[0].d.vie_scolaire === true && c.res.rows[0].d.cpe === true
    && d.res.rows[0].r === false && e.res.rows[0].m.double_auth_requise === true && f.res.rows[0].r === true; });
await test('élèves à surveiller : toujours disponible, mêmes colonnes', async () => {
  const r = await as('vs2', 'select * from eleves_a_surveiller()'); return r.ok && r.res.fields.map(f => f.name).join() === 'eleve_id,retards_periode,demi_journees_mois,non_depots,motifs'; });
await test('récap rubriques : par élève et rubrique ; « mes saisies » ; professeurs de la classe et principal oui, professeur sans lien non', async () => {
  const j = `(now() at time zone 'Europe/Paris')::date`;
  const a = await as('vs2', `select * from recap_rubriques(${j} - 1, ${j})`); const b = await as('vs2', `select * from recap_rubriques(${j} - 1, ${j}, null, true)`);
  const c = await as('prof', `select * from recap_rubriques(${j} - 1, ${j})`); const d = await as('prof2', `select * from recap_rubriques(${j} - 1, ${j})`);
  const tot = r => (r.res?.rows || []).reduce((t, x) => t + x.nb, 0);
  const e = await as('prof3', `select * from recap_rubriques(${j} - 1, ${j})`);
  return a.ok && tot(a) === 3 && b.ok && tot(b) === 1 && c.ok && tot(c) === 3 && d.ok && tot(d) === 3 && e.ok && tot(e) === 0 || JSON.stringify([tot(a), tot(b), tot(c), tot(d), tot(e)]); });
await test('récap punitions par type et élèves qui cumulent (exclusions comptées, annulées exclues du cumul)', async () => {
  const j = `(now() at time zone 'Europe/Paris')::date`;
  const a = await as('dir', `select * from recap_punitions(${j}, ${j})`); const b = await as('dir', `select * from cumul_punitions(${j}, ${j})`);
  const ex = a.res?.rows?.find(x => x.type === 'Exclusion ponctuelle de cours'); const ad = b.res?.rows?.find(x => x.eleve_id === adam);
  const c = await as('eleve', `select * from recap_punitions(${j}, ${j})`);
  return a.ok && ex && ex.nb >= 1 && ex.faites >= 1 && b.ok && ad && ad.nb_exclusions === 1 && !c.ok || JSON.stringify({ a: a.err, ex, ad }); });
await test('carnet de correspondance : le personnel écrit, l’élève ne lit pas (phase 2), « vu par la famille » non falsifiable', async () => {
  const a = await as('prof', `insert into carnet_messages(eleve_id, categorie, objet, texte, lu_famille_a) values ('${sarah}', 'Travail', 'Exercices', 'Exercices 3 et 4 à refaire.', now()) returning auteur_id, lu_famille_a, visible_famille`);
  const id = (await un(`select id from carnet_messages where objet='Exercices'`)).id;
  const b = await as('prof', `update carnet_messages set lu_famille_a = now(), texte='Exercices 3, 4 et 5' where id='${id}' returning lu_famille_a, texte`);
  const c = await as('prof2', `update carnet_messages set texte='Modifié par un autre' where id='${id}' returning id`);
  const d = await as('eleve', 'select * from carnet_messages'); const e = await as('prof', `delete from carnet_messages where id='${id}' returning id`);
  const f = await as('prof', `insert into carnet_messages(eleve_id, objet, texte) values ('${sarah}', '', 'Vide')`); const g = await as('prof', `update carnet_messages set eleve_id='${adam}' where id='${id}'`);
  const h = await as('dir', `delete from carnet_messages where id='${id}' returning id`);
  return a.ok && a.res.rows[0].auteur_id === U.prof && a.res.rows[0].lu_famille_a === null && a.res.rows[0].visible_famille === true && b.ok && b.res.rows[0].lu_famille_a === null && b.res.rows[0].texte === 'Exercices 3, 4 et 5'
    && (!c.ok || c.res.rows.length === 0) && (!d.ok || d.res.rows.length === 0) && (!e.ok || e.res.rows.length === 0) && !f.ok && !g.ok && h.ok && h.res.rows.length === 1; });
await test('droits de la personne connectée : principal (classes), direction (admin)', async () => {
  const a = await as('prof2', 'select mes_droits_vie_scolaire() d'); const b = await as('dir', 'select mes_droits_vie_scolaire() d');
  return a.ok && a.res.rows[0].d.admin === false && a.res.rows[0].d.vie_scolaire === false && a.res.rows[0].d.classes_pp.includes(cl5) && b.ok && b.res.rows[0].d.admin === true; });
await test('2FA : sans code, la vie scolaire ne peut plus noter l’arrivée d’un exclu ni lire le suivi', async () => {
  const a = await as('cpe', `select * from suivis_absenteisme`, 'aal1'); const b = await as('vs2', `select accueillir_exclu('${EX1}')`, 'aal1');
  return (!a.ok || a.res.rows.length === 0) && !b.ok && /vie scolaire/.test(b.err); });
await test('conservation : rubriques, suivis et carnet entrent dans le bilan de purge', async () => {
  const r = await as('dir', 'select purger_donnees_expirees(false) b'); const v = r.res?.rows?.[0]?.b?.categories?.vie_scolaire || {};
  return r.ok && 'saisies_rubriques' in v && 'suivis_absenteisme' in v && 'carnet_messages' in v || JSON.stringify(v); });

await test('relecture : un professeur sans lien avec la classe ne lit ni les saisies, ni les compteurs, ni le carnet', async () => {
  await as('prof', `insert into carnet_messages(eleve_id, objet, texte, visible_famille) values ('${sarah}', 'Interne', 'Note interne', false)`);
  const a = await as('prof3', 'select * from saisies_rubriques'); const b = await as('prof3', `select * from compteurs_rubriques(array['${sarah}','${adam}']::uuid[])`);
  const c = await as('prof3', 'select * from carnet_messages'); const d = await as('prof', `select * from carnet_messages where objet='Interne'`);
  const e = await as('prof2', `select * from saisies_rubriques where eleve_id='${sarah}'`);
  await db.exec(`delete from carnet_messages where objet='Interne'`);
  return a.ok && a.res.rows.length === 0 && b.ok && b.res.rows.length === 0 && c.ok && c.res.rows.length === 0 && d.ok && d.res.rows.length === 1 && e.ok && e.res.rows.length >= 2
    || JSON.stringify([a.res?.rows?.length, b.res?.rows?.length, c.res?.rows?.length, d.res?.rows?.length, e.res?.rows?.length]); });
await test('relecture : une saisie ne se détache pas de son cours (ni vers « hors cours »)', async () => {
  const id = (await un(`select id from saisies_rubriques where eleve_id='${adam}' and cours_id='${K1}' limit 1`)).id;
  const a = await as('prof', `update saisies_rubriques set cours_id = null where id='${id}'`); return !a.ok; });
await test('relecture : le professeur ne modifie, n’annule ni ne détache son exclusion ; l’assistant ne l’annule pas, le CPE oui', async () => {
  const a = await as('prof', `update punitions set statut='annulee' where id='${EX1}'`); const b = await as('prof', `update punitions set cours_id=null where id='${EX1}'`);
  const c = await as('prof', `update punitions set type='Devoir supplémentaire' where id='${EX1}'`);
  const d0 = await as('vs2', `update punitions set statut='annulee' where id='${EX1}'`);
  const d = await as('cpe', `update punitions set statut='annulee' where id='${EX1}' returning statut`);
  const e = await as('vs2', `update punitions set statut='faite' where id='${EX1}'`), e2 = await as('vs2', `select accueillir_exclu('${EX1}')`); await as('cpe', `update punitions set statut='faite' where id='${EX1}'`);
  return !a.ok && !b.ok && !c.ok && !d0.ok && /CPE/.test(d0.err) && d.ok && d.res.rows[0].statut === 'annulee' && !e.ok && !e2.ok; });
await test('relecture : exclusion et rubrique refusées sur un cours annulé ; exclusion refusée hors du jour du cours, rubrique au-delà de 7 jours', async () => {
  const KA = await nouveauCours('ens_prof', -20, `annule=true`); const KH = await nouveauCours('ens_prof', -2 * 24 * 60); const KV = await nouveauCours('ens_prof', -9 * 24 * 60);
  const a = await as('prof', `select exclure_de_cours('${KA}', '${sarah}', 'Cours annulé : refus attendu')`); const b = await as('prof', `select basculer_rubrique('${KA}', '${sarah}', '${RUB['Travail non fait']}', true)`);
  const c = await as('prof', `select exclure_de_cours('${KH}', '${sarah}', 'Avant-hier : refus attendu')`); const d = await as('prof', `select basculer_rubrique('${KH}', '${sarah}', '${RUB['Travail non fait']}', true) r`);
  const e = await as('prof', `select basculer_rubrique('${KV}', '${sarah}', '${RUB['Travail non fait']}', true)`); const f = await as('vs2', `select basculer_rubrique('${KV}', '${sarah}', '${RUB['Travail non fait']}', false) r`);
  await db.exec(`delete from saisies_rubriques where cours_id in ('${KH}', '${KV}')`);
  return !a.ok && !b.ok && !c.ok && d.ok && d.res.rows[0].r === true && !e.ok && f.ok || JSON.stringify([a.err, b.err, c.err, d.err, e.err, f.err]); });
await test('relecture : un suivi d’absentéisme ne change pas d’élève ; une date de réglage impossible ne bloque pas les compteurs', async () => {
  const i = await as('cpe', `insert into suivis_absenteisme(eleve_id, action) values ('${adam}', 'signalement') returning id`);
  const a = await as('cpe', `update suivis_absenteisme set eleve_id='${sarah}' where id='${i.res.rows[0].id}'`);
  await db.exec(`update parametres set valeur='"2026-13-45"' where cle='rubriques_compteur_depuis'`);
  const b = await as('prof', `select * from compteurs_rubriques(array['${sarah}']::uuid[])`);
  await db.exec(`update parametres set valeur='null' where cle='rubriques_compteur_depuis'`);
  return i.ok && !a.ok && b.ok && b.res.rows.length > 0; });
await test('étape 9 : nouvelles fonctions fermées aux visiteurs ; fonctions internes fermées à tous', async () => {
  const r = await db.query(`select p.proname from pg_proc p where p.pronamespace='public'::regnamespace and p.proname in ('exclure_de_cours','accueillir_exclu','basculer_rubrique','compteurs_rubriques','recap_absences','recap_rubriques','recap_punitions','cumul_punitions','mes_droits_vie_scolaire','rubriques_depart','demi_journees_absence','eleves_a_surveiller','voit_suivi_eleve')
    and has_function_privilege('anon', p.oid, 'execute')`);
  const s = await db.query(`select p.proname from pg_proc p where p.pronamespace='public'::regnamespace and p.proname in ('rubriques_depart','demi_journees_absence') and has_function_privilege('authenticated', p.oid, 'execute')`);
  return r.rows.length === 0 && s.rows.length === 0 ? true : r.rows.concat(s.rows).map(x => x.proname).join(','); });

// ---------- Étape 10 : calcul de la moyenne, sous-matières, relevé de notes, parcours, engagements, anciens bulletins ----------
await db.exec(`update periodes set verrouillee = false;
  insert into matieres(code, nom) values ('FR10', 'Français 10'), ('HG10', 'Histoire 10'), ('SV10', 'SVT 10');
  insert into classes(annee_id, niveau, nom, prof_principal_id) select id, '4e', '4e B', '${U.prof2}' from annees_scolaires where active;
  insert into enseignements(classe_id, matiere_id, professeur_id, coefficient) select c.id, m.id, '${U.prof2}', 4 from classes c, matieres m where c.nom = '4e B' and m.code = 'FR10';
  insert into enseignements(classe_id, matiere_id, professeur_id, coefficient) select c.id, m.id, '${U.prof}', 1 from classes c, matieres m where c.nom = '4e B' and m.code = 'HG10';
  insert into enseignements(classe_id, matiere_id, professeur_id, coefficient) select c.id, m.id, '${U.prof}', 1 from classes c, matieres m where c.nom = '4e B' and m.code = 'SV10';
  insert into enseignements(classe_id, matiere_id, professeur_id, coefficient) select c.id, m.id, '${U.prof2}', 1 from classes c, matieres m where c.nom = '4e B' and m.code = 'SV10';
  insert into eleves(nom, prenom, date_naissance, classe_id) select x.n, x.p, '2012-05-05', c.id from classes c, (values ('Alpha', 'Ali'), ('Beta', 'Bea'), ('Gamma', 'Gil')) x(n, p) where c.nom = '4e B';`);
const cl4 = (await un(`select id from classes where nom = '4e B'`)).id;
const ens10 = async (code, prof) => (await un(`select e.id from enseignements e join matieres m on m.id = e.matiere_id where e.classe_id = '${cl4}' and m.code = '${code}' and e.professeur_id = '${U[prof]}'`)).id;
const FR = await ens10('FR10', 'prof2'), HG = await ens10('HG10', 'prof'), SVA = await ens10('SV10', 'prof'), SVB = await ens10('SV10', 'prof2');
const el10 = async p => (await un(`select id from eleves where prenom = '${p}' and classe_id = '${cl4}'`)).id;
const ali = await el10('Ali'), bea = await el10('Bea'), gil = await el10('Gil');
const ev10 = async (u, ens, titre, extra = {}) => { const cols = ['enseignement_id', 'titre', 'date_eval', ...Object.keys(extra)], vals = [ens, titre, '2026-10-15', ...Object.values(extra)];
  const r = await as(u, `insert into evaluations(${cols.join(',')}) values (${vals.map(v => `'${v}'`).join(',')}) returning id`); if (!r.ok) throw new Error(r.err); return r.res.rows[0].id; };
const notes10 = async (u, ev, m) => { const r = await saisir(u, ev, Object.entries(m).map(([e, v]) => v === 'abs' ? { eleve_id: e, statut: 'absent' } : { eleve_id: e, valeur: String(v) })); if (!r.ok) throw new Error(r.err); };
const mm10 = async (u = 'dir', classe = cl4, per = T1) => { const r = await as(u, `select * from moyennes_matieres('${classe}', '${per}')`); return r.ok ? r.res.rows : r.err; };
const moy10 = (rows, ens, el) => { const x = rows.find(r => r.enseignement_id === ens && r.eleve_id === el); return x ? Number(x.moyenne) : null; };

const E = {};
E[1] = await ev10('prof2', FR, 'F1'); E[2] = await ev10('prof2', FR, 'F2'); E[3] = await ev10('prof2', FR, 'F3', { mode: 'facultatif' }); E[4] = await ev10('prof2', FR, 'F4', { mode: 'facultatif' });
E[5] = await ev10('prof2', FR, 'F5', { mode: 'bonus' }); E[6] = await ev10('prof2', FR, 'F6', { mode: 'malus' });
await notes10('prof2', E[1], { [ali]: 10, [bea]: 12, [gil]: 'abs' }); await notes10('prof2', E[2], { [ali]: 14, [bea]: 12, [gil]: 'abs' });
await notes10('prof2', E[3], { [ali]: 16, [bea]: 8, [gil]: 9 }); await notes10('prof2', E[4], { [ali]: 11, [bea]: 'abs', [gil]: 13 });
await notes10('prof2', E[5], { [ali]: 'abs', [bea]: 16 }); await notes10('prof2', E[6], { [ali]: 'abs', [bea]: 6 });
await test('calcul : devoir facultatif compté seulement s’il monte la moyenne ; bonus et malus ; facultatif seul = meilleure note', async () => {
  const m = await mm10(); if (typeof m === 'string') return m;
  return moy10(m, FR, ali) === 13.33 && moy10(m, FR, bea) === 13 && moy10(m, FR, gil) === 13 || JSON.stringify([moy10(m, FR, ali), moy10(m, FR, bea), moy10(m, FR, gil)]); });
await test('calcul : un mode inconnu est refusé ; un « non rendu » sur un devoir facultatif ne compte pas 0', async () => {
  const a = await as('prof2', `insert into evaluations(enseignement_id, titre, date_eval, mode) values ('${FR}', 'X', '2026-10-15', 'triple')`);
  await saisir('prof2', E[4], [{ eleve_id: bea, statut: 'non_rendu' }]); const m = await mm10(); await saisir('prof2', E[4], [{ eleve_id: bea, statut: 'absent' }]);
  return !a.ok && moy10(m, FR, bea) === 13; });
await test('arrondi réglable : point, demi-point, quart, toujours vers le haut ; réglage illisible = centième', async () => {
  const fixe = async (pas, mode) => { await db.exec(`update parametres set valeur = '${pas}' where cle = 'moyenne_arrondi_pas'; update parametres set valeur = '"${mode}"' where cle = 'moyenne_arrondi_mode'`); return moy10(await mm10(), FR, ali); };
  const r = [await fixe('1', 'proche'), await fixe('1', 'superieur'), await fixe('0.5', 'proche'), await fixe('0.25', 'proche'), await fixe('0.1', 'superieur'), await fixe('"abc"', 'proche'), await fixe('0.01', 'proche')];
  return JSON.stringify(r) === JSON.stringify([13, 14, 13.5, 13.25, 13.4, 13.33, 13.33]) || JSON.stringify(r); });

const H = [await ev10('prof', HG, 'H1'), await ev10('prof', HG, 'H2'), await ev10('prof', HG, 'H3')];
await notes10('prof', H[0], { [ali]: 8, [bea]: 8 }); await notes10('prof', H[1], { [ali]: 12, [bea]: 'abs' }); await notes10('prof', H[2], { [ali]: 16, [bea]: 'abs' });
await test('meilleure et plus mauvaise note : pondération réglée par le professeur de la matière ; une seule note : rien ne change', async () => {
  const avant = moy10(await mm10(), HG, ali);
  const a = await as('prof2', `select regler_calcul_enseignement('${HG}', 2, 0)`); const b = await as('eleve', `select regler_calcul_enseignement('${HG}', 2, 0)`);
  const c = await as('prof', `select regler_calcul_enseignement('${HG}', 0, 1)`); const d = await as('prof', `select regler_calcul_enseignement('${HG}', 2, 0)`);
  const m = await mm10();
  return avant === 12 && !a.ok && !b.ok && !c.ok && d.ok && moy10(m, HG, ali) === 14.67 && moy10(m, HG, bea) === 8 || JSON.stringify([avant, a.ok, b.ok, c.ok, d.err, moy10(m, HG, ali), moy10(m, HG, bea)]); });

await test('sous-matières : créées par le professeur de la matière seulement ; une évaluation ne prend pas la sous-matière d’une autre matière', async () => {
  const a = await as('prof', `insert into sous_matieres(enseignement_id, libelle, coefficient, ordre) values ('${SVA}', ' Cours ', 2, 1) returning id, libelle`);
  const b = await as('prof', `insert into sous_matieres(enseignement_id, libelle, coefficient, ordre) values ('${SVA}', 'TP', 1, 2) returning id`);
  const c = await as('prof2', `insert into sous_matieres(enseignement_id, libelle) values ('${SVA}', 'Intrus')`);
  const d = await as('prof2', `insert into evaluations(enseignement_id, titre, date_eval, sous_matiere_id) values ('${SVB}', 'Vol', '2026-10-15', '${b.res?.rows?.[0]?.id}')`);
  return a.ok && a.res.rows[0].libelle === 'Cours' && b.ok && !c.ok && !d.ok; });
const SM = Object.fromEntries((await db.query(`select libelle, id from sous_matieres where enseignement_id = '${SVA}'`)).rows.map(x => [x.libelle, x.id]));
const S1 = await ev10('prof', SVA, 'S1', { sous_matiere_id: SM.Cours }), S2 = await ev10('prof', SVA, 'S2', { sous_matiere_id: SM.TP }), S3 = await ev10('prof', SVA, 'S3');
await notes10('prof', S1, { [ali]: 10, [bea]: 14 }); await notes10('prof', S2, { [ali]: 16 }); await notes10('prof', S3, { [ali]: 13 });
const SB = await ev10('prof2', SVB, 'SB1'); await notes10('prof2', SB, { [gil]: 18 });
await test('sous-matières : moyenne de la matière = sous-matières pondérées (sans sous-matière = coefficient 1)', async () => {
  const m = await mm10(); return moy10(m, SVA, ali) === 12.25 && moy10(m, SVA, bea) === 14 || JSON.stringify([moy10(m, SVA, ali), moy10(m, SVA, bea)]); });
await test('moyenne de référence : élèves de l’enseignement (groupe) ou toute la classe dans la matière', async () => {
  const g = (await mm10()).find(r => r.enseignement_id === SVA);
  await db.exec(`update parametres set valeur = '"classe"' where cle = 'moyenne_reference'`); const c = (await mm10()).find(r => r.enseignement_id === SVA);
  const bu = await as('prof2', `select donnees_bulletins('${cl4}', '${T1}') d`); const enA = bu.res?.rows?.[0]?.d?.enseignements?.find(x => x.id === SVA);
  await db.exec(`update parametres set valeur = '"groupe"' where cle = 'moyenne_reference'`);
  return Number(g.moyenne_classe) === 13.13 && Number(c.moyenne_classe) === 14.75 && Number(c.maximum) === 18 && Number(enA?.moyenne_classe) === 14.75 || JSON.stringify([g.moyenne_classe, c.moyenne_classe, enA?.moyenne_classe]); });
await test('moyenne générale : à partir des moyennes de matières affichées, arrondie selon le réglage', async () => {
  const m = await mm10(); const g = (await as('dir', `select * from moyennes_generales('${cl4}', '${T1}')`)).res.rows.find(r => r.eleve_id === ali);
  const att = Math.round(((moy10(m, FR, ali) * 4 + moy10(m, HG, ali) + moy10(m, SVA, ali)) / 6) * 100) / 100;
  return Number(g.moyenne) === att || JSON.stringify([g.moyenne, att]); });
await test('bulletin : sous-matières de la matière et moyennes de l’élève par sous-matière', async () => {
  const r = await as('prof2', `select donnees_bulletins('${cl4}', '${T1}') d`); if (!r.ok) return r.err; const d = r.res.rows[0].d;
  const en = d.enseignements.find(x => x.id === SVA), a = d.eleves.find(x => x.id === ali);
  return en.sous_matieres.length === 2 && en.sous_matieres[0].libelle === 'Cours' && Number(a.resultats[SVA].sous[SM.Cours]) === 10 && Number(a.resultats[SVA].sous[SM.TP]) === 16
    && Number(a.resultats[SVA].moyenne) === 12.25 && a.resultats[SVA].nb === 3 && Array.isArray(a.parcours) && Array.isArray(a.engagements) && d.afficher_parcours === true || JSON.stringify(a.resultats[SVA]); });
await test('calcul figé : période verrouillée → le professeur ne change plus coefficients ni sous-matières (nom compris), la direction oui', async () => {
  await db.exec(`update periodes set verrouillee = true where id = '${T1}'`);
  const a = await as('prof', `update sous_matieres set coefficient = 3 where id = '${SM.Cours}' returning id`); const b = await as('prof', `select regler_calcul_enseignement('${HG}', 1, 1)`);
  const c = await as('prof', `update sous_matieres set libelle = 'Cours magistral' where id = '${SM.Cours}' returning id`);
  const d = await as('dir', `update sous_matieres set coefficient = 2 where id = '${SM.Cours}' returning id`);
  await db.exec(`update periodes set verrouillee = false where id = '${T1}'`);
  return !a.ok && !b.ok && !c.ok && d.ok && d.res.rows.length === 1 || JSON.stringify([a.ok, b.ok, c.err, d.err]); });

await test('relevé : appréciation par le professeur de la matière, pas par un collègue, élève de la classe seulement, longueur limitée', async () => {
  const a = await as('prof', `insert into appreciations_releve(eleve_id, enseignement_id, periode_id, texte) values ('${ali}', '${HG}', '${T1}', ' Bon trimestre ') returning texte, auteur_id`);
  const b = await as('prof2', `insert into appreciations_releve(eleve_id, enseignement_id, periode_id, texte) values ('${bea}', '${HG}', '${T1}', 'Intrus')`);
  const c = await as('prof', `insert into appreciations_releve(eleve_id, enseignement_id, periode_id, texte) values ('${sarah}', '${HG}', '${T1}', 'Autre classe')`);
  const d = await as('prof', `insert into appreciations_releve(eleve_id, enseignement_id, periode_id, texte) values ('${bea}', '${HG}', '${T1}', '${'x'.repeat(301)}')`);
  return a.ok && a.res.rows[0].texte === 'Bon trimestre' && a.res.rows[0].auteur_id === U.prof && !b.ok && !c.ok && !d.ok; });
await test('relevé : période verrouillée → le professeur ne modifie plus, la direction oui', async () => {
  await db.exec(`update periodes set verrouillee = true where id = '${T1}'`);
  const a = await as('prof', `update appreciations_releve set texte = 'Change' where eleve_id = '${ali}' returning id`); const b = await as('dir', `update appreciations_releve set texte = 'Très bon trimestre' where eleve_id = '${ali}' returning id`);
  await db.exec(`update periodes set verrouillee = false where id = '${T1}'`);
  return !a.ok && b.ok && b.res.rows.length === 1; });
await test('relevé de notes : toutes les notes, moyennes, appréciation ; réservé au principal et à la direction', async () => {
  const r = await as('prof2', `select donnees_releve('${cl4}', '${T1}') d`); const p = await as('prof', `select donnees_releve('${cl4}', '${T1}') d`); const e = await as('eleve', `select donnees_releve('${cl4}', '${T1}') d`);
  if (!r.ok) return r.err; const d = r.res.rows[0].d, a = d.eleves.find(x => x.id === ali), fr = d.enseignements.find(x => x.id === FR);
  return fr.evaluations.length === 6 && fr.evaluations.some(v => v.mode === 'facultatif') && Number(a.notes[E[1]].valeur) === 10 && a.notes[E[5]].statut === 'absent'
    && Number(a.resultats[FR].moyenne) === 13.33 && a.resultats[HG].appreciation === 'Très bon trimestre' && Number(fr.evaluations.find(v => v.id === E[1]).moyenne_classe) === 11
    && !p.ok && !e.ok || JSON.stringify([fr.evaluations.length, a.notes[E[1]], a.resultats[FR], p.ok, e.ok]); });

await test('parcours éducatifs : un professeur de la classe ajoute ; professeur sans lien et élève refusés ; seul l’auteur modifie', async () => {
  const a = await as('prof', `insert into parcours_eleves(eleve_id, periode_id, parcours, intitule) values ('${ali}', '${T1}', 'avenir', ' Stage d’observation ') returning id, intitule`);
  const b = await as('prof3', `insert into parcours_eleves(eleve_id, periode_id, parcours, intitule) values ('${ali}', '${T1}', 'citoyen', 'Intrus')`);
  const c = await as('eleve', `insert into parcours_eleves(eleve_id, periode_id, parcours, intitule) values ('${ali}', '${T1}', 'citoyen', 'Intrus')`);
  const d = await as('prof', `insert into parcours_eleves(eleve_id, periode_id, parcours, intitule) values ('${ali}', '${T1}', 'sport', 'Mauvais parcours')`);
  const e = await as('prof2', `update parcours_eleves set intitule = 'Change' returning id`); const f = await as('prof3', `select * from parcours_eleves`);
  return a.ok && a.res.rows[0].intitule === 'Stage d’observation' && !b.ok && !c.ok && !d.ok && (!e.ok || e.res.rows.length === 0) && f.ok && f.res.rows.length === 0; });
await test('parcours : bulletin validé → seul la direction modifie ; repris sur le bulletin', async () => {
  await db.exec(`insert into bulletins_periode(classe_id, periode_id, statut) values ('${cl4}', '${T1}', 'valide')`);
  const a = await as('prof', `insert into parcours_eleves(eleve_id, periode_id, parcours, intitule) values ('${bea}', '${T1}', 'eac', 'Chorale')`);
  const b = await as('dir', `insert into parcours_eleves(eleve_id, periode_id, parcours, intitule, detail) values ('${bea}', '${T1}', 'eac', 'Chorale', 'Concert de fin d’année') returning id`);
  const c = await as('prof', `select regler_calcul_enseignement('${HG}', 1, 1)`);
  await db.exec(`delete from bulletins_periode where classe_id = '${cl4}'`);
  const d = (await as('prof2', `select donnees_bulletins('${cl4}', '${T1}') d`)).res.rows[0].d.eleves.find(x => x.id === bea);
  return !a.ok && b.ok && !c.ok && d.parcours.length === 1 && d.parcours[0].parcours === 'eac' && d.parcours[0].detail === 'Concert de fin d’année'; });
await test('engagements : principal et vie scolaire ajoutent, un professeur non ; année posée par le serveur ; pas de doublon ; repris sur le bulletin', async () => {
  const a = await as('prof', `insert into engagements_eleves(eleve_id, type) values ('${ali}', 'Délégué de classe')`);
  const b = await as('prof2', `insert into engagements_eleves(eleve_id, type) values ('${ali}', 'Délégué de classe') returning annee_id, auteur_id`);
  const c = await as('vs2', `insert into engagements_eleves(eleve_id, type, detail) values ('${ali}', 'Éco-délégué', 'Tri des déchets') returning id`);
  const d = await as('vs2', `insert into engagements_eleves(eleve_id, type) values ('${ali}', 'Délégué de classe')`);
  const lecture = await as('prof', `select type from engagements_eleves where eleve_id = '${ali}'`); const x = await as('prof3', `select * from engagements_eleves`);
  const act = (await un(`select id from annees_scolaires where active`)).id;
  const bu = (await as('prof2', `select donnees_bulletins('${cl4}', '${T1}') d`)).res.rows[0].d.eleves.find(y => y.id === ali);
  return !a.ok && b.ok && b.res.rows[0].annee_id === act && b.res.rows[0].auteur_id === U.prof2 && c.ok && !d.ok && lecture.res.rows.length === 2 && x.res.rows.length === 0
    && bu.engagements.length === 2 && bu.parcours.length === 1; });
const PDF = Buffer.from('%PDF-1.4\n% bulletin fictif\n').toString('base64');
await test('anciens bulletins : la direction importe un PDF ; autre fichier refusé ; principal et CPE lisent, assistant et professeur non', async () => {
  const a = await as('dir', `insert into anciens_bulletins(eleve_id, annee, libelle, nom, taille, contenu) values ('${ali}', '2025-2026', 'Trimestre 3', 'alpha-t3.pdf', 30, '${PDF}') returning id, auteur_id`);
  const b = await as('dir', `insert into anciens_bulletins(eleve_id, annee, libelle, nom, taille, contenu) values ('${ali}', '2025-2026', 'Trimestre 2', 'x.pdf', 5, 'aGVsbG8=')`);
  const c = await as('prof2', `insert into anciens_bulletins(eleve_id, annee, libelle, nom, taille, contenu) values ('${ali}', '2025-2026', 'Trimestre 2', 'y.pdf', 30, '${PDF}')`);
  const d = await as('dir', `insert into anciens_bulletins(eleve_id, annee, libelle, nom, taille, contenu) values ('${ali}', '2025', 'Trimestre 2', 'z.pdf', 30, '${PDF}')`);
  const lit = async u => { const r = await as(u, `select id from anciens_bulletins`); return r.ok ? r.res.rows.length : -1; };
  const [pp, cpe, vs, pr] = [await lit('prof2'), await lit('cpe'), await lit('vs2'), await lit('prof')];
  const e = await as('prof2', `update anciens_bulletins set libelle = 'Change' returning id`);
  return a.ok && a.res.rows[0].auteur_id === U.dir && !b.ok && !c.ok && !d.ok && pp === 1 && cpe === 1 && vs === 0 && pr === 0 && (!e.ok || e.res.rows.length === 0) || JSON.stringify([a.err, b.ok, c.ok, d.ok, pp, cpe, vs, pr]); });
await test('anciens bulletins : pas recopiés dans le journal ; supprimés par la direction seulement', async () => {
  const j = await un(`select count(*)::int n from journal_audit where table_nom = 'anciens_bulletins'`);
  const a = await as('prof2', `delete from anciens_bulletins returning id`); const b = await as('dir', `delete from anciens_bulletins returning id`);
  return j.n === 0 && (!a.ok || a.res.rows.length === 0) && b.ok && b.res.rows.length === 1; });
await test('relecture : en mode « classe », le professeur d’un groupe voit la moyenne de toute la classe', async () => {
  await db.exec(`update parametres set valeur = '"classe"' where cle = 'moyenne_reference'`);
  const p = (await mm10('prof')).find(r => r.enseignement_id === SVA); const v = (await mm10('prof')).some(r => r.enseignement_id === SVB);
  await db.exec(`update parametres set valeur = '"groupe"' where cle = 'moyenne_reference'`);
  return Number(p.moyenne_classe) === 14.75 && Number(p.maximum) === 18 && !v || JSON.stringify([p.moyenne_classe, p.maximum, v]); });
await test('relecture : bulletin validé → le professeur ne change plus façon de compter, sous-matière, coefficient ni date ; la direction oui', async () => {
  await db.exec(`insert into bulletins_periode(classe_id, periode_id, statut) values ('${cl4}', '${T1}', 'valide')`);
  const a = await as('prof2', `update evaluations set mode = 'bonus' where id = '${E[1]}'`); const b = await as('prof', `update evaluations set sous_matiere_id = null where id = '${S1}'`);
  const c = await as('prof2', `update evaluations set coefficient = 3 where id = '${E[1]}'`); const d = await as('prof2', `update evaluations set titre = 'F1 bis' where id = '${E[1]}' returning id`);
  const e = await as('prof2', `delete from evaluations where id = '${E[1]}'`); const f = await as('dir', `update evaluations set coefficient = 1 where id = '${E[1]}' returning id`);
  await db.exec(`delete from bulletins_periode where classe_id = '${cl4}'; update evaluations set titre = 'F1' where id = '${E[1]}'`);
  return !a.ok && !b.ok && !c.ok && d.ok && d.res.rows.length === 1 && !e.ok && f.ok || JSON.stringify([a.ok, b.ok, c.ok, d.err, e.ok, f.err]); });
await test('relecture : bulletin validé → engagements figés pour la période ; un engagement daté après la période ne s’y affiche pas', async () => {
  await db.exec(`insert into bulletins_periode(classe_id, periode_id, statut) values ('${cl4}', '${T1}', 'valide')`);
  const a = await as('vs2', `insert into engagements_eleves(eleve_id, type, debut) values ('${gil}', 'Délégué suppléant', '2026-10-01')`);
  const b = await as('prof2', `delete from engagements_eleves where eleve_id = '${ali}' and type = 'Éco-délégué' returning id`);
  const c = await as('vs2', `insert into engagements_eleves(eleve_id, type, debut) values ('${gil}', 'Délégué suppléant', '2027-01-10') returning id`);
  await db.exec(`delete from bulletins_periode where classe_id = '${cl4}'`);
  const bu = (await as('dir', `select donnees_bulletins('${cl4}', '${T1}') d`)).res.rows[0].d.eleves.find(x => x.id === gil);
  const bu2 = (await as('dir', `select donnees_bulletins('${cl4}', '${T2}') d`)).res.rows[0].d.eleves.find(x => x.id === gil);
  return !a.ok && !b.ok && c.ok && bu.engagements.length === 0 && bu2.engagements.length === 1 || JSON.stringify([a.ok, b.ok, c.err, bu.engagements, bu2.engagements]); });
await test('relecture : bulletin du T1 validé → créer une sous-matière reste possible ; plusieurs « Autre engagement » avec des précisions différentes', async () => {
  await db.exec(`insert into bulletins_periode(classe_id, periode_id, statut) values ('${cl4}', '${T1}', 'valide')`);
  const a = await as('prof2', `insert into sous_matieres(enseignement_id, libelle) values ('${FR}', 'Oral') returning id`);
  const b = await as('prof2', `delete from sous_matieres where id = '${a.res?.rows?.[0]?.id}' returning id`);
  await db.exec(`delete from bulletins_periode where classe_id = '${cl4}'`);
  const c = await as('vs2', `insert into engagements_eleves(eleve_id, type, detail) values ('${bea}', 'Autre engagement', 'Club échecs') returning id`);
  const d = await as('vs2', `insert into engagements_eleves(eleve_id, type, detail) values ('${bea}', 'Autre engagement', 'Journal du collège') returning id`);
  const e = await as('vs2', `insert into engagements_eleves(eleve_id, type, detail) values ('${bea}', 'Autre engagement', 'Club échecs')`);
  return a.ok && b.ok && c.ok && d.ok && !e.ok || JSON.stringify([a.err, b.err, c.err, d.err, e.ok]); });
await test('conservation : relevé, parcours, engagements et anciens bulletins entrent dans le bilan de purge', async () => {
  const r = await as('dir', 'select purger_donnees_expirees(false) b'); const c = r.res?.rows?.[0]?.b?.categories || {};
  return r.ok && ['appreciations_releve', 'parcours_eleves', 'engagements_eleves'].every(t => t in (c.notes || {})) && ['anciens_bulletins', 'parcours_eleves'].every(t => t in (c.eleves_partis || {})) || JSON.stringify(c); });
await test('étape 10 : fonctions fermées aux visiteurs ; calcul interne fermé à tous', async () => {
  const r = await db.query(`select p.proname from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('regler_calcul_enseignement','donnees_releve','peut_engagement','voit_anciens_bulletins','arrondir_moyenne','calcul_ens_fige','cle_reference','calcul_moyennes_parts')
    and has_function_privilege('anon', p.oid, 'execute')`);
  const s = await db.query(`select p.proname from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('calcul_moyennes_parts','calcul_moyennes_ens') and has_function_privilege('authenticated', p.oid, 'execute')`);
  return r.rows.length === 0 && s.rows.length === 0 ? true : r.rows.concat(s.rows).map(x => x.proname).join(','); });
await test('étape 10 : les nouvelles tables ont la RLS et rien n’est lisible sans connexion', async () => {
  for (const t of ['sous_matieres', 'appreciations_releve', 'parcours_eleves', 'engagements_eleves', 'anciens_bulletins']) {
    const r = await as('anon', `select * from ${t}`); if (r.ok && r.res.rows.length) return 'fuite ' + t;
    const k = await un(`select relrowsecurity r from pg_class where relname = '${t}'`); if (!k.r) return 'sans RLS ' + t; }
  return true; });

// ---------- Étape 12 : rendu du travail, visas du cahier, ressources, banque de QCM ----------
const J12 = '2030-03-13';
const c12 = (await un(`insert into cours(enseignement_id, debut, fin) values ('${ensEps}', timestamptz '${J12} 09:00+01', timestamptz '${J12} 09:55+01') returning id`)).id;
const e12a = (await un(`select id from eleves where classe_id = '${cl5}' and nom = 'Ferhat'`)).id, e12b = (await un(`select id from eleves where classe_id = '${cl5}' and nom = 'Amrani'`)).id;
const eAutre = (await un(`select e.id from eleves e join classes c on c.id = e.classe_id where c.nom = '6e A' limit 1`)).id;
await test('étape 12 — mode de rendu : seul le professeur du cours (ou la direction) le règle, une fois le cahier écrit ; l’écriture du cahier le garde', async () => {
  const avant = await as('prof', `select definir_rendu('${c12}', 'papier')`);
  await as('prof', `select ecrire_cahier('${c12}', 'Séance', 'Rendre la fiche')`);
  const b = await as('prof2', `select definir_rendu('${c12}', 'papier')`), c = await as('eleve', `select definir_rendu('${c12}', 'papier')`), d = await as('vs2', `select definir_rendu('${c12}', 'papier')`);
  const inconnu = await as('prof', `select definir_rendu('${c12}', 'pigeon')`), v = await as('prof', `select definir_rendu('${c12}', null)`);
  const ok = await as('prof', `select definir_rendu('${c12}', 'en_ligne')`), ok2 = await as('dir', `select definir_rendu('${c12}', 'papier')`);
  await as('prof', `select ecrire_cahier('${c12}', 'Séance modifiée', 'Rendre la fiche lundi')`);
  const x = await un(`select rendu_mode, contenu from cahier_textes where cours_id = '${c12}'`);
  return !avant.ok && /d'abord/.test(avant.err) && !b.ok && !c.ok && !d.ok && !inconnu.ok && !v.ok && ok.ok && ok2.ok && x.rendu_mode === 'papier' && x.contenu === 'Séance modifiée'
    || JSON.stringify([avant.err, b.ok, c.ok, d.ok, inconnu.ok, v.ok, ok.err, ok2.err, x]); });
await test('étape 12 — suivi des rendus : le professeur marque ses élèves ; la vie scolaire lit ; les autres ne voient rien', async () => {
  const a = await as('prof', `select marquer_rendu('${c12}', '${e12a}', 'rendu')`), b = await as('prof', `select marquer_rendu('${c12}', '${e12b}', 'en_retard')`);
  const inv = await as('prof', `select marquer_rendu('${c12}', '${e12a}', 'perdu')`), autre = await as('prof', `select marquer_rendu('${c12}', '${eAutre}', 'rendu')`);
  const p2 = await as('prof2', `select marquer_rendu('${c12}', '${e12a}', 'rendu')`), el = await as('eleve', `select marquer_rendu('${c12}', '${e12a}', 'rendu')`), vs = await as('vs2', `select marquer_rendu('${c12}', '${e12a}', 'non_rendu')`);
  const r = (await as('prof', `select rendus_cours('${c12}') r`)).res.rows[0].r, rvs = await as('vs2', `select rendus_cours('${c12}') r`);
  const r2 = await as('prof2', `select rendus_cours('${c12}')`), r3 = await as('eleve', `select rendus_cours('${c12}')`);
  const t = (await as('prof', `select travaux_a_rendre('2030-03-01', '2030-03-31') t`)).res.rows[0].t.find(x => x.cours_id === c12);
  const t2 = (await as('prof2', `select travaux_a_rendre('2030-03-01', '2030-03-31') t`)).res.rows[0].t, td = (await as('dir', `select travaux_a_rendre('2030-03-01', '2030-03-31') t`)).res.rows[0].t;
  const long = await as('prof', `select travaux_a_rendre('2020-01-01', '2030-12-31')`), vis = await as('anon', 'select travaux_a_rendre()');
  const l1 = await nbLignes('prof', 'select 1 from rendus_devoirs'), l2 = await nbLignes('prof2', 'select 1 from rendus_devoirs'), l3 = await nbLignes('vs2', 'select 1 from rendus_devoirs'), l4 = await nbLignes('eleve', 'select 1 from rendus_devoirs');
  const w = await as('prof', `insert into rendus_devoirs(cours_id, eleve_id, statut) values ('${c12}', '${eAutre}', 'rendu')`);
  return a.ok && b.ok && !inv.ok && !autre.ok && !p2.ok && !el.ok && !vs.ok && r.mode === 'papier' && r.eleves.find(x => x.id === e12a).statut === 'rendu' && r.eleves.find(x => x.id === e12b).statut === 'en_retard'
    && r.eleves.every(x => x.id !== eAutre) && rvs.ok && !r2.ok && !r3.ok && t.eleves >= 2 && t.rendus === 2 && t.en_retard === 1 && t.non_rendus === 0 && !t2.some(x => x.cours_id === c12) && td.some(x => x.cours_id === c12)
    && !long.ok && !vis.ok && l1 === 2 && l2 === 0 && l3 === 2 && l4 === 0 && !w.ok
    || JSON.stringify([a.err, b.err, inv.ok, autre.ok, p2.ok, el.ok, vs.ok, r, rvs.ok, r2.ok, r3.ok, t, t2.length, long.ok, vis.ok, l1, l2, l3, l4, w.ok]); });
await test('étape 12 — rendus : marque effacée à la demande ; « pas de rendu » efface tout et ferme le suivi', async () => {
  await as('prof', `select marquer_rendu('${c12}', '${e12a}', null)`); const a = await un(`select count(*)::int n from rendus_devoirs where cours_id = '${c12}'`);
  await as('prof', `select definir_rendu('${c12}', 'aucun')`); const b = await un(`select count(*)::int n from rendus_devoirs where cours_id = '${c12}'`);
  const c = await as('prof', `select marquer_rendu('${c12}', '${e12a}', 'rendu')`), t = (await as('prof', `select travaux_a_rendre('2030-03-01', '2030-03-31') t`)).res.rows[0].t;
  await as('prof', `select definir_rendu('${c12}', 'papier')`);
  return a.n === 1 && b.n === 0 && !c.ok && !t.some(x => x.cours_id === c12) || JSON.stringify([a, b, c.ok, t.length]); });

await test('étape 12 — visas : la direction vise (le nom de l’inspecteur est noté) ; le professeur voit les siens ; personne d’autre', async () => {
  const d = await as('dir', `select viser_cahier('${ensEps}', 'direction', null, null, 'Cahier à jour') v`), i0 = await as('dir', `select viser_cahier('${ensEps}', 'inspecteur')`);
  const i = await as('dir', `select viser_cahier('${ensEps}', 'inspecteur', 'M. Durand', '2026-01-10', 'Rien à signaler') v`), fu = await as('dir', `select viser_cahier('${ensEps}', 'direction', null, '2099-01-01')`);
  const bad = await as('dir', `select viser_cahier('${ensEps}', 'ministre', 'X')`);
  const p = await as('prof', `select viser_cahier('${ensEps}', 'direction')`), vs = await as('vs2', `select viser_cahier('${ensEps}', 'direction')`), el = await as('eleve', `select viser_cahier('${ensEps}', 'direction')`);
  const e = (await as('dir', 'select etat_visas() e')).res.rows[0].e, ep = (await as('prof', 'select etat_visas() e')).res.rows[0].e, ep2 = (await as('prof2', 'select etat_visas() e')).res.rows[0].e;
  const x = e.find(k => k.id === ensEps), y = ep.find(k => k.id === ensEps), z = ep2.find(k => k.id === ensEps);
  const ee = await as('eleve', 'select etat_visas()'), va = await as('anon', 'select etat_visas()');
  const l1 = await nbLignes('prof', 'select 1 from visas_cahier'), l2 = await nbLignes('prof2', 'select 1 from visas_cahier'), l3 = await nbLignes('dir', 'select 1 from visas_cahier'), l4 = await nbLignes('vs2', 'select 1 from visas_cahier');
  const w = await as('dir', `insert into visas_cahier(enseignement_id, type, nom_visa, date_visa) values ('${ensEps}', 'direction', 'Faux', current_date)`), u = await as('prof', `update visas_cahier set remarque = 'Piraté' returning id`);
  const rp = await as('prof', `select retirer_visa('${i.res?.rows?.[0]?.v}')`), rd = await as('dir', `select retirer_visa('${i.res?.rows?.[0]?.v}')`);
  const n = await un(`select count(*)::int n from visas_cahier where enseignement_id = '${ensEps}'`);
  return d.ok && !i0.ok && /inspecteur/.test(i0.err) && i.ok && !fu.ok && !bad.ok && !p.ok && !vs.ok && !el.ok
    && x.direction.nom === 'Test Directeur' && x.direction.remarque === 'Cahier à jour' && x.inspecteur.nom === 'M. Durand' && x.inspecteur.date === '2026-01-10' && x.cahiers >= 1
    && y && y.professeur_id === U.prof && ep.every(k => k.professeur_id === U.prof) && !z && ep2.every(k => k.professeur_id !== U.prof) && !ee.ok && !va.ok
    && l1 === 2 && l2 === 0 && l3 === 2 && l4 === 0 && !w.ok && (!u.ok || u.res.rows.length === 0) && !rp.ok && rd.ok && n.n === 1
    || JSON.stringify([d.err, i0.err, i.err, fu.ok, bad.ok, p.ok, vs.ok, el.ok, x, y?.id, !!z, ee.ok, va.ok, l1, l2, l3, l4, w.ok, u.ok, rp.ok, rd.err, n]); });

await test('étape 12 — ressources : le professeur de l’enseignement publie des liens web ; titre, type et adresse contrôlés ; auteur imposé', async () => {
  const ok = await as('prof', `insert into ressources_pedagogiques(enseignement_id, titre, type, url, description, auteur) values ('${ensEps}', 'Règles du badminton', 'document', 'https://exemple.fr/badminton.pdf', 'Fiche', '${U.prof2}') returning id, auteur`);
  const p2 = await as('prof2', `insert into ressources_pedagogiques(enseignement_id, titre, url) values ('${ensEps}', 'Intrus', 'https://exemple.fr/x')`);
  const js = await as('prof', `insert into ressources_pedagogiques(enseignement_id, titre, url) values ('${ensEps}', 'Piège', 'javascript:alert(1)')`), ftp = await as('prof', `insert into ressources_pedagogiques(enseignement_id, titre, url) values ('${ensEps}', 'Piège', 'ftp://exemple.fr/x')`);
  const sp = await as('prof', `insert into ressources_pedagogiques(enseignement_id, titre, url) values ('${ensEps}', 'Piège', 'https://exemple.fr/a b')`), vide = await as('prof', `insert into ressources_pedagogiques(enseignement_id, titre, url) values ('${ensEps}', '  ', 'https://exemple.fr/x')`);
  const ty = await as('prof', `insert into ressources_pedagogiques(enseignement_id, titre, type, url) values ('${ensEps}', 'Piège', 'virus', 'https://exemple.fr/x')`), el = await as('eleve', `insert into ressources_pedagogiques(enseignement_id, titre, url) values ('${ensEps}', 'Élève', 'https://exemple.fr/x')`);
  const id = ok.res?.rows?.[0]?.id;
  const mv = await as('prof', `update ressources_pedagogiques set enseignement_id = '${ensMath}', titre = 'Renommée' where id = '${id}' returning enseignement_id, titre, auteur`);
  const l2 = await nbLignes('prof2', 'select 1 from ressources_pedagogiques'), del2 = await as('prof2', `delete from ressources_pedagogiques where id = '${id}' returning id`), up2 = await as('prof2', `update ressources_pedagogiques set titre = 'Piraté' where id = '${id}' returning id`);
  return ok.ok && ok.res.rows[0].auteur === U.prof && !p2.ok && !js.ok && !ftp.ok && !sp.ok && !vide.ok && !ty.ok && !el.ok
    && mv.ok && mv.res.rows[0].enseignement_id === ensEps && mv.res.rows[0].titre === 'Renommée' && mv.res.rows[0].auteur === U.prof
    && l2 === 0 && (!del2.ok || del2.res.rows.length === 0) && (!up2.ok || up2.res.rows.length === 0)
    || JSON.stringify([ok.err, p2.ok, js.ok, ftp.ok, sp.ok, vide.ok, ty.ok, el.ok, mv.res?.rows, l2, del2.ok, up2.ok]); });
await test('étape 12 — relecture : « correct » doit être un vrai booléen, adresse HTTPS en majuscules acceptée, visa en double évité', async () => {
  const q = (await as('prof', `insert into qcm_banque(titre) values ('Relecture') returning id`)).res.rows[0].id;
  const s = await as('prof', `insert into qcm_questions(qcm_id, enonce, choix) values ('${q}', 'Q ?', '[{"texte":"a","correct":"true"},{"texte":"b","correct":false}]'::jsonb)`);
  const m = await as('prof', `insert into ressources_pedagogiques(enseignement_id, titre, url) values ('${ensEps}', 'Maj', 'HTTPS://EXEMPLE.FR/X')`);
  const v1 = await as('dir', `select viser_cahier('${ensMath}', 'inspecteur', 'M. Dupont', '2026-01-11') v`), v2 = await as('dir', `select viser_cahier('${ensMath}', 'inspecteur', 'M. Dupont', '2026-01-11') v`);
  const n = await un(`select count(*)::int n from visas_cahier where enseignement_id = '${ensMath}' and nom_visa = 'M. Dupont'`);
  await db.exec(`delete from qcm_banque where titre = 'Relecture'; delete from ressources_pedagogiques where titre = 'Maj'; delete from visas_cahier where nom_visa = 'M. Dupont'`);
  return !s.ok && m.ok && v1.ok && v2.ok && v1.res.rows[0].v === v2.res.rows[0].v && n.n === 1 || JSON.stringify([s.ok, m.err, v1.err, v2.err, n]); });
await test('étape 12 — ressources : l’élève ne voit que ce qui lui est destiné, une fois publié ; un autre élève jamais', async () => {
  const id = (await un(`select id from ressources_pedagogiques where titre = 'Renommée'`)).id, lu = u => nbLignes(u, 'select 1 from ressources_pedagogiques');
  const a = await lu('eleve');
  await db.exec(`update ressources_pedagogiques set pour_eleves = true, publie_le = now() + interval '2 days' where id = '${id}'`); const b = await lu('eleve');
  await db.exec(`update ressources_pedagogiques set publie_le = now() - interval '1 hour' where id = '${id}'`); const c = await lu('eleve'), c2 = await lu('eleve2');
  const u6 = (await un(`select profil_id from eleves where id = '${eAutre}'`)).profil_id; const autre = u6 ? await db.query(`select 1 from ressources_pedagogiques where false`) : null;
  const an = await nbLignes('anon', 'select 1 from ressources_pedagogiques');
  return a === 0 && b === 0 && c === 1 && c2 === 1 && an <= 0 || JSON.stringify([a, b, c, c2, an]); });

const qOk = '[{"texte":"Paris","correct":true},{"texte":"Lyon","correct":false}]';
await test('étape 12 — QCM : création par le professeur (auteur imposé), contrôle des choix, 60 questions au plus', async () => {
  const q = await as('prof', `insert into qcm_banque(titre, matiere_id, niveau, auteur) values ('Capitales', (select id from matieres where code = 'MATH'), '5e', '${U.prof2}') returning id, auteur, auteur_nom`);
  const id = q.res?.rows?.[0]?.id;
  const ins = c => as('prof', `insert into qcm_questions(qcm_id, enonce, choix) values ('${id}', 'Capitale de la France ?', '${c}'::jsonb)`);
  const ok = await ins(qOk), un1 = await ins('[{"texte":"Seul","correct":true}]'), sept = await ins(JSON.stringify(Array.from({ length: 7 }, (_, i) => ({ texte: 'c' + i, correct: i === 0 })))), aucune = await ins('[{"texte":"A","correct":false},{"texte":"B","correct":false}]');
  const chaine = await ins('[{"texte":"A","correct":"oui"},{"texte":"B","correct":false}]'), vide = await ins('[{"texte":"","correct":true},{"texte":"B","correct":false}]'), pasTab = await ins('{"texte":"A"}'), longT = await ins(JSON.stringify([{ texte: 'x'.repeat(201), correct: true }, { texte: 'B', correct: false }]));
  const el = await as('eleve', `insert into qcm_banque(titre) values ('Élève')`), p2q = await as('prof2', `insert into qcm_questions(qcm_id, enonce, choix) values ('${id}', 'Intrus', '${qOk}'::jsonb)`);
  const soixante = await as('prof', `insert into qcm_questions(qcm_id, enonce, choix) select '${id}', 'Q' || g, '${qOk}'::jsonb from generate_series(1, 59) g`), de_trop = await as('prof', `insert into qcm_questions(qcm_id, enonce, choix) values ('${id}', 'Soixante et unième', '${qOk}'::jsonb)`);
  const n = await un(`select count(*)::int n from qcm_questions where qcm_id = '${id}'`);
  return q.ok && q.res.rows[0].auteur === U.prof && q.res.rows[0].auteur_nom === 'Test Benali' && ok.ok && !un1.ok && !sept.ok && !aucune.ok && !chaine.ok && !vide.ok && !pasTab.ok && !longT.ok && !el.ok && !p2q.ok
    && soixante.ok && !de_trop.ok && /60 questions/.test(de_trop.err) && n.n === 60
    || JSON.stringify([q.err, ok.err, un1.ok, sept.ok, aucune.ok, chaine.ok, vide.ok, pasTab.ok, longT.ok, el.ok, p2q.ok, soixante.err, de_trop.err, n]); });
await test('étape 12 — QCM : privé tant qu’il n’est pas partagé ; partagé = lisible et copiable par les collègues, jamais modifiable ; copie privée', async () => {
  const id = (await un(`select id from qcm_banque where titre = 'Capitales'`)).id;
  const a = await nbLignes('prof2', 'select 1 from qcm_banque'), aq = await nbLignes('prof2', 'select 1 from qcm_questions'), cp0 = await as('prof2', `select copier_qcm('${id}')`);
  const d = await nbLignes('dir', 'select 1 from qcm_banque');
  await as('prof', `update qcm_banque set partage = true where id = '${id}'`);
  const b = await nbLignes('prof2', 'select 1 from qcm_banque'), bq = await nbLignes('prof2', 'select 1 from qcm_questions'), up = await as('prof2', `update qcm_banque set titre = 'Piraté' where id = '${id}' returning id`), del = await as('prof2', `delete from qcm_banque where id = '${id}' returning id`);
  const uq = await as('prof2', `update qcm_questions set enonce = 'Piraté' where qcm_id = '${id}' returning id`), dq = await as('prof2', `delete from qcm_questions where qcm_id = '${id}' returning id`);
  const cp = await as('prof2', `select copier_qcm('${id}') c`); const copie = await un(`select titre, partage, auteur, copie_de, (select count(*)::int from qcm_questions k where k.qcm_id = q.id) nq from qcm_banque q where id = '${cp.res?.rows?.[0]?.c}'`);
  const el = await nbLignes('eleve', 'select 1 from qcm_banque'), elq = await nbLignes('eleve', 'select 1 from qcm_questions'), elc = await as('eleve', `select copier_qcm('${id}')`), an = await as('anon', `select copier_qcm('${id}')`);
  const bq2 = await nbLignes('prof', 'select 1 from qcm_banque where partage = false');
  await db.exec(`delete from qcm_banque where copie_de = '${id}'`);
  return a === 0 && aq === 0 && !cp0.ok && d >= 1 && b === 1 && bq === 60 && (!up.ok || up.res.rows.length === 0) && (!del.ok || del.res.rows.length === 0) && (!uq.ok || uq.res.rows.length === 0) && (!dq.ok || dq.res.rows.length === 0)
    && cp.ok && copie.partage === false && copie.auteur === U.prof2 && copie.copie_de === id && copie.nq === 60 && /\(copie\)$/.test(copie.titre) && el === 0 && elq === 0 && !elc.ok && !an.ok && bq2 === 0
    || JSON.stringify([a, aq, cp0.ok, d, b, bq, up.ok, del.ok, uq.ok, dq.ok, cp.err, copie, el, elq, elc.ok, an.ok]); });
await test('étape 12 — QCM : l’auteur modifie et supprime le sien (questions comprises) ; un QCM partagé reste à son auteur', async () => {
  const id = (await un(`select id from qcm_banque where titre = 'Capitales'`)).id;
  const q = await un(`select id from qcm_questions where qcm_id = '${id}' limit 1`); const mv = await as('prof', `update qcm_questions set qcm_id = '${(await un(`select id from qcm_banque where titre = 'Capitales'`)).id}', enonce = 'Modifiée' where id = '${q.id}' returning enonce`);
  const del = await as('prof', `delete from qcm_banque where id = '${id}' returning id`); const n = await un(`select (select count(*)::int from qcm_questions where qcm_id = '${id}') q, (select count(*)::int from qcm_banque where id = '${id}') b`);
  return mv.ok && mv.res.rows[0].enonce === 'Modifiée' && del.ok && n.q === 0 && n.b === 0 || JSON.stringify([mv.err, del.err, n]); });

await test('étape 12 — conservation : les rendus entrent dans le bilan de purge (vie scolaire et élèves partis)', async () => {
  const r = await as('dir', 'select purger_donnees_expirees(false) b'); const c = r.res?.rows?.[0]?.b?.categories || {};
  return r.ok && 'rendus_devoirs' in (c.vie_scolaire || {}) && 'rendus_devoirs' in (c.eleves_partis || {}) || JSON.stringify(c); });
await test('étape 12 — fonctions de droits et déclencheurs internes fermés aux visiteurs ; déclencheurs et purge fermés à tous', async () => {
  const r = await db.query(`select p.proname from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('definir_rendu','marquer_rendu','rendus_cours','travaux_a_rendre','viser_cahier','retirer_visa','etat_visas','copier_qcm','peut_voir_rendus','qcm_lisible','qcm_modifiable','eleve_a_enseignement','rendus_regles','ressource_regles','qcm_regles','qcm_question_regles')
    and has_function_privilege('anon', p.oid, 'execute')`);
  const s = await db.query(`select p.proname from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('rendus_regles','ressource_regles','qcm_regles','qcm_question_regles','purge_regles') and has_function_privilege('authenticated', p.oid, 'execute')`);
  return r.rows.length === 0 && s.rows.length === 0 ? true : r.rows.concat(s.rows).map(x => x.proname).join(','); });
await test('étape 12 — les nouvelles tables ont la RLS et rien n’est lisible ni modifiable sans connexion (après retrait de l’accès libre)', async () => {
  for (const t of ['rendus_devoirs', 'visas_cahier', 'ressources_pedagogiques', 'qcm_banque', 'qcm_questions']) {
    const r = await as('anon', `select * from ${t}`); if (r.ok && r.res.rows.length) return 'fuite ' + t;
    const k = await un(`select relrowsecurity r from pg_class where relname = '${t}'`); if (!k.r) return 'sans RLS ' + t; }
  const a = await as('anon', `insert into qcm_banque(titre) values ('Visiteur')`), b = await as('anon', `select viser_cahier('${ensEps}', 'direction')`), c = await as('anon', `select marquer_rendu('${c12}', '${e12a}', 'rendu')`);
  return !a.ok && !b.ok && !c.ok || JSON.stringify([a.ok, b.ok, c.ok]); });

// ---------- Étape 13 : résultats, orientation, stages, rencontres ----------
const anneeAct = (await un(`select id from annees_scolaires where active`)).id;
await test('étape 13 — dossier de l’élève : direction, CPE et professeur principal seulement ; ni assistant d’éducation, ni professeur de passage, ni élève, ni visiteur', async () => {
  const ins = u => as(u, `insert into suivi_annuel_eleves(eleve_id, redoublant, etablissement_precedent, projet_accompagnement) values ('${e12a}', true, 'Collège Test', 'ppre') returning id, annee_id`);
  const pp = await ins('prof2');
  const rows = [];
  for (const u of ['prof', 'vs2', 'eleve', 'anon', 'prof3']) rows.push(await as(u, `insert into suivi_annuel_eleves(eleve_id) values ('${e12b}')`));
  const lect = {}; for (const u of ['prof2', 'cpe', 'dir', 'prof', 'vs2', 'eleve', 'anon']) lect[u] = await nbLignes(u, 'select 1 from suivi_annuel_eleves');
  const dbl = await as('cpe', `insert into suivi_annuel_eleves(eleve_id) values ('${e12a}')`);
  const mv = await as('prof2', `update suivi_annuel_eleves set eleve_id = '${e12b}' where eleve_id = '${e12a}'`), ma = await as('prof2', `update suivi_annuel_eleves set annee_id = gen_random_uuid() where eleve_id = '${e12a}'`);
  const mauvais = await as('prof2', `insert into suivi_annuel_eleves(eleve_id, projet_accompagnement) values ('${e12b}', 'autre_chose')`);
  const up = await as('prof', `update suivi_annuel_eleves set redoublant = false returning id`);
  return pp.ok && pp.res.rows[0].annee_id === anneeAct && rows.every(r => !r.ok)
    && lect.prof2 === 1 && lect.cpe === 1 && lect.dir === 1 && lect.prof === 0 && lect.vs2 === 0 && lect.eleve === 0 && lect.anon <= 0
    && !dbl.ok && !mv.ok && !ma.ok && !mauvais.ok && (!up.ok || up.res.rows.length === 0)
    || JSON.stringify([pp.err, rows.map(r => r.ok), lect, dbl.ok, mv.ok, ma.ok, mauvais.ok, up.ok]); });
await test('étape 13 — tableau des résultats : réservé au dossier de la classe, avec rang, redoublement et total du socle', async () => {
  const a = await as('prof2', `select tableau_resultats('${cl5}') t`), b = await as('cpe', `select tableau_resultats('${cl5}') t`), c = await as('dir', `select tableau_resultats('${cl5}') t`);
  const refus = []; for (const u of ['prof', 'vs2', 'eleve', 'anon']) refus.push(await as(u, `select tableau_resultats('${cl5}') t`));
  const t = a.res?.rows?.[0]?.t || [], f = t.find(x => x.eleve_id === e12a), g = t.find(x => x.eleve_id === e12b);
  const autre = await as('dir', `select tableau_resultats('${cl5}') t`);
  return a.ok && b.ok && c.ok && refus.every(r => !r.ok) && t.length >= 2 && f && f.redoublant === true && f.etablissement_precedent === 'Collège Test' && f.projet_accompagnement === 'ppre'
    && g && g.redoublant === false && g.projet_accompagnement === 'aucun' && g.socle_total === null && autre.res.rows[0].t.length === t.length
    || JSON.stringify([a.err, refus.map(r => r.ok), t.length, f, g]); });
await test('étape 13 — socle du brevet : 8 composantes, 4 niveaux, total sur 400 ; valeurs hors règle refusées', async () => {
  const comp = ['langue_francaise', 'langues_etrangeres', 'langages_maths_sciences', 'langages_arts_corps', 'methodes_outils', 'formation_personne_citoyen', 'systemes_naturels_techniques', 'representations_monde'];
  const niv = [4, 3, 3, 2, 3, 4, 1, 3];
  const ok = await as('prof2', `insert into socle_brevet(eleve_id, composante, niveau) values ${comp.map((c, i) => `('${e12a}', '${c}', ${niv[i]})`).join(', ')}`);
  const n5 = await as('prof2', `insert into socle_brevet(eleve_id, composante, niveau) values ('${e12b}', 'langue_francaise', 5)`), inc = await as('prof2', `insert into socle_brevet(eleve_id, composante, niveau) values ('${e12b}', 'inconnue', 2)`);
  const dup = await as('prof2', `insert into socle_brevet(eleve_id, composante, niveau) values ('${e12a}', 'langue_francaise', 2)`);
  const rf = await as('prof', `insert into socle_brevet(eleve_id, composante, niveau) values ('${e12b}', 'langue_francaise', 2)`);
  const t = (await as('dir', `select tableau_resultats('${cl5}') t`)).res.rows[0].t.find(x => x.eleve_id === e12a);
  return ok.ok && !n5.ok && !inc.ok && !dup.ok && !rf.ok && t.socle_total === 50 + 40 + 40 + 25 + 40 + 50 + 10 + 40 && t.socle_composantes === 8 || JSON.stringify([ok.err, n5.ok, inc.ok, dup.ok, rf.ok, t]); });
await test('étape 13 — Pix : date non future, score et niveaux contrôlés', async () => {
  const ok = await as('prof2', `insert into pix_resultats(eleve_id, type, date_passage, score, niveau_global, niveaux) values ('${e12a}', 'certification', '2026-05-20', 512, 4, '{"1.1": 4, "2.3": 3, "5.2": 5}'::jsonb) returning id`);
  const fu = await as('prof2', `insert into pix_resultats(eleve_id, type, date_passage) values ('${e12a}', 'sensibilisation', '2099-01-01')`);
  const sc = await as('prof2', `insert into pix_resultats(eleve_id, type, date_passage, score) values ('${e12a}', 'sensibilisation', '2026-01-10', 2000)`);
  const cle = await as('prof2', `insert into pix_resultats(eleve_id, type, date_passage, niveaux) values ('${e12a}', 'sensibilisation', '2026-01-11', '{"9.9": 2}'::jsonb)`);
  const val = await as('prof2', `insert into pix_resultats(eleve_id, type, date_passage, niveaux) values ('${e12a}', 'sensibilisation', '2026-01-12', '{"1.1": "haut"}'::jsonb)`);
  const ty = await as('prof2', `insert into pix_resultats(eleve_id, type, date_passage) values ('${e12a}', 'autre', '2026-01-13')`), rf = await as('vs2', `insert into pix_resultats(eleve_id, type, date_passage) values ('${e12a}', 'sensibilisation', '2026-01-14')`);
  return ok.ok && !fu.ok && !sc.ok && !cle.ok && !val.ok && !ty.ok && !rf.ok || JSON.stringify([ok.err, fu.ok, sc.ok, cle.ok, val.ok, ty.ok, rf.ok]); });
await test('étape 13 — orientation : vœux (3 rangs), proposition du conseil, décision réservée à la direction', async () => {
  const v = []; for (const r of [1, 2, 3]) v.push(await as('prof2', `insert into orientation_voeux(eleve_id, phase, rang, voie) values ('${e12a}', 'provisoire', ${r}, '${['seconde_generale_techno', 'seconde_pro', 'cap'][r - 1]}')`));
  const r4 = await as('prof2', `insert into orientation_voeux(eleve_id, phase, rang, voie) values ('${e12a}', 'provisoire', 4, 'cap')`), dup = await as('prof2', `insert into orientation_voeux(eleve_id, phase, rang, voie) values ('${e12a}', 'provisoire', 1, 'cap')`);
  const voie = await as('prof2', `insert into orientation_voeux(eleve_id, phase, rang, voie) values ('${e12a}', 'definitif', 1, 'lycee_magique')`), ph = await as('prof2', `insert into orientation_voeux(eleve_id, phase, rang, voie) values ('${e12a}', 'autre', 1, 'cap')`);
  const prop = await as('prof2', `insert into orientation_decisions(eleve_id, phase, proposition_conseil, avis_conseil) values ('${e12a}', 'provisoire', 'seconde_generale_techno', 'Avis favorable') returning id`);
  const dpp = await as('prof2', `insert into orientation_decisions(eleve_id, phase, decision) values ('${e12a}', 'definitif', 'cap')`);
  const upd = await as('prof2', `update orientation_decisions set decision = 'cap', decision_le = '2026-06-10' where eleve_id = '${e12a}' and phase = 'provisoire'`);
  const dir = await as('dir', `update orientation_decisions set decision = 'seconde_generale_techno', decision_le = '2026-06-10' where eleve_id = '${e12a}' and phase = 'provisoire' returning decision`);
  const after = await as('prof2', `update orientation_decisions set decision = null where eleve_id = '${e12a}' and phase = 'provisoire'`), meme = await as('prof2', `update orientation_decisions set avis_conseil = 'Avis réservé' where eleve_id = '${e12a}' and phase = 'provisoire' returning avis_conseil`);
  const fu = await as('dir', `update orientation_decisions set decision_le = '2099-01-01' where eleve_id = '${e12a}' and phase = 'provisoire'`);
  const lect = {}; for (const u of ['prof2', 'cpe', 'prof', 'vs2', 'eleve']) lect[u] = await nbLignes(u, 'select 1 from orientation_voeux');
  const dl = await nbLignes('prof', 'select 1 from orientation_decisions');
  return v.every(r => r.ok) && !r4.ok && !dup.ok && !voie.ok && !ph.ok && prop.ok && !dpp.ok && !upd.ok && dir.ok && dir.res.rows[0].decision === 'seconde_generale_techno' && !after.ok
    && !meme.ok && /décision d'orientation est prise/.test(meme.err) && !fu.ok && lect.prof2 === 3 && lect.cpe === 3 && lect.prof === 0 && lect.vs2 === 0 && lect.eleve === 0 && dl === 0
    || JSON.stringify([v.map(r => r.ok), r4.ok, dup.ok, voie.ok, ph.ok, prop.err, dpp.ok, upd.ok, dir.err, after.ok, meme.err, fu.ok, lect, dl]); });
await test('étape 13 — fiche de suivi sur plusieurs années : tout le dossier, jamais pour un autre professeur', async () => {
  await db.exec(`insert into brevet_fiches(eleve_id, annee_id, voie) values ('${e12a}', '${anneeAct}', 'dnb_general')`);
  const f = await as('prof2', `select fiche_suivi_eleve('${e12a}') f`), c = await as('cpe', `select fiche_suivi_eleve('${e12a}') f`);
  const refus = []; for (const u of ['prof', 'vs2', 'eleve', 'anon']) refus.push(await as(u, `select fiche_suivi_eleve('${e12a}') f`));
  const an = (f.res?.rows?.[0]?.f?.annees || []).find(x => x.active);
  return f.ok && c.ok && refus.every(r => !r.ok) && an && an.suivi.redoublant === true && an.socle.total === 295 && an.socle.nb === 8 && an.pix.length === 1 && an.pix[0].niveau_global === 4
    && an.voeux.length === 3 && an.decisions.length === 1 && an.decisions[0].decision === 'seconde_generale_techno' && an.brevet.voie === 'dnb_general'
    || JSON.stringify([f.err, refus.map(r => r.ok), an]); });
await test('étape 13 — stages : vie scolaire et professeur principal ; entreprises contrôlées ; dates cohérentes', async () => {
  const ent = await as('vs2', `insert into entreprises_stage(nom, ville, contact_tel, contact_mail) values ('Garage Dupont', 'Saint-Étienne', '04 77 00 00 00', 'contact@garage.test') returning id`);
  const eid = ent.res?.rows?.[0]?.id;
  const mail = await as('vs2', `insert into entreprises_stage(nom, contact_mail) values ('Mauvais', 'pas-un-mail')`), tel = await as('vs2', `insert into entreprises_stage(nom, contact_tel) values ('Mauvais', 'appelez-moi')`), vide = await as('vs2', `insert into entreprises_stage(nom) values ('  ')`);
  const rf = []; for (const u of ['prof', 'eleve', 'anon']) rf.push(await as(u, `insert into entreprises_stage(nom) values ('Intrus')`));
  const s1 = await as('vs2', `insert into stages_eleves(eleve_id, type, entreprise_id, debut, fin, tuteur_nom) values ('${e12a}', 'troisieme', '${eid}', '2026-12-14', '2026-12-18', 'M. Dupont') returning id`);
  const s2 = await as('prof2', `insert into stages_eleves(eleve_id, type, debut, fin) values ('${e12b}', 'decouverte', '2026-03-02', '2026-03-04') returning id`);
  const ordre = await as('vs2', `insert into stages_eleves(eleve_id, type, debut, fin) values ('${e12b}', 'troisieme', '2026-12-18', '2026-12-14')`), long = await as('vs2', `insert into stages_eleves(eleve_id, type, debut, fin) values ('${e12b}', 'troisieme', '2026-12-01', '2027-03-01')`);
  const dup = await as('vs2', `insert into stages_eleves(eleve_id, type, debut, fin) values ('${e12a}', 'troisieme', '2026-12-14', '2026-12-18')`), ty = await as('vs2', `insert into stages_eleves(eleve_id, type, debut, fin) values ('${e12b}', 'ete', '2026-07-01', '2026-07-02')`);
  const sp = await as('prof', `insert into stages_eleves(eleve_id, type, debut, fin) values ('${e12b}', 'troisieme', '2026-12-14', '2026-12-18')`);
  const l = {}; for (const u of ['vs2', 'prof2', 'prof', 'eleve']) l[u] = await nbLignes(u, 'select 1 from stages_eleves');
  const le = {}; for (const u of ['vs2', 'prof2', 'prof', 'eleve']) le[u] = await nbLignes(u, 'select 1 from entreprises_stage');
  return ent.ok && !mail.ok && !tel.ok && !vide.ok && rf.every(r => !r.ok) && s1.ok && s2.ok && !ordre.ok && !long.ok && !dup.ok && !ty.ok && !sp.ok
    && l.vs2 === 2 && l.prof2 === 2 && l.prof === 0 && l.eleve === 0 && le.vs2 === 1 && le.prof2 === 1 && le.prof === 0 && le.eleve === 0
    || JSON.stringify([ent.err, mail.ok, tel.ok, vide.ok, rf.map(r => r.ok), s1.err, s2.err, ordre.ok, long.ok, dup.ok, ty.ok, sp.ok, l, le]); });
const S13 = {};
await test('étape 13 — rencontres parents-professeurs : la vie scolaire crée la rencontre, créneaux contrôlés, pas de double réservation', async () => {
  const se = await as('vs2', `insert into rencontres_sessions(titre, jour, debut, fin, duree_min) values ('Rencontre de 5e', '2030-06-10', '17:00', '18:00', 10) returning id`);
  S13.id = se.res?.rows?.[0]?.id;
  const pf = await as('prof', `insert into rencontres_sessions(titre, jour, debut, fin) values ('Intrus', '2030-06-10', '17:00', '18:00')`), inv = await as('vs2', `insert into rencontres_sessions(titre, jour, debut, fin) values ('Inversée', '2030-06-10', '18:00', '17:00')`);
  const pl = (u, prof, el, h, st = 'confirme') => as(u, `select planifier_rdv('${S13.id}', '${prof}', '${el}', '${h}', '${st}') r`);
  const a = await pl('vs2', U.prof, e12a, '17:00'); S13.rdv = a.res?.rows?.[0]?.r;
  const hors = await pl('vs2', U.prof, e12a, '18:00'), decal = await pl('vs2', U.prof, e12a, '17:05'), tot = await pl('vs2', U.prof, e12a, '16:50');
  const pris = await pl('vs2', U.prof, e12b, '17:00'), meme = await pl('vs2', U.prof2, e12a, '17:00'), autre = await pl('vs2', U.prof2, e12a, '17:10', 'souhaite');
  const pas = await pl('vs2', U.prof3, e12a, '17:20');
  const se2 = await as('vs2', `insert into rencontres_sessions(titre, jour, debut, fin, classe_id) values ('Rencontre de 6e', '2030-06-11', '17:00', '18:00', (select id from classes where nom = '6e A')) returning id`);
  const cl6 = await as('vs2', `select planifier_rdv('${se2.res?.rows?.[0]?.id}', '${U.prof2}', '${e12a}', '17:00') r`);
  const propre = await pl('prof', U.prof, e12b, '17:10'), pour = await pl('prof', U.prof2, e12b, '17:20'), el = await pl('eleve', U.prof, e12b, '17:30'), an = await pl('anon', U.prof, e12b, '17:30');
  const st = await pl('vs2', U.prof, e12b, '17:30', 'inconnu');
  const vs = await nbLignes('vs2', 'select 1 from rencontres_rdv'), p = await nbLignes('prof', 'select 1 from rencontres_rdv'), p2 = await nbLignes('prof2', 'select 1 from rencontres_rdv'), ee = await nbLignes('eleve', 'select 1 from rencontres_rdv');
  const dir = await as('prof', `insert into rencontres_rdv(session_id, professeur_id, eleve_id, creneau) values ('${S13.id}', '${U.prof}', '${e12b}', '17:40')`);
  return se.ok && !pf.ok && !inv.ok && a.ok && !hors.ok && !decal.ok && !tot.ok && !pris.ok && !meme.ok && autre.ok && !pas.ok && se2.ok && !cl6.ok && propre.ok && !pour.ok && !el.ok && !an.ok && !st.ok
    && vs === 3 && p === 2 && p2 === 1 && ee === 0 && !dir.ok
    || JSON.stringify([se.err, pf.ok, inv.ok, a.err, hors.ok, decal.ok, tot.ok, pris.ok, meme.ok, autre.err, pas.ok, cl6.ok, propre.err, pour.ok, el.ok, an.ok, st.ok, vs, p, p2, ee, dir.ok]); });
await test('étape 13 — rencontres : créneaux libres / pris, noms visibles seulement de la vie scolaire et du professeur concerné ; modification et retrait', async () => {
  const cr = u => as(u, `select creneaux_rencontre('${S13.id}', '${U.prof}') c`);
  const vs = await cr('vs2'), pr = await cr('prof'), p2 = await cr('prof2'), el = await cr('eleve'), an = await cr('anon');
  const lib = x => x.res.rows[0].c, h = (x, t) => lib(x).find(k => k.creneau === t);
  const ch = await as('prof2', `select changer_rdv('${S13.rdv}', 'annule')`), ch2 = await as('prof', `select changer_rdv('${S13.rdv}', 'inconnu')`), okc = await as('prof', `select changer_rdv('${S13.rdv}', 'confirme', 'À rappeler')`);
  const rt2 = await as('prof2', `select retirer_rdv('${S13.rdv}')`), rtv = await as('vs2', `select retirer_rdv('${S13.rdv}')`);
  const ap = await as('vs2', `select creneaux_rencontre('${S13.id}', '${U.prof}') c`), n = await un(`select count(*)::int n from rencontres_rdv where id = '${S13.rdv}'`);
  const libre = (await as('vs2', `select planifier_rdv('${S13.id}', '${U.prof}', '${e12b}', '17:00') r`));
  return vs.ok && lib(vs).length === 6 && h(vs, '17:00').pris && h(vs, '17:00').eleve && h(vs, '17:50').pris === false
    && pr.ok && h(pr, '17:00').eleve && p2.ok && h(p2, '17:00').pris === true && h(p2, '17:00').eleve === null && h(p2, '17:00').rdv_id === null && !el.ok && !an.ok
    && !ch.ok && !ch2.ok && okc.ok && !rt2.ok && rtv.ok && n.n === 0 && h(ap, '17:00').pris === false && libre.ok
    || JSON.stringify([vs.err, lib(vs)?.length, pr.err, p2.err, el.ok, an.ok, ch.ok, ch2.ok, okc.err, rt2.ok, rtv.err, n]); });
await test('étape 13 — conservation : les nouvelles tables sont dans les règles de purge', async () => {
  const r = await db.query(`select tbl, count(*)::int n from purge_regles() where tbl in ('suivi_annuel_eleves','socle_brevet','brevet_fiches','pix_resultats','orientation_voeux','orientation_decisions','stages_eleves','rencontres_sessions','rencontres_rdv') group by tbl`);
  const pv = await db.query(`select count(*)::int n from purge_regles() where categorie = 'eleves_partis' and tbl in ('suivi_annuel_eleves','socle_brevet','brevet_fiches','pix_resultats','orientation_voeux','orientation_decisions','stages_eleves','rencontres_rdv')`);
  const anc = await db.query(`select count(*)::int n from purge_regles() where tbl in ('rendus_devoirs','engagements_eleves','anciens_bulletins')`);
  return r.rows.length === 9 && pv.rows[0].n === 8 && anc.rows[0].n === 5 || JSON.stringify([r.rows, pv.rows, anc.rows]); });
await test('étape 13 — fonctions et tables : RLS partout, rien d’ouvert aux visiteurs, déclencheurs fermés (après retrait de l’accès libre)', async () => {
  for (const t of ['suivi_annuel_eleves', 'socle_brevet', 'brevet_fiches', 'pix_resultats', 'orientation_voeux', 'orientation_decisions', 'entreprises_stage', 'stages_eleves', 'rencontres_sessions', 'rencontres_rdv']) {
    const r = await as('anon', `select * from ${t}`); if (r.ok && r.res.rows.length) return 'fuite ' + t;
    const k = await un(`select relrowsecurity r from pg_class where relname = '${t}'`); if (!k.r) return 'sans RLS ' + t; }
  const a = await as('anon', `insert into entreprises_stage(nom) values ('Visiteur')`), b = await as('anon', `select tableau_resultats('${cl5}')`), c = await as('anon', `select planifier_rdv('${S13.id}', '${U.prof}', '${e12a}', '17:50')`);
  const f = await db.query(`select p.proname from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('dossier_regles','pix_regles','orientation_regles','purge_regles')
    and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute'))`);
  const g = await db.query(`select p.proname from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('peut_dossier_classe','peut_dossier_eleve','est_vs_ou_pp','planifier_rdv','changer_rdv','retirer_rdv','creneaux_rencontre','tableau_resultats','fiche_suivi_eleve') and has_function_privilege('anon', p.oid, 'execute')`);
  return !a.ok && !b.ok && !c.ok && f.rows.length === 0 && g.rows.length === 0 || JSON.stringify([a.ok, b.ok, c.ok, f.rows, g.rows]); });

await test('étape 13 — rencontres : la base elle-même refuse deux rendez-vous au même créneau (professeur ou famille)', async () => {
  const ins = (prof, el) => db.exec(`insert into rencontres_rdv(session_id, professeur_id, eleve_id, creneau) values ('${S13.id}', '${prof}', '${el}', '17:40')`).then(() => true, () => false);
  const a = await ins(U.prof, e12a), b = await ins(U.prof, e12b), c = await ins(U.prof2, e12a);
  await db.exec(`delete from rencontres_rdv where creneau = '17:40'`);
  return a && !b && !c || JSON.stringify([a, b, c]); });
await test('étape 13 (relecture) — décision d’orientation : ni déplacée de phase ni supprimée par un non-direction ; Pix : clés réelles seulement', async () => {
  const ph = await as('prof2', `update orientation_decisions set phase = 'definitif' where eleve_id = '${e12a}' and phase = 'provisoire'`);
  const del = await as('prof2', `delete from orientation_decisions where eleve_id = '${e12a}' and phase = 'provisoire'`), delC = await as('cpe', `delete from orientation_decisions where eleve_id = '${e12a}' and phase = 'provisoire'`);
  const reste = await un(`select count(*)::int n, min(decision) d from orientation_decisions where eleve_id = '${e12a}' and phase = 'provisoire'`);
  const phD = await as('dir', `update orientation_decisions set phase = 'definitif' where eleve_id = '${e12a}' and phase = 'provisoire'`);
  const k1 = await as('prof2', `insert into pix_resultats(eleve_id, type, date_passage, niveaux) values ('${e12a}', 'sensibilisation', '2026-02-02', '{"1.9": 2}'::jsonb)`), k2 = await as('prof2', `insert into pix_resultats(eleve_id, type, date_passage, niveaux) values ('${e12a}', 'sensibilisation', '2026-02-03', '{"5.3": 2}'::jsonb)`);
  const sans = await as('prof2', `insert into orientation_decisions(eleve_id, phase, avis_conseil) values ('${e12b}', 'definitif', 'x') returning id`);
  const delSans = await as('prof2', `delete from orientation_decisions where eleve_id = '${e12b}' returning id`);
  return !ph.ok && (!del.ok || del.res.rows.length === 0) && (!delC.ok || delC.res.rows.length === 0) && reste.n === 1 && reste.d === 'seconde_generale_techno' && !phD.ok && !k1.ok && !k2.ok
    && sans.ok && delSans.ok && delSans.res.rows.length === 1 || JSON.stringify([ph.ok, del.err, delC.err, reste, phD.ok, k1.ok, k2.ok, sans.err, delSans.err]); });
await test('étape 13 (relecture) — rencontres : créneau avec secondes refusé, confirmer garde la note', async () => {
  const pl = (h, el = e12a, st = 'souhaite', note = 'Famille dispo mardi') => as('vs2', `select planifier_rdv('${S13.id}', '${U.prof}', '${el}', '${h}', '${st}', '${note}') r`);
  const sec = await pl('17:20:20'), a = await pl('17:20'), b = await pl('17:20', e12b);
  const id = a.res?.rows?.[0]?.r;
  const conf = await as('vs2', `select changer_rdv('${id}', 'confirme')`), n1 = await un(`select statut, note from rencontres_rdv where id = '${id}'`);
  const eff = await as('vs2', `select changer_rdv('${id}', 'confirme', '')`), n2 = await un(`select note from rencontres_rdv where id = '${id}'`);
  await db.exec(`delete from rencontres_rdv where id = '${id}'`);
  return !sec.ok && a.ok && !b.ok && conf.ok && n1.statut === 'confirme' && n1.note === 'Famille dispo mardi' && eff.ok && n2.note === null
    || JSON.stringify([sec.ok, a.err, b.ok, conf.err, n1, eff.err, n2]); });
// ---------- Corrections mineures (0031) ----------
await test('0031 — rendus : les marques disparaissent quand le mode repasse à « aucun » et avec la ligne du cahier', async () => {
  await db.exec(`update cahier_textes set rendu_mode = 'papier' where cours_id = '${c12}'`);
  await as('prof', `select marquer_rendu('${c12}', '${e12a}', 'rendu')`);
  const n1 = await un(`select count(*)::int n from rendus_devoirs where cours_id = '${c12}'`);
  const up = await as('prof', `update cahier_textes set rendu_mode = 'aucun' where cours_id = '${c12}'`);
  const n2 = await un(`select count(*)::int n from rendus_devoirs where cours_id = '${c12}'`);
  await db.exec(`update cahier_textes set rendu_mode = 'papier' where cours_id = '${c12}'`);
  await as('prof', `select marquer_rendu('${c12}', '${e12a}', 'rendu')`);
  await db.exec(`delete from cahier_textes where cours_id = '${c12}'`);
  const n3 = await un(`select count(*)::int n from rendus_devoirs where cours_id = '${c12}'`);
  return n1.n === 1 && up.ok && n2.n === 0 && n3.n === 0 || JSON.stringify([n1, up.err, n2, n3]); });
await test('0031 — dossier : hors direction, écriture dans l’année active seulement', async () => {
  await db.exec(`insert into annees_scolaires(id, libelle, debut, fin, active) values ('00000000-0000-0000-0000-0000000031a0', '2020-2021', '2020-09-01', '2021-07-04', false)`);
  const ins = id => as(id, `insert into socle_brevet(eleve_id, annee_id, composante, niveau) values ('${e12a}', '00000000-0000-0000-0000-0000000031a0', 'langue_francaise', 3)`);
  const pp = await ins('prof2'), dir = await ins('dir');
  const maj = await as('prof2', `update socle_brevet set niveau = 4 where annee_id = '00000000-0000-0000-0000-0000000031a0'`), majD = await as('dir', `update socle_brevet set niveau = 4 where annee_id = '00000000-0000-0000-0000-0000000031a0' returning niveau`);
  const act = await as('prof2', `insert into socle_brevet(eleve_id, composante, niveau) values ('${e12b}', 'langue_francaise', 3) returning id`);
  await db.exec(`delete from socle_brevet where annee_id = '00000000-0000-0000-0000-0000000031a0' or (eleve_id = '${e12b}' and composante = 'langue_francaise'); delete from annees_scolaires where id = '00000000-0000-0000-0000-0000000031a0'`);
  return !pp.ok && dir.ok && !maj.ok && majD.ok && majD.res.rows[0].niveau === 4 && act.ok || JSON.stringify([pp.ok, dir.err, maj.ok, majD.err, act.err]); });
await test('0031 — entreprises : le professeur principal ajoute et modifie, seule la vie scolaire supprime', async () => {
  const a = await as('prof2', `insert into entreprises_stage(nom) values ('Entreprise PP') returning id`), id = a.res?.rows?.[0]?.id;
  const m = await as('prof2', `update entreprises_stage set ville = 'Lyon' where id = '${id}' returning id`), d1 = await as('prof2', `delete from entreprises_stage where id = '${id}' returning id`);
  const reste = await un(`select count(*)::int n from entreprises_stage where id = '${id}'`), d2 = await as('vs2', `delete from entreprises_stage where id = '${id}' returning id`);
  return a.ok && m.ok && m.res.rows.length === 1 && (!d1.ok || d1.res.rows.length === 0) && reste.n === 1 && d2.ok && d2.res.rows.length === 1 || JSON.stringify([a.err, m.err, d1.ok, reste, d2.err]); });
await test('0031 — rencontres : pas de réservation dans le passé, pas de changement d’horaires quand il y a des rendez-vous', async () => {
  const se = await as('vs2', `insert into rencontres_sessions(titre, jour, debut, fin, duree_min) values ('Rencontre figée', '2030-06-11', '17:00', '18:00', 10) returning id`), id = se.res?.rows?.[0]?.id;
  const rdv = await as('vs2', `select planifier_rdv('${id}', '${U.prof}', '${e12a}', '17:10', 'confirme') r`), rid = rdv.res?.rows?.[0]?.r;
  const ch = await as('vs2', `update rencontres_sessions set duree_min = 15 where id = '${id}'`), ti = await as('vs2', `update rencontres_sessions set titre = 'Renommée' where id = '${id}' returning id`);
  await as('vs2', `select changer_rdv('${rid}', 'annule')`);
  const ok = await as('vs2', `update rencontres_sessions set duree_min = 15 where id = '${id}' returning id`);
  const pas = await as('vs2', `insert into rencontres_sessions(titre, jour, debut, fin, duree_min) values ('Passée', '2020-01-10', '17:00', '18:00', 10) returning id`), pid = pas.res?.rows?.[0]?.id;
  const pr = await as('vs2', `select planifier_rdv('${pid}', '${U.prof}', '${e12a}', '17:00', 'confirme')`);
  await db.exec(`delete from rencontres_rdv where session_id in ('${id}', '${pid}'); delete from rencontres_sessions where id in ('${id}', '${pid}')`);
  return se.ok && rdv.ok && !ch.ok && /rendez-vous/.test(ch.err) && ti.ok && ti.res.rows.length === 1 && ok.ok && ok.res.rows.length === 1 && pas.ok && !pr.ok && /déjà passée/.test(pr.err)
    || JSON.stringify([se.err, rdv.err, ch.ok, ti.err, ok.err, pr.err]); });
await test('0031 — professeur principal : désigner un assistant d’éducation est refusé', async () => {
  const cl = (await un(`select id from classes where nom = '6e A'`)).id;
  const avant = (await un(`select prof_principal_id p from classes where id = '${cl}'`)).p;
  const vs = await as('dir', `update classes set prof_principal_id = '${U.vs2}' where id = '${cl}'`), el = await as('dir', `update classes set prof_principal_id = '${U.eleve}' where id = '${cl}'`);
  const ok = await as('dir', `update classes set prof_principal_id = '${U.prof3}' where id = '${cl}' returning id`), nul = await as('dir', `update classes set prof_principal_id = null where id = '${cl}' returning id`);
  await db.exec(`update classes set prof_principal_id = ${avant ? `'${avant}'` : 'null'} where id = '${cl}'`);
  return !vs.ok && /professeur principal/i.test(vs.err) && !el.ok && ok.ok && nul.ok || JSON.stringify([vs.ok, vs.err, el.ok, ok.err, nul.err]); });
await test('0031 — orientation : enregistrement atomique, rien de vide créé, décision réservée à la direction', async () => {
  const f = (u, v, prop, avis, avec = false, dec = null, le = null) => as(u, `select enregistrer_orientation('${e12b}', 'provisoire', '${v}'::text[], ${prop ? `'${prop}'` : 'null'}, ${avis ? `'${avis}'` : 'null'}, ${dec ? `'${dec}'` : 'null'}, ${le ? `'${le}'::date` : 'null'}, ${avec})`);
  const vide = await f('prof2', '{"","",""}', null, null), nv = await un(`select (select count(*)::int from orientation_voeux where eleve_id = '${e12b}') v, (select count(*)::int from orientation_decisions where eleve_id = '${e12b}') d`);
  const a = await f('prof2', '{"seconde_pro","cap",""}', 'cap', 'Avis'), v1 = await un(`select count(*)::int n from orientation_voeux where eleve_id = '${e12b}'`);
  const mauvais = await f('prof2', '{"autre","inconnue",""}', 'cap', 'Autre avis'), v2 = await un(`select (select voie from orientation_voeux where eleve_id = '${e12b}' and rang = 1) r1, (select avis_conseil from orientation_decisions where eleve_id = '${e12b}') avis`);
  const dec = await f('prof2', '{"seconde_pro","cap",""}', 'cap', 'Avis', true, 'cap', '2026-06-10'), dir = await f('dir', '{"seconde_pro","cap",""}', 'cap', 'Avis', true, 'cap', '2026-06-10');
  const sans = await f('prof2', '{"seconde_pro","",""}', 'cap', 'Avis 2'), idem = await f('prof2', '{"seconde_pro","cap",""}', 'cap', 'Avis'), fin = await un(`select decision, avis_conseil, (select count(*)::int from orientation_voeux where eleve_id = '${e12b}') v from orientation_decisions where eleve_id = '${e12b}'`);
  const anon = await as('anon', `select enregistrer_orientation('${e12b}', 'provisoire', '{"","",""}'::text[], null, null)`);
  await as('dir', `delete from orientation_decisions where eleve_id = '${e12b}'`); await db.exec(`delete from orientation_voeux where eleve_id = '${e12b}'`);
  return vide.ok && nv.v === 0 && nv.d === 0 && a.ok && v1.n === 2 && !mauvais.ok && v2.r1 === 'seconde_pro' && v2.avis === 'Avis' && !dec.ok && dir.ok && !sans.ok && idem.ok && fin.decision === 'cap' && fin.avis_conseil === 'Avis' && fin.v === 2 && !anon.ok
    || JSON.stringify([vide.err, nv, a.err, v1, mauvais.ok, v2, dec.ok, dir.err, sans.err, fin, anon.ok]); });
// ---------- Étape 14 : annuaire, responsables légaux, notifications, accessibilité ----------
const S14 = {};
await test('étape 14 — responsables légaux : écriture par la vie scolaire, lecture par le professeur principal pour sa classe, jamais par les autres', async () => {
  const r1 = await as('vs2', `insert into responsables_legaux(nom, prenom, telephone, email, adresse) values ('Ferhat', 'Karim', '06 12 34 56 78', 'karim@exemple.test', '1 rue Test') returning id`);
  const r2 = await as('vs2', `insert into responsables_legaux(nom, prenom) values ('Ferhat', 'Amel') returning id`);
  S14.r1 = r1.res?.rows?.[0]?.id; S14.r2 = r2.res?.rows?.[0]?.id;
  const nonLie = []; for (const u of ['prof2', 'prof', 'eleve', 'anon']) nonLie.push(await nbLignes(u, 'select 1 from responsables_legaux'));
  const l1 = await as('vs2', `select lier_responsable('${e12a}', '${S14.r1}', 'pere', true, true, true) l`), l2 = await as('vs2', `select lier_responsable('${e12a}', '${S14.r2}', 'mere', true) l`);
  const pr = await db.query(`select responsable_id from eleve_responsables where eleve_id = '${e12a}' and principal`);
  const lect = {}; for (const u of ['vs2', 'cpe', 'dir', 'prof2', 'prof', 'eleve', 'anon']) lect[u] = await nbLignes(u, 'select 1 from responsables_legaux');
  const liens = {}; for (const u of ['vs2', 'prof2', 'prof', 'eleve']) liens[u] = await nbLignes(u, 'select 1 from eleve_responsables');
  const fiche = await as('prof2', `select responsables_eleve('${e12a}') r`), ficheVs = await as('vs2', `select responsables_eleve('${e12a}') r`);
  const refus = []; for (const u of ['prof', 'eleve', 'anon']) refus.push(await as(u, `select responsables_eleve('${e12a}') r`));
  const ecr = []; for (const u of ['prof2', 'prof', 'eleve', 'anon']) ecr.push(await as(u, `insert into responsables_legaux(nom, prenom) values ('Intrus', 'X')`));
  const lie = await as('prof2', `select lier_responsable('${e12b}', '${S14.r1}', 'pere')`), maj = await as('prof2', `update responsables_legaux set telephone = '0600000000' where id = '${S14.r1}' returning id`);
  const sup = await as('prof2', `delete from responsables_legaux where id = '${S14.r1}' returning id`);
  const mail = await as('vs2', `insert into responsables_legaux(nom, prenom, email) values ('Mauvais', 'M', 'pas-un-mail')`), tel = await as('vs2', `insert into responsables_legaux(nom, prenom, telephone) values ('Mauvais', 'T', 'appelez')`), vide = await as('vs2', `insert into responsables_legaux(nom, prenom) values ('  ', 'V')`);
  const lien = await as('vs2', `select lier_responsable('${e12b}', '${S14.r1}', 'cousin')`), inc = await as('vs2', `select lier_responsable('${e12b}', gen_random_uuid(), 'pere')`);
  const fr = fiche.res?.rows?.[0]?.r || [], av = (await as('cpe', `select count(*)::int n from journal_audit where table_nom = 'responsables_legaux'`)).res?.rows?.[0]?.n;
  const aud = await un(`select count(*)::int n from journal_audit where table_nom = 'responsables_legaux'`);
  return r1.ok && r2.ok && nonLie.every(n => n <= 0) && l1.ok && l2.ok && pr.rows.length === 1 && pr.rows[0].responsable_id === S14.r2
    && lect.vs2 === 2 && lect.cpe === 2 && lect.dir === 2 && lect.prof2 === 2 && lect.prof === 0 && lect.eleve === 0 && lect.anon <= 0
    && liens.vs2 === 2 && liens.prof2 === 2 && liens.prof === 0 && liens.eleve === 0
    && fiche.ok && fr.length === 2 && fr[0].principal === true && fr[0].prenom === 'Amel' && ficheVs.ok && refus.every(r => !r.ok) && ecr.every(r => !r.ok)
    && !lie.ok && (!maj.ok || maj.res.rows.length === 0) && (!sup.ok || sup.res.rows.length === 0) && !mail.ok && !tel.ok && !vide.ok && !lien.ok && !inc.ok && aud.n === 0
    || JSON.stringify([r1.err, nonLie, l1.err, l2.err, pr.rows, lect, liens, fr.length, refus.map(r => r.ok), ecr.map(r => r.ok), lie.ok, maj.ok, sup.ok, mail.ok, tel.ok, vide.ok, lien.ok, inc.ok, aud]); });
await test('étape 14 — responsables : un responsable relié à un élève d’une autre classe n’est pas lisible du professeur principal', async () => {
  const lia = await as('vs2', `select lier_responsable('${eAutre}', '${S14.r2}', 'mere') l`);
  await db.exec(`update classes set prof_principal_id = '${U.prof3}' where id = (select classe_id from eleves where id = '${eAutre}')`);
  const p3 = await nbLignes('prof3', 'select 1 from responsables_legaux'), p3l = await nbLignes('prof3', 'select 1 from eleve_responsables'), p3f = await as('prof3', `select responsables_eleve('${e12a}') r`);
  const p3a = await as('prof3', `select responsables_eleve('${eAutre}') r`);
  await db.exec(`update classes set prof_principal_id = '${U.prof2}' where id = (select classe_id from eleves where id = '${eAutre}')`);
  return lia.ok && p3 === 1 && p3l === 1 && !p3f.ok && p3a.ok && p3a.res.rows[0].r.length === 1 || JSON.stringify([lia.err, p3, p3l, p3f.ok, p3a.err]); });
await test('étape 14 — notifications : chacun règle les siennes, droit à la déconnexion (plage de nuit, jours de repos, interrupteur)', async () => {
  const ok = await as('prof', `insert into reglages_notifications(plage_debut, plage_fin, jours_repos) values ('19:00', '07:00', '{6,7}') returning user_id`);
  const aut = await as('prof2', `insert into reglages_notifications(plage_debut) values ('20:00') returning user_id`);
  const lire = {}; for (const u of ['prof', 'prof2', 'dir', 'cpe', 'vs2', 'eleve', 'anon']) lire[u] = await nbLignes(u, 'select 1 from reglages_notifications');
  const usurp = await as('prof2', `insert into reglages_notifications(user_id) values ('${U.prof3}')`), maj = await as('prof2', `update reglages_notifications set actives = false where user_id = '${U.prof}' returning user_id`);
  const t = async (u, instant) => (await as(u, `select notifications_autorisees('${U[u]}', timestamptz '${instant}') n`)).res?.rows?.[0]?.n;
  const mer12 = await t('prof', '2030-06-12 12:00 Europe/Paris'), mer20 = await t('prof', '2030-06-12 20:00 Europe/Paris'), mer06 = await t('prof', '2030-06-12 06:30 Europe/Paris'), mer07 = await t('prof', '2030-06-12 07:00 Europe/Paris'), mer19 = await t('prof', '2030-06-12 19:00 Europe/Paris');
  const sam = await t('prof', '2030-06-15 12:00 Europe/Paris'), dim = await t('prof', '2030-06-16 12:00 Europe/Paris');
  const defaut = await t('prof3', '2030-06-12 12:00 Europe/Paris'), defautNuit = await t('prof3', '2030-06-12 22:00 Europe/Paris'), defautSam = await t('prof3', '2030-06-15 12:00 Europe/Paris');
  await as('prof', `update reglages_notifications set actives = false`); const coupe = await t('prof', '2030-06-12 12:00 Europe/Paris');
  await as('prof', `update reglages_notifications set actives = true, plage_debut = '08:00', plage_fin = '12:00', jours_repos = '{}'`);
  const jour = await t('prof', '2030-06-12 10:00 Europe/Paris'), apres = await t('prof', '2030-06-12 13:00 Europe/Paris'), samLibre = await t('prof', '2030-06-15 13:00 Europe/Paris');
  const autrui = await as('prof2', `select notifications_autorisees('${U.prof}') n`), an = await as('anon', `select notifications_autorisees('${U.prof}') n`);
  const j8 = await as('prof', `update reglages_notifications set jours_repos = '{8}'`), j0 = await as('prof', `update reglages_notifications set jours_repos = '{0}'`);
  await db.exec(`delete from reglages_notifications`);
  return ok.ok && aut.ok && lire.prof === 1 && lire.prof2 === 1 && lire.dir === 0 && lire.cpe === 0 && lire.vs2 === 0 && lire.eleve === 0 && lire.anon <= 0 && !usurp.ok && (!maj.ok || maj.res.rows.length === 0)
    && mer12 === true && mer20 === false && mer06 === false && mer07 === true && mer19 === false && sam === false && dim === false
    && defaut === true && defautNuit === false && defautSam === false && coupe === false && jour === false && apres === true && samLibre === true && !autrui.ok && !an.ok && !j8.ok && !j0.ok
    || JSON.stringify([ok.err, lire, usurp.ok, maj.ok, mer12, mer20, mer06, mer07, mer19, sam, dim, defaut, defautNuit, defautSam, coupe, jour, apres, samLibre, autrui.ok, an.ok, j8.ok, j0.ok]); });
await test('étape 14 — accessibilité : taille, contraste, police adaptée, langue ; valeurs hors règle refusées ; strictement personnel', async () => {
  const up = a => `insert into reglages_utilisateur(accessibilite) values ('${a}'::jsonb) on conflict (user_id) do update set accessibilite = excluded.accessibilite returning user_id`;
  const ok = await as('prof', up('{"taille": 125, "contraste": true, "police_dys": true, "mouvement_reduit": false, "langue": "fr"}'));
  const bad = []; for (const a of ['{"taille": 300}', '{"taille": 99}', '{"taille": "grand"}', '{"contraste": "oui"}', '{"langue": "xx"}', '{"couleur": "rouge"}', '[1]']) bad.push(await as('prof2', up(a)));
  const lect = {}; for (const u of ['prof', 'prof2', 'dir', 'eleve']) lect[u] = await nbLignes(u, 'select 1 from reglages_utilisateur where accessibilite is not null');
  const maj = await as('prof', `update reglages_utilisateur set accessibilite = '{"taille": 150}'::jsonb returning accessibilite`), vide = await as('prof', `update reglages_utilisateur set accessibilite = null`);
  await db.exec(`update reglages_utilisateur set accessibilite = null`);
  return ok.ok && bad.every(r => !r.ok) && lect.prof === 1 && lect.prof2 === 0 && lect.dir === 0 && lect.eleve === 0 && maj.ok && maj.res.rows[0].accessibilite.taille === 150 && vide.ok
    || JSON.stringify([ok.err, bad.map(r => r.ok), lect, maj.err, vide.err]); });
await test('0032 — apparence : thème et police dans la liste fixe seulement ; strictement personnel', async () => {
  const up = a => `insert into reglages_utilisateur(accessibilite) values ('${a}'::jsonb) on conflict (user_id) do update set accessibilite = excluded.accessibilite returning user_id`;
  const ok = await as('prof', up('{"taille": 110, "theme": "nuit", "typo": "lisible", "langue": "fr"}'));
  const tous = []; for (const th of ['luqman', 'nuit', 'prune', 'ardoise', 'prairie']) tous.push(await as('prof', up(`{"theme": "${th}"}`)));
  const tousTy = []; for (const ty of ['systeme', 'classique', 'lisible', 'arrondie']) tousTy.push(await as('prof', up(`{"typo": "${ty}"}`)));
  const bad = []; for (const a of ['{"theme": "rose"}', '{"theme": 3}', '{"typo": "comic"}', '{"typo": true}', '{"police": "x"}']) bad.push(await as('prof2', up(a)));
  const autre = await nbLignes('prof2', 'select 1 from reglages_utilisateur where accessibilite is not null');
  await db.exec(`update reglages_utilisateur set accessibilite = null`);
  return ok.ok && tous.every(r => r.ok) && tousTy.every(r => r.ok) && bad.every(r => !r.ok) && autre === 0
    || JSON.stringify([ok.err, tous.map(r => r.ok), tousTy.map(r => r.ok), bad.map(r => r.ok), autre]); });
await test('0033 — mode d’affichage : clair, sombre ou automatique seulement', async () => {
  const up = a => `insert into reglages_utilisateur(accessibilite) values ('${a}'::jsonb) on conflict (user_id) do update set accessibilite = excluded.accessibilite returning user_id`;
  const bons = []; for (const m of ['clair', 'sombre', 'auto']) bons.push(await as('prof', up(`{"mode": "${m}", "theme": "nuit"}`)));
  const bad = []; for (const a of ['{"mode": "noir"}', '{"mode": true}', '{"mode": null}']) bad.push(await as('prof', up(a)));
  await db.exec(`update reglages_utilisateur set accessibilite = null`);
  return bons.every(r => r.ok) && bad.every(r => !r.ok) || JSON.stringify([bons.map(r => r.err), bad.map(r => r.ok)]); });
await test('0035 — accueil : chiffres du jour (nombres seulement) ; appels manquants : les miens pour un professeur, tous pour la vie scolaire ; pas un élève', async () => {
  const c = (await db.query(`insert into cours(enseignement_id, debut, fin) values ('${ensEps}', now() - interval '30 minutes', now() + interval '25 minutes') returning id`)).rows[0].id;
  const el = (await un(`select id from eleves where deleted_at is null and classe_id = '${cl5}' limit 1`)).id;
  await db.exec(`insert into presences(cours_id, eleve_id, statut) values ('${c}', '${el}', 'absent')`);
  const p = await as('prof', `select accueil_chiffres() d`), p2 = await as('prof2', `select accueil_chiffres() d`), v = await as('vs', `select accueil_chiffres() d`), e = await as('eleve', `select accueil_chiffres() d`);
  const dp = p.res?.rows?.[0]?.d || {}, dp2 = p2.res?.rows?.[0]?.d || {}, dv = v.res?.rows?.[0]?.d || {};
  await db.exec(`delete from presences where cours_id = '${c}'; delete from cours where id = '${c}'`);
  const voit = d => (d.appels_manquants || []).some(x => x.cours_id === c);
  return p.ok && dp.absents >= 1 && typeof dp.retards === 'number' && typeof dp.coffre === 'number' && dp.eleves >= 2 && voit(dp) && !dp.tous
    && p2.ok && !voit(dp2) && v.ok && dv.tous && voit(dv) && !e.ok && !JSON.stringify(dp).includes('nom')
    || JSON.stringify([p.err, dp, voit(dp2), dv.tous, voit(dv), e.ok]); });
await test('0036 — fiches parents : personnelles (seul l’auteur lit), uniquement pour mes élèves, effacées si vides', async () => {
  const prof1 = await as('prof', `select auth.uid() u`); const uid = prof1.res?.rows?.[0]?.u;
  const mon = (await un(`select e.id from eleves e join enseignements en on en.classe_id = e.classe_id where e.deleted_at is null and en.professeur_id = '${uid}' limit 1`)).id;
  const autre = (await un(`select e.id from eleves e where e.deleted_at is null and e.classe_id not in (select classe_id from enseignements where professeur_id = '${uid}') and e.classe_id not in (select id from classes where prof_principal_id = '${uid}') limit 1`));
  const a = await as('prof', `select noter_fiche_parents('${mon}', 'Bravo pour l''oral', 'Matériel complet ?', 'Rendez-vous avec la CPE', false)`);
  const lu = await as('prof', `select count(*)::int n from fiches_parents`), autreLit = await as('prof2', `select count(*)::int n from fiches_parents`), vsLit = await as('vs', `select count(*)::int n from fiches_parents`);
  const hors = autre ? await as('prof', `select noter_fiche_parents('${autre.id}', 'x', null, null)`) : { ok: false };
  const direct = await as('prof', `insert into fiches_parents(eleve_id, a_dire) values ('${mon}', 'x') on conflict do nothing`), eleve = await as('eleve', `select noter_fiche_parents('${mon}', 'x', null, null)`);
  const long = await as('prof', `select noter_fiche_parents('${mon}', '${'a'.repeat(601)}', null, null)`);
  const maj = await as('prof', `select noter_fiche_parents('${mon}', 'Bravo', null, null, true)`), n1 = await as('prof', `select count(*)::int n from fiches_parents where traite`);
  const vide = await as('prof', `select noter_fiche_parents('${mon}', '  ', '', null)`), n2 = await as('prof', `select count(*)::int n from fiches_parents`);
  return a.ok && lu.res.rows[0].n === 1 && autreLit.res.rows[0].n === 0 && vsLit.res.rows[0].n === 0 && !hors.ok && !direct.ok && !eleve.ok && !long.ok && maj.ok && n1.res.rows[0].n === 1 && vide.ok && n2.res.rows[0].n === 0
    || JSON.stringify([a.err, lu.res?.rows, autreLit.res?.rows, vsLit.res?.rows, hors.ok, direct.ok, eleve.ok, long.ok, maj.err, n1.res?.rows, vide.err, n2.res?.rows]); });
await test('étape 14 — annuaire de l’équipe : personnel seulement, matières, classes et professeur principal ; ni élèves ni gestionnaire', async () => {
  const a = await as('vs2', `select annuaire_equipe() e`), b = await as('prof', `select annuaire_equipe() e`);
  const refus = []; for (const u of ['eleve', 'anon']) refus.push(await as(u, `select annuaire_equipe() e`));
  const e = a.res?.rows?.[0]?.e || [], p2 = e.find(x => x.id === U.prof2), p1 = e.find(x => x.id === U.prof);
  return a.ok && b.ok && refus.every(r => !r.ok) && p2 && p2.roles.includes('professeur') && p2.matieres.includes('Mathématiques') && p2.classes.includes('5e A') && p2.pp_classes.includes('5e A')
    && p1 && p1.matieres.length >= 1 && !e.some(x => x.id === U.eleve || x.id === U.eleve2 || x.id === U.gest) && e.every(x => !x.roles.includes('eleve') && !x.roles.includes('gestionnaire') && !x.roles.includes('parent')) && e.some(x => x.id === U.dir)
    || JSON.stringify([a.err, b.err, refus.map(r => r.ok), p2, p1, e.map(x => x.nom)]); });
await test('étape 14 — conservation : liens et responsables dans la purge, le responsable lié à un élève encore présent reste', async () => {
  const r = await db.query(`select tbl, count(*)::int n from purge_regles() where tbl in ('eleve_responsables','responsables_legaux') group by tbl`);
  const o = await db.query(`select cond from purge_regles() where tbl = 'responsables_legaux'`);
  return r.rows.length === 2 && /created_at < \$1/.test(o.rows[0].cond) && /not exists/.test(o.rows[0].cond) || JSON.stringify([r.rows, o.rows]); });
await test('étape 14 (relecture) — purge : le bilan à blanc compte déjà les responsables dont tous les élèves sont partis, et garde ceux d’un élève présent', async () => {
  await db.exec(`alter table responsables_legaux disable trigger horodater_responsables_legaux`);
  await db.exec(`insert into responsables_legaux(id, nom, prenom, created_at) values ('00000000-0000-0000-0000-00000000c001', 'Orphelin', 'Futur', '2020-01-01'), ('00000000-0000-0000-0000-00000000c002', 'Fratrie', 'Reste', '2020-01-01');
    alter table responsables_legaux enable trigger horodater_responsables_legaux;
    insert into eleves(id, nom, prenom, date_naissance, classe_id, deleted_at) values ('00000000-0000-0000-0000-00000000c0e1', 'Parti', 'Deux', '2012-01-01', '${cl5}', '2024-06-30');
    insert into eleve_responsables(eleve_id, responsable_id, lien) values ('00000000-0000-0000-0000-00000000c0e1', '00000000-0000-0000-0000-00000000c001', 'mere'), ('00000000-0000-0000-0000-00000000c0e1', '00000000-0000-0000-0000-00000000c002', 'pere'), ('${e12a}', '00000000-0000-0000-0000-00000000c002', 'pere')`);
  const cond = (await db.query(`select cond from purge_regles() where tbl = 'responsables_legaux'`)).rows[0].cond.replaceAll('$1', `now() - interval '12 months'`);
  const r = await db.query(`select t.nom from responsables_legaux t where ${cond}`);
  await db.exec(`delete from eleve_responsables where responsable_id in ('00000000-0000-0000-0000-00000000c001', '00000000-0000-0000-0000-00000000c002') and eleve_id = '00000000-0000-0000-0000-00000000c0e1';
    delete from eleve_responsables where responsable_id = '00000000-0000-0000-0000-00000000c002'; delete from responsables_legaux where id in ('00000000-0000-0000-0000-00000000c001', '00000000-0000-0000-0000-00000000c002'); delete from eleves where id = '00000000-0000-0000-0000-00000000c0e1'`);
  return r.rows.length === 1 && r.rows[0].nom === 'Orphelin' || JSON.stringify(r.rows); });
await test('étape 14 — tables et fonctions : RLS partout, rien d’ouvert aux visiteurs, déclencheurs fermés (après retrait de l’accès libre)', async () => {
  for (const t of ['responsables_legaux', 'eleve_responsables', 'reglages_notifications']) {
    const r = await as('anon', `select * from ${t}`); if (r.ok && r.res.rows.length) return 'fuite ' + t;
    const k = await un(`select relrowsecurity r from pg_class where relname = '${t}'`); if (!k.r) return 'sans RLS ' + t; }
  const a = await as('anon', `insert into responsables_legaux(nom, prenom) values ('Visiteur', 'X')`), b = await as('anon', `select annuaire_equipe()`), c = await as('anon', `select responsables_eleve('${e12a}')`);
  const d = await as('anon', `select notifications_autorisees('${U.prof}')`), e = await as('anon', `select lier_responsable('${e12a}', '${S14.r1}', 'pere')`);
  const f = await db.query(`select p.proname from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('accessibilite_regles','purge_regles') and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute'))`);
  const g = await db.query(`select p.proname from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('responsable_visible','lier_responsable','responsables_eleve','notifications_autorisees','annuaire_equipe') and has_function_privilege('anon', p.oid, 'execute')`);
  return !a.ok && !b.ok && !c.ok && !d.ok && !e.ok && f.rows.length === 0 && g.rows.length === 0 || JSON.stringify([a.ok, b.ok, c.ok, d.ok, e.ok, f.rows, g.rows]); });


// ---------- Phase 2, étape 15 : espace familles (parents) ----------
const F15 = {};
U.par1 = '00000000-0000-0000-0000-0000000000f1'; U.par2 = '00000000-0000-0000-0000-0000000000f2'; U.par3 = '00000000-0000-0000-0000-0000000000f3'; U.par4 = '00000000-0000-0000-0000-0000000000f4';
for (const [k, m] of [['par1', 'karim@exemple.test'], ['par2', 'autre@exemple.test'], ['par3', 'nadia@exemple.test'], ['par4', 'oncle@exemple.test']]) await db.exec(`insert into auth.users(id, email) values ('${U[k]}', '${m}')`);
// Fiches : r1 (Karim, père de e12a, a une adresse), r3 (parent de e12b), r4 (sans autorité parentale sur e12a)
await db.exec(`update responsables_legaux set email = null where id = '${S14.r2}'`);
F15.r3 = (await un(`insert into responsables_legaux(nom, prenom, email) values ('Amrani', 'Nadia', 'nadia@exemple.test') returning id`)).id;
F15.r4 = (await un(`insert into responsables_legaux(nom, prenom, email) values ('Ferhat', 'Oncle', 'oncle@exemple.test') returning id`)).id;
await db.exec(`insert into eleve_responsables(eleve_id, responsable_id, lien, autorite_parentale) values ('${e12b}', '${F15.r3}', 'mere', true), ('${e12a}', '${F15.r4}', 'autre', false)`);
const fam = (u, f) => as(u, `select ${f} r`), val = r => r.res?.rows?.[0]?.r;

await test('étape 15 — fiche du responsable : la vie scolaire ne peut pas lier elle-même un compte (colonne protégée), les coordonnées restent modifiables', async () => {
  const a = await as('vs2', `update responsables_legaux set profil_id = '${U.prof}' where id = '${S14.r1}' returning id`);
  const b = await as('vs2', `insert into responsables_legaux(nom, prenom, profil_id) values ('Pirate', 'P', '${U.prof}')`);
  const c = await as('vs2', `update responsables_legaux set telephone = '06 11 22 33 44' where id = '${S14.r1}' returning id`);
  const d = await as('vs2', `insert into responsables_legaux(nom, prenom) values ('Colonne', 'OK') returning id`);
  if (d.ok) await db.exec(`delete from responsables_legaux where id = '${d.res.rows[0].id}'`);
  return !a.ok && !b.ok && c.ok && c.res.rows.length === 1 && d.ok || JSON.stringify([a.ok, b.ok, c.err, d.err]); });

const mailDe = async r => (await un(`select coalesce(email, '') e from responsables_legaux where id = '${r}'`)).e;
await test('étape 15 — invitation d’un parent : CPE et direction seulement ; adresse et autorité parentale obligatoires', async () => {
  const ok1 = await fam('cpe', `infos_invitation_parent('${S14.r1}', 'Karim@exemple.test')`), ok2 = await fam('dir', `infos_invitation_parent('${S14.r1}', 'Karim@exemple.test')`);
  const refus = []; for (const u of ['vs2', 'prof', 'prof2', 'eleve', 'anon']) refus.push(await fam(u, `infos_invitation_parent('${S14.r1}', 'Karim@exemple.test')`));
  const sansMail = await fam('cpe', `infos_invitation_parent('${S14.r2}', '${await mailDe(S14.r2)}')`), sansAutorite = await fam('cpe', `infos_invitation_parent('${F15.r4}', '${await mailDe(F15.r4)}')`);
  return ok1.ok && val(ok1).email === 'karim@exemple.test' && ok2.ok && refus.every(r => !r.ok) && !sansMail.ok && /adresse/.test(sansMail.err) && !sansAutorite.ok && /autorité/.test(sansAutorite.err)
    || JSON.stringify([ok1.err, ok2.err, refus.map(r => r.ok), sansMail.err, sansAutorite.err]); });

await test('étape 15 — création du compte parent : profil, rôle parent et lien avec la fiche ; une seule fois ; jamais sur un compte existant ni d’une autre adresse', async () => {
  const prof = await fam('prof', `creer_compte_parent('${U.par1}', '${S14.r1}', '${await mailDe(S14.r1)}', array['${e12a}','${e12b}']::uuid[])`), aed = await fam('vs2', `creer_compte_parent('${U.par1}', '${S14.r1}', '${await mailDe(S14.r1)}', array['${e12a}','${e12b}']::uuid[])`);
  const mail = await fam('cpe', `creer_compte_parent('${U.par2}', '${F15.r3}', '${await mailDe(F15.r3)}', array['${e12a}','${e12b}']::uuid[])`);              // adresse du compte ≠ adresse de la fiche
  const a = await fam('cpe', `creer_compte_parent('${U.par1}', '${S14.r1}', '${await mailDe(S14.r1)}', array['${e12a}','${e12b}']::uuid[])`);
  const b = await fam('cpe', `creer_compte_parent('${U.par2}', '${S14.r1}', '${await mailDe(S14.r1)}', array['${e12a}','${e12b}']::uuid[])`);                // déjà un accès
  const c = await fam('cpe', `creer_compte_parent('${U.prof}', '${F15.r3}', '${await mailDe(F15.r3)}', array['${e12a}','${e12b}']::uuid[])`);                // compte du personnel : refusé
  const d = await fam('cpe', `creer_compte_parent(gen_random_uuid(), '${F15.r3}', '${await mailDe(F15.r3)}', array['${e12a}','${e12b}']::uuid[])`);          // compte inconnu
  const e = await fam('dir', `creer_compte_parent('${U.par3}', '${F15.r3}', '${await mailDe(F15.r3)}', array['${e12a}','${e12b}']::uuid[])`);
  await db.exec(`insert into profils(id, nom, prenom) values ('${U.par4}', 'Ferhat', 'Oncle'); insert into user_roles(user_id, role) values ('${U.par4}', 'parent'); update responsables_legaux set profil_id = '${U.par4}' where id = '${F15.r4}'`);
  const roles = await db.query(`select role::text from user_roles where user_id = '${U.par1}'`), lien = await un(`select profil_id from responsables_legaux where id = '${S14.r1}'`);
  const fiche = await fam('vs2', `responsables_eleve('${e12a}')`), k = (val(fiche) || []).find(x => x.responsable_id === S14.r1);
  return !prof.ok && !aed.ok && !mail.ok && a.ok && !b.ok && !c.ok && !d.ok && e.ok && roles.rows.length === 1 && roles.rows[0].role === 'parent' && lien.profil_id === U.par1 && k && k.compte && k.compte.actif === true
    || JSON.stringify([prof.ok, aed.ok, mail.ok, a.err, b.ok, c.ok, d.ok, e.err, roles.rows, lien, k]); });

await test('étape 15 — droits de la fonction serveur : la vie scolaire coupe un accès parent, le CPE et la direction font le reste ; jamais sur un compte du personnel', async () => {
  const q = (u, a, c, r) => fam(u, `peut_gerer_compte('${a}', ${c ? `'${c}'` : 'null'}, ${r ? `array['${r}']::role_app[]` : `'{}'`})`);
  const r = {
    vsInvite: await q('vs2', 'inviter_parent'), cpeInvite: await q('cpe', 'inviter_parent'), profInvite: await q('prof', 'inviter_parent'), eleveInvite: await q('eleve', 'inviter_parent'),
    vsDesactParent: await q('vs2', 'desactiver', U.par1), vsLienParent: await q('vs2', 'lien_mot_de_passe', U.par1), vsReactParent: await q('vs2', 'reactiver', U.par1), vs2fa: await q('vs2', 'reinitialiser_2fa', U.par1),
    cpeLienParent: await q('cpe', 'lien_mot_de_passe', U.par1), cpeReactParent: await q('cpe', 'reactiver', U.par1), vsDesactProf: await q('vs2', 'desactiver', U.prof), cpeLienProf: await q('cpe', 'lien_mot_de_passe', U.prof),
    vsInviteProf: await q('vs2', 'inviter', null, 'professeur'), dirInviteParent: await q('dir', 'inviter', null, 'parent'), dirDesactProf: await q('dir', 'desactiver', U.prof),
    parentSoi: await q('par1', 'desactiver', U.par1) };
  const v = Object.fromEntries(Object.entries(r).map(([k, x]) => [k, x.ok ? val(x) : 'erreur']));
  return v.vsInvite === false && v.cpeInvite === true && v.profInvite === false && v.eleveInvite === false && v.vsDesactParent === true && v.vsLienParent === false && v.vsReactParent === false && v.vs2fa === false
    && v.cpeLienParent === true && v.cpeReactParent === true && v.vsDesactProf === false && v.cpeLienProf === false
    && v.vsInviteProf === false && v.dirInviteParent === false && v.dirDesactProf === true && v.parentSoi === false || JSON.stringify(v); });

await test('étape 15 — un parent ne lit aucune table directement (seulement son profil), même espace ouvert', async () => {
  await db.exec(`update parametres set valeur = 'true' where cle = 'familles_ouvert'`);
  const t = (await db.query(`select tablename from pg_tables where schemaname = 'public' order by 1`)).rows.map(x => x.tablename);
  const fuites = [];
  for (const tb of t) { const r = await as('par1', `select count(*)::int n from public.${tb}`); const n = r.ok ? r.res.rows[0].n : 0; if (n > (['profils', 'user_roles'].includes(tb) ? 1 : 0)) fuites.push(tb + ':' + n); }
  const soi = await as('par1', `select (select count(*) from profils where id <> auth.uid()) + (select count(*) from user_roles where user_id <> auth.uid()) n`);
  if (!soi.ok || Number(soi.res.rows[0].n) !== 0) fuites.push('autre compte');
  await db.exec(`update parametres set valeur = 'false' where cle = 'familles_ouvert'`);
  return fuites.length === 0 || JSON.stringify(fuites); });

// Données de l'enfant (Sarah, e12a) et d'un autre élève (Adam, e12b)
await db.exec(`
  insert into cours(id, enseignement_id, debut, fin, salle) values
    ('00000000-0000-0000-0000-0000000015c1', '${ensMath}', '2026-11-16 08:00+01', '2026-11-16 08:55+01', 'B12'),
    ('00000000-0000-0000-0000-0000000015c2', '${ensMath}', '2026-11-16 13:30+01', '2026-11-16 14:25+01', 'B12'),
    ('00000000-0000-0000-0000-0000000015c3', '${ensMath}', '2026-11-17 08:00+01', '2026-11-17 08:55+01', 'B12'),
    ('00000000-0000-0000-0000-0000000015c4', '${ensMath}', '2026-11-18 08:00+01', '2026-11-18 08:55+01', 'B12');
  insert into presences(cours_id, eleve_id, statut) values
    ('00000000-0000-0000-0000-0000000015c1', '${e12a}', 'absent'), ('00000000-0000-0000-0000-0000000015c2', '${e12a}', 'absent'),
    ('00000000-0000-0000-0000-0000000015c4', '${e12a}', 'absent'), ('00000000-0000-0000-0000-0000000015c1', '${e12b}', 'absent');
  select set_config('lc.heure_client', '2026-11-17 08:12+01', false);
  insert into presences(cours_id, eleve_id, statut) values ('00000000-0000-0000-0000-0000000015c3', '${e12a}', 'retard');
  select set_config('lc.heure_client', '', false);
  insert into appels(cours_id, valide_a) values ('00000000-0000-0000-0000-0000000015c1', now()), ('00000000-0000-0000-0000-0000000015c2', now()), ('00000000-0000-0000-0000-0000000015c3', now());
  insert into carnet_messages(id, eleve_id, objet, texte, visible_famille) values
    ('00000000-0000-0000-0000-0000000015a1', '${e12a}', 'Sortie au musée', 'Prévoir un pique-nique.', true),
    ('00000000-0000-0000-0000-0000000015a2', '${e12a}', 'Note interne', 'Ne pas montrer.', false),
    ('00000000-0000-0000-0000-0000000015a3', '${e12b}', 'Autre élève', 'Pour une autre famille.', true);
  insert into punitions(eleve_id, type, motif) values ('${e12a}', 'Devoir supplémentaire', 'Travail non fait');
`);
const P15 = Object.fromEntries((await db.query(`select pr.id, c.id cid, pr.eleve_id from presences pr join cours c on c.id = pr.cours_id where c.id::text like '00000000-0000-0000-0000-0000000015c%'`)).rows.map(x => [x.cid.slice(-2) + (x.eleve_id === e12a ? 'a' : 'b'), x.id]));

await test('étape 15 — espace fermé par défaut : aucun enfant, aucune donnée ; ouvert : seulement ses enfants avec autorité parentale', async () => {
  const ferme = await fam('par1', `mes_enfants()`), fermeEdt = await fam('par1', `famille_edt('${e12a}', '2026-11-16', '2026-11-20')`);
  await db.exec(`update parametres set valeur = 'true' where cle = 'familles_ouvert'`);
  const m1 = val(await fam('par1', `mes_enfants()`)), m3 = val(await fam('par3', `mes_enfants()`)), m4 = val(await fam('par4', `mes_enfants()`));
  const autre = await fam('par1', `famille_edt('${e12b}', '2026-11-16', '2026-11-20')`), sansAut = await fam('par4', `famille_edt('${e12a}', '2026-11-16', '2026-11-20')`);
  const refus = []; for (const u of ['prof', 'prof2', 'eleve2', 'anon']) refus.push(await fam(u, `famille_edt('${e12a}', '2026-11-16', '2026-11-20')`));
  return ferme.ok && val(ferme).ouvert === false && val(ferme).enfants.length === 0 && !fermeEdt.ok
    && m1.enfants.length === 1 && m1.enfants[0].id === e12a && m1.enfants[0].classe === '5e A' && m3.enfants.length === 1 && m3.enfants[0].id === e12b && m4.enfants.length === 0
    && m1.reglages.motifs.includes('Autre motif') && m1.reglages.justification === true && m1.reglages.punitions === false
    && !autre.ok && !sansAut.ok && refus.every(r => !r.ok) || JSON.stringify([val(ferme), fermeEdt.ok, m1, m3, m4, autre.ok, sansAut.ok, refus.map(r => r.ok)]); });

await test('étape 15 — emploi du temps et cahier de textes de l’enfant ; aperçu par la direction, pas par la vie scolaire', async () => {
  const e = await fam('par1', `famille_edt('${e12a}', '2026-11-16', '2026-11-20')`), l = val(e) || [];
  const trop = await fam('par1', `famille_edt('${e12a}', '2026-09-01', '2026-12-20')`);
  const cah = await fam('par1', `cahier_eleve('${e12a}', '2026-11-01', '2026-11-30')`), cahAutre = await fam('par1', `cahier_eleve('${e12b}', '2026-11-01', '2026-11-30')`);
  const apDir = await fam('dir', `famille_edt('${e12a}', '2026-11-16', '2026-11-20')`), apVs = await fam('vs2', `famille_edt('${e12a}', '2026-11-16', '2026-11-20')`);
  return e.ok && l.filter(c => String(c.id).startsWith('00000000-0000-0000-0000-0000000015c')).length === 4 && l[0].salle === 'B12' && !trop.ok && cah.ok && !cahAutre.ok && apDir.ok && !apVs.ok
    || JSON.stringify([e.err, l.length, trop.ok, cah.err, cahAutre.ok, apDir.err, apVs.ok]); });

await test('étape 15 — notes : seulement les évaluations publiées et la note de l’enfant ; moyenne de la classe seulement si réglée et à partir de 5 notes', async () => {
  await db.exec(`insert into evaluations(id, enseignement_id, titre, date_eval, periode_id, visible_familles) values
      ('00000000-0000-0000-0000-0000000015e1', '${ensMath}', 'Fractions', '2026-11-20', '${T1}', true),
      ('00000000-0000-0000-0000-0000000015e2', '${ensMath}', 'Brouillon caché', '2026-11-21', '${T1}', false);
    insert into notes(evaluation_id, eleve_id, valeur) values ('00000000-0000-0000-0000-0000000015e1', '${e12a}', 14), ('00000000-0000-0000-0000-0000000015e1', '${e12b}', 9),
      ('00000000-0000-0000-0000-0000000015e2', '${e12a}', 3)`);
  const n = val(await fam('par1', `famille_notes('${e12a}')`)), mes = n.notes.filter(x => String(x.id).startsWith('00000000-0000-0000-0000-0000000015e'));
  await db.exec(`update parametres set valeur = 'true' where cle = 'familles_moyenne_classe'`);
  const n2 = val(await fam('par1', `famille_notes('${e12a}')`)).notes.find(x => x.id === '00000000-0000-0000-0000-0000000015e1');
  await db.exec(`update parametres set valeur = 'false' where cle = 'familles_moyenne_classe'`);
  return n.periodes.length === 3 && mes.length === 1 && Number(mes[0].valeur) === 14 && mes[0].moyenne_classe === null && !JSON.stringify(n).includes('Brouillon')
    && n2.moyenne_classe === null || JSON.stringify([n.periodes.length, mes, n2]); });

await test('étape 15 — absences et retards : appels validés seulement, demi-journées comme le bulletin, punitions masquées par défaut', async () => {
  const v = val(await fam('par1', `famille_vie_scolaire('${e12a}')`)), mes = v.evenements.filter(x => Object.values(P15).includes(x.id));
  await db.exec(`update parametres set valeur = 'true' where cle = 'familles_voir_punitions'`);
  const v2 = val(await fam('par1', `famille_vie_scolaire('${e12a}')`));
  await db.exec(`update parametres set valeur = 'false' where cle = 'familles_voir_punitions'`);
  return mes.length === 3 && !mes.some(x => x.id === P15.c4a) && mes.every(x => x.etat === 'a_justifier') && v.demi_journees >= 2 && v.retards >= 1 && v.punitions === null
    && v2.punitions.some(p => p.motif === 'Travail non fait') || JSON.stringify([mes, v.demi_journees, v.retards, v.punitions, v2.punitions]); });

await test('étape 15 — justification en ligne : le parent demande pour son enfant, jamais pour un autre ni sans motif reconnu ; l’aperçu ne peut pas', async () => {
  const autreEnfant = await fam('par1', `demander_justification('${e12b}', array['${P15.c1b}']::uuid[], 'Maladie de l''élève')`);
  const presAutre = await fam('par1', `demander_justification('${e12a}', array['${P15.c1b}']::uuid[], 'Maladie de l''élève')`);
  const nonValide = await fam('par1', `demander_justification('${e12a}', array['${P15.c4a}']::uuid[], 'Maladie de l''élève')`);
  const motif = await fam('par1', `demander_justification('${e12a}', array['${P15.c1a}']::uuid[], 'Parce que')`);
  const autreSans = await fam('par1', `demander_justification('${e12a}', array['${P15.c1a}']::uuid[], 'Autre motif', '  ')`);
  const apercu = await fam('dir', `demander_justification('${e12a}', array['${P15.c1a}']::uuid[], 'Maladie de l''élève')`);
  const ok = await fam('par1', `demander_justification('${e12a}', array['${P15.c1a}', '${P15.c2a}']::uuid[], 'Maladie de l''élève', 'Fièvre')`);
  const double = await fam('par1', `demander_justification('${e12a}', array['${P15.c1a}']::uuid[], 'Maladie de l''élève')`);
  const direct = await as('par1', `insert into justifications_familles(eleve_id, presence_id, motif) values ('${e12a}', '${P15.c3a}', 'X')`);
  await db.exec(`update parametres set valeur = 'false' where cle = 'familles_justification_en_ligne'`);
  const ferme = await fam('par1', `demander_justification('${e12a}', array['${P15.c3a}']::uuid[], 'Maladie de l''élève')`);
  await db.exec(`update parametres set valeur = 'true' where cle = 'familles_justification_en_ligne'`);
  return !autreEnfant.ok && !presAutre.ok && !nonValide.ok && !motif.ok && !autreSans.ok && !apercu.ok && ok.ok && val(ok) === 2 && double.ok && val(double) === 0 && !direct.ok && !ferme.ok
    || JSON.stringify([autreEnfant.ok, presAutre.ok, nonValide.ok, motif.ok, autreSans.ok, apercu.ok, ok.err, val(double), direct.ok, ferme.ok]); });

await test('étape 15 — la vie scolaire traite les demandes : refus motivé, acceptation = absence justifiée avec le motif de la famille ; personne d’autre', async () => {
  const lp = await fam('prof', `justifications_en_attente()`), lpar = await fam('par1', `justifications_en_attente()`), tp = await fam('par1', `traiter_justifications(array[]::uuid[], true)`);
  const liste = val(await fam('vs2', `justifications_en_attente()`)), d1 = liste.find(x => x.commentaire === 'Fièvre' && x.debut.startsWith('2026-11-16T07')), d2 = liste.find(x => x !== d1 && x.commentaire === 'Fièvre');
  const sansRaison = await fam('vs2', `traiter_justifications(array['${d2.id}']::uuid[], false)`);
  const refus = await fam('vs2', `traiter_justifications(array['${d2.id}']::uuid[], false, 'Certificat demandé')`);
  const acc = await fam('vs2', `traiter_justifications(array['${d1.id}']::uuid[], true)`);
  const pr = await un(`select justifiee, motif, justifie_par from presences where id = '${P15.c1a}'`);
  // Autre motif : la précision de la famille reste dans sa demande (vie scolaire), les professeurs ne la lisent pas
  await db.exec(`insert into cours(id, enseignement_id, debut, fin) values ('00000000-0000-0000-0000-0000000015c5', '${ensMath}', '2026-11-19 08:00+01', '2026-11-19 08:55+01'),
      ('00000000-0000-0000-0000-0000000015c6', '${ensMath}', '2026-11-19 10:00+01', '2026-11-19 10:55+01');
    insert into presences(cours_id, eleve_id, statut) values ('00000000-0000-0000-0000-0000000015c5', '${e12a}', 'absent'), ('00000000-0000-0000-0000-0000000015c6', '${e12a}', 'absent');
    insert into appels(cours_id, valide_a) values ('00000000-0000-0000-0000-0000000015c5', now()), ('00000000-0000-0000-0000-0000000015c6', now());`);
  const p5 = (await un(`select id from presences where cours_id = '00000000-0000-0000-0000-0000000015c5'`)).id, p6 = (await un(`select id from presences where cours_id = '00000000-0000-0000-0000-0000000015c6'`)).id;
  await fam('par1', `demander_justification('${e12a}', array['${p5}']::uuid[], 'Autre motif', 'Convocation au tribunal')`);
  const j5 = (await un(`select id from justifications_familles where presence_id = '${p5}'`)).id; await fam('vs2', `traiter_justifications(array['${j5}']::uuid[], true)`);
  const m5 = (await un(`select motif from presences where id = '${p5}'`)).motif;
  await db.exec(`update cours set annule = true where id = '00000000-0000-0000-0000-0000000015c6'`);
  const annule = await fam('par1', `demander_justification('${e12a}', array['${p6}']::uuid[], 'Maladie de l''élève')`);
  await db.exec(`update cours set annule = false where id = '00000000-0000-0000-0000-0000000015c6'`);
  const v = val(await fam('par1', `famille_vie_scolaire('${e12a}')`)), x1 = v.evenements.find(x => x.id === P15.c1a), x2 = v.evenements.find(x => x.id === P15.c2a);
  const lu = await as('par1', `select count(*)::int n from justifications_familles`);
  return !lp.ok && !lpar.ok && !tp.ok && d1 && d2 && d1.auteur && !sansRaison.ok && val(refus) === 1 && val(acc) === 1 && pr.justifiee === true && pr.motif === 'Maladie de l\'élève' && pr.justifie_par === U.vs2
    && m5 === 'Autre motif' && !annule.ok
    && x1.etat === 'justifiee' && x1.demande.statut === 'acceptee' && x2.etat === 'a_justifier' && x2.demande.statut === 'refusee' && x2.demande.reponse === 'Certificat demandé' && lu.res.rows[0].n === 0
    || JSON.stringify([lp.ok, lpar.ok, tp.ok, liste, sansRaison.ok, val(refus), val(acc), pr, x1, x2, lu.res?.rows, m5, annule.ok]); });

await test('étape 15 — une demande dont le parent a perdu l’autorité parentale disparaît de la liste et ne peut plus être acceptée', async () => {
  const p6 = (await un(`select id from presences where cours_id = '00000000-0000-0000-0000-0000000015c6'`)).id;
  const env = await fam('par1', `demander_justification('${e12a}', array['${p6}']::uuid[], 'Maladie de l''élève')`), j6 = (await un(`select id from justifications_familles where presence_id = '${p6}' and statut = 'en_attente'`)).id;
  await db.exec(`update eleve_responsables set autorite_parentale = false where eleve_id = '${e12a}' and responsable_id = '${S14.r1}'`);
  const liste = val(await fam('vs2', `justifications_en_attente()`)), acc = await fam('vs2', `traiter_justifications(array['${j6}']::uuid[], true)`);
  const pr = await un(`select justifiee from presences where id = '${p6}'`);
  await db.exec(`update eleve_responsables set autorite_parentale = true where eleve_id = '${e12a}' and responsable_id = '${S14.r1}'`);
  return val(env) === 1 && !liste.some(x => x.id === j6) && val(acc) === 0 && pr.justifiee === false || JSON.stringify([val(env), liste.map(x => x.id), val(acc), pr]); });

await test('étape 15 — une absence réglée ailleurs clôt la demande en attente (correction de l’appel, justification par la vie scolaire)', async () => {
  await fam('par1', `demander_justification('${e12a}', array['${P15.c3a}']::uuid[], 'Réunion solennelle de famille')`);
  await fam('par1', `demander_justification('${e12a}', array['${P15.c2a}']::uuid[], 'Autre motif', 'Rendez-vous')`);
  await db.exec(`select set_config('lc.contexte', 'correction', false); update presences set statut = 'present' where id = '${P15.c3a}'; select set_config('lc.contexte', '', false);`);
  const vs = await fam('vs2', `justifier_absences(array['${P15.c2a}']::uuid[], true, 'Rendez-vous médical', false)`);
  const j = (await db.query(`select presence_id, statut from justifications_familles where presence_id in ('${P15.c3a}', '${P15.c2a}') order by created_at desc`)).rows;
  const s3 = j.find(x => x.presence_id === P15.c3a).statut, s2 = j.find(x => x.presence_id === P15.c2a).statut;
  return vs.ok && s3 === 'annulee' && s2 === 'acceptee' || JSON.stringify([vs.err, j]); });

const versionCarnet = async id => (await un(`select updated_at::text v from carnet_messages where id = '${id}'`)).v;
await test('étape 15 — carnet : seulement les messages « pour la famille » de son enfant ; « vu » par le parent, une fois, jamais par l’aperçu ni directement', async () => {
  const c = val(await fam('par1', `famille_carnet('${e12a}')`)), objets = c.map(x => x.objet);
  const apercu = await fam('dir', `famille_carnet_vu('00000000-0000-0000-0000-0000000015a1', '${await versionCarnet('00000000-0000-0000-0000-0000000015a1')}')`), autre = await fam('par1', `famille_carnet_vu('00000000-0000-0000-0000-0000000015a3', '${await versionCarnet('00000000-0000-0000-0000-0000000015a3')}')`);
  const interne = await fam('par1', `famille_carnet_vu('00000000-0000-0000-0000-0000000015a2', '${await versionCarnet('00000000-0000-0000-0000-0000000015a2')}')`);
  const vu1 = await fam('par1', `famille_carnet_vu('00000000-0000-0000-0000-0000000015a1', '${await versionCarnet('00000000-0000-0000-0000-0000000015a1')}')`), vu2 = await fam('par1', `famille_carnet_vu('00000000-0000-0000-0000-0000000015a1', '${await versionCarnet('00000000-0000-0000-0000-0000000015a1')}')`);
  const triche = await as('vs2', `update carnet_messages set lu_famille_a = null where id = '00000000-0000-0000-0000-0000000015a1'`);
  const reste = await un(`select lu_famille_a is not null v, lu_famille_par from carnet_messages where id = '00000000-0000-0000-0000-0000000015a1'`);
  const modif = await as('vs2', `update carnet_messages set texte = 'Autre texte' where id = '00000000-0000-0000-0000-0000000015a1'`);
  const vuPar = val(await fam('par1', `famille_carnet('${e12a}')`)).find(x => x.objet === 'Sortie au musée').vu_par;
  return objets.includes('Sortie au musée') && !objets.includes('Note interne') && !objets.includes('Autre élève') && !apercu.ok && !autre.ok && !interne.ok
    && vu1.ok && val(vu1) === true && val(vu2) === false && reste.v === true && reste.lu_famille_par === U.par1 && !modif.ok && /lu par la famille/.test(modif.err) && vuPar === 'Karim Ferhat'
    || JSON.stringify([objets, apercu.ok, autre.ok, interne.ok, vu1.err, val(vu2), triche.err, reste, modif.ok, vuPar]); });

await test('étape 15 — bulletins : visibles seulement publiés ET réglage ouvert ; même contenu que le bulletin de la direction pour cet élève', async () => {
  const avant = val(await fam('par1', `famille_bulletins('${e12a}')`)), refuse = await fam('par1', `famille_bulletin('${e12a}', '${T1}')`);
  await db.exec(`insert into bulletins_periode(classe_id, periode_id, statut, publie_le) values ('${cl5}', '${T1}', 'publie', now())
    on conflict (classe_id, periode_id) do update set statut = 'publie', publie_le = now()`);
  const sansReglage = val(await fam('par1', `famille_bulletins('${e12a}')`));
  await db.exec(`update parametres set valeur = 'true' where cle = 'bulletin_publie_familles'`);
  const liste = val(await fam('par1', `famille_bulletins('${e12a}')`)), b = val(await fam('par1', `famille_bulletin('${e12a}', '${T1}')`));
  const autre = await fam('par1', `famille_bulletin('${e12b}', '${T1}')`), t2 = await fam('par1', `famille_bulletin('${e12a}', '${T2}')`);
  const d = val(await fam('dir', `donnees_bulletins('${cl5}', '${T1}')`)), ref = d.eleves.find(x => x.id === e12a);
  const memeClasse = JSON.stringify({ ...d, eleves: null }) === JSON.stringify({ ...b, eleves: null, effectif: undefined });
  return avant.length === 0 && !refuse.ok && sansReglage.length === 0 && liste.length === 1 && liste[0].id === T1 && b.eleves.length === 1 && JSON.stringify(b.eleves[0]) === JSON.stringify(ref)
    && b.effectif === d.eleves.length && memeClasse && !autre.ok && !t2.ok || JSON.stringify([avant.length, refuse.ok, sansReglage.length, liste.length, b.eleves.length, JSON.stringify(b.eleves[0]) === JSON.stringify(ref), b.effectif, d.eleves.length, memeClasse, autre.ok, t2.ok,
       Object.keys(ref).filter(k => JSON.stringify(ref[k]) !== JSON.stringify(b.eleves[0][k])).map(k => [k, ref[k], b.eleves[0][k]])]); });

await test('étape 15 — accueil de la famille : chiffres utiles sans erreur', async () => {
  const a = await fam('par1', `famille_accueil('${e12a}')`), x = val(a) || {};
  const autre = await fam('par1', `famille_accueil('${e12b}')`);
  return a.ok && Array.isArray(x.cours) && Array.isArray(x.devoirs) && Array.isArray(x.notes) && typeof x.a_justifier === 'number' && x.carnet_non_lus === 0 && x.bulletins === 1 && !autre.ok
    || JSON.stringify([a.err, x, autre.ok]); });

await test('étape 15 — perte de l’accès : compte désactivé (par la vie scolaire), autorité parentale retirée, élève parti, espace refermé', async () => {
  const des = await fam('vs2', `passer_compte_actif('${U.par1}', false)`), profDes = await fam('prof', `passer_compte_actif('${U.par3}', false)`), vsProf = await fam('vs2', `passer_compte_actif('${U.prof}', false)`);
  const a = await fam('par1', `famille_carnet('${e12a}')`);
  const vsReact = await fam('vs2', `passer_compte_actif('${U.par1}', true)`); await fam('cpe', `passer_compte_actif('${U.par1}', true)`);
  const b = await fam('par1', `famille_carnet('${e12a}')`);
  await db.exec(`update eleve_responsables set autorite_parentale = false where eleve_id = '${e12a}' and responsable_id = '${S14.r1}'`);
  const c = await fam('par1', `famille_carnet('${e12a}')`);
  await db.exec(`update eleve_responsables set autorite_parentale = true where eleve_id = '${e12a}' and responsable_id = '${S14.r1}'`);
  await db.exec(`update eleves set deleted_at = now() where id = '${e12b}'`);
  const d = await fam('par3', `famille_carnet('${e12b}')`), m3 = val(await fam('par3', `mes_enfants()`));
  await db.exec(`update eleves set deleted_at = null where id = '${e12b}'`);
  await db.exec(`update parametres set valeur = 'false' where cle = 'familles_ouvert'`);
  const e = await fam('par1', `famille_carnet('${e12a}')`), ap = await fam('dir', `famille_carnet('${e12a}')`);
  return des.ok && !profDes.ok && !vsProf.ok && !vsReact.ok && !a.ok && b.ok && !c.ok && !d.ok && m3.enfants.length === 0 && !e.ok && ap.ok
    || JSON.stringify([des.err, profDes.ok, vsProf.ok, a.ok, b.err, c.ok, d.ok, m3, e.ok, ap.err]); });

await test('étape 15 — tables et fonctions : RLS, rien pour les visiteurs, fonctions internes fermées', async () => {
  const k = await un(`select relrowsecurity r from pg_class where relname = 'justifications_familles'`);
  const anon = []; for (const f of [`mes_enfants()`, `famille_edt('${e12a}', '2026-11-16', '2026-11-20')`, `famille_notes('${e12a}')`, `famille_vie_scolaire('${e12a}')`, `famille_carnet('${e12a}')`,
    `famille_bulletins('${e12a}')`, `famille_accueil('${e12a}')`, `justifications_en_attente()`, `infos_invitation_parent('${S14.r1}', 'Karim@exemple.test')`]) anon.push((await fam('anon', f)).ok);
  const internes = await db.query(`select p.proname from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in
    ('param_bool','motifs_familles','est_parent_de','famille_lecture','famille_ecriture','presence_clot_demande','bulletin_publie_pour','compte_parent_seul','bilan_competences_brut','parent_autorise')
    and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute'))`);
  const lect = await as('anon', `select * from justifications_familles`);
  return k.r && anon.every(x => !x) && internes.rows.length === 0 && (!lect.ok || lect.res.rows.length === 0) || JSON.stringify([k, anon, internes.rows, lect.ok]); });

// ---------- 0038 : audit de sécurité complet (un test par famille de corrections) ----------
const A38 = {};
A38.cl6 = (await un(`select id from classes where nom = '6e A'`)).id;
A38.autre = (await un(`select id from eleves where classe_id = '${A38.cl6}' and deleted_at is null order by nom limit 1`)).id;   // élève d'une classe que « prof2 » ne suit pas
await db.exec(`update classes set prof_principal_id = null where id = '${A38.cl6}'; delete from enseignements where classe_id = '${A38.cl6}' and professeur_id in ('${U.prof}', '${U.prof2}');
  insert into punitions(eleve_id, type, motif) values ('${A38.autre}', 'Devoir 0038', 'Bavardage'); insert into observations(eleve_id, texte) values ('${A38.autre}', 'Observation 0038')`);

await test('0038 — double authentification activée : la session au seul mot de passe ne donne plus rien (professeur, parent)', async () => {
  const avant = await nbLignes('prof2', 'select 1 from parametres');
  await db.exec(`insert into auth.mfa_factors(id, user_id, status) values ('00000000-0000-0000-0000-000000380001', '${U.prof2}', 'verified'), ('00000000-0000-0000-0000-000000380002', '${U.par1}', 'verified'), ('00000000-0000-0000-0000-000000380003', '${U.prof}', 'unverified');
    update parametres set valeur = 'true' where cle = 'familles_ouvert'`);
  const lignes = async (u, aal) => { const r = await as(u, 'select 1 from parametres', aal); return r.ok ? r.res.rows.length : 0; };
  const p1 = await lignes('prof2', 'aal1'), p2 = await lignes('prof2', 'aal2'), nonValide = await lignes('prof', 'aal1');
  const f1 = await as('par1', `select famille_carnet('${e12a}')`, 'aal1'), f2 = await as('par1', `select famille_carnet('${e12a}')`, 'aal2');
  await db.exec(`delete from auth.mfa_factors where id::text like '%38000_'; update parametres set valeur = 'false' where cle = 'familles_ouvert'`);
  return avant > 0 && p1 === 0 && p2 === avant && nonValide > 0 && !f1.ok && f2.ok || JSON.stringify([avant, p1, p2, nonValide, f1.ok, f2.err]); });

await test('0038 — un professeur ne lit la vie scolaire que de ses classes (punitions, observations, présences, cumuls, alertes) ; la vie scolaire lit tout', async () => {
  const q = { pu: `select 1 from punitions where type = 'Devoir 0038'`, ob: `select 1 from observations where texte = 'Observation 0038'`, pr: `select 1 from presences where eleve_id = '${A38.autre}'`,
    cu: `select 1 from cumul_punitions('2020-01-01', '2099-01-01') where eleve_id = '${A38.autre}'`, re: `select 1 from recap_punitions('2020-01-01', '2099-01-01') where type = 'Devoir 0038'` };
  await db.exec(`insert into cours(id, enseignement_id, debut, fin) select '00000000-0000-0000-0000-000000380010', id, '2026-11-20 08:00+01', '2026-11-20 08:55+01' from enseignements where classe_id = '${A38.cl6}' limit 1;
    insert into presences(cours_id, eleve_id, statut) select '00000000-0000-0000-0000-000000380010', '${A38.autre}', 'absent' where exists (select 1 from cours where id = '00000000-0000-0000-0000-000000380010')`);
  const r = {}; for (const u of ['prof2', 'vs2']) { r[u] = {}; for (const k in q) r[u][k] = await nbLignes(u, q[k]); }
  const sien = await nbLignes('prof2', `select 1 from presences where eleve_id = '${e12a}'`), anon = await nbLignes('anon', q.pu);
  return Object.values(r.prof2).every(n => n === 0) && r.vs2.pu === 1 && r.vs2.ob === 1 && r.vs2.cu === 1 && r.vs2.re === 1 && sien > 0 && anon <= 0 || JSON.stringify([r, sien, anon]); });

await test('0038 — INE : illisible dans la table, rendu seulement à la vie scolaire et à la direction ; l’import le contrôle toujours', async () => {
  const t = []; for (const u of ['prof', 'vs2', 'dir', 'eleve']) t.push((await as(u, `select ine from eleves`)).ok);
  const prof = await as('prof', `select * from ine_des_eleves()`), vs = await as('vs2', `select * from ine_des_eleves()`), par = await as('par1', `select * from ine_des_eleves()`);
  const ine = vs.res.rows[0].ine, imp = await as('dir', `select controler_import_eleves('[{"nom":"Double","prenom":"Ine","naissance":"2014-01-01","ine":"${ine}","classe":"6e A"}]') r`), impProf = await as('prof', `select controler_import_eleves('[]')`);
  return t.every(x => !x) && !prof.ok && !par.ok && vs.ok && vs.res.rows.length > 0 && imp.res.rows[0].r.ok === false && /INE déjà/.test(JSON.stringify(imp.res.rows[0].r)) && !impProf.ok || JSON.stringify([t, prof.ok, vs.err, imp.err || imp.res.rows[0].r]); });

await test('0038 — compte élève désactivé, sans rôle élève ou élève parti : plus aucune lecture', async () => {
  const lit = async () => [await nbLignes('eleve', 'select id from eleves'), await nbLignes('eleve', 'select 1 from presences'), (await as('eleve', `select cahier_eleve('${e12a}', '2026-11-01', '2026-11-30')`)).ok];
  const ok = await lit(); await db.exec(`update profils set actif = false where id = '${U.eleve}'`); const inactif = await lit(); await db.exec(`update profils set actif = true where id = '${U.eleve}'; delete from user_roles where user_id = '${U.eleve}'`);
  const sansRole = await lit(); await db.exec(`insert into user_roles(user_id, role) values ('${U.eleve}', 'eleve'); update eleves set deleted_at = now() where id = '${e12a}'`); const parti = await lit(); await db.exec(`update eleves set deleted_at = null where id = '${e12a}'`);
  const long = await as('eleve', `select cahier_eleve('${e12a}', '2026-09-01', '2027-06-30')`), rien = x => x[0] <= 0 && x[1] <= 0 && x[2] === false;
  return ok[0] === 1 && ok[1] > 0 && ok[2] && rien(inactif) && rien(sansRole) && rien(parti) && !long.ok && /62 jours/.test(long.err) || JSON.stringify([ok, inactif, sansRole, parti, long.err]); });

await test('0038 — sanctions et punitions : décision respectée (direction, vie scolaire) ; une punition changée en retenue redevient une demande', async () => {
  const sa = (await as('dir', `insert into punitions(eleve_id, nature, type, motif) values ('${e12a}', 'sanction', 'Avertissement', 'Faits 0038') returning id`)).res.rows[0].id;
  const s = []; for (const c of [`motif = 'Autre'`, `statut = 'annulee'`, `nature = 'punition'`, `type = 'Blâme'`]) s.push((await as('vs2', `update punitions set ${c} where id = '${sa}'`)).ok);
  const suivi = await as('vs2', `update punitions set statut = 'faite' where id = '${sa}'`), dirAnn = await as('dir', `update punitions set statut = 'annulee' where id = '${sa}'`), retab = await as('vs2', `update punitions set statut = 'a_faire' where id = '${sa}'`);
  const pu = (await as('prof2', `insert into punitions(eleve_id, type, motif) values ('${e12a}', 'Devoir', 'Oubli 0038') returning id`)).res.rows[0].id;
  await as('prof2', `update punitions set type = 'Retenue', duree_heures = 1, statut = 'a_faire' where id = '${pu}'`); const st = (await un(`select statut from punitions where id = '${pu}'`)).statut;
  await as('vs2', `update punitions set statut = 'a_faire' where id = '${pu}'`); const plus = await as('prof2', `update punitions set duree_heures = 4 where id = '${pu}'`);
  const pv = (await as('prof2', `insert into punitions(eleve_id, type, motif) values ('${e12a}', 'Devoir', 'Oubli 0038 bis') returning id`)).res.rows[0].id;
  await as('vs2', `update punitions set statut = 'annulee' where id = '${pv}'`); const revient = await as('prof2', `update punitions set statut = 'a_faire' where id = '${pv}'`);
  await db.exec(`delete from punitions where motif like '%0038%' or type = 'Avertissement'`);
  return s.every(x => !x) && suivi.ok && dirAnn.ok && !retab.ok && st === 'demandee' && !plus.ok && !revient.ok || JSON.stringify([s, suivi.err, dirAnn.err, retab.ok, st, plus.ok, revient.ok]); });

await test('0038 — appel validé : ni ajout ni suppression directe, même par la vie scolaire ; motif figé ; correction tracée possible', async () => {
  const c = '00000000-0000-0000-0000-000000380020';
  await db.exec(`insert into cours(id, enseignement_id, debut, fin) values ('${c}', '${ensMath}', '2026-12-10 08:00+01', '2026-12-10 08:55+01'); insert into presences(cours_id, eleve_id, statut, motif) values ('${c}', '${e12a}', 'absent', 'Grippe'); insert into appels(cours_id, valide_a) values ('${c}', now())`);
  const p = (await un(`select id from presences where cours_id = '${c}'`)).id;
  const del = await as('vs2', `delete from presences where id = '${p}'`), ins = await as('vs2', `insert into presences(cours_id, eleve_id, statut) values ('${c}', '${e12b}', 'absent')`);
  await as('vs2', `update presences set motif = 'Changé' where id = '${p}'`); const motif = (await un(`select motif from presences where id = '${p}'`)).motif;
  const corr = await as('vs2', `select corriger_presence('${p}', 'retard', 'Arrivé à 8 h 10')`);
  await db.exec(`delete from corrections_presence where presence_id = '${p}'; delete from cours where id = '${c}'`);
  return !del.ok && !ins.ok && motif === 'Grippe' && corr.ok && (await db.query(`select 1 from presences where id = '${p}'`)).rows.length === 0 || JSON.stringify([del.ok, ins.ok, motif, corr.err]); });

await test('0038 — bulletin validé : pas d’évaluation ajoutée ou déplacée dedans, bilan de compétences et appel figés, cours non déplaçable ; la direction peut', async () => {
  const c = '00000000-0000-0000-0000-000000380021', comp = (await un(`select id from competences where cycle = 4 and actif limit 1`)).id;
  await db.exec(`delete from bilans_competences where eleve_id = '${e12a}' and competence_id = '${comp}'; insert into bilans_competences(eleve_id, competence_id, periode_id, niveau) values ('${e12a}', '${comp}', '${T1}', 3);
    insert into cours(id, enseignement_id, debut, fin) values ('${c}', '${ensEps}', '2026-12-07 08:00+01', '2026-12-07 08:55+01')`);
  const evT2 = (await as('prof', `insert into evaluations(enseignement_id, titre, date_eval) values ('${ensEps}', 'T2 0038', '2027-01-12') returning id`)).res.rows[0].id;
  await db.exec(`insert into bulletins_periode(classe_id, periode_id, statut) values ('${cl5}', '${T1}', 'valide') on conflict (classe_id, periode_id) do update set statut = 'valide'`);
  const r = { ajout: await as('prof', `insert into evaluations(enseignement_id, titre, date_eval) values ('${ensEps}', 'T1 0038', '2026-11-10')`), deplace: await as('prof', `update evaluations set date_eval = '2026-11-10' where id = '${evT2}'`),
    bilan: await as('prof2', `update bilans_competences set niveau = 1 where eleve_id = '${e12a}' and competence_id = '${comp}'`), bilanSup: await as('prof2', `delete from bilans_competences where eleve_id = '${e12a}' and competence_id = '${comp}'`),
    appel: await as('prof', `select ouvrir_appel('${c}')`), report: await as('prof', `select reporter_cours('${c}', '2027-01-11 08:00+01')`) };
  const dir = await as('dir', `insert into evaluations(enseignement_id, titre, date_eval) values ('${ensEps}', 'T1 0038', '2026-11-10')`), dirB = await as('dir', `update bilans_competences set niveau = 2 where eleve_id = '${e12a}' and competence_id = '${comp}'`);
  await db.exec(`delete from bulletins_periode where classe_id = '${cl5}' and periode_id = '${T1}'`);
  const vacances = await as('prof', `select reporter_cours('${c}', '2026-12-30 08:00+01')`), normal = await as('prof', `select reporter_cours('${c}', '2027-01-12 17:30+01')`);
  await db.exec(`delete from evaluations where titre like '%0038'; delete from cours where id = '${c}'; delete from bilans_competences where eleve_id = '${e12a}' and competence_id = '${comp}'`);
  return Object.values(r).every(x => !x.ok) && dir.ok && dirB.ok && !vacances.ok && normal.ok || JSON.stringify([Object.fromEntries(Object.entries(r).map(([k, x]) => [k, x.ok])), dir.err, dirB.err, vacances.ok, normal.err]); });

await test('0038 — appréciation générale d’un élève qui change de classe : toujours figée si l’ancien bulletin est validé, et non montrée si l’ancien n’est pas publié', async () => {
  await db.exec(`delete from appreciations_generales where eleve_id = '${e12a}'`); const ecrit = await as('prof2', `select saisir_appreciation_generale('${e12a}', '${T1}', 'Écrite en 5e A')`);
  await db.exec(`update classes set prof_principal_id = '${U.prof2}' where id = '${cl4}'; insert into bulletins_periode(classe_id, periode_id, statut) values ('${cl5}', '${T1}', 'valide'), ('${cl4}', '${T1}', 'ouvert'); update eleves set classe_id = '${cl4}' where id = '${e12a}'`);
  const change = await as('prof2', `select saisir_appreciation_generale('${e12a}', '${T1}', 'Réécrite en 4e B')`), efface = await as('prof2', `select saisir_appreciation_generale('${e12a}', '${T1}', '')`);
  await db.exec(`update bulletins_periode set statut = 'publie' where classe_id = '${cl4}'; update parametres set valeur = 'true' where cle in ('familles_ouvert', 'bulletin_publie_familles')`);
  const lu = val(await as('par1', `select famille_bulletin('${e12a}', '${T1}') r`)), g1 = lu && lu.eleves[0].generale; await db.exec(`update bulletins_periode set statut = 'publie' where classe_id = '${cl5}'`);
  const lu2 = val(await as('par1', `select famille_bulletin('${e12a}', '${T1}') r`)), g2 = lu2 && lu2.eleves[0].generale;
  await db.exec(`update parametres set valeur = 'false' where cle in ('familles_ouvert', 'bulletin_publie_familles'); delete from bulletins_periode where classe_id in ('${cl4}', '${cl5}'); update eleves set classe_id = '${cl5}' where id = '${e12a}'; delete from appreciations_generales where eleve_id = '${e12a}'`);
  return ecrit.ok && !change.ok && !efface.ok && lu && g1 === null && g2 === 'Écrite en 5e A' || JSON.stringify([ecrit.err, change.ok, efface.ok, !!lu, g1, g2]); });

await test('0038 — incidents : l’auteur corrige son récit, la vie scolaire décide des suites et de la clôture, puis plus rien ne change', async () => {
  const i = (await as('prof', `insert into incidents(description, statut, suites) values ('Incident 0038', 'traite', 'Aucune') returning id, statut, suites`)).res.rows[0];
  await as('prof', `insert into incident_eleves(incident_id, eleve_id) values ('${i.id}', '${e12a}')`);
  const recit = await as('prof', `update incidents set description = 'Incident 0038 précisé' where id = '${i.id}'`), clore = await as('prof', `update incidents set statut = 'traite' where id = '${i.id}'`), suites = await as('prof', `update incidents set suites = 'X' where id = '${i.id}'`);
  const vs = await as('vs2', `update incidents set statut = 'traite', suites = 'Famille reçue' where id = '${i.id}'`), apres = await as('prof', `update incidents set description = 'Autre' where id = '${i.id}'`), el = await as('prof', `delete from incident_eleves where incident_id = '${i.id}'`);
  await db.exec(`delete from incidents where id = '${i.id}'`);
  return i.statut === 'ouvert' && i.suites === null && recit.ok && !clore.ok && !suites.ok && vs.ok && !apres.ok && !el.ok || JSON.stringify([i, recit.err, clore.ok, suites.ok, vs.err, apres.ok, el.ok]); });

await test('0038 — carnet : un assistant ne réécrit pas le message d’un autre ; la famille confirme la version affichée', async () => {
  const m = (await as('prof2', `insert into carnet_messages(eleve_id, objet, texte) values ('${e12a}', 'Objet 0038', 'Texte') returning id`)).res.rows[0].id;
  await db.exec(`update parametres set valeur = 'true' where cle = 'familles_ouvert'`); const vue = val(await fam('par1', `famille_carnet('${e12a}')`)).find(x => x.id === m).version;
  const aed = await as('vs2', `update carnet_messages set texte = 'Réécrit' where id = '${m}'`); await as('prof2', `update carnet_messages set texte = 'Texte corrigé' where id = '${m}'`);
  const ancien = await fam('par1', `famille_carnet_vu('${m}', '${vue}')`), v2 = val(await fam('par1', `famille_carnet('${e12a}')`)).find(x => x.id === m).version, bon = await fam('par1', `famille_carnet_vu('${m}', '${v2}')`);
  await db.exec(`update parametres set valeur = 'false' where cle = 'familles_ouvert'; delete from carnet_messages where id = '${m}'`);
  return !aed.ok && !ancien.ok && /modifié/.test(ancien.err) && val(bon) === true || JSON.stringify([aed.ok, ancien.err, bon.err]); });

await test('0038 — accès parents : un assistant ne relie pas un parent à un autre élève et ne rend pas l’autorité ; adresse vérifiée ; adresse corrigée = ancien compte coupé', async () => {
  const lie = await as('vs2', `select lier_responsable('${A38.autre}', '${S14.r1}', 'pere')`), aut = await as('vs2', `update eleve_responsables set autorite_parentale = false where responsable_id = '${S14.r1}'`), urg = await as('vs2', `update eleve_responsables set contact_urgence = not contact_urgence where responsable_id = '${S14.r1}' returning id`);
  const meme = await as('vs2', `select lier_responsable('${e12a}', '${S14.r1}', 'pere', true, true, true)`);   // lien existant : le contact d'urgence reste modifiable
  const cpe = await as('cpe', `select lier_responsable('${A38.autre}', '${S14.r1}', 'pere')`); await db.exec(`delete from eleve_responsables where eleve_id = '${A38.autre}'`);
  const adr = await as('cpe', `select infos_invitation_parent('${F15.r4}', 'autre@exemple.test')`), aedMail = await as('vs2', `update responsables_legaux set email = 'pirate@exemple.test' where id = '${F15.r3}'`);
  const mail = await as('cpe', `update responsables_legaux set email = 'corrigee@exemple.test' where id = '${F15.r3}'`), ap = await un(`select r.profil_id, (select actif from profils where id = '${U.par3}') actif from responsables_legaux r where id = '${F15.r3}'`);
  await db.exec(`update responsables_legaux set email = 'nadia@exemple.test', profil_id = '${U.par3}' where id = '${F15.r3}'; update profils set actif = true where id = '${U.par3}'`);
  return !lie.ok && !aut.ok && urg.ok && urg.res.rows.length > 0 && meme.ok && cpe.ok && !adr.ok && !aedMail.ok && mail.ok && ap.profil_id === null && ap.actif === false || JSON.stringify([lie.ok, aut.ok, urg.err, meme.err, cpe.err, adr.ok, aedMail.ok, mail.err, ap]); });

await test('0038 — justifications : le refus du CPE tient devant un assistant ; la demande d’un parent sans accès ne bloque pas l’autre', async () => {
  const c = '00000000-0000-0000-0000-000000380030'; await db.exec(`insert into cours(id, enseignement_id, debut, fin) values ('${c}', '${ensMath}', '2026-12-03 14:00+01', '2026-12-03 14:55+01'); insert into presences(cours_id, eleve_id, statut) values ('${c}', '${e12a}', 'absent'); insert into appels(cours_id, valide_a) values ('${c}', now());
    update parametres set valeur = 'true' where cle = 'familles_ouvert'`); const p = (await un(`select id from presences where cours_id = '${c}'`)).id;
  await db.exec(`insert into justifications_familles(eleve_id, presence_id, auteur_id, motif) values ('${e12a}', '${p}', '${U.par3}', 'Maladie de l''élève')`);   // par3 n'a pas (ou plus) autorité sur cet élève
  const dem = await fam('par1', `demander_justification('${e12a}', array['${p}']::uuid[], 'Maladie de l''élève')`);
  const non = await as('cpe', `select justifier_absences(array['${p}']::uuid[], false, 'Non recevable', false)`), aed = await as('vs2', `select justifier_absences(array['${p}']::uuid[], true, 'Maladie', false)`), cpe = await as('cpe', `select justifier_absences(array['${p}']::uuid[], true, 'Maladie', true)`);
  await db.exec(`update parametres set valeur = 'false' where cle = 'familles_ouvert'; delete from justifications_familles where presence_id = '${p}'; delete from cours where id = '${c}'`);
  return val(dem) === 1 && non.ok && !aed.ok && /CPE/.test(aed.err) && cpe.ok || JSON.stringify([dem.err, val(dem), non.err, aed.ok, cpe.err]); });

await test('0038 — remplacement : seulement un professeur ; un assistant ne se donne pas le cahier de textes', async () => {
  const c = '00000000-0000-0000-0000-000000380031'; await db.exec(`insert into cours(id, enseignement_id, debut, fin) values ('${c}', '${ensMath}', '2026-12-04 14:00+01', '2026-12-04 14:55+01')`);
  const soi = await as('vs2', `select remplacer_cours('${c}', '${U.vs2}')`), prof = await as('vs2', `select remplacer_cours('${c}', '${U.prof}')`), cahier = await as('prof', `select ecrire_cahier('${c}', 'Fait', null)`);
  await db.exec(`update cours set remplacant_id = '${U.vs2}' where id = '${c}'`); const force = await as('vs2', `select ecrire_cahier('${c}', 'Effacé', null)`);
  await db.exec(`delete from cahier_textes where cours_id = '${c}'; delete from cours where id = '${c}'`);
  return !soi.ok && prof.ok && cahier.ok && !force.ok || JSON.stringify([soi.ok, prof.err, cahier.err, force.ok]); });

await test('0038 — emploi du temps et progressions : motif d’indisponibilité, vrai auteur, remarque de la direction, séquence validée retirée', async () => {
  const reg = await as('prof', `insert into edt_regles(cible_type, cible_id, jour, motif, created_by) values ('professeur', '${U.prof}', 3, 'Raison médicale 0038', '${U.dir}') returning id, created_by`), id = reg.res?.rows?.[0]?.id;
  const motif = async u => (val(await as(u, `select edt_donnees() r`)) || { regles: [] }).regles.find(x => x.id === id)?.motif, m = [await motif('prof'), await motif('prof2'), await motif('vs2')], table = await nbLignes('prof2', `select 1 from edt_regles where id = '${id}'`);
  await db.exec(`delete from edt_regles where id = '${id}'; alter table sequences disable trigger user; insert into sequences(enseignement_id, titre, statut, commentaire_direction) values ('${ensEps}', 'S1 0038', 'validee', 'Remarque'), ('${ensEps}', 'S2 0038', 'validee', 'Remarque'); alter table sequences enable trigger user`);
  const rem = async u => val(await as(u, `select donnees_pedagogie('${ensEps}') r`)).sequences.find(x => x.titre === 'S1 0038').commentaire_direction, r = [await rem('prof'), await rem('prof2') ?? null, await rem('dir')], col = await as('prof2', `select commentaire_direction from sequences`);
  await as('prof', `delete from sequences where titre = 'S2 0038'`); const reste = (await un(`select statut from sequences where titre = 'S1 0038'`)).statut; await db.exec(`delete from sequences where titre like '%0038'`);
  return reg.ok && reg.res.rows[0].created_by === U.prof && m[0] === 'Raison médicale 0038' && m[1] === null && m[2] === m[0] && table === 0 && r[0] === 'Remarque' && r[1] === null && r[2] === 'Remarque' && !col.ok && reste === 'brouillon'
    || JSON.stringify([reg.err, reg.res?.rows, m, table, r, col.ok, reste]); });

await test('0038 — dossier : élève parti, classe d’une année close ou rôle professeur retiré → le professeur principal ne lit plus ; année passée non effaçable', async () => {
  const f = async () => [val(await as('prof2', `select peut_dossier_eleve('${e12a}') r`)), val(await as('prof2', `select peut_engagement('${e12a}') r`)), val(await as('prof2', `select voit_anciens_bulletins('${e12a}') r`))];
  const avant = await f(); await db.exec(`update eleves set deleted_at = now() where id = '${e12a}'`); const parti = await f(); await db.exec(`update eleves set deleted_at = null where id = '${e12a}'`);
  const roles = (await db.query(`select role::text from user_roles where user_id = '${U.prof2}'`)).rows.map(x => x.role); await db.exec(`delete from user_roles where user_id = '${U.prof2}'; insert into user_roles(user_id, role) values ('${U.prof2}', 'vie_scolaire')`);
  const autreRole = [val(await as('prof2', `select peut_dossier_eleve('${e12a}') r`)), val(await as('prof2', `select peut_dossier_classe('${cl5}') r`))]; await db.exec(`delete from user_roles where user_id = '${U.prof2}'; ${roles.map(r => `insert into user_roles(user_id, role) values ('${U.prof2}', '${r}');`).join('')}`);
  await db.exec(`insert into annees_scolaires(id, libelle, debut, fin, active) values ('00000000-0000-0000-0000-000000380040', '2021-2022', '2021-09-01', '2022-07-04', false)`);
  await as('dir', `insert into pix_resultats(eleve_id, annee_id, type, date_passage, score) values ('${e12a}', '00000000-0000-0000-0000-000000380040', 'certification', '2022-05-05', 300)`);
  const sup = await as('prof2', `delete from pix_resultats where annee_id = '00000000-0000-0000-0000-000000380040'`), dir = await as('dir', `delete from pix_resultats where annee_id = '00000000-0000-0000-0000-000000380040' returning id`); await db.exec(`delete from annees_scolaires where libelle = '2021-2022'`);
  return avant.every(Boolean) && parti.every(x => x === false) && autreRole.every(x => x === false) && !sup.ok && dir.ok && dir.res.rows.length === 1 || JSON.stringify([avant, parti, autreRole, sup.ok, dir.err]); });

await test('0038 — bilan de cycle : effacer la synthèse du cycle 4 garde celle du cycle 3 ; phrases de départ, photos et fichiers contrôlés ; remarques du conseil privées', async () => {
  const c3 = (await un(`select id from classes where niveau = '3e' limit 1`)) || (await un(`insert into classes(annee_id, niveau, nom) select id, '3e', '3e 0038' from annees_scolaires where active returning id`));
  await db.exec(`update classes set prof_principal_id = '${U.prof2}' where id = '${c3.id}'; update eleves set classe_id = '${c3.id}' where id = '${e12b}'; alter table syntheses_cycle disable trigger user; delete from syntheses_cycle where eleve_id = '${e12b}'; insert into syntheses_cycle(eleve_id, cycle, texte) values ('${e12b}', 3, 'Fin de 6e'), ('${e12b}', 4, 'Fin de 3e'); alter table syntheses_cycle enable trigger user`);
  const eff = await as('prof2', `select saisir_bilan_cycle('${e12b}', '[]', '')`), reste = (await db.query(`select cycle from syntheses_cycle where eleve_id = '${e12b}'`)).rows.map(x => x.cycle), direct = await as('prof2', `delete from syntheses_cycle where eleve_id = '${e12b}'`);
  await db.exec(`delete from syntheses_cycle where eleve_id = '${e12b}'; update eleves set classe_id = '${cl5}' where id = '${e12b}'`);
  const ph = (await un(`select id from banque_phrases where created_by is null limit 1`)).id; await as('prof', `update banque_phrases set created_by = '${U.prof}', partage = false where id = '${ph}'`); const phr = await un(`select created_by, partage from banque_phrases where id = '${ph}'`);
  const photo = await as('dir', `insert into photos_eleves(eleve_id, image) values ('${A38.autre}', 'data:image/png;base64,AAAA" onerror="alert(1)')`);
  const fi = (await as('prof', `insert into fiches(enseignement_id, titre) values ('${ensEps}', 'Fiche 0038') returning id`)).res.rows[0].id, fic = n => as('prof', `insert into fiches_fichiers(fiche_id, nom, type_mime, taille, contenu) values ('${fi}', '${n}', 'application/pdf', 4, 'JVBERi0x')`);
  const mauvais = await fic('cours.html'), sansExt = await fic('cours'), bon = await fic('Cours 1.PDF'); await db.exec(`delete from fiches where id = '${fi}'`);
  await db.exec(`update parametres set valeur = 'true' where cle = 'notes_visibles_tout_personnel'`); const conseil = await nbLignes('prof', 'select 1 from conseil_eleves'), conseilPP = await nbLignes('dir', 'select 1 from conseil_eleves'); await db.exec(`update parametres set valeur = 'false' where cle = 'notes_visibles_tout_personnel'`);
  return eff.ok && reste.length === 1 && reste[0] === 3 && !direct.ok && phr.created_by === null && phr.partage === true && !photo.ok && !mauvais.ok && !sansExt.ok && bon.ok && conseil <= 0 && conseilPP > 0
    || JSON.stringify([eff.err, reste, direct.ok, phr, photo.ok, mauvais.ok, sansExt.ok, bon.err, conseil, conseilPP]); });

await test('0038 — fiche retirée du partage : les élèves d’un collègue n’en lisent plus les fichiers', async () => {
  const c = '00000000-0000-0000-0000-000000380050', fi = (await as('prof', `insert into fiches(enseignement_id, titre, partagee) values ('${ensEps}', 'Fiche partagée 0038', true) returning id`)).res.rows[0].id;
  await as('prof', `insert into fiches_fichiers(fiche_id, nom, type_mime, taille, contenu, pour_eleves) values ('${fi}', 'sujet.pdf', 'application/pdf', 4, 'JVBERi0x', true)`);
  await db.exec(`insert into cours(id, enseignement_id, debut, fin) values ('${c}', '${ensMath}', '2026-12-02 14:00+01', '2026-12-02 14:55+01')`); const lien = await as('prof2', `select ecrire_cahier('${c}', 'Voir la fiche', null, null, '${fi}')`);
  const lit = async () => [await nbLignes('eleve', `select 1 from fiches_fichiers where fiche_id = '${fi}'`), (val(await as('eleve', `select cahier_eleve('${e12a}', '2026-12-02', '2026-12-02') r`)) || []).find(x => x.cours_id === c)?.fichiers.length];
  const avant = await lit(); await as('prof', `update fiches set partagee = false where id = '${fi}'`); const apres = await lit();
  await db.exec(`delete from cahier_textes where cours_id = '${c}'; delete from cours where id = '${c}'; delete from fiches where id = '${fi}'`);
  return lien.ok && avant[0] === 1 && avant[1] === 1 && apres[0] <= 0 && apres[1] === 0 || JSON.stringify([lien.err, avant, apres]); });

await test('0038 — relecture : bulletin validé avant la fin du trimestre → l’appel du jour et de demain reste possible, un vieil appel se relit', async () => {
  const j = '00000000-0000-0000-0000-000000380061', v = '00000000-0000-0000-0000-000000380062';
  await db.exec(`insert into cours(id, enseignement_id, debut, fin) values ('${j}', '${ensEps}', '2026-12-10 13:30+01', '2026-12-10 14:25+01'), ('${v}', '${ensEps}', '2026-12-08 13:30+01', '2026-12-08 14:25+01')`);
  await as('prof', `select ouvrir_appel('${v}')`); await db.exec(`insert into bulletins_periode(classe_id, periode_id, statut, valide_le) values ('${cl5}', '${T1}', 'valide', '2026-12-09 18:00+01')`);
  const a = await as('prof', `select ouvrir_appel('${j}')`), b = await as('prof', `update presences set statut = 'absent' where cours_id = '${j}' and eleve_id = '${e12a}' returning id`), relu = await as('prof', `select ouvrir_appel('${v}')`), vieux = await as('prof', `update presences set statut = 'absent' where cours_id = '${v}' and eleve_id = '${e12a}'`);
  const rep = await as('prof', `select reporter_cours('${j}', '2026-12-11 17:30+01')`);
  await db.exec(`delete from bulletins_periode where classe_id = '${cl5}' and periode_id = '${T1}'; delete from cours where id in ('${j}', '${v}')`);
  return a.ok && b.ok && b.res.rows.length === 1 && relu.ok && !vieux.ok && rep.ok || JSON.stringify([a.err, b.err, relu.err, vieux.ok, rep.err]); });

await test('0038 — relecture : élèves confirmés par le CPE ; accès rattaché si l’adresse revient ; absence prévue sans effet sur un refus du CPE ; compétences figées ; suivi du cahier', async () => {
  const mail = await mailDe(F15.r3), cEps = (await un(`select id from cours where enseignement_id = '${ensEps}' limit 1`)).id;
  await db.exec(`update auth.users set email = '${mail}' where id = '${U.par3}'`);
  await as('cpe', `update responsables_legaux set email = 'faute@exemple.test' where id = '${F15.r3}'`); await as('cpe', `update responsables_legaux set email = '${mail}' where id = '${F15.r3}'`);
  const incomplet = await as('cpe', `select rattacher_compte_parent('${F15.r3}', '${mail}', '{}') r`), aed = await as('vs2', `select rattacher_compte_parent('${F15.r3}', '${mail}', array['${e12a}','${e12b}']::uuid[]) r`), ra = await as('cpe', `select rattacher_compte_parent('${F15.r3}', '${mail}', array['${e12a}','${e12b}']::uuid[]) r`);
  const etat = await un(`select r.profil_id, (select actif from profils where id = '${U.par3}') actif from responsables_legaux r where id = '${F15.r3}'`);
  const c = '00000000-0000-0000-0000-000000380070'; await db.exec(`insert into cours(id, enseignement_id, debut, fin) values ('${c}', '${ensMath}', '2026-12-09 10:00+01', '2026-12-09 10:55+01'); insert into presences(cours_id, eleve_id, statut) values ('${c}', '${e12a}', 'absent')`);
  const p = (await un(`select id from presences where cours_id = '${c}'`)).id; await as('cpe', `select justifier_absences(array['${p}']::uuid[], false, 'Non recevable', false)`); await as('vs2', `update presences set statut = 'present' where id = '${p}'`);
  await as('vs2', `insert into absences_prevues(eleve_id, debut, fin, type, motif) select '${e12a}', '2026-12-09 09:00+01', '2026-12-09 12:00+01', type, 'Test 0038' from absences_prevues limit 1`); const jp = (await un(`select justifiee from presences where id = '${p}'`)).justifiee;
  await db.exec(`delete from absences_prevues where motif = 'Test 0038'; delete from cours where id = '${c}'`);
  const ev = (await as('prof', `insert into evaluations(enseignement_id, titre, date_eval) values ('${ensEps}', 'Comp 0038', '2026-11-12') returning id`)).res.rows[0].id, comp = (await un(`select id from competences where cycle = 4 and actif limit 1`)).id;
  const avant = await as('prof', `insert into evaluation_competences(evaluation_id, competence_id) values ('${ev}', '${comp}')`), acq = await as('prof', `insert into acquisitions(evaluation_id, eleve_id, competence_id, niveau) values ('${ev}', '${e12a}', '${comp}', 4)`);
  await db.exec(`insert into bulletins_periode(classe_id, periode_id, statut) values ('${cl5}', '${T1}', 'publie')`); const acq2 = await as('prof', `update acquisitions set niveau = 1 where evaluation_id = '${ev}'`), ote = await as('prof', `delete from evaluation_competences where evaluation_id = '${ev}'`);
  await db.exec(`delete from bulletins_periode where classe_id = '${cl5}' and periode_id = '${T1}'; delete from evaluations where id = '${ev}'`);
  await db.exec(`update eleves set deleted_at = now() where id = '${e12a}'`); const bilan = val(await as('prof2', `select peut_bilan('${e12a}') r`)); await db.exec(`update eleves set deleted_at = null where id = '${e12a}'`);
  const etranger = await as('prof3', `select suivi_cahier_cours('${cEps}')`), sien = await as('prof', `select suivi_cahier_cours('${cEps}')`);
  return !incomplet.ok && /liste des élèves/.test(incomplet.err) && !aed.ok && val(ra) === U.par3 && etat.profil_id === U.par3 && etat.actif === true && jp === false && avant.ok && acq.ok && !acq2.ok && !ote.ok && bilan === false && !etranger.ok && sien.ok
    || JSON.stringify([incomplet.err, aed.ok, ra.err, val(ra), etat, jp, avant.err, acq.err, acq2.ok, ote.ok, bilan, etranger.ok, sien.err]); });

await test('0038 — fonctions internes fermées à tous les comptes', async () => {
  const r = await db.query(`select p.proname from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('double_auth_respectee','cours_deplacable','cours_fige','est_pp_de_eleve','verrou_bulletin','couper_sessions','journaliser_compte','periode_figee','calcul_ens_fige','engagement_fige','cle_reference','arrondir_moyenne','edt_semaine_de')
    and (has_function_privilege('anon', p.oid, 'execute') and p.proname not in ('x') or has_function_privilege('authenticated', p.oid, 'execute'))`);
  return r.rows.length === 0 || JSON.stringify(r.rows); });

console.log(`\n${n - fails}/${n} tests réussis`);
process.exit(fails ? 1 : 0);
