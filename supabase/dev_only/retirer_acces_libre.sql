-- Retire l'accès libre : retour à la connexion obligatoire et aux droits par rôle (état de 0001 + 0002).
create or replace function public.est_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select public.a_un_role(array['administrateur','direction']::public.role_app[])
$$;
create or replace function public.est_personnel() returns boolean
language sql stable security definer set search_path = public as $$
  select public.a_un_role(array['administrateur','direction','cpe','vie_scolaire','professeur','professeur_principal']::public.role_app[])
$$;

revoke execute on function public.controler_import_eleves(jsonb), public.importer_eleves(jsonb) from anon;
revoke all on
  public.annees_scolaires, public.periodes, public.classes,
  public.eleves, public.matieres, public.enseignements from anon;

-- ---- Étape 2 : vie scolaire ----
create or replace function public.est_vie_scolaire() returns boolean
language sql stable security definer set search_path = public as $$
  select public.a_un_role(array['administrateur','direction','cpe','vie_scolaire']::public.role_app[])
$$;
create or replace function public.est_cpe() returns boolean
language sql stable security definer set search_path = public as $$
  select public.a_un_role(array['administrateur','direction','cpe']::public.role_app[])
$$;
revoke execute on function public.est_cpe() from anon;
create or replace function public.peut_appeler(p_cours uuid) returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  return public.est_vie_scolaire()
      or (public.a_un_role(array['professeur','professeur_principal']::public.role_app[])
          and exists (select 1 from public.cours c join public.enseignements e on e.id = c.enseignement_id
                      where c.id = p_cours and (e.professeur_id = auth.uid() or c.remplacant_id = auth.uid())));
end $$;

drop function if exists public.dev_creer_cours_du_jour();
revoke execute on function public.est_vie_scolaire(), public.peut_appeler(uuid) from anon;
revoke execute on function
  public.ouvrir_appel(uuid), public.valider_appel(uuid), public.appels_manquants(),
  public.deposer_telephone(uuid, text), public.restituer_telephone(uuid), public.signaler_non_depot(uuid) from anon;
revoke all on public.cours, public.presences, public.observations, public.punitions, public.appels, public.coffre_telephone from anon;

-- ---- Étape 2 (compléments) ----
revoke execute on function
  public.jour_ferme(date), public.eleves_du_cours(uuid), public.synchroniser_presences(uuid, jsonb),
  public.corriger_presence(uuid, public.statut_presence, text, timestamptz, text, text),
  public.justifier_absences(uuid[], boolean, text, boolean), public.annuler_cours(uuid, boolean, text),
  public.remplacer_cours(uuid, uuid), public.infirmerie_depart(uuid, text, text),
  public.eleves_a_surveiller(), public.stats_absenteisme(date, date) from anon;
revoke all on public.fermetures, public.groupes, public.groupe_eleves, public.absences_prevues, public.corrections_presence,
  public.seances_retenue, public.incidents, public.incident_eleves, public.passages_infirmerie from anon;


-- ---- Étape 3 : notes et compétences ----
create or replace function public.peut_noter(p_enseignement uuid) returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  return public.est_admin()
      or (public.a_un_role(array['professeur','professeur_principal']::public.role_app[])
          and exists (select 1 from public.enseignements e where e.id = p_enseignement and e.professeur_id = auth.uid()));
end $$;
create or replace function public.peut_bilan(p_eleve uuid) returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  return public.est_admin()
      or (public.a_un_role(array['professeur_principal']::public.role_app[])
          and exists (select 1 from public.eleves e join public.classes c on c.id = e.classe_id join public.annees_scolaires a on a.id = c.annee_id and a.active
                      where e.id = p_eleve and e.deleted_at is null and c.prof_principal_id = auth.uid()));
