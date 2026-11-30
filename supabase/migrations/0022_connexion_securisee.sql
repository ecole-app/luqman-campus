-- Luqmân Campus — étape 8 : connexion sécurisée, comptes, conservation des données (RGPD).
-- 1) Double authentification obligatoire côté serveur pour les rôles sensibles (gestionnaire, administrateur,
--    direction, vie scolaire) : sans code de l'application d'authentification (jeton « aal2 »), ces rôles ne comptent pas.
--    Une personne qui a aussi un rôle de professeur garde ses droits de professeur.
-- 2) Mon compte (rôles réels, pour que l'appli demande la double authentification) et gestion des comptes
--    (liste, droits de la fonction serveur « gerer-comptes », création du profil d'un compte invité).
-- 3) Conservation des données : durées réglables (propositions à valider par le directeur, point 41), bilan
--    de ce qui dépasse la durée, purge manuelle confirmée. La purge ne recopie pas les données effacées dans le journal
--    d'audit (une seule ligne de bilan), et le journal lui-même est purgé après sa propre durée.
-- Après installation sur le projet de test : relancer supabase/dev_only/acces_libre.sql en entier.

-- ---------- 1) Double authentification ----------
create or replace function public.double_auth_ok() returns boolean
language sql stable set search_path = public as $$
  select coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
$$;

create or replace function public.a_un_role(rs public.role_app[]) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.user_roles ur
    join public.profils p on p.id = ur.user_id
    where ur.user_id = auth.uid() and p.actif
      and (ur.role = any(rs) or ur.role = 'gestionnaire')
      and (ur.role not in ('gestionnaire','administrateur','direction','vie_scolaire') or public.double_auth_ok())
  )
$$;

-- ---------- 2) Mon compte ----------
create or replace function public.mon_compte() returns jsonb
language sql stable security definer set search_path = public as $$
  select case when auth.uid() is null then null else jsonb_build_object(
    'id', p.id, 'nom', p.nom, 'prenom', p.prenom, 'actif', p.actif,
    'roles', coalesce((select jsonb_agg(ur.role order by ur.role) from user_roles ur where ur.user_id = p.id), '[]'::jsonb),
    'double_auth_requise', p.actif and exists (select 1 from user_roles ur where ur.user_id = p.id
                             and ur.role in ('gestionnaire','administrateur','direction','vie_scolaire')),
    'double_auth_ok', public.double_auth_ok(),
    'deconnexion_inactivite_min', coalesce((select (valeur #>> '{}')::int from parametres where cle = 'deconnexion_inactivite_min'), 30)
  ) end
  from profils p where p.id = auth.uid()
$$;

-- Liste des comptes (administration) : nom, adresse, rôles, double authentification, dernière connexion, statut.
create or replace function public.liste_comptes() returns jsonb
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.est_admin() then raise exception 'Réservé à l''administration.'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object(
      'id', p.id, 'nom', p.nom, 'prenom', p.prenom, 'actif', p.actif, 'email', u.email,
      'roles', coalesce((select jsonb_agg(ur.role order by ur.role) from public.user_roles ur where ur.user_id = p.id), '[]'::jsonb),
      'double_auth', exists (select 1 from auth.mfa_factors f where f.user_id = p.id and f.status::text = 'verified'),
      'derniere_connexion', u.last_sign_in_at,
      'banni', u.banned_until is not null and u.banned_until > now()
    ) order by p.nom, p.prenom)
    from public.profils p left join auth.users u on u.id = p.id
    where not exists (select 1 from public.eleves e where e.profil_id = p.id)), '[]'::jsonb);
end $$;

-- Autorisation demandée par la fonction serveur « gerer-comptes » (appelée avec le jeton de la personne connectée).
-- p_action : 'inviter' (p_cible nul, p_roles = rôles demandés), 'desactiver', 'reactiver', 'reinitialiser_2fa', 'lien_mot_de_passe'.
create or replace function public.peut_gerer_compte(p_action text, p_cible uuid default null, p_roles public.role_app[] default '{}') returns boolean
language plpgsql stable security definer set search_path = public as $$
declare moi_gest boolean := public.a_un_role(array['gestionnaire']::public.role_app[]);
begin
  if not public.est_admin() then return false; end if;
  if p_action = 'inviter' then
    return p_cible is null and ('gestionnaire' <> all(coalesce(p_roles, '{}')) or moi_gest);
  end if;
  if p_action not in ('desactiver','reactiver','reinitialiser_2fa','lien_mot_de_passe') or p_cible is null then return false; end if;
  if not exists (select 1 from profils where id = p_cible) then return false; end if;
  if p_cible = auth.uid() and p_action in ('desactiver','reinitialiser_2fa') then return false; end if;
  if exists (select 1 from user_roles where user_id = p_cible and role = 'gestionnaire') and not moi_gest then return false; end if;
  return true;
