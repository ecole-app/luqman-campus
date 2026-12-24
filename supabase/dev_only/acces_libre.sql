-- DEV UNIQUEMENT — ACCÈS LIBRE TEMPORAIRE (données fictives seulement).
-- Ouvre les tables de l'étape 1 aux visiteurs non connectés, pour tester les écrans sans connexion.
-- À RETIRER AVANT L'ÉTAPE 0B : lancer retirer_acces_libre.sql (voir docs/ETAPE-0B.md).
create or replace function public.est_admin() returns boolean
language sql stable security definer set search_path = public as $$ select true $$;
create or replace function public.est_personnel() returns boolean
language sql stable security definer set search_path = public as $$ select true $$;

grant usage on schema public to anon;
grant select, insert, update, delete on
  public.annees_scolaires, public.periodes, public.classes,
  public.eleves, public.matieres, public.enseignements to anon;
grant execute on function public.controler_import_eleves(jsonb), public.importer_eleves(jsonb) to anon;

-- ---- Étape 2 : vie scolaire ----
create or replace function public.est_vie_scolaire() returns boolean
language sql stable security definer set search_path = public as $$ select true $$;
create or replace function public.peut_appeler(p_cours uuid) returns boolean
language sql stable security definer set search_path = public as $$ select true $$;

-- CPE : en mode test aussi, pour voir l'alerte légale et les suivis sans connexion.
create or replace function public.est_cpe() returns boolean
language sql stable security definer set search_path = public as $$ select true $$;
grant execute on function public.est_cpe() to anon;
grant execute on function public.est_vie_scolaire(), public.peut_appeler(uuid) to anon;
grant select, insert, update, delete on public.cours, public.presences, public.observations, public.punitions to anon;
grant select on public.appels, public.coffre_telephone to anon;
grant execute on function
  public.ouvrir_appel(uuid), public.valider_appel(uuid), public.appels_manquants(),
  public.deposer_telephone(uuid, text), public.restituer_telephone(uuid), public.signaler_non_depot(uuid) to anon;

-- Crée des cours fictifs pour AUJOURD'HUI (heure de Paris) : 6 cours par classe, de 8h à 15h25.
-- Efface d'abord les cours du jour (et leurs présences). Bouton « cours fictifs » de l'appli en mode test.
create or replace function public.dev_creer_cours_du_jour() returns integer
language plpgsql security definer set search_path = public as $$
declare nb int; jour0 timestamp := date_trunc('day', now() at time zone 'Europe/Paris');
begin
  delete from public.cours
   where debut >= (jour0 at time zone 'Europe/Paris') and debut < ((jour0 + interval '1 day') at time zone 'Europe/Paris');
  insert into public.cours (enseignement_id, debut, fin, salle)
  select x.id,
         ((jour0 + h.debut) at time zone 'Europe/Paris'),
         ((jour0 + h.debut + interval '55 minutes') at time zone 'Europe/Paris'),
         'Salle ' || x.rang
  from (select en.id, en.classe_id, row_number() over (partition by en.classe_id order by m.code) as rang
        from public.enseignements en join public.matieres m on m.id = en.matiere_id) x
  join (values (1, interval '8 hours'), (2, interval '9 hours'), (3, interval '10 hours 15 minutes'),
               (4, interval '11 hours 15 minutes'), (5, interval '13 hours 30 minutes'), (6, interval '14 hours 30 minutes'))
       as h(rang, debut) on h.rang = x.rang;
  get diagnostics nb = row_count;
  return nb;
end $$;
grant execute on function public.dev_creer_cours_du_jour() to anon;

-- ---- Étape 2 (compléments) ----
grant select, insert, update, delete on public.fermetures, public.groupes, public.groupe_eleves, public.absences_prevues,
  public.seances_retenue, public.incidents, public.incident_eleves to anon;
grant select on public.corrections_presence to anon;
grant select, insert on public.passages_infirmerie to anon;
grant execute on function
  public.jour_ferme(date), public.eleves_du_cours(uuid), public.synchroniser_presences(uuid, jsonb),
  public.corriger_presence(uuid, public.statut_presence, text, timestamptz, text, text),
  public.justifier_absences(uuid[], boolean, text, boolean), public.annuler_cours(uuid, boolean, text),
  public.remplacer_cours(uuid, uuid), public.infirmerie_depart(uuid, text, text),
  public.eleves_a_surveiller(), public.stats_absenteisme(date, date) to anon;
-- (liste_professeurs reste réservée aux comptes connectés : les noms du personnel ne sont pas ouverts.)


-- ---- Étape 3 : notes et compétences ----
create or replace function public.peut_noter(p_enseignement uuid) returns boolean
language sql stable security definer set search_path = public as $$ select true $$;
create or replace function public.peut_bilan(p_eleve uuid) returns boolean
language sql stable security definer set search_path = public as $$ select true $$;
grant select, insert, update, delete on public.competences, public.evaluations, public.evaluation_competences,
  public.notes, public.acquisitions, public.bilans_competences to anon;