end $$;
revoke execute on function
  public.peut_noter(uuid), public.peut_noter_eval(uuid), public.peut_bilan(uuid), public.periode_est_verrouillee(uuid),
  public.voit_toute_la_classe(uuid), public.voit_notes_ens(uuid), public.voit_notes_eval(uuid), public.voit_bilan_eleve(uuid),
  public.saisir_notes(uuid, jsonb), public.saisir_acquisitions(uuid, jsonb),
  public.moyennes_matieres(uuid, uuid), public.moyennes_generales(uuid, uuid), public.bilan_competences(uuid, uuid) from anon;
revoke all on public.competences, public.evaluations, public.evaluation_competences,
  public.notes, public.acquisitions, public.bilans_competences from anon;
revoke execute on function public.mes_droits_notes() from anon;

revoke execute on function public.historique_notes(uuid), public.copier_evaluation(uuid, uuid, date), public.publier_modele(uuid, text, boolean), public.utiliser_modele(uuid, uuid, date) from anon;
revoke all on public.modeles_evaluation from anon;

-- ---- Étape 4 ----
revoke execute on function public.saisir_appreciations(uuid, uuid, jsonb), public.saisir_elements_programme(uuid, uuid, text), public.saisir_appreciation_generale(uuid, uuid, text, text), public.changer_statut_bulletin(uuid, uuid, text), public.suivi_appreciations(uuid, uuid), public.donnees_bulletins(uuid, uuid), public.suivi_toutes_classes(uuid), public.historique_appreciations(uuid, uuid, uuid) from anon;
revoke all on public.appreciations, public.elements_programme, public.appreciations_generales, public.bulletins_periode, public.banque_phrases from anon;

-- ---- Étape 4 (compléments) : bilan de fin de cycle ----
revoke execute on function public.saisir_bilan_cycle(uuid, jsonb, text), public.donnees_bilan_cycle(uuid) from anon;
revoke all on public.bilans_cycle, public.syntheses_cycle from anon;
revoke execute on function public.peut_animer_conseil(uuid), public.ouvrir_conseil(uuid, uuid), public.piloter_conseil(uuid, jsonb),
  public.noter_conseil_eleve(uuid, uuid, boolean, boolean, text) from anon;
revoke all on public.conseils, public.conseil_eleves from anon;
revoke all on public.photos_eleves from anon;
revoke execute on function public.edt_donnees(uuid), public.controler_edt(uuid), public.enregistrer_edt(uuid, text, jsonb, jsonb),
  public.modifier_seance(uuid, uuid, uuid, boolean, boolean), public.publier_edt(uuid, date, date) from anon;
revoke execute on function public.mes_droits_edt(), public.echanger_seances(uuid, uuid),
  public.reporter_cours(uuid, timestamptz, text), public.echanger_cours(uuid, uuid, text) from anon;
revoke execute on function public.peut_editer_enseignement(uuid), public.peut_ecrire_cahier(uuid), public.programme_en_vigueur(text, text, integer),
  public.donnees_pedagogie(uuid), public.ecrire_cahier(uuid, text, text, date, uuid, jsonb), public.cahier_eleve(uuid, date, date),
  public.soumettre_progression(uuid), public.valider_progression(uuid, text, text, jsonb), public.copier_fiche(uuid, uuid), public.alertes_programmes() from anon;
revoke all on public.programmes_officiels, public.sequences, public.fiches, public.cahier_textes from anon;
revoke all on public.salles, public.creneaux, public.edt_regles, public.edt_versions, public.edt_seances from anon;
revoke all on public.suivi_cahier, public.fiches_fichiers, public.verifications_programmes from anon;
revoke execute on function public.marquer_cahier(uuid, uuid, boolean, boolean), public.suivi_cahier_cours(uuid), public.devoirs_semaine(date, date, uuid),
  public.veille_programmes(), public.enregistrer_verification_programmes(text) from anon;

-- ---- Étape 9 ----
revoke execute on function public.exclure_de_cours(uuid, uuid, text), public.accueillir_exclu(uuid),
  public.basculer_rubrique(uuid, uuid, uuid, boolean), public.compteurs_rubriques(uuid[]),
  public.recap_absences(date, date, uuid), public.recap_rubriques(date, date, uuid, boolean),
  public.recap_punitions(date, date), public.cumul_punitions(date, date), public.mes_droits_vie_scolaire(), public.voit_suivi_eleve(uuid) from anon;
