-- Luqmân Campus — corrections de l'audit de sécurité interne du 29-11-2026 (docs/AUDIT-2026-11.md).
-- 1) Droits par défaut de Supabase : toute nouvelle table ou fonction du schéma public est ouverte aux rôles anon et
--    authenticated tant qu'on ne la ferme pas. On ferme ces droits par défaut (chaque migration accorde ce qu'il faut)
--    et on retire à anon tout droit sur les tables (la RLS bloquait déjà, c'est une seconde barrière).
-- 2) Fonctions internes de l'emploi du temps (occupation complète, conflits) : plus appelables directement.
-- 3) Un élève connecté ne peut plus copier une fiche de la bibliothèque des professeurs.
-- 4) Un compte désactivé (ou sans rôle du personnel) ne voit plus les notes de ses anciennes classes et n'anime plus le conseil.
-- 5) Documents du cahier de textes : liens web uniquement (http ou https), comme pour les fiches.
-- Après installation sur le projet de test : relancer supabase/dev_only/acces_libre.sql en entier.

-- ---------- 1) Droits par défaut et droits de anon ----------
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on sequences from anon;
alter default privileges in schema public revoke execute on functions from anon, authenticated;
alter default privileges revoke execute on functions from public;   -- droit « tout le monde » : se retire au niveau global seulement
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;

-- ---------- 2) Fonctions internes de l'emploi du temps ----------
revoke all on function public.edt_occupation(uuid), public.conflit_cours(uuid), public.discipline_enseignement(uuid), public.rentree_de_classe(uuid)
  from public, anon, authenticated;