end $$;

-- Profil et rôles d'un compte qui vient d'être invité : exécuté avec les droits de la personne connectée (RLS appliquée).
create or replace function public.creer_profil_compte(p_id uuid, p_nom text, p_prenom text, p_roles public.role_app[]) returns void
language plpgsql security invoker set search_path = public as $$
declare r public.role_app;
begin
  if not public.est_admin() then raise exception 'Réservé à l''administration.'; end if;
  if coalesce(btrim(p_nom), '') = '' or coalesce(btrim(p_prenom), '') = '' then raise exception 'Nom et prénom obligatoires.'; end if;
  if coalesce(array_length(p_roles, 1), 0) = 0 then raise exception 'Choisissez au moins un rôle.'; end if;
  if 'eleve' = any(p_roles) or 'parent' = any(p_roles) then raise exception 'Les comptes élèves et parents viendront avec l''espace familles.'; end if;
  insert into profils(id, nom, prenom) values (p_id, btrim(p_nom), btrim(p_prenom));
  foreach r in array p_roles loop
    insert into user_roles(user_id, role, created_by) values (p_id, r, auth.uid());
  end loop;
end $$;

-- Les actions faites par la fonction serveur (lien, désactivation, 2FA) sont inscrites au journal avec leur auteur.
create or replace function public.journaliser_compte(p_action text, p_cible uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.peut_gerer_compte(p_action, p_cible) then raise exception 'Action non autorisée.'; end if;
  insert into journal_audit(auteur, table_nom, operation, ligne_id, apres)
  values (auth.uid(), 'comptes', upper(p_action), p_cible::text, jsonb_build_object('action', p_action));
end $$;

-- ---------- 3) Conservation des données ----------
insert into public.parametres(cle, valeur, description) values
 ('deconnexion_inactivite_min', '30', 'Déconnexion automatique après ce nombre de minutes sans activité (0 = jamais)'),
 ('conservation_infirmerie_annees', '0', 'Passages à l''infirmerie : années scolaires précédentes conservées (0 = année en cours seulement)'),
 ('conservation_observations_annees', '0', 'Observations sur les élèves : années précédentes conservées'),
 ('conservation_incidents_annees', '0', 'Incidents : années précédentes conservées'),
 ('conservation_punitions_annees', '0', 'Punitions : années précédentes conservées'),
 ('conservation_sanctions_annees', '2', 'Sanctions (décidées par la direction) : années précédentes conservées (règles d''effacement de l''article R. 511-13 du code de l''éducation)'),
 ('conservation_vie_scolaire_annees', '0', 'Absences, retards, sorties, téléphones, retenues, suivi « vu / fait » : années précédentes conservées'),
 ('conservation_notes_annees', '0', 'Notes, appréciations, bulletins et conseils de classe : années précédentes conservées (archiver les bulletins en PDF avant)'),
 ('conservation_competences_annees', '2', 'Compétences (acquis du socle) : années précédentes conservées (jusqu''à la fin du cycle)'),
 ('conservation_eleves_partis_mois', '12', 'Élève retiré de la liste : toutes ses données sont effacées après ce nombre de mois'),
 ('conservation_journal_mois', '12', 'Journal d''audit : durée de conservation en mois')
on conflict (cle) do nothing;

-- Pendant une purge (réglage local « lc.purge »), le journal n'enregistre pas chaque ligne effacée,
-- et seules les lignes du journal plus anciennes que sa durée peuvent être supprimées.
create or replace function public.auditer() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if current_setting('lc.purge', true) = 'on' then return null; end if;
  if tg_table_name = 'cours' and current_setting('lc.publication_edt', true) = 'oui' then return null; end if;
  insert into public.journal_audit(auteur, table_nom, operation, ligne_id, avant, apres)
  values (auth.uid(), tg_table_name, tg_op,
          coalesce((case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end)->>'id',
                   (case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end)->>'cle',
                   (case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end)->>'user_id'),
          case when tg_op = 'INSERT' then null else to_jsonb(old) end,
          case when tg_op = 'DELETE' then null else to_jsonb(new) end);
  return null;