revoke all on public.rubriques_appel, public.saisies_rubriques, public.suivis_absenteisme, public.carnet_messages from anon;

-- ---- Étape 10 ----
revoke execute on function public.regler_calcul_enseignement(uuid, numeric, numeric), public.donnees_releve(uuid, uuid),
  public.peut_engagement(uuid), public.voit_anciens_bulletins(uuid) from anon;
revoke all on public.sous_matieres, public.appreciations_releve, public.parcours_eleves, public.engagements_eleves, public.anciens_bulletins from anon;

-- ---- Étape 11 ----
create or replace function public.est_moi(p_id uuid) returns boolean
language sql stable set search_path = public as $$ select p_id is not null and p_id = auth.uid() $$;
revoke execute on function public.est_moi(uuid), public.mon_planning(date, date), public.accueil_donnees(), public.remplacements_a_traiter(date, date),
  public.profs_disponibles(uuid), public.declarer_suite_cours(uuid, text, text), public.services_professeurs(uuid) from anon;
revoke all on public.agenda_evenements, public.absences_professeurs, public.reglages_utilisateur from anon;

-- ---- Étape 12 ----
revoke all on public.rendus_devoirs, public.visas_cahier, public.ressources_pedagogiques, public.qcm_banque, public.qcm_questions from anon;
revoke execute on function public.definir_rendu(uuid, text), public.marquer_rendu(uuid, uuid, text), public.rendus_cours(uuid), public.travaux_a_rendre(date, date),
  public.viser_cahier(uuid, text, text, date, text), public.retirer_visa(uuid), public.etat_visas(), public.copier_qcm(uuid),
  public.peut_voir_rendus(uuid), public.qcm_lisible(uuid), public.qcm_modifiable(uuid), public.eleve_a_enseignement(uuid) from anon;

-- ---- Étape 13 ----
revoke all on public.suivi_annuel_eleves, public.socle_brevet, public.brevet_fiches, public.pix_resultats, public.orientation_voeux, public.orientation_decisions,
  public.entreprises_stage, public.stages_eleves, public.rencontres_sessions, public.rencontres_rdv from anon;
revoke execute on function public.peut_dossier_classe(uuid), public.peut_dossier_eleve(uuid), public.est_vs_ou_pp(), public.points_socle(int),
  public.planifier_rdv(uuid, uuid, uuid, time, text, text), public.changer_rdv(uuid, text, text), public.retirer_rdv(uuid), public.creneaux_rencontre(uuid, uuid),
  public.tableau_resultats(uuid, uuid), public.fiche_suivi_eleve(uuid) from anon;

-- ---- Corrections mineures (0031)
revoke execute on function public.enregistrer_orientation(uuid, text, text[], text, text, text, date, boolean) from anon;

-- ---- Étape 14 ----
revoke all on public.responsables_legaux, public.eleve_responsables, public.reglages_notifications from anon;
revoke execute on function public.responsable_visible(uuid), public.lier_responsable(uuid, uuid, text, boolean, boolean, boolean), public.responsables_eleve(uuid),
  public.notifications_autorisees(uuid, timestamptz), public.annuaire_equipe() from anon;

-- ---- Étape 15 ----
revoke all on public.justifications_familles from anon;
revoke execute on function public.mes_enfants(), public.famille_edt(uuid, date, date), public.famille_notes(uuid), public.famille_vie_scolaire(uuid),
  public.famille_carnet(uuid), public.famille_bulletins(uuid), public.famille_bulletin(uuid, uuid), public.famille_accueil(uuid),
  public.justifications_en_attente(), public.traiter_justifications(uuid[], boolean, text) from anon;

-- ---- Réglages ----
revoke select, update on public.parametres from anon;

-- ---- Audit de sécurité complet (0038) ----
revoke execute on function public.ine_des_eleves(), public.voit_regle_edt(text, uuid), public.fiche_diffusee(uuid, uuid), public.est_eleve_connecte(uuid) from anon;