-- ---------- 3) Copie d'une fiche : réservée au personnel ----------
create or replace function public.copier_fiche(p_fiche uuid, p_enseignement uuid default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare f public.fiches; nid uuid;
begin
  if not public.est_personnel() then raise exception 'Réservé au personnel de l''établissement.'; end if;
  select * into f from fiches where id = p_fiche;
  if f.id is null or not (f.partagee or f.auteur = auth.uid() or public.est_admin()) then raise exception 'Fiche introuvable'; end if;
  if p_enseignement is not null and not public.peut_editer_enseignement(p_enseignement) then raise exception 'Ce n''est pas votre classe.'; end if;
  insert into fiches(enseignement_id, titre, objectifs, deroule, materiel, duree_min, documents, matiere_id, niveau, partagee)
  values (p_enseignement, f.titre, f.objectifs, f.deroule, f.materiel, f.duree_min, f.documents, f.matiere_id, f.niveau, false) returning id into nid;
  insert into fiches_fichiers(fiche_id, nom, type_mime, taille, contenu, pour_eleves)
  select nid, nom, type_mime, taille, contenu, false from fiches_fichiers where fiche_id = p_fiche;
  return nid;
end $$;

-- ---------- 4) Comptes désactivés : plus d'accès aux notes ni au conseil ----------
create or replace function public.voit_toute_la_classe(p_classe uuid) returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  return public.est_admin()
      or (public.est_personnel() and coalesce((select (valeur #>> '{}')::boolean from public.parametres where cle = 'notes_visibles_tout_personnel'), false))
      or (public.est_personnel() and exists (select 1 from public.classes c where c.id = p_classe and c.prof_principal_id = auth.uid()));
end $$;
create or replace function public.voit_notes_ens(p_enseignement uuid) returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  return public.est_admin()
      or exists (select 1 from public.enseignements e
                 where e.id = p_enseignement
                   and ((public.est_personnel() and e.professeur_id = auth.uid()) or public.voit_toute_la_classe(e.classe_id)));
end $$;
create or replace function public.peut_animer_conseil(p_classe uuid) returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  return public.est_admin() or (public.est_personnel() and exists (select 1 from public.classes c where c.id = p_classe and c.prof_principal_id = auth.uid()));
end $$;

-- ---------- 5) Cahier de textes : liens web uniquement ----------
create or replace function public.cahier_visible() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if jsonb_typeof(new.documents) <> 'array' or exists (select 1 from jsonb_array_elements(new.documents) d where coalesce(d->>'url', '') !~ '^https?://') then
    raise exception 'Chaque document doit être un lien web (http ou https).';
  end if;
  new.visible_a := (select fin from cours where id = new.cours_id);
  return new;
end $$;

-- =====================================================================================================
-- Compléments issus de la relecture indépendante (agent séparé, 29-11-2026)
-- =====================================================================================================

-- ---------- 6) Lignes « clés » non déplaçables ----------
-- Une présence, une note, une appréciation… ne change jamais d'élève, de cours, d'évaluation ou de période :
-- sinon on pourrait sortir une note d'une période verrouillée, une appréciation d'un bulletin validé,
-- ou déplacer une absence sur un élève d'une autre classe. On supprime et on recrée à la place (règles habituelles).
create function public.cle_immuable() returns trigger language plpgsql as $$
declare c text;
begin
  foreach c in array tg_argv loop
    if (to_jsonb(new)->c) is distinct from (to_jsonb(old)->c) then
      raise exception 'Modification interdite : % ne peut pas changer (supprimer puis recréer la ligne).', c;
    end if;
  end loop;
  return new;
end $$;
create trigger cle_presences before update on public.presences for each row execute function public.cle_immuable('cours_id', 'eleve_id');
create trigger cle_notes before update on public.notes for each row execute function public.cle_immuable('evaluation_id', 'eleve_id');
create trigger cle_acquisitions before update on public.acquisitions for each row execute function public.cle_immuable('evaluation_id', 'eleve_id', 'competence_id');
create trigger cle_appreciations before update on public.appreciations for each row execute function public.cle_immuable('eleve_id', 'enseignement_id', 'periode_id');
create trigger cle_appreciations_generales before update on public.appreciations_generales for each row execute function public.cle_immuable('eleve_id', 'periode_id');
create trigger cle_elements_programme before update on public.elements_programme for each row execute function public.cle_immuable('enseignement_id', 'periode_id');
create trigger cle_bilans_competences before update on public.bilans_competences for each row execute function public.cle_immuable('eleve_id', 'competence_id', 'periode_id');
create trigger cle_suivi_cahier before update on public.suivi_cahier for each row execute function public.cle_immuable('cours_id', 'eleve_id');

-- ---------- 7) Présences : élève du cours, pas de suppression après la validation de l'appel ----------
create function public.presence_garde() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    if exists (select 1 from appels a where a.cours_id = old.cours_id and a.valide_a is not null) and not public.est_vie_scolaire() then
      raise exception 'Appel déjà validé : la modification passe par une correction de la vie scolaire';
    end if;
    return old;
  end if;
  if not public.est_vie_scolaire() and not exists (select 1 from public.eleves_du_cours(new.cours_id) x where x.eleve_id = new.eleve_id) then
    raise exception 'Cet élève n''est pas dans ce cours.';
  end if;
  return new;
end $$;
create trigger presence_garde before insert or delete on public.presences for each row execute function public.presence_garde();

-- ---------- 8) Comptes désactivés : les règles « c'est moi l'auteur » exigent aussi un compte actif du personnel ----------
alter policy observations_lecture on public.observations using (public.est_vie_scolaire() or (auteur_id = auth.uid() and public.est_personnel()) or (not confidentielle and public.est_personnel()));
alter policy observations_modif on public.observations using ((auteur_id = auth.uid() and public.est_personnel()) or public.est_admin()) with check ((auteur_id = auth.uid() and public.est_personnel()) or public.est_admin());
alter policy punitions_modif on public.punitions using ((auteur_id = auth.uid() and public.est_personnel()) or public.est_vie_scolaire()) with check ((auteur_id = auth.uid() and public.est_personnel()) or public.est_vie_scolaire());
alter policy incidents_lecture on public.incidents using (public.est_vie_scolaire() or (auteur_id = auth.uid() and public.est_personnel()));
alter policy incidents_modif on public.incidents using (public.est_vie_scolaire() or (auteur_id = auth.uid() and public.est_personnel())) with check (public.est_vie_scolaire() or (auteur_id = auth.uid() and public.est_personnel()));
alter policy incident_eleves_lecture on public.incident_eleves using (public.est_vie_scolaire() or (public.est_personnel() and exists (select 1 from incidents i where i.id = incident_eleves.incident_id and i.auteur_id = auth.uid())));
alter policy incident_eleves_ecriture on public.incident_eleves
  using (public.est_vie_scolaire() or (public.est_personnel() and exists (select 1 from incidents i where i.id = incident_eleves.incident_id and i.auteur_id = auth.uid())))
  with check (public.est_vie_scolaire() or (public.est_personnel() and exists (select 1 from incidents i where i.id = incident_eleves.incident_id and i.auteur_id = auth.uid())));