grant execute on function
  public.peut_noter(uuid), public.peut_noter_eval(uuid), public.peut_bilan(uuid), public.periode_est_verrouillee(uuid),
  public.voit_toute_la_classe(uuid), public.voit_notes_ens(uuid), public.voit_notes_eval(uuid), public.voit_bilan_eleve(uuid),
  public.saisir_notes(uuid, jsonb), public.saisir_acquisitions(uuid, jsonb),
  public.moyennes_matieres(uuid, uuid), public.moyennes_generales(uuid, uuid), public.bilan_competences(uuid, uuid) to anon;
grant execute on function public.mes_droits_notes() to anon;

grant select, insert, update, delete on public.modeles_evaluation to anon;
grant execute on function public.historique_notes(uuid), public.copier_evaluation(uuid, uuid, date), public.publier_modele(uuid, text, boolean), public.utiliser_modele(uuid, uuid, date) to anon;

-- ---- Étape 4 : appréciations et bulletins ----
grant select, insert, update, delete on public.appreciations, public.elements_programme, public.appreciations_generales, public.bulletins_periode, public.banque_phrases to anon;
grant execute on function public.saisir_appreciations(uuid, uuid, jsonb), public.saisir_elements_programme(uuid, uuid, text), public.saisir_appreciation_generale(uuid, uuid, text, text), public.changer_statut_bulletin(uuid, uuid, text), public.suivi_appreciations(uuid, uuid), public.donnees_bulletins(uuid, uuid), public.suivi_toutes_classes(uuid), public.historique_appreciations(uuid, uuid, uuid) to anon;

-- ---- Étape 4 (compléments) : bilan de fin de cycle ----
grant select, insert, update, delete on public.bilans_cycle, public.syntheses_cycle to anon;
grant execute on function public.saisir_bilan_cycle(uuid, jsonb, text), public.donnees_bilan_cycle(uuid) to anon;

-- ---- Étape 5 : conseil de classe ----
grant select on public.conseils, public.conseil_eleves to anon;
grant execute on function public.peut_animer_conseil(uuid), public.ouvrir_conseil(uuid, uuid), public.piloter_conseil(uuid, jsonb),
  public.noter_conseil_eleve(uuid, uuid, boolean, boolean, text) to anon;

-- Photos des élèves (fictives uniquement)
grant select, insert, update, delete on public.photos_eleves to anon;

-- ---- Étape 6 : emploi du temps ----
grant select, insert, update, delete on public.salles, public.creneaux, public.edt_regles, public.edt_versions, public.edt_seances to anon;
grant execute on function public.edt_donnees(uuid), public.controler_edt(uuid), public.enregistrer_edt(uuid, text, jsonb, jsonb),
  public.modifier_seance(uuid, uuid, uuid, boolean, boolean), public.publier_edt(uuid, date, date) to anon;
grant execute on function public.mes_droits_edt(), public.echanger_seances(uuid, uuid),
  public.reporter_cours(uuid, timestamptz, text), public.echanger_cours(uuid, uuid, text) to anon;

-- ---- Étape 7 : espace pédagogique ----
grant select, insert, update, delete on public.programmes_officiels, public.sequences, public.fiches, public.cahier_textes to anon;
grant execute on function public.peut_editer_enseignement(uuid), public.peut_ecrire_cahier(uuid), public.programme_en_vigueur(text, text, integer),
  public.donnees_pedagogie(uuid), public.ecrire_cahier(uuid, text, text, date, uuid, jsonb), public.cahier_eleve(uuid, date, date),
  public.soumettre_progression(uuid), public.valider_progression(uuid, text, text, jsonb), public.copier_fiche(uuid, uuid), public.alertes_programmes() to anon;

-- ---- Étape 7 (compléments) : suivi vu / fait, fichiers des fiches, devoirs de la semaine, contrôle annuel des programmes ----
grant select on public.suivi_cahier to anon;
grant select, insert, update, delete on public.fiches_fichiers, public.verifications_programmes to anon;
grant execute on function public.marquer_cahier(uuid, uuid, boolean, boolean), public.suivi_cahier_cours(uuid), public.devoirs_semaine(date, date, uuid),
  public.veille_programmes(), public.enregistrer_verification_programmes(text) to anon;

-- ---- Étape 9 : rubriques de l'appel, exclusion de cours, récapitulatifs, carnet de correspondance ----
grant select, insert, update, delete on public.rubriques_appel, public.saisies_rubriques, public.suivis_absenteisme, public.carnet_messages to anon;
grant execute on function public.exclure_de_cours(uuid, uuid, text), public.accueillir_exclu(uuid),
  public.basculer_rubrique(uuid, uuid, uuid, boolean), public.compteurs_rubriques(uuid[]),
  public.recap_absences(date, date, uuid), public.recap_rubriques(date, date, uuid, boolean),
  public.recap_punitions(date, date), public.cumul_punitions(date, date), public.mes_droits_vie_scolaire(), public.voit_suivi_eleve(uuid),
  public.eleves_a_surveiller() to anon;

