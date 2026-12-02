-- Luqmân Campus — droits du CPE (conseiller principal d'éducation), au-dessus des assistants d'éducation (rôle « vie_scolaire »).
-- Prérequis : 0024_role_cpe.sql installée avant (valeur « cpe » de l'énumération).
-- Après installation sur le projet de test : relancer supabase/dev_only/acces_libre.sql en entier.
--
-- Qui peut quoi (à valider avec le directeur, point 58) :
--  * Assistant d'éducation (vie scolaire) : appel, absences, retards, punitions, accueil des élèves exclus, justification
--    d'une absence, carnet (aussi interne), suivi du jour. Il ne voit ni l'alerte légale ni les suivis d'absentéisme, et ne
--    déclare pas une absence « non justifiée » ni n'annule une exclusion de cours.
--  * CPE : tout ce que fait l'assistant, plus l'alerte légale (L. 131-8), les suivis d'absentéisme, « non justifiée »,
--    l'annulation d'une exclusion.
--  * Direction et administrateur : comme le CPE, plus les réglages.
--  * Professeur principal : garde le récapitulatif d'absences de sa classe (pour la note de vie scolaire), sans l'alerte légale.

-- Le CPE fait partie de la vie scolaire, du personnel, et doit valider la double authentification.
create or replace function public.est_vie_scolaire() returns boolean
language sql stable security definer set search_path = public as $$
  select public.a_un_role(array['administrateur','direction','cpe','vie_scolaire']::public.role_app[])
$$;

create or replace function public.est_personnel() returns boolean
language sql stable security definer set search_path = public as $$
  select public.a_un_role(array['administrateur','direction','cpe','vie_scolaire','professeur','professeur_principal']::public.role_app[])
$$;

create or replace function public.est_cpe() returns boolean
language sql stable security definer set search_path = public as $$
  select public.a_un_role(array['administrateur','direction','cpe']::public.role_app[])
$$;
revoke all on function public.est_cpe() from public, anon;
grant execute on function public.est_cpe() to authenticated;

create or replace function public.a_un_role(rs public.role_app[]) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.user_roles ur
    join public.profils p on p.id = ur.user_id
    where ur.user_id = auth.uid() and p.actif
      and (ur.role = any(rs) or ur.role = 'gestionnaire')
      and (ur.role not in ('gestionnaire','administrateur','direction','cpe','vie_scolaire') or public.double_auth_ok())
  )
$$;

create or replace function public.mon_compte() returns jsonb
language sql stable security definer set search_path = public as $$
  select case when auth.uid() is null then null else jsonb_build_object(
    'id', p.id, 'nom', p.nom, 'prenom', p.prenom, 'actif', p.actif,
    'roles', coalesce((select jsonb_agg(ur.role order by ur.role) from user_roles ur where ur.user_id = p.id), '[]'::jsonb),
    'double_auth_requise', p.actif and exists (select 1 from user_roles ur where ur.user_id = p.id
                             and ur.role in ('gestionnaire','administrateur','direction','cpe','vie_scolaire')),
    'double_auth_ok', public.double_auth_ok(),
    'deconnexion_inactivite_min', coalesce((select (valeur #>> '{}')::int from parametres where cle = 'deconnexion_inactivite_min'), 30)
  ) end
  from profils p where p.id = auth.uid()
$$;

-- Suivi de l'absentéisme (convocations, signalements…) : CPE et direction seulement.
drop policy suivis_abs_lecture on public.suivis_absenteisme;
drop policy suivis_abs_ajout on public.suivis_absenteisme;
drop policy suivis_abs_modif on public.suivis_absenteisme;
create policy suivis_abs_lecture on public.suivis_absenteisme for select using (public.est_cpe());
create policy suivis_abs_ajout on public.suivis_absenteisme for insert with check (public.est_cpe());
create policy suivis_abs_modif on public.suivis_absenteisme for update
  using ((auteur_id = auth.uid() and public.est_cpe()) or public.est_admin())
  with check ((auteur_id = auth.uid() and public.est_cpe()) or public.est_admin());

-- Déclarer une absence « non justifiée » : CPE ou direction (la justifier reste ouvert à la vie scolaire).
create or replace function public.justifier_absences(p_presences uuid[], p_justifiee boolean, p_motif text, p_justificatif boolean)
returns integer language plpgsql security definer set search_path = public as $$
declare nb int;
begin
  if not public.est_vie_scolaire() then raise exception 'Seule la vie scolaire justifie une absence'; end if;
  if not p_justifiee and not public.est_cpe() then raise exception 'Seul le CPE ou la direction déclare une absence non justifiée'; end if;
  perform set_config('lc.contexte', 'justification', true);
  update presences set justifiee = p_justifiee, motif = coalesce(nullif(btrim(p_motif), ''), motif),
         justificatif_recu = coalesce(p_justificatif, false), justifie_par = auth.uid(), justifie_a = now()
   where id = any(p_presences) and statut in ('absent', 'retard');
  get diagnostics nb = row_count;
  perform set_config('lc.contexte', '', true);
  return nb;
end $$;

-- Annuler une exclusion de cours : CPE ou direction.
create or replace function public.punition_cours_regles() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if coalesce(current_setting('lc.contexte', true), '') <> 'exclusion' then new.exclusion_cours := false; end if;
    new.accueil_vs_a := null; new.accueil_vs_par := null;
    if new.cours_id is not null and not public.est_vie_scolaire() then
      if not public.peut_appeler(new.cours_id) then raise exception 'Vous ne pouvez pas donner une punition dans ce cours'; end if;
      if not exists (select 1 from public.eleves_du_cours(new.cours_id) x where x.eleve_id = new.eleve_id) then raise exception 'Cet élève n''est pas dans ce cours.'; end if;
    end if;
  else
    -- cours_id ne passe à vide que si le cours a été supprimé (on delete set null)
    if new.eleve_id is distinct from old.eleve_id or new.exclusion_cours is distinct from old.exclusion_cours
       or (new.cours_id is distinct from old.cours_id and (new.cours_id is not null or exists (select 1 from cours c where c.id = old.cours_id))) then
      raise exception 'Modification interdite : élève, cours et exclusion ne changent pas (supprimer puis recréer).';
    end if;
    if old.exclusion_cours and new.statut = 'annulee' and old.statut is distinct from 'annulee' and not public.est_cpe() then
      raise exception 'Seul le CPE ou la direction annule une exclusion de cours.';
    end if;
    if old.exclusion_cours and not public.est_vie_scolaire()
       and (new.type, new.motif, new.nature, new.statut, new.echeance) is distinct from (old.type, old.motif, old.nature, old.statut, old.echeance) then
      raise exception 'Une exclusion de cours ne se modifie (ou ne s''annule) que par la vie scolaire.';
    end if;
    if coalesce(current_setting('lc.contexte', true), '') <> 'accueil' then
      new.accueil_vs_a := old.accueil_vs_a; new.accueil_vs_par := old.accueil_vs_par;
    end if;
  end if;
  return new;
end $$;

-- Récapitulatif des absences : tous les élèves pour la vie scolaire ; professeur principal : ses classes.
-- Alerte légale (max_dj_nj_mois, mois_max) et dernier suivi : CPE et direction seulement.
create or replace function public.recap_absences(p_debut date, p_fin date, p_classe uuid default null)
returns table (eleve_id uuid, classe_id uuid, cours_saisis int, heures_absence int, demi_journees int, dj_non_justifiees int,
               dj_non_reglees int, retards int, retards_non_justifies int, minutes_retard int, taux_absence numeric,
               max_dj_nj_mois int, mois_max text, dernier_suivi text, dernier_suivi_le timestamptz)
language plpgsql stable security definer set search_path = public as $$
declare vs boolean := public.est_vie_scolaire(); cp boolean := public.est_cpe();
begin
  if not public.est_personnel() then raise exception 'Réservé au personnel'; end if;
  if p_fin < p_debut then raise exception 'La date de fin précède la date de début'; end if;
  return query
  with el as (
    select e.id, e.classe_id from eleves e
    where e.deleted_at is null and (p_classe is null or e.classe_id = p_classe)
      and (vs or exists (select 1 from classes c where c.id = e.classe_id and c.prof_principal_id = auth.uid()))),
  dj as (select x.* from public.demi_journees_absence(p_debut, p_fin) x where x.compte and x.eleve_id in (select id from el)),
  pr as (
    select p.eleve_id, count(*)::int as saisis,
           count(*) filter (where p.statut = 'absent')::int as abs,
           count(*) filter (where p.statut = 'retard')::int as ret,
           count(*) filter (where p.statut = 'retard' and not p.justifiee)::int as ret_nj,
           coalesce(sum(p.minutes_retard) filter (where p.statut = 'retard'), 0)::int as minutes
    from presences p join cours c on c.id = p.cours_id
    where not c.annule and (c.debut at time zone 'Europe/Paris')::date between p_debut and p_fin and p.eleve_id in (select id from el)
    group by p.eleve_id),
  mois as (
    select dj.eleve_id, to_char(dj.jour, 'YYYY-MM') as m, count(*) filter (where dj.non_justifiees > 0)::int as n
    from dj group by dj.eleve_id, to_char(dj.jour, 'YYYY-MM')),
  mx as (select distinct on (mois.eleve_id) mois.eleve_id, mois.m, mois.n from mois order by mois.eleve_id, mois.n desc, mois.m desc),
  su as (select distinct on (s.eleve_id) s.eleve_id, s.action, s.created_at from suivis_absenteisme s
         where s.eleve_id in (select id from el) order by s.eleve_id, s.created_at desc)
  select el.id, el.classe_id, coalesce(pr.saisis, 0), coalesce(pr.abs, 0),
         (select count(*)::int from dj where dj.eleve_id = el.id),
         (select count(*)::int from dj where dj.eleve_id = el.id and dj.non_justifiees > 0),
         (select count(*)::int from dj where dj.eleve_id = el.id and dj.non_reglees > 0),
         coalesce(pr.ret, 0), coalesce(pr.ret_nj, 0), coalesce(pr.minutes, 0),
         round(100.0 * coalesce(pr.abs, 0) / nullif(pr.saisis, 0), 1),
         case when cp then coalesce(mx.n, 0) else 0 end, case when cp and mx.n > 0 then mx.m end,
         case when cp then su.action end, case when cp then su.created_at end
  from el left join pr on pr.eleve_id = el.id left join mx on mx.eleve_id = el.id left join su on su.eleve_id = el.id;
end $$;

create or replace function public.mes_droits_vie_scolaire() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  return jsonb_build_object('admin', public.est_admin(), 'cpe', public.est_cpe(), 'vie_scolaire', public.est_vie_scolaire(), 'personnel', public.est_personnel(),
    'classes_pp', coalesce((select jsonb_agg(c.id) from classes c where c.prof_principal_id = auth.uid()), '[]'::jsonb));
end $$;