alter policy modeles_ecriture on public.modeles_evaluation using ((created_by = auth.uid() and public.est_personnel()) or public.est_admin()) with check ((created_by = auth.uid() and public.est_personnel()) or public.est_admin());
alter policy banque_phrases_retrait on public.banque_phrases using ((created_by = auth.uid() and public.est_personnel()) or public.est_admin());
alter policy fiches_lecture on public.fiches using ((partagee and public.est_personnel()) or (auteur = auth.uid() and public.est_personnel()) or public.est_admin());
alter policy fiches_ecriture on public.fiches using ((auteur = auth.uid() and public.est_personnel()) or public.est_admin()) with check ((auteur = auth.uid() and public.est_personnel()) or public.est_admin());

-- ---------- 9) Le gestionnaire ne peut être désactivé ou supprimé que par un gestionnaire ----------
alter policy profils_ecriture on public.profils
  using (public.est_admin() and (not exists (select 1 from user_roles r where r.user_id = profils.id and r.role = 'gestionnaire') or public.a_un_role(array['gestionnaire']::public.role_app[])))
  with check (public.est_admin() and (not exists (select 1 from user_roles r where r.user_id = profils.id and r.role = 'gestionnaire') or public.a_un_role(array['gestionnaire']::public.role_app[])));

-- ---------- 10) Cahier de textes : seulement une fiche à soi ou partagée ----------
create or replace function public.cahier_visible() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if jsonb_typeof(new.documents) <> 'array' or exists (select 1 from jsonb_array_elements(new.documents) d where coalesce(d->>'url', '') !~ '^https?://') then
    raise exception 'Chaque document doit être un lien web (http ou https).';
  end if;
  if new.fiche_id is not null and (tg_op = 'INSERT' or new.fiche_id is distinct from old.fiche_id) and not public.est_admin()
     and not exists (select 1 from fiches f where f.id = new.fiche_id and (f.partagee or f.auteur = auth.uid())) then
    raise exception 'Cette fiche n''est ni à vous ni partagée dans la bibliothèque.';
  end if;
  new.visible_a := (select fin from cours where id = new.cours_id);
  return new;
end $$;

-- ---------- 11) Fiches et séquences : pas d'usurpation de signature ni de commentaire de la direction ----------
create or replace function public.fiche_completer() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and not public.est_admin() then new.auteur := old.auteur; end if;
  if new.enseignement_id is not null and (tg_op = 'INSERT' or new.enseignement_id is distinct from old.enseignement_id)
     and not public.peut_editer_enseignement(new.enseignement_id) then
    raise exception 'Ce n''est pas votre classe.';
  end if;
  if new.enseignement_id is not null then
    select e.matiere_id, c.niveau into new.matiere_id, new.niveau from enseignements e join classes c on c.id = e.classe_id where e.id = new.enseignement_id;
  end if;
  new.auteur_nom := (select p.prenom || ' ' || p.nom from profils p where p.id = new.auteur);
  if exists (select 1 from jsonb_array_elements(new.documents) d where coalesce(d->>'url', '') !~ '^https?://') then
    raise exception 'Chaque document doit être un lien web (http ou https).';
  end if;
  return new;
end $$;
create or replace function public.sequence_regles() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.est_admin() then
    if new.statut in ('validee', 'a_revoir') and (tg_op = 'INSERT' or old.statut is distinct from new.statut) then
      raise exception 'Seule la direction valide une progression ou demande une reprise.';
    end if;
    if tg_op = 'INSERT' then
      new.commentaire_direction := null;
    else
      new.commentaire_direction := old.commentaire_direction;
      if old.statut in ('validee', 'soumise') and new.statut = old.statut
         and (to_jsonb(new) - 'statut' - 'updated_at' - 'ordre') <> (to_jsonb(old) - 'statut' - 'updated_at' - 'ordre') then
        new.statut := 'brouillon';
      end if;
    end if;
  end if;
  if new.programme_id is not null and not exists (select 1 from programmes_officiels p join enseignements e on e.id = new.enseignement_id join classes c on c.id = e.classe_id
      where p.id = new.programme_id and p.niveau = c.niveau) then
    raise exception 'Ce programme ne correspond pas au niveau de la classe.';
  end if;
  return new;
end $$;

-- ---------- 12) Fonctions de contrôle internes ----------
revoke all on function public.peut_modifier_cours(uuid), public.cle_immuable(), public.presence_garde() from public, anon, authenticated;
