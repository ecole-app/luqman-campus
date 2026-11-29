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