end $$;

create or replace function public.journal_immuable() returns trigger language plpgsql as $$
begin
  if tg_op = 'DELETE' and current_setting('lc.purge', true) = 'on'
     and old.horodatage < now() - make_interval(months => greatest(coalesce(nullif(current_setting('lc.purge_journal_mois', true), '')::int, 12), 1)) then
    return old;
  end if;
  raise exception 'Le journal d''audit ne peut être ni modifié ni supprimé';
end $$;

create or replace function public.conservation_val(p_cle text, p_def int) returns int
language sql stable set search_path = public as $$
  select greatest(coalesce((select (valeur #>> '{}')::int from parametres where cle = p_cle), p_def), 0)
$$;

-- Dates limites : début de l'année scolaire active moins N années (N = années précédentes conservées).
create or replace function public.purge_limites() returns jsonb
language plpgsql stable set search_path = public as $$
declare d date := (select debut from annees_scolaires where active limit 1);
begin
  if d is null then raise exception 'Aucune année scolaire active : impossible de calculer les durées.'; end if;
  return jsonb_build_object(
    'infirmerie', d - make_interval(years => public.conservation_val('conservation_infirmerie_annees', 0)),
    'observations', d - make_interval(years => public.conservation_val('conservation_observations_annees', 0)),
    'incidents', d - make_interval(years => public.conservation_val('conservation_incidents_annees', 0)),
    'punitions', d - make_interval(years => public.conservation_val('conservation_punitions_annees', 0)),
    'sanctions', d - make_interval(years => public.conservation_val('conservation_sanctions_annees', 2)),
    'vie_scolaire', d - make_interval(years => public.conservation_val('conservation_vie_scolaire_annees', 0)),
    'notes', d - make_interval(years => public.conservation_val('conservation_notes_annees', 0)),
    'competences', d - make_interval(years => public.conservation_val('conservation_competences_annees', 2)),
    'eleves_partis', now() - make_interval(months => public.conservation_val('conservation_eleves_partis_mois', 12)),
    'journal', now() - make_interval(months => greatest(public.conservation_val('conservation_journal_mois', 12), 1)));
end $$;

-- Ce qui est concerné par chaque durée : (catégorie, table, condition sur la ligne « t », $1 = date limite).
create or replace function public.purge_regles() returns table(categorie text, tbl text, cond text)
language sql immutable set search_path = public as $$
  values
   ('infirmerie', 'passages_infirmerie', 't.arrivee_a < $1'),
   ('observations', 'observations', 't.created_at < $1'),
   ('incidents', 'incidents', 't.survenu_a < $1'),
   ('punitions', 'punitions', 't.nature = ''punition'' and t.created_at < $1'),
   ('sanctions', 'punitions', 't.nature = ''sanction'' and t.created_at < $1'),
   ('vie_scolaire', 'presences', 'exists (select 1 from cours c where c.id = t.cours_id and c.debut < $1)'),
   ('vie_scolaire', 'suivi_cahier', 'exists (select 1 from cours c where c.id = t.cours_id and c.debut < $1)'),
   ('vie_scolaire', 'absences_prevues', 't.fin < $1'),
   ('vie_scolaire', 'coffre_telephone', 't.jour < $1'),
   ('vie_scolaire', 'seances_retenue', 't.fin < $1'),
   ('notes', 'notes', 'exists (select 1 from evaluations e join periodes p on p.id = e.periode_id where e.id = t.evaluation_id and p.fin < $1)'),
   ('notes', 'appreciations', 'exists (select 1 from periodes p where p.id = t.periode_id and p.fin < $1)'),
   ('notes', 'appreciations_generales', 'exists (select 1 from periodes p where p.id = t.periode_id and p.fin < $1)'),
   ('notes', 'conseils', 'exists (select 1 from periodes p where p.id = t.periode_id and p.fin < $1)'),
   ('notes', 'bulletins_periode', 'exists (select 1 from periodes p where p.id = t.periode_id and p.fin < $1)'),
   ('competences', 'acquisitions', 'exists (select 1 from evaluations e join periodes p on p.id = e.periode_id where e.id = t.evaluation_id and p.fin < $1)'),
   ('competences', 'bilans_competences', 'exists (select 1 from periodes p where p.id = t.periode_id and p.fin < $1)'),
   ('eleves_partis', 'presences', 't.eleve_id in (select id from eleves where deleted_at < $1)'),
   ('eleves_partis', 'observations', 't.eleve_id in (select id from eleves where deleted_at < $1)'),
   ('eleves_partis', 'punitions', 't.eleve_id in (select id from eleves where deleted_at < $1)'),
   ('eleves_partis', 'coffre_telephone', 't.eleve_id in (select id from eleves where deleted_at < $1)'),
   ('eleves_partis', 'absences_prevues', 't.eleve_id in (select id from eleves where deleted_at < $1)'),
   ('eleves_partis', 'incident_eleves', 't.eleve_id in (select id from eleves where deleted_at < $1)'),
   ('eleves_partis', 'passages_infirmerie', 't.eleve_id in (select id from eleves where deleted_at < $1)'),
   ('eleves_partis', 'notes', 't.eleve_id in (select id from eleves where deleted_at < $1)'),
   ('eleves_partis', 'acquisitions', 't.eleve_id in (select id from eleves where deleted_at < $1)'),
   ('eleves_partis', 'bilans_competences', 't.eleve_id in (select id from eleves where deleted_at < $1)'),
   ('eleves_partis', 'eleves', 't.deleted_at < $1'),
   ('journal', 'journal_audit', 't.horodatage < $1')
$$;

-- Bilan (p_confirmer = faux) ou purge (vrai) des données qui dépassent leur durée de conservation.
create or replace function public.purger_donnees_expirees(p_confirmer boolean default false) returns jsonb
language plpgsql security definer set search_path = public as $$
declare lim jsonb; r record; nb bigint; res jsonb := '{}'::jsonb; total bigint := 0;
begin
  if not public.est_admin() then raise exception 'Réservé à l''administration (direction, administrateur).'; end if;
  lim := public.purge_limites();
  if p_confirmer then
    perform set_config('lc.purge', 'on', true);
    perform set_config('lc.purge_journal_mois', public.conservation_val('conservation_journal_mois', 12)::text, true);
  end if;
  for r in select * from public.purge_regles() loop
    if p_confirmer then
      execute format('delete from public.%I t where %s', r.tbl, r.cond) using (lim ->> r.categorie)::timestamptz;
      get diagnostics nb = row_count;
    else
      execute format('select count(*) from public.%I t where %s', r.tbl, r.cond) into nb using (lim ->> r.categorie)::timestamptz;
    end if;
    total := total + nb;
    res := jsonb_set(res, array[r.categorie], coalesce(res -> r.categorie, '{}'::jsonb) || jsonb_build_object(r.tbl, coalesce((res #>> array[r.categorie, r.tbl])::bigint, 0) + nb));
  end loop;
  if p_confirmer then
    perform set_config('lc.purge', '', true);
    insert into public.journal_audit(auteur, table_nom, operation, ligne_id, avant, apres)
    values (auth.uid(), 'conservation', 'PURGE', null, null, jsonb_build_object('limites', lim, 'effaces', res, 'total', total));
  end if;
  return jsonb_build_object('limites', lim, 'categories', res, 'total', total, 'purge', p_confirmer);
end $$;

-- ---------- Droits ----------
revoke all on function public.double_auth_ok(), public.mon_compte(), public.liste_comptes(),
  public.peut_gerer_compte(text, uuid, public.role_app[]), public.creer_profil_compte(uuid, text, text, public.role_app[]),
  public.journaliser_compte(text, uuid), public.conservation_val(text, int), public.purge_limites(), public.purge_regles(), public.purger_donnees_expirees(boolean)
  from public, anon, authenticated;
grant execute on function public.double_auth_ok(), public.mon_compte(), public.liste_comptes(),
  public.peut_gerer_compte(text, uuid, public.role_app[]), public.creer_profil_compte(uuid, text, text, public.role_app[]),
  public.journaliser_compte(text, uuid), public.purger_donnees_expirees(boolean) to authenticated;