-- ---- Étape 10 : calcul des moyennes, sous-matières, relevé de notes, parcours, engagements, anciens bulletins ----
grant select, insert, update, delete on public.sous_matieres, public.appreciations_releve, public.parcours_eleves, public.engagements_eleves to anon;
grant select, insert, delete on public.anciens_bulletins to anon;
grant execute on function public.regler_calcul_enseignement(uuid, numeric, numeric), public.donnees_releve(uuid, uuid),
  public.peut_engagement(uuid), public.voit_anciens_bulletins(uuid) to anon;

-- ---- Étape 11 : agenda, absences de professeurs, remplacements, planning, accueil, services ----
-- Sans connexion, « tout le monde est moi » : le planning et l'accueil montrent tous les cours. Les réglages personnels
-- (blocs de l'accueil, pense-bête) ne sont pas ouverts : sans connexion, l'appli les garde sur l'appareil.
create or replace function public.est_moi(p_id uuid) returns boolean
language sql stable set search_path = public as $$ select true $$;
grant select, insert, update, delete on public.agenda_evenements, public.absences_professeurs to anon;
grant execute on function public.est_moi(uuid), public.mon_planning(date, date), public.accueil_donnees(), public.remplacements_a_traiter(date, date),
  public.profs_disponibles(uuid), public.declarer_suite_cours(uuid, text, text), public.services_professeurs(uuid) to anon;

-- ---- Étape 12 : rendus, visas, ressources, banque de QCM ----
grant select on public.rendus_devoirs, public.visas_cahier to anon;
grant select, insert, update, delete on public.ressources_pedagogiques, public.qcm_banque, public.qcm_questions to anon;
grant execute on function public.definir_rendu(uuid, text), public.marquer_rendu(uuid, uuid, text), public.rendus_cours(uuid), public.travaux_a_rendre(date, date),
  public.viser_cahier(uuid, text, text, date, text), public.retirer_visa(uuid), public.etat_visas(), public.copier_qcm(uuid),
  public.peut_voir_rendus(uuid), public.qcm_lisible(uuid), public.qcm_modifiable(uuid), public.eleve_a_enseignement(uuid) to anon;

-- ---- Étape 13 : résultats, orientation, stages, rencontres ----
grant select, insert, update, delete on public.suivi_annuel_eleves, public.socle_brevet, public.brevet_fiches, public.pix_resultats, public.orientation_voeux, public.orientation_decisions,
  public.entreprises_stage, public.stages_eleves, public.rencontres_sessions to anon;
grant select on public.rencontres_rdv to anon;
grant execute on function public.peut_dossier_classe(uuid), public.peut_dossier_eleve(uuid), public.est_vs_ou_pp(), public.points_socle(int),
  public.planifier_rdv(uuid, uuid, uuid, time, text, text), public.changer_rdv(uuid, text, text), public.retirer_rdv(uuid), public.creneaux_rencontre(uuid, uuid),
  public.tableau_resultats(uuid, uuid), public.fiche_suivi_eleve(uuid) to anon;

-- ---- Corrections mineures (0031)
grant execute on function public.enregistrer_orientation(uuid, text, text[], text, text, text, date, boolean) to anon;

-- ---- Étape 14 : responsables légaux, notifications, annuaire ----
grant select, insert, update, delete on public.responsables_legaux, public.eleve_responsables, public.reglages_notifications to anon;
grant execute on function public.responsable_visible(uuid), public.lier_responsable(uuid, uuid, text, boolean, boolean, boolean), public.responsables_eleve(uuid),
  public.notifications_autorisees(uuid, timestamptz), public.annuaire_equipe() to anon;

-- ---- Étape 15 : espace familles (aperçu de la direction sans connexion ; justifications vues par la vie scolaire) ----
grant select on public.justifications_familles to anon;
grant execute on function public.mes_enfants(), public.famille_edt(uuid, date, date), public.famille_notes(uuid), public.famille_vie_scolaire(uuid),
  public.famille_carnet(uuid), public.famille_bulletins(uuid), public.famille_bulletin(uuid, uuid), public.famille_accueil(uuid),
  public.justifications_en_attente(), public.traiter_justifications(uuid[], boolean, text) to anon;

-- ---- Audit de sécurité complet (0038) ----
grant execute on function public.ine_des_eleves(), public.voit_regle_edt(text, uuid), public.fiche_diffusee(uuid, uuid), public.est_eleve_connecte(uuid) to anon;

-- ---- Réglages lisibles et modifiables en mode test (couleurs des notes, mentions, en-tête des bulletins…) ----
grant select, update on public.parametres to anon;
