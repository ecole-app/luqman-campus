-- Luqmân Campus — corrections issues de l'audit de sécurité complet du 24-12-2026 (base de données).
-- Compte rendu : docs/AUDIT-2026-12.md. Points à valider avec le directeur : 99 à 102 (docs/A-VALIDER-AVEC-LE-DIRECTEUR.md).
-- Après installation sur le projet de test : relancer supabase/dev_only/acces_libre.sql en entier, puis redéployer gerer-comptes.


-- ---------- 1) Double authentification : un compte qui l'a activée doit l'utiliser, vérifié par la base ----------

-- Faux si la personne connectée a une application d'authentification validée mais une session ouverte au seul mot de passe.
create function public.double_auth_respectee() returns boolean
language sql stable security definer set search_path = public as $$
  select public.double_auth_ok()
      or not exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status::text = 'verified')
$$;
revoke all on function public.double_auth_respectee() from public, anon, authenticated;

create or replace function public.a_un_role(rs role_app[])
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.user_roles ur
    join public.profils p on p.id = ur.user_id
    where ur.user_id = auth.uid() and p.actif
      and (ur.role = any(rs) or ur.role = 'gestionnaire')
      and (ur.role not in ('gestionnaire','administrateur','direction','cpe','vie_scolaire') or public.double_auth_ok())
  ) and public.double_auth_respectee()
$$;

create or replace function public.est_parent_de(p_eleve uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and exists (
    select 1 from responsables_legaux r
      join eleve_responsables l on l.responsable_id = r.id and l.autorite_parentale
      join eleves e on e.id = l.eleve_id and e.deleted_at is null
      join profils p on p.id = r.profil_id and p.actif
    where r.profil_id = auth.uid() and l.eleve_id = p_eleve
      and exists (select 1 from user_roles ur where ur.user_id = r.profil_id and ur.role = 'parent'))
    and public.double_auth_respectee()
$$;


-- ---------- 2) Compte élève : actif, avec le rôle élève, relié à un élève présent ----------

create function public.est_eleve_connecte(p_eleve uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and exists (
    select 1 from eleves e join profils p on p.id = e.profil_id and p.actif
      join user_roles ur on ur.user_id = p.id and ur.role = 'eleve'
     where e.id = p_eleve and e.profil_id = auth.uid() and e.deleted_at is null)
    and public.double_auth_respectee()
$$;
revoke all on function public.est_eleve_connecte(uuid) from public, anon;
grant execute on function public.est_eleve_connecte(uuid) to authenticated;   -- utilisée dans les règles d'accès

create or replace function public.eleve_a_enseignement(p_ens uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from enseignements en join eleves el on el.classe_id = en.classe_id and el.deleted_at is null
    where en.id = p_ens and el.profil_id = auth.uid() and public.est_eleve_connecte(el.id)
      and (en.groupe_id is null or exists (select 1 from groupe_eleves ge where ge.groupe_id = en.groupe_id and ge.eleve_id = el.id)))
$$;

create or replace function public.marquer_cahier(p_cours uuid, p_eleve uuid DEFAULT NULL::uuid, p_vu boolean DEFAULT NULL::boolean, p_fait boolean DEFAULT NULL::boolean)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare el uuid; soi boolean; prof boolean; ancien public.suivi_cahier; nvu timestamptz; nfait timestamptz;
begin
  if p_eleve is null then
    select id into el from eleves where profil_id = auth.uid() and public.est_eleve_connecte(id);
    if el is null then raise exception 'Aucun élève n''est associé à ce compte : indique l''élève concerné.'; end if;
  else el := p_eleve; end if;
  soi := public.est_eleve_connecte(el);
  prof := public.peut_ecrire_cahier(p_cours);
  if not (soi or prof) then raise exception 'Seuls l''élève lui-même et son professeur (ou la direction) peuvent le marquer.'; end if;
  if not exists (select 1 from cahier_textes where cours_id = p_cours) then raise exception 'Rien n''est saisi dans le cahier de textes pour ce cours.'; end if;
  if not prof and not exists (select 1 from cahier_textes where cours_id = p_cours and visible_a <= now()) then raise exception 'Le cahier de textes de ce cours n''est pas encore visible.'; end if;
  if not exists (select 1 from public.eleves_du_cours(p_cours) x where x.eleve_id = el) then raise exception 'Cet élève n''est pas dans ce cours.'; end if;
  select * into ancien from suivi_cahier where cours_id = p_cours and eleve_id = el;
  nvu := ancien.vu_le; nfait := ancien.fait_le;
  if p_vu is false then nvu := null; nfait := null; end if;
  if p_fait is false then nfait := null; end if;
  if p_vu is true then nvu := coalesce(nvu, now()); end if;
  if p_fait is true then nfait := coalesce(nfait, now()); end if;
  if nfait is not null then nvu := coalesce(nvu, now()); end if;
  if nvu is null and nfait is null then
    delete from suivi_cahier where cours_id = p_cours and eleve_id = el; return null;
  end if;
  insert into suivi_cahier(cours_id, eleve_id, vu_le, fait_le, maj_par) values (p_cours, el, nvu, nfait, auth.uid())
  on conflict (cours_id, eleve_id) do update set vu_le = excluded.vu_le, fait_le = excluded.fait_le, maj_par = excluded.maj_par, updated_at = now();
  return jsonb_build_object('cours_id', p_cours, 'eleve_id', el, 'vu_le', nvu, 'fait_le', nfait);
end $$;

create or replace function public.cahier_eleve(p_eleve uuid, p_du date, p_au date)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not (public.est_personnel() or public.est_eleve_connecte(p_eleve) or public.famille_lecture(p_eleve)) then raise exception 'Accès refusé'; end if;
  if p_du is null or p_au is null or p_au < p_du then raise exception 'Période incorrecte.'; end if;
  if p_au - p_du > 62 and not public.est_personnel() then raise exception 'La période demandée est trop longue (62 jours au plus).'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('cours_id', c.id, 'debut', c.debut, 'matiere', m.nom,
      'professeur', (select p.prenom || ' ' || p.nom from profils p where p.id = coalesce(c.remplacant_id, en.professeur_id)),
      'contenu', ct.contenu, 'devoirs', ct.devoirs, 'devoirs_pour', ct.devoirs_pour, 'documents', ct.documents,
      'fichiers', coalesce((select jsonb_agg(jsonb_build_object('id', ff.id, 'nom', ff.nom, 'type_mime', ff.type_mime, 'taille', ff.taille) order by ff.created_at)
         from fiches_fichiers ff where ff.fiche_id = ct.fiche_id and ff.pour_eleves and public.fiche_diffusee(ct.fiche_id, c.id)), '[]'::jsonb),
      'vu_le', (select s.vu_le from suivi_cahier s where s.cours_id = c.id and s.eleve_id = p_eleve),
      'fait_le', (select s.fait_le from suivi_cahier s where s.cours_id = c.id and s.eleve_id = p_eleve)) order by c.debut)
    from cahier_textes ct join cours c on c.id = ct.cours_id join enseignements en on en.id = c.enseignement_id join matieres m on m.id = en.matiere_id
    where en.classe_id = (select e.classe_id from eleves e where e.id = p_eleve) and ct.visible_a <= now() and not c.annule and (c.debut at time zone 'Europe/Paris')::date between p_du and p_au
      and p_eleve in (select public.eleves_du_cours(c.id))), '[]'::jsonb);
end $$;


-- ---------- 3) Lecture : un professeur voit la vie scolaire des élèves de ses classes, pas celle de tout le collège ----------

create or replace function public.voit_suivi_eleve(p_eleve uuid)
returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  return public.est_vie_scolaire()
      or (public.est_personnel() and exists (
            select 1 from eleves e join classes cl on cl.id = e.classe_id
              join annees_scolaires an on an.id = cl.annee_id and an.active
            where e.id = p_eleve and e.deleted_at is null and (cl.prof_principal_id = auth.uid()
               or exists (select 1 from enseignements en where en.classe_id = e.classe_id and en.professeur_id = auth.uid())
               or exists (select 1 from cours c join enseignements en on en.id = c.enseignement_id
                          where en.classe_id = e.classe_id and c.remplacant_id = auth.uid()
                            and (c.debut at time zone 'Europe/Paris')::date = (now() at time zone 'Europe/Paris')::date))));
end $$;

drop policy punitions_lecture on public.punitions;
create policy punitions_lecture on public.punitions for select
  using ((select public.est_vie_scolaire()) or (auteur_id = auth.uid() and (select public.est_personnel())) or public.voit_suivi_eleve(eleve_id));
drop policy observations_lecture on public.observations;
create policy observations_lecture on public.observations for select
  using ((select public.est_vie_scolaire()) or (auteur_id = auth.uid() and (select public.est_personnel())) or (not confidentielle and public.voit_suivi_eleve(eleve_id)));
-- (Le professeur du cours et son remplaçant lisent aussi leurs appels par presences_ecriture : peut_appeler.)
drop policy presences_lecture on public.presences;
create policy presences_lecture on public.presences for select
  using ((select public.est_vie_scolaire()) or public.voit_suivi_eleve(eleve_id) or public.est_eleve_connecte(eleve_id));
drop policy corrections_lecture on public.corrections_presence;
create policy corrections_lecture on public.corrections_presence for select
  using (public.est_vie_scolaire() or (public.est_personnel() and exists (select 1 from public.presences p where p.id = presence_id)));   -- suit la lecture de l'appel
drop policy absences_prevues_lecture on public.absences_prevues;
create policy absences_prevues_lecture on public.absences_prevues for select using ((select public.est_vie_scolaire()) or public.voit_suivi_eleve(eleve_id));
drop policy eleves_lecture on public.eleves;
create policy eleves_lecture on public.eleves for select using (public.est_personnel() or public.est_eleve_connecte(id));
drop policy suivi_lecture_eleve on public.suivi_cahier;
create policy suivi_lecture_eleve on public.suivi_cahier for select using (public.est_eleve_connecte(eleve_id));
-- Suivi « vu / fait » du cahier : la vie scolaire, les professeurs de l'élève et celui du cours.
drop policy suivi_lecture_personnel on public.suivi_cahier;
create policy suivi_lecture_personnel on public.suivi_cahier for select using ((select public.est_vie_scolaire()) or public.voit_suivi_eleve(eleve_id) or public.peut_ecrire_cahier(cours_id));
create or replace function public.suivi_cahier_cours(p_cours uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.est_personnel() then raise exception 'Réservé au personnel de l''établissement.'; end if;
  if not (public.est_vie_scolaire() or public.peut_ecrire_cahier(p_cours) or exists (select 1 from public.eleves_du_cours(p_cours) x where public.voit_suivi_eleve(x.eleve_id))) then
    raise exception 'Ce suivi est réservé aux professeurs de la classe et à la vie scolaire.';
  end if;
  return coalesce((select jsonb_agg(jsonb_build_object('eleve_id', el.id, 'nom', el.nom, 'prenom', el.prenom, 'vu_le', s.vu_le, 'fait_le', s.fait_le) order by el.nom, el.prenom)
    from public.eleves_du_cours(p_cours) x join eleves el on el.id = x.eleve_id left join suivi_cahier s on s.cours_id = p_cours and s.eleve_id = el.id), '[]'::jsonb);
end $$;
drop policy cahier_lecture_eleve on public.cahier_textes;
create policy cahier_lecture_eleve on public.cahier_textes for select
  using (visible_a <= now() and exists (select 1 from public.eleves el where el.profil_id = auth.uid() and public.est_eleve_connecte(el.id)
         and el.id in (select public.eleves_du_cours(cahier_textes.cours_id))));

-- INE : lu seulement par la vie scolaire et la direction (fonction ci-dessous), plus par tout le personnel.
do $$ declare c text; begin
  revoke select on public.eleves from authenticated;
  select string_agg(quote_ident(attname), ', ') into c from pg_attribute where attrelid = 'public.eleves'::regclass and attnum > 0 and not attisdropped and attname <> 'ine';
  execute 'grant select (' || c || ') on public.eleves to authenticated';
end $$;
create function public.ine_des_eleves() returns table(id uuid, ine text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.est_vie_scolaire() then raise exception 'Réservé à la vie scolaire et à la direction.'; end if;
  return query select e.id, e.ine::text from eleves e where e.deleted_at is null and e.ine is not null;
end $$;
revoke all on function public.ine_des_eleves() from public, anon;
grant execute on function public.ine_des_eleves() to authenticated;

create or replace function public.controler_import_eleves(lignes jsonb)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  l jsonb; i int := 0; erreurs jsonb := '[]'::jsonb;
  v_nom text; v_prenom text; v_nais text; v_ine text; v_classe text; d date;
  vus_ine text[] := '{}'; vus_ident text[] := '{}'; ident text;
  annee uuid;
begin
  if not public.est_admin() then
    raise exception 'Droits insuffisants pour importer des élèves';
  end if;
  if jsonb_typeof(lignes) <> 'array' or jsonb_array_length(lignes) = 0 then
    return jsonb_build_object('ok', false, 'nb', 0,
      'erreurs', jsonb_build_array(jsonb_build_object('ligne', 0, 'champ', 'fichier', 'message', 'Le fichier est vide')));
  end if;
  select id into annee from annees_scolaires where active;
  if annee is null then
    return jsonb_build_object('ok', false, 'nb', jsonb_array_length(lignes),
      'erreurs', jsonb_build_array(jsonb_build_object('ligne', 0, 'champ', 'année', 'message', 'Aucune année scolaire active')));
  end if;

  for l in select * from jsonb_array_elements(lignes) loop
    i := i + 1;
    v_nom := nullif(btrim(l->>'nom'), '');
    v_prenom := nullif(btrim(l->>'prenom'), '');
    v_nais := nullif(btrim(l->>'naissance'), '');
    v_ine := nullif(upper(btrim(coalesce(l->>'ine',''))), '');
    v_classe := nullif(btrim(l->>'classe'), '');

    if v_nom is null then erreurs := erreurs || jsonb_build_object('ligne', i, 'champ', 'nom', 'message', 'Nom manquant'); end if;
    if v_prenom is null then erreurs := erreurs || jsonb_build_object('ligne', i, 'champ', 'prenom', 'message', 'Prénom manquant'); end if;

    d := null;
    if v_nais is null then
      erreurs := erreurs || jsonb_build_object('ligne', i, 'champ', 'naissance', 'message', 'Date de naissance manquante');
    elsif v_nais !~ '^\d{4}-\d{2}-\d{2}$' then
      erreurs := erreurs || jsonb_build_object('ligne', i, 'champ', 'naissance', 'message', 'Date au mauvais format (attendu AAAA-MM-JJ)');
    else
      begin d := v_nais::date;
      exception when others then
        erreurs := erreurs || jsonb_build_object('ligne', i, 'champ', 'naissance', 'message', 'Date impossible');
      end;
      if d is not null and (d < date '2000-01-01' or d > current_date) then
        erreurs := erreurs || jsonb_build_object('ligne', i, 'champ', 'naissance', 'message', 'Date de naissance peu vraisemblable');
      end if;
    end if;

    if v_ine is not null then
      if v_ine !~ '^[0-9A-Z]{11}$' then
        erreurs := erreurs || jsonb_build_object('ligne', i, 'champ', 'ine', 'message', 'INE invalide (11 caractères, chiffres et lettres)');
      elsif v_ine = any(vus_ine) then
        erreurs := erreurs || jsonb_build_object('ligne', i, 'champ', 'ine', 'message', 'INE en double dans le fichier');
      elsif exists (select 1 from eleves where ine = v_ine and deleted_at is null) then
        erreurs := erreurs || jsonb_build_object('ligne', i, 'champ', 'ine', 'message', 'INE déjà présent dans la base');
      end if;
      vus_ine := vus_ine || v_ine;
    end if;

    if v_classe is null then
      erreurs := erreurs || jsonb_build_object('ligne', i, 'champ', 'classe', 'message', 'Classe manquante');
    elsif not exists (select 1 from classes where annee_id = annee and nom = v_classe) then
      erreurs := erreurs || jsonb_build_object('ligne', i, 'champ', 'classe', 'message', 'Classe inconnue : ' || v_classe);
    end if;

    if v_nom is not null and v_prenom is not null and d is not null then
      ident := lower(v_nom) || '|' || lower(v_prenom) || '|' || d::text;
      if ident = any(vus_ident) then
        erreurs := erreurs || jsonb_build_object('ligne', i, 'champ', 'nom', 'message', 'Élève en double dans le fichier');
      elsif exists (select 1 from eleves where lower(nom) = lower(v_nom) and lower(prenom) = lower(v_prenom)
                    and date_naissance = d and deleted_at is null) then
        erreurs := erreurs || jsonb_build_object('ligne', i, 'champ', 'nom', 'message', 'Élève déjà présent dans la base');
      end if;
      vus_ident := vus_ident || ident;
    end if;
  end loop;

  return jsonb_build_object('ok', jsonb_array_length(erreurs) = 0, 'nb', i, 'erreurs', erreurs);
end $$;

create or replace function public.eleves_a_surveiller()
returns TABLE(eleve_id uuid, retards_periode integer, demi_journees_mois integer, non_depots integer, motifs text[])
language sql stable security definer set search_path = public as $$
  with s as (
    select coalesce((select (valeur #>> '{}')::int from parametres where cle = 'retards_seuil_alerte'), 3) as s_ret,
           coalesce((select (valeur #>> '{}')::int from parametres where cle = 'absences_demi_journees_seuil'), 4) as s_abs,
           coalesce((select (valeur #>> '{}')::int from parametres where cle = 'telephone_non_depots_avant_sanction'), 3) as s_tel,
           coalesce((select p.debut from periodes p join annees_scolaires a on a.id = p.annee_id
                     where a.active and current_date between p.debut and p.fin limit 1), current_date - 90) as debut_periode,
           date_trunc('month', now() at time zone 'Europe/Paris')::date as debut_mois, public.est_vie_scolaire() as vs),
  r as (select pr.eleve_id, count(*)::int n from presences pr join cours c on c.id = pr.cours_id, s
        where pr.statut = 'retard' and (c.debut at time zone 'Europe/Paris')::date >= s.debut_periode group by pr.eleve_id),
  d as (select x.eleve_id, count(*)::int n from s, public.demi_journees_absence(s.debut_mois, (now() at time zone 'Europe/Paris')::date) x
        where x.compte and x.non_justifiees > 0 group by x.eleve_id),
  t as (select k.eleve_id, count(*)::int n from coffre_telephone k, s where s.vs and k.non_depose and k.jour >= s.debut_periode group by k.eleve_id)
  select e.id, coalesce(r.n, 0), coalesce(d.n, 0), coalesce(t.n, 0),
         array_remove(array[case when r.n >= s.s_ret then 'retards' end,
                            case when d.n >= s.s_abs then 'absences' end,
                            case when t.n >= s.s_tel then 'telephone' end], null)
  from s, eleves e left join r on r.eleve_id = e.id left join d on d.eleve_id = e.id left join t on t.eleve_id = e.id
  where e.deleted_at is null and (s.vs or public.voit_suivi_eleve(e.id))
    and (r.n >= s.s_ret or d.n >= s.s_abs or t.n >= s.s_tel)
  order by coalesce(d.n, 0) desc, coalesce(r.n, 0) desc
$$;

create or replace function public.cumul_punitions(p_debut date, p_fin date)
returns TABLE(eleve_id uuid, nb_punitions integer, nb_sanctions integer, nb_exclusions integer, nb_retenues integer, heures_retenue numeric)
language plpgsql stable security definer set search_path = public as $$
declare vs boolean := public.est_vie_scolaire();
begin
  if not public.est_personnel() then raise exception 'Réservé au personnel'; end if;
  return query
    select p.eleve_id, count(*) filter (where p.nature = 'punition')::int, count(*) filter (where p.nature = 'sanction')::int,
           count(*) filter (where p.exclusion_cours)::int, count(*) filter (where p.type ~* 'retenue')::int,
           coalesce(sum(p.duree_heures) filter (where p.type ~* 'retenue'), 0)
    from punitions p
    where p.statut <> 'annulee' and (vs or public.voit_suivi_eleve(p.eleve_id)) and (p.created_at at time zone 'Europe/Paris')::date between p_debut and p_fin
    group by p.eleve_id order by 3 desc, 2 desc, 4 desc;
end $$;

create or replace function public.recap_punitions(p_debut date, p_fin date)
returns TABLE(nature text, type text, nb integer, eleves integer, a_faire integer, faites integer, non_faites integer, annulees integer)
language plpgsql stable security definer set search_path = public as $$
declare vs boolean := public.est_vie_scolaire();
begin
  if not public.est_personnel() then raise exception 'Réservé au personnel'; end if;
  return query
    select p.nature, p.type, count(*)::int, count(distinct p.eleve_id)::int,
           count(*) filter (where p.statut in ('demandee','a_faire'))::int, count(*) filter (where p.statut = 'faite')::int,
           count(*) filter (where p.statut = 'non_faite')::int, count(*) filter (where p.statut = 'annulee')::int
    from punitions p
    where (vs or public.voit_suivi_eleve(p.eleve_id)) and (p.created_at at time zone 'Europe/Paris')::date between p_debut and p_fin
    group by p.nature, p.type order by p.nature desc, count(*) desc;
end $$;


-- ---------- 4) Punitions, sanctions et exclusions ----------

create or replace function public.punition_regles()
returns trigger
language plpgsql security definer set search_path = public as $$
declare retenue boolean := new.type ~* 'retenue';
begin
  if retenue and new.duree_heures is null then raise exception 'Pour une retenue, indique le nombre d''heures'; end if;
  if tg_op = 'INSERT' then
    if new.nature = 'sanction' and not public.est_admin() then raise exception 'Une sanction est décidée par la direction'; end if;
    if not public.est_vie_scolaire() then
      new.statut := case when retenue then 'demandee' else 'a_faire' end;
      new.seance_id := null; new.presence_retenue := null;
    end if;
  else
    if new.nature = 'sanction' and old.nature <> 'sanction' and not public.est_admin() then
      raise exception 'Une sanction est décidée par la direction';
    end if;
    -- Une sanction décidée par la direction : la vie scolaire suit son exécution, elle ne la change pas et ne l'annule pas.
    if old.nature = 'sanction' and auth.uid() is not null and not public.est_admin()
       and ((new.nature, new.type, new.motif, new.duree_heures, new.echeance) is distinct from (old.nature, old.type, old.motif, old.duree_heures, old.echeance)
            or (new.statut = 'annulee') is distinct from (old.statut = 'annulee')) then
      raise exception 'Seule la direction modifie ou annule une sanction.';
    end if;
    if not public.est_vie_scolaire() then
      new.seance_id := old.seance_id; new.presence_retenue := old.presence_retenue;
      if old.statut = 'annulee' then raise exception 'Cette punition a été annulée : elle ne se modifie plus.'; end if;
      if old.type ~* 'retenue' then
        if old.statut <> 'demandee' and (new.type, new.motif, new.duree_heures, new.echeance) is distinct from (old.type, old.motif, old.duree_heures, old.echeance) then
          raise exception 'Cette retenue est déjà traitée par la vie scolaire : elle ne se modifie plus.';
        end if;
        new.statut := old.statut;
      elsif retenue then new.statut := 'demandee';   -- devenue une retenue : la vie scolaire doit l'accepter
      end if;
    end if;
  end if;
  return new;
end $$;

create or replace function public.punition_cours_regles()
returns trigger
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
    if old.exclusion_cours and old.statut = 'annulee' and new.statut is distinct from 'annulee' and auth.uid() is not null and not public.est_cpe() then
      raise exception 'Seul le CPE ou la direction rétablit une exclusion annulée.';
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

create or replace function public.accueillir_exclu(p_punition uuid)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.est_vie_scolaire() then raise exception 'Réservé à la vie scolaire'; end if;
  perform set_config('lc.contexte', 'accueil', true);
  update punitions set accueil_vs_a = now(), accueil_vs_par = auth.uid(), statut = 'faite'
   where id = p_punition and exclusion_cours and accueil_vs_a is null and statut <> 'annulee';
  if not found then perform set_config('lc.contexte', '', true); raise exception 'Exclusion introuvable ou annulée, ou élève déjà accueilli'; end if;
  perform set_config('lc.contexte', '', true);
end $$;


-- ---------- 5) Appel validé : seule la vie scolaire le corrige, avec un motif ----------

-- Vrai si ce cours, déjà passé, compte dans un bulletin validé (ou une période verrouillée) : les absences y sont imprimées.
-- L'appel du jour reste toujours possible, même si le conseil a eu lieu avant la fin du trimestre.
create function public.cours_fige(p_cours uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from cours c join enseignements en on en.id = c.enseignement_id join classes k on k.id = en.classe_id
                   join periodes p on p.annee_id = k.annee_id and (c.debut at time zone 'Europe/Paris')::date between p.debut and p.fin
                  where c.id = p_cours and (c.debut at time zone 'Europe/Paris')::date < (now() at time zone 'Europe/Paris')::date
                    and (public.periode_est_verrouillee(p.id)
                         or exists (select 1 from bulletins_periode b where b.classe_id = en.classe_id and b.periode_id = p.id and b.statut <> 'ouvert' and c.debut < coalesce(b.valide_le, now()))))
$$;
revoke all on function public.cours_fige(uuid) from public, anon, authenticated;

create or replace function public.presence_garde()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    -- (Suppression du cours lui-même, qui emporte ses présences : le cours n'existe déjà plus.)
    if auth.uid() is not null and not public.est_admin() and exists (select 1 from appels a where a.cours_id = old.cours_id and a.valide_a is not null) and exists (select 1 from cours c where c.id = old.cours_id) then
      raise exception 'Appel déjà validé : la modification passe par une correction de la vie scolaire';
    end if;
    return old;
  end if;
  if not public.est_vie_scolaire() and not exists (select 1 from public.eleves_du_cours(new.cours_id) x where x.eleve_id = new.eleve_id) then
    raise exception 'Cet élève n''est pas dans ce cours.';
  end if;
  if auth.uid() is not null and not public.est_admin() and coalesce(current_setting('lc.contexte', true), '') <> 'appel'
     and exists (select 1 from appels a where a.cours_id = new.cours_id and a.valide_a is not null) then
    raise exception 'Appel déjà validé : la modification passe par une correction de la vie scolaire';
  end if;
  -- (Rouvrir un appel déjà fait, pour le lire, n'ajoute rien : les lignes existent déjà.)
  if auth.uid() is not null and not public.est_vie_scolaire() and public.cours_fige(new.cours_id)
     and not exists (select 1 from presences p where p.cours_id = new.cours_id and p.eleve_id = new.eleve_id) then
    raise exception 'Le bulletin de cette période est déjà validé : voir la vie scolaire.';
  end if;
  return new;
end $$;

create or replace function public.presence_protection()
returns trigger
language plpgsql security definer set search_path = public as $$
declare ctx text := coalesce(current_setting('lc.contexte', true), '');
begin
  if ctx not in ('justification', 'appel') then
    if tg_op = 'INSERT' then
      new.justifiee := false; new.justificatif_recu := false; new.justifie_par := null; new.justifie_a := null;
    else
      new.justifiee := old.justifiee; new.justificatif_recu := old.justificatif_recu;
      new.justifie_par := old.justifie_par; new.justifie_a := old.justifie_a;
    end if;
  end if;
  if tg_op = 'UPDATE' and ctx not in ('justification', 'appel') and new.motif is distinct from old.motif
     and (old.justifiee or old.justifie_a is not null or exists (select 1 from appels a where a.cours_id = new.cours_id and a.valide_a is not null)) then
    new.motif := old.motif;   -- le motif d'une absence justifiée ou d'un appel validé appartient à la vie scolaire
  end if;
  if tg_op = 'UPDATE' and auth.uid() is not null and not public.est_vie_scolaire()
     and (new.statut, new.autorise_par, new.recupere_par, new.motif) is distinct from (old.statut, old.autorise_par, old.recupere_par, old.motif) and public.cours_fige(new.cours_id) then
    raise exception 'Le bulletin de cette période est déjà validé : voir la vie scolaire.';
  end if;
  if ctx <> 'synchro' then
    new.saisie_hors_ligne := case when tg_op = 'UPDATE' then old.saisie_hors_ligne else false end;
  end if;
  if tg_op = 'UPDATE' and ctx not in ('correction', 'infirmerie')
     and (new.statut, new.autorise_par, new.recupere_par) is distinct from (old.statut, old.autorise_par, old.recupere_par)
     and exists (select 1 from appels a where a.cours_id = new.cours_id and a.valide_a is not null) then
    raise exception 'Appel déjà validé : la modification passe par une correction de la vie scolaire';
  end if;
  return new;
end $$;

-- Une absence déclarée non justifiée par le CPE ou la direction ne redevient justifiée que par eux (absence prévue comprise).
create or replace function public.appliquer_absence_prevue() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.annulee then return new; end if;
  perform set_config('lc.contexte', 'appel', true);
  update presences p set statut = 'absent', justifiee = true, justificatif_recu = new.justificatif_recu,
         motif = public.libelle_absence_prevue(new.type, new.motif)
    from cours c
   where p.cours_id = c.id and p.eleve_id = new.eleve_id and p.statut = 'present'
     and c.debut < new.fin and c.fin > new.debut
     and (p.justifie_a is null or p.justifiee or public.est_cpe())
     and not exists (select 1 from appels a where a.cours_id = c.id and a.valide_a is not null);
  perform set_config('lc.contexte', '', true);
  return new;
end $$;

create or replace function public.justifier_absences(p_presences uuid[], p_justifiee boolean, p_motif text, p_justificatif boolean)
returns integer
language plpgsql security definer set search_path = public as $$
declare nb int;
begin
  if not public.est_vie_scolaire() then raise exception 'Seule la vie scolaire justifie une absence'; end if;
  if not p_justifiee and not public.est_cpe() then raise exception 'Seul le CPE ou la direction déclare une absence non justifiée'; end if;
  if p_justifiee and not public.est_cpe() and exists (select 1 from presences where id = any(p_presences) and justifie_a is not null and not justifiee) then
    raise exception 'Cette absence a été déclarée non justifiée par le CPE ou la direction : eux seuls peuvent revenir dessus.';
  end if;
  perform set_config('lc.contexte', 'justification', true);
  update presences set justifiee = p_justifiee, motif = coalesce(nullif(btrim(p_motif), ''), motif),
         justificatif_recu = coalesce(p_justificatif, false), justifie_par = auth.uid(), justifie_a = now()
   where id = any(p_presences) and statut in ('absent', 'retard');
  get diagnostics nb = row_count;
  perform set_config('lc.contexte', '', true);
  return nb;
end $$;

create or replace function public.demander_justification(p_eleve uuid, p_presences uuid[], p_motif text, p_commentaire text DEFAULT NULL::text)
returns integer
language plpgsql security definer set search_path = public as $$
declare m text := btrim(coalesce(p_motif, '')); com text := nullif(btrim(coalesce(p_commentaire, '')), ''); nb int;
begin
  if not public.famille_ecriture(p_eleve) then raise exception 'Réservé aux responsables légaux de l''élève.'; end if;
  if not public.param_bool('familles_justification_en_ligne', true) then raise exception 'La justification en ligne n''est pas ouverte : contactez la vie scolaire.'; end if;
  if coalesce(array_length(p_presences, 1), 0) = 0 or array_length(p_presences, 1) > 60 then raise exception 'Choisissez de 1 à 60 absences ou retards.'; end if;
  if not (m = any(public.motifs_familles())) then raise exception 'Motif non reconnu.'; end if;
  if m = 'Autre motif' and com is null then raise exception 'Précisez le motif.'; end if;
  if length(coalesce(com, '')) > 500 then raise exception 'Le commentaire fait 500 caractères au plus.'; end if;
  if exists (select 1 from unnest(p_presences) x(id) where not exists (
      select 1 from presences pr join appels a on a.cours_id = pr.cours_id and a.valide_a is not null
        join cours c on c.id = pr.cours_id and not c.annule
        join annees_scolaires an on an.active and (c.debut at time zone 'Europe/Paris')::date between an.debut and an.fin
       where pr.id = x.id and pr.eleve_id = p_eleve and pr.statut in ('absent', 'retard') and not pr.justifiee and pr.justifie_a is null)) then
    raise exception 'Une des absences choisies ne peut plus être justifiée en ligne (déjà réglée ou introuvable).';
  end if;
  -- La demande d'un responsable qui n'a plus accès ne bloque pas celle de l'autre.
  update justifications_familles set statut = 'annulee', reponse = 'Demande annulée : son auteur n''a plus accès au dossier.', traite_a = now()
   where presence_id = any(p_presences) and statut = 'en_attente' and not public.parent_autorise(auteur_id, eleve_id);
  insert into justifications_familles(eleve_id, presence_id, auteur_id, motif, commentaire)
  select p_eleve, x.id, auth.uid(), m, com from (select distinct unnest(p_presences) as id) x
   where not exists (select 1 from justifications_familles j where j.presence_id = x.id and j.statut = 'en_attente');
  get diagnostics nb = row_count;
  return nb;
end $$;

-- Remplacement : seulement un professeur en activité (il écrit alors dans le cahier de textes du cours).

create or replace function public.remplacer_cours(p_cours uuid, p_prof uuid)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.est_vie_scolaire() then raise exception 'Droits insuffisants'; end if;
  if p_prof is not null and not exists (select 1 from profils p join user_roles r on r.user_id = p.id and r.role in ('professeur', 'professeur_principal') where p.id = p_prof and p.actif) then
    raise exception 'Le remplaçant doit être un professeur en activité.';
  end if;
  update cours set remplacant_id = p_prof where id = p_cours;
end $$;

create or replace function public.peut_ecrire_cahier(p_cours uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select public.est_admin() or exists (select 1 from cours c join enseignements e on e.id = c.enseignement_id
    where c.id = p_cours and public.est_personnel() and (e.professeur_id = auth.uid() or (c.remplacant_id = auth.uid() and public.a_un_role(array['professeur','professeur_principal']::public.role_app[]))))
$$;


-- ---------- 6) Bulletins validés : évaluations, bilans de compétences, cours déplacés ----------

-- Valider un bulletin attend la fin des saisies en cours sur ce bulletin (et inversement).
create function public.verrou_bulletin(p_classe uuid, p_periode uuid, p_exclusif boolean default false) returns void
language plpgsql security definer set search_path = public as $$
declare k bigint := hashtextextended(coalesce(p_classe::text, '') || '/' || coalesce(p_periode::text, ''), 0);
begin
  if p_exclusif then perform pg_advisory_xact_lock(k); else perform pg_advisory_xact_lock_shared(k); end if;
end $$;
revoke all on function public.verrou_bulletin(uuid, uuid, boolean) from public, anon, authenticated;

create or replace function public.changer_statut_bulletin(p_classe uuid, p_periode uuid, p_statut text)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.est_admin() then raise exception 'Seule la direction valide ou publie les bulletins.'; end if;
  if p_statut not in ('ouvert', 'valide', 'publie') then raise exception 'Statut inconnu'; end if;
  perform public.verrou_bulletin(p_classe, p_periode, true);
  insert into bulletins_periode(classe_id, periode_id, statut, valide_par, valide_le, publie_le)
  values (p_classe, p_periode, p_statut,
          case when p_statut <> 'ouvert' then auth.uid() end, case when p_statut <> 'ouvert' then now() end,
          case when p_statut = 'publie' then now() end)
  on conflict (classe_id, periode_id) do update set statut = excluded.statut,
    valide_par = case when excluded.statut = 'ouvert' then null else coalesce(bulletins_periode.valide_par, excluded.valide_par) end,
    valide_le = case when excluded.statut = 'ouvert' then null else coalesce(bulletins_periode.valide_le, excluded.valide_le) end,
    publie_le = excluded.publie_le;
end $$;

-- L'appréciation générale garde la classe pour laquelle elle a été écrite (élève qui change de classe en cours d'année).
alter table public.appreciations_generales add column classe_id uuid references public.classes(id) on delete set null;
alter table public.appreciations_generales disable trigger user;
update public.appreciations_generales ag set classe_id = e.classe_id from public.eleves e where e.id = ag.eleve_id;
alter table public.appreciations_generales enable trigger user;

create or replace function public.appreciation_regles()
returns trigger
language plpgsql security definer set search_path = public as $$
declare j jsonb; per uuid; cl uuid; cl0 uuid; st text; maxl int; ments jsonb;
begin
  if tg_op = 'DELETE' then j := to_jsonb(old); else j := to_jsonb(new); end if;
  per := (j->>'periode_id')::uuid;
  if tg_table_name = 'appreciations_generales' then
    select classe_id into cl from eleves where id = (j->>'eleve_id')::uuid;
  else
    select classe_id into cl from enseignements where id = (j->>'enseignement_id')::uuid;
  end if;
  if tg_table_name = 'appreciations_generales' and tg_op <> 'INSERT' then cl0 := (to_jsonb(old)->>'classe_id')::uuid; end if;
  perform public.verrou_bulletin(cl, per);
  if cl0 is not null and cl0 is distinct from cl then perform public.verrou_bulletin(cl0, per); end if;
  st := coalesce((select statut from bulletins_periode where classe_id = cl and periode_id = per), 'ouvert');
  if (st <> 'ouvert' or public.periode_est_verrouillee(per) or (cl0 is not null and public.periode_figee(cl0, per))) and not public.est_admin() then
    raise exception 'Bulletin validé ou période verrouillée : seule la direction peut encore modifier.';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  if tg_table_name = 'appreciations' and not exists (select 1 from eleves e where e.id = (j->>'eleve_id')::uuid and e.classe_id = cl and e.deleted_at is null) then
    raise exception 'Cet élève n''est pas dans la classe de cet enseignement.';
  end if;
  maxl := coalesce((select (valeur #>> '{}')::int from parametres
                    where cle = case when tg_table_name = 'elements_programme' then 'elements_programme_longueur_max' else 'appreciation_longueur_max' end),
                   case when tg_table_name = 'elements_programme' then 600 else 400 end);
  if length(coalesce(j->>'texte', '')) > maxl then
    raise exception 'Texte trop long : % caractères maximum (actuellement %).', maxl, length(j->>'texte');
  end if;
  if tg_table_name = 'appreciations_generales' and (j->>'mention') is not null then
    ments := coalesce((select valeur from parametres where cle = 'mentions_bulletin'), '[]'::jsonb);
    if not ments ? (j->>'mention') then raise exception 'Mention inconnue : %', j->>'mention'; end if;
  end if;
  if tg_table_name = 'appreciations_generales' then new.classe_id := cl; end if;
  new.updated_by := coalesce(auth.uid(), new.updated_by);
  return new;
end $$;

create or replace function public.sous_matiere_regles()
returns trigger
language plpgsql security definer set search_path = public as $$
declare ens uuid := case when tg_op = 'DELETE' then old.enseignement_id else new.enseignement_id end;
begin
  if tg_op = 'UPDATE' and new.enseignement_id is distinct from old.enseignement_id then
    raise exception 'Une sous-matière ne change pas d''enseignement.';
  end if;
  if ((tg_op = 'UPDATE' and (new.coefficient, btrim(new.libelle)) is distinct from (old.coefficient, old.libelle)) or tg_op = 'DELETE')
     and public.calcul_ens_fige(ens, case when tg_op = 'DELETE' then old.id else new.id end) and not public.est_admin() then
    raise exception 'Période verrouillée ou bulletin validé : seule la direction peut encore changer le calcul de cette matière.';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  new.libelle := btrim(new.libelle);
  return new;
end $$;

-- Une sous-matière créée après la validation d'un bulletin (pour le trimestre suivant) n'apparaît pas sur ce bulletin.

create or replace function public.donnees_bulletins(p_classe uuid, p_periode uuid)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare per public.periodes; cl public.classes; midi time; rang boolean; ref_classe boolean; res jsonb;
begin
  if not public.voit_toute_la_classe(p_classe) then
    raise exception 'Les bulletins sont réservés au professeur principal et à la direction.';
  end if;
  select * into per from periodes where id = p_periode;
  select * into cl from classes where id = p_classe;
  if per.id is null or cl.id is null then raise exception 'Classe ou période introuvable'; end if;
  midi := coalesce((select (valeur #>> '{}')::time from parametres where cle = 'heure_fin_matinee'), time '12:30');
  rang := coalesce((select (valeur #>> '{}')::boolean from parametres where cle = 'bulletin_afficher_rang'), true);
  ref_classe := coalesce((select valeur #>> '{}' from parametres where cle = 'moyenne_reference'), 'groupe') = 'classe';

  with mm as (select * from public.calcul_moyennes_ens(p_classe, p_periode)),
  sp as (select * from public.calcul_moyennes_parts(p_classe, p_periode) where sous_matiere_id is not null),
  st as (select en.id as enseignement_id, avg(x.moy) a, min(x.moy) mi, max(x.moy) ma
         from enseignements en
         join enseignements e2 on e2.classe_id = en.classe_id and (e2.id = en.id or (ref_classe and e2.matiere_id = en.matiere_id))
         join mm x on x.enseignement_id = e2.id and x.moy is not null
         where en.classe_id = p_classe group by en.id),
  gen as (select x.eleve_id, public.arrondir_moyenne(sum(x.moy * en.coefficient) / sum(en.coefficient)) m
          from mm x join enseignements en on en.id = x.enseignement_id where x.moy is not null group by x.eleve_id),
  genr as (select eleve_id, m, (rank() over (order by m desc))::int rg from gen),
  ab as (select pr.eleve_id,
            count(distinct ((c.debut at time zone 'Europe/Paris')::date::text || case when (c.debut at time zone 'Europe/Paris')::time < midi then 'M' else 'A' end))
              filter (where pr.statut = 'absent') dj,
            count(distinct ((c.debut at time zone 'Europe/Paris')::date::text || case when (c.debut at time zone 'Europe/Paris')::time < midi then 'M' else 'A' end))
              filter (where pr.statut = 'absent' and not pr.justifiee) djnj,
            count(*) filter (where pr.statut = 'retard') ret
         from presences pr join cours c on c.id = pr.cours_id join eleves e on e.id = pr.eleve_id and e.classe_id = p_classe
         where not c.annule and (c.debut at time zone 'Europe/Paris')::date between per.debut and per.fin
         group by pr.eleve_id),
  bc as (select b.eleve_id, jsonb_agg(jsonb_build_object('code', k.code, 'libelle', k.libelle, 'niveau', b.niveau_retenu) order by k.ordre) l
         from public.bilan_competences(p_classe, p_periode) b join competences k on k.id = b.competence_id
         where b.niveau_retenu is not null group by b.eleve_id),
  pa as (select x.eleve_id, jsonb_agg(jsonb_build_object('parcours', x.parcours, 'intitule', x.intitule, 'detail', x.detail) order by x.parcours, x.created_at) l
         from parcours_eleves x where x.periode_id = p_periode group by x.eleve_id),
  eg as (select x.eleve_id, jsonb_agg(jsonb_build_object('type', x.type, 'detail', x.detail) order by x.type) l
         from engagements_eleves x where x.annee_id = per.annee_id and x.debut <= per.fin group by x.eleve_id)
  select jsonb_build_object(
    'etablissement', jsonb_build_object(
       'nom', coalesce((select valeur #>> '{}' from parametres where cle = 'etablissement_nom'), ''),
       'adresse', coalesce((select valeur #>> '{}' from parametres where cle = 'etablissement_adresse'), '')),
    'classe', jsonb_build_object('id', cl.id, 'nom', cl.nom, 'niveau', cl.niveau,
       'prof_principal', (select p.prenom || ' ' || p.nom from profils p where p.id = cl.prof_principal_id)),
    'periode', jsonb_build_object('id', per.id, 'libelle', per.libelle, 'debut', per.debut, 'fin', per.fin,
       'annee', (select libelle from annees_scolaires where id = per.annee_id)),
    'statut', coalesce((select statut from bulletins_periode where classe_id = p_classe and periode_id = p_periode), 'ouvert'),
    'afficher_rang', rang,
    'afficher_parcours', coalesce((select (valeur #>> '{}')::boolean from parametres where cle = 'bulletin_afficher_parcours'), true),
    'afficher_engagements', coalesce((select (valeur #>> '{}')::boolean from parametres where cle = 'bulletin_afficher_engagements'), true),
    'moyenne_reference', case when ref_classe then 'classe' else 'groupe' end,
    'moyenne_classe', (select round(avg(m), 2) from gen),
    'enseignements', coalesce((select jsonb_agg(jsonb_build_object(
        'id', en.id, 'matiere', m.nom, 'coefficient', en.coefficient,
        'professeur', (select p.prenom || ' ' || p.nom from profils p where p.id = en.professeur_id),
        'elements', ep.texte, 'moyenne_classe', round(s.a, 2), 'min', round(s.mi, 2), 'max', round(s.ma, 2),
        'sous_matieres', coalesce((select jsonb_agg(jsonb_build_object('id', sm.id, 'libelle', sm.libelle, 'coefficient', sm.coefficient) order by sm.ordre, sm.libelle)
                                   from sous_matieres sm where sm.enseignement_id = en.id
                                     and not exists (select 1 from bulletins_periode bv where bv.classe_id = p_classe and bv.periode_id = p_periode and bv.valide_le < sm.created_at)), '[]'::jsonb)) order by m.nom)
      from enseignements en join matieres m on m.id = en.matiere_id
      left join elements_programme ep on ep.enseignement_id = en.id and ep.periode_id = p_periode
      left join st s on s.enseignement_id = en.id
      where en.classe_id = p_classe), '[]'::jsonb),
    'eleves', coalesce((select jsonb_agg(jsonb_build_object(
        'id', e.id, 'nom', e.nom, 'prenom', e.prenom, 'date_naissance', e.date_naissance,
        'moyenne', g.m, 'rang', case when rang then g.rg end,
        'resultats', coalesce((select jsonb_object_agg(en.id::text, jsonb_build_object('moyenne', x.moy, 'nb', coalesce(x.nb, 0), 'appreciation', a.texte,
                         'sous', coalesce((select jsonb_object_agg(z.sous_matiere_id::text, public.arrondir_moyenne(z.moy)) from sp z
                                           where z.eleve_id = e.id and z.enseignement_id = en.id), '{}'::jsonb)))
                      from enseignements en
                      left join mm x on x.enseignement_id = en.id and x.eleve_id = e.id
                      left join appreciations a on a.enseignement_id = en.id and a.eleve_id = e.id and a.periode_id = p_periode
                      where en.classe_id = p_classe), '{}'::jsonb),
        'absences', jsonb_build_object('demi_journees', coalesce(ab.dj, 0), 'non_justifiees', coalesce(ab.djnj, 0), 'retards', coalesce(ab.ret, 0)),
        'generale', ag.texte, 'mention', ag.mention,
        'competences', coalesce(bc.l, '[]'::jsonb),
        'parcours', coalesce(pa.l, '[]'::jsonb),
        'engagements', coalesce(eg.l, '[]'::jsonb)) order by e.nom, e.prenom)
      from eleves e
      left join genr g on g.eleve_id = e.id
      left join ab on ab.eleve_id = e.id
      left join bc on bc.eleve_id = e.id
      left join pa on pa.eleve_id = e.id
      left join eg on eg.eleve_id = e.id
      left join appreciations_generales ag on ag.eleve_id = e.id and ag.periode_id = p_periode
      where e.classe_id = p_classe and e.deleted_at is null), '[]'::jsonb)
  ) into res;
  return res;
end $$;

create or replace function public.famille_bulletin(p_eleve uuid, p_periode uuid)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare per public.periodes; cl public.classes; midi time; rang boolean; ref_classe boolean; res jsonb; p_classe uuid;
begin
  if not public.famille_lecture(p_eleve) then raise exception 'Accès refusé'; end if;
  if not public.bulletin_publie_pour(p_eleve, p_periode) then raise exception 'Ce bulletin n''est pas publié.'; end if;
  select classe_id into p_classe from eleves where id = p_eleve;
  select * into per from periodes where id = p_periode;
  select * into cl from classes where id = p_classe;
  if per.id is null or cl.id is null then raise exception 'Classe ou période introuvable'; end if;
  midi := coalesce((select (valeur #>> '{}')::time from parametres where cle = 'heure_fin_matinee'), time '12:30');
  rang := coalesce((select (valeur #>> '{}')::boolean from parametres where cle = 'bulletin_afficher_rang'), true);
  ref_classe := coalesce((select valeur #>> '{}' from parametres where cle = 'moyenne_reference'), 'groupe') = 'classe';

  with mm as (select * from public.calcul_moyennes_ens(p_classe, p_periode)),
  sp as (select * from public.calcul_moyennes_parts(p_classe, p_periode) where sous_matiere_id is not null),
  st as (select en.id as enseignement_id, avg(x.moy) a, min(x.moy) mi, max(x.moy) ma
         from enseignements en
         join enseignements e2 on e2.classe_id = en.classe_id and (e2.id = en.id or (ref_classe and e2.matiere_id = en.matiere_id))
         join mm x on x.enseignement_id = e2.id and x.moy is not null
         where en.classe_id = p_classe group by en.id),
  gen as (select x.eleve_id, public.arrondir_moyenne(sum(x.moy * en.coefficient) / sum(en.coefficient)) m
          from mm x join enseignements en on en.id = x.enseignement_id where x.moy is not null group by x.eleve_id),
  genr as (select eleve_id, m, (rank() over (order by m desc))::int rg from gen),
  ab as (select pr.eleve_id,
            count(distinct ((c.debut at time zone 'Europe/Paris')::date::text || case when (c.debut at time zone 'Europe/Paris')::time < midi then 'M' else 'A' end))
              filter (where pr.statut = 'absent') dj,
            count(distinct ((c.debut at time zone 'Europe/Paris')::date::text || case when (c.debut at time zone 'Europe/Paris')::time < midi then 'M' else 'A' end))
              filter (where pr.statut = 'absent' and not pr.justifiee) djnj,
            count(*) filter (where pr.statut = 'retard') ret
         from presences pr join cours c on c.id = pr.cours_id join eleves e on e.id = pr.eleve_id and e.classe_id = p_classe
         where not c.annule and (c.debut at time zone 'Europe/Paris')::date between per.debut and per.fin
         group by pr.eleve_id),
  bc as (select b.eleve_id, jsonb_agg(jsonb_build_object('code', k.code, 'libelle', k.libelle, 'niveau', b.niveau_retenu) order by k.ordre) l
         from public.bilan_competences_brut(p_classe, p_periode) b join competences k on k.id = b.competence_id
         where b.niveau_retenu is not null group by b.eleve_id),
  pa as (select x.eleve_id, jsonb_agg(jsonb_build_object('parcours', x.parcours, 'intitule', x.intitule, 'detail', x.detail) order by x.parcours, x.created_at) l
         from parcours_eleves x where x.periode_id = p_periode group by x.eleve_id),
  eg as (select x.eleve_id, jsonb_agg(jsonb_build_object('type', x.type, 'detail', x.detail) order by x.type) l
         from engagements_eleves x where x.annee_id = per.annee_id and x.debut <= per.fin group by x.eleve_id)
  select jsonb_build_object(
    'etablissement', jsonb_build_object(
       'nom', coalesce((select valeur #>> '{}' from parametres where cle = 'etablissement_nom'), ''),
       'adresse', coalesce((select valeur #>> '{}' from parametres where cle = 'etablissement_adresse'), '')),
    'classe', jsonb_build_object('id', cl.id, 'nom', cl.nom, 'niveau', cl.niveau,
       'prof_principal', (select p.prenom || ' ' || p.nom from profils p where p.id = cl.prof_principal_id)),
    'periode', jsonb_build_object('id', per.id, 'libelle', per.libelle, 'debut', per.debut, 'fin', per.fin,
       'annee', (select libelle from annees_scolaires where id = per.annee_id)),
    'statut', coalesce((select statut from bulletins_periode where classe_id = p_classe and periode_id = p_periode), 'ouvert'),
    'afficher_rang', rang,
    'afficher_parcours', coalesce((select (valeur #>> '{}')::boolean from parametres where cle = 'bulletin_afficher_parcours'), true),
    'afficher_engagements', coalesce((select (valeur #>> '{}')::boolean from parametres where cle = 'bulletin_afficher_engagements'), true),
    'moyenne_reference', case when ref_classe then 'classe' else 'groupe' end,
    'moyenne_classe', (select round(avg(m), 2) from gen),
    'enseignements', coalesce((select jsonb_agg(jsonb_build_object(
        'id', en.id, 'matiere', m.nom, 'coefficient', en.coefficient,
        'professeur', (select p.prenom || ' ' || p.nom from profils p where p.id = en.professeur_id),
        'elements', ep.texte, 'moyenne_classe', round(s.a, 2), 'min', round(s.mi, 2), 'max', round(s.ma, 2),
        'sous_matieres', coalesce((select jsonb_agg(jsonb_build_object('id', sm.id, 'libelle', sm.libelle, 'coefficient', sm.coefficient) order by sm.ordre, sm.libelle)
                                   from sous_matieres sm where sm.enseignement_id = en.id
                                     and not exists (select 1 from bulletins_periode bv where bv.classe_id = p_classe and bv.periode_id = p_periode and bv.valide_le < sm.created_at)), '[]'::jsonb)) order by m.nom)
      from enseignements en join matieres m on m.id = en.matiere_id
      left join elements_programme ep on ep.enseignement_id = en.id and ep.periode_id = p_periode
      left join st s on s.enseignement_id = en.id
      where en.classe_id = p_classe), '[]'::jsonb),
    'eleves', coalesce((select jsonb_agg(jsonb_build_object(
        'id', e.id, 'nom', e.nom, 'prenom', e.prenom, 'date_naissance', e.date_naissance,
        'moyenne', g.m, 'rang', case when rang then g.rg end,
        'resultats', coalesce((select jsonb_object_agg(en.id::text, jsonb_build_object('moyenne', x.moy, 'nb', coalesce(x.nb, 0), 'appreciation', a.texte,
                         'sous', coalesce((select jsonb_object_agg(z.sous_matiere_id::text, public.arrondir_moyenne(z.moy)) from sp z
                                           where z.eleve_id = e.id and z.enseignement_id = en.id), '{}'::jsonb)))
                      from enseignements en
                      left join mm x on x.enseignement_id = en.id and x.eleve_id = e.id
                      left join appreciations a on a.enseignement_id = en.id and a.eleve_id = e.id and a.periode_id = p_periode
                      where en.classe_id = p_classe), '{}'::jsonb),
        'absences', jsonb_build_object('demi_journees', coalesce(ab.dj, 0), 'non_justifiees', coalesce(ab.djnj, 0), 'retards', coalesce(ab.ret, 0)),
        'generale', ag.texte, 'mention', ag.mention,
        'competences', coalesce(bc.l, '[]'::jsonb),
        'parcours', coalesce(pa.l, '[]'::jsonb),
        'engagements', coalesce(eg.l, '[]'::jsonb)) order by e.nom, e.prenom)
      from eleves e
      left join genr g on g.eleve_id = e.id
      left join ab on ab.eleve_id = e.id
      left join bc on bc.eleve_id = e.id
      left join pa on pa.eleve_id = e.id
      left join eg on eg.eleve_id = e.id
      left join appreciations_generales ag on ag.eleve_id = e.id and ag.periode_id = p_periode
        and (ag.classe_id is not distinct from p_classe or exists (select 1 from bulletins_periode bp where bp.classe_id = ag.classe_id and bp.periode_id = p_periode and bp.statut = 'publie'))
      where e.classe_id = p_classe and e.deleted_at is null and e.id = p_eleve), '[]'::jsonb),
    'effectif', (select count(*) from eleves e where e.classe_id = p_classe and e.deleted_at is null)
  ) into res;
  return res;
end $$;

create or replace function public.evaluation_bulletin_fige()
returns trigger
language plpgsql security definer set search_path = public as $$
declare cl uuid;
begin
  if public.est_admin() then return case when tg_op = 'DELETE' then old else new end; end if;
  select classe_id into cl from enseignements where id = case when tg_op = 'DELETE' then old.enseignement_id else new.enseignement_id end;
  perform public.verrou_bulletin(cl, case when tg_op = 'DELETE' then old.periode_id else new.periode_id end);
  if tg_op = 'DELETE' then
    if public.periode_figee(cl, old.periode_id) then raise exception 'Bulletin validé : seule la direction peut encore supprimer cette évaluation.'; end if;
    return old;
  end if;
  if tg_op = 'INSERT' then
    if public.periode_figee(cl, new.periode_id) then raise exception 'Bulletin validé : seule la direction peut encore ajouter une évaluation dans cette période.'; end if;
    return new;
  end if;
  if (new.mode, new.sous_matiere_id, new.coefficient, new.bareme, new.date_eval, new.periode_id) is distinct from (old.mode, old.sous_matiere_id, old.coefficient, old.bareme, old.date_eval, old.periode_id)
     and (public.periode_figee(cl, old.periode_id) or public.periode_figee(cl, new.periode_id)) then
    raise exception 'Bulletin validé : seule la direction peut encore changer le calcul de cette évaluation.';
  end if;
  return new;
end $$;

-- Le nom range ce contrôle après « evaluations_regles », qui calcule la période d'après la date.
drop trigger evaluation_bulletin_fige on public.evaluations;
create trigger evaluations_z_bulletin_fige before insert or update or delete on public.evaluations for each row execute function public.evaluation_bulletin_fige();

create or replace function public.bilan_regles() returns trigger
language plpgsql security definer set search_path = public as $$
declare cl uuid;
begin
  if auth.uid() is not null and not public.est_admin() then
    select classe_id into cl from eleves where id = case when tg_op = 'DELETE' then old.eleve_id else new.eleve_id end;
    perform public.verrou_bulletin(cl, case when tg_op = 'DELETE' then old.periode_id else new.periode_id end);
    if public.periode_figee(cl, case when tg_op = 'DELETE' then old.periode_id else new.periode_id end) then
      raise exception 'Bulletin validé ou période verrouillée : seule la direction peut encore changer le bilan de compétences.';
    end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  if auth.uid() is not null then new.saisi_par := auth.uid(); end if;
  return new;
end $$;
drop trigger bilans_regles on public.bilans_competences;
create trigger bilans_regles before insert or update or delete on public.bilans_competences for each row execute function public.bilan_regles();

-- Niveaux de compétences d'une évaluation (dont le bilan du bulletin est calculé) : mêmes règles que le bilan.
-- (Les notes chiffrées restent modifiables tant que la période n'est pas verrouillée : point 61, à décider avec le directeur.)
create function public.competence_eval_figee() returns trigger
language plpgsql security definer set search_path = public as $$
declare ev uuid := case when tg_op = 'DELETE' then old.evaluation_id else new.evaluation_id end; cl uuid; per uuid;
begin
  if auth.uid() is not null and not public.est_admin() then
    select en.classe_id, e.periode_id into cl, per from evaluations e join enseignements en on en.id = e.enseignement_id where e.id = ev;
    if per is not null then
      perform public.verrou_bulletin(cl, per);
      if public.periode_figee(cl, per) then raise exception 'Bulletin validé ou période verrouillée : seule la direction peut encore changer les compétences de cette évaluation.'; end if;
    end if;
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
create trigger acquisitions_z_figees before insert or update or delete on public.acquisitions for each row execute function public.competence_eval_figee();
create trigger evaluation_competences_figees before insert or update or delete on public.evaluation_competences for each row execute function public.competence_eval_figee();

-- Bilan de fin de cycle : celui du cycle précédent (6e) reste, on n'efface que celui du cycle en cours.
create function public.bilan_cycle_garde() returns trigger
language plpgsql security definer set search_path = public as $$
declare j jsonb := to_jsonb(old); niv text; cy smallint;
begin
  if auth.uid() is null or public.est_admin() then return old; end if;
  select c.niveau into niv from eleves e join classes c on c.id = e.classe_id where e.id = old.eleve_id;
  cy := public.cycle_du_niveau(niv);
  if (j ? 'cycle' and (j->>'cycle')::smallint is distinct from cy)
     or (j ? 'competence_id' and not exists (select 1 from competences k where k.id = (j->>'competence_id')::uuid and k.cycle = cy)) then
    raise exception 'Le bilan d''un cycle terminé ne s''efface plus.';
  end if;
  return old;
end $$;
create trigger garde_bilans_cycle before delete on public.bilans_cycle for each row execute function public.bilan_cycle_garde();
create trigger garde_syntheses_cycle before delete on public.syntheses_cycle for each row execute function public.bilan_cycle_garde();

create or replace function public.saisir_bilan_cycle(p_eleve uuid, p_niveaux jsonb, p_synthese text DEFAULT NULL::text)
returns void
language plpgsql set search_path = public as $$
declare x jsonb; cy smallint; n int;
begin
  for x in select * from jsonb_array_elements(coalesce(p_niveaux, '[]'::jsonb)) loop
    if x->>'niveau' is null or x->>'niveau' = 'null' then
      delete from bilans_cycle where eleve_id = p_eleve and competence_id = (x->>'competence_id')::uuid;
    else
      insert into bilans_cycle(eleve_id, competence_id, niveau) values (p_eleve, (x->>'competence_id')::uuid, (x->>'niveau')::smallint)
      on conflict (eleve_id, competence_id) do update set niveau = excluded.niveau;
    end if;
    get diagnostics n = row_count;
  end loop;
  if p_synthese is not null then
    select public.cycle_du_niveau(c.niveau) into cy from eleves e join classes c on c.id = e.classe_id where e.id = p_eleve;
    if btrim(p_synthese) = '' then delete from syntheses_cycle where eleve_id = p_eleve and cycle = cy;
    else insert into syntheses_cycle(eleve_id, cycle, texte) values (p_eleve, cy, btrim(p_synthese))
         on conflict (eleve_id, cycle) do update set texte = excluded.texte; end if;
  end if;
end $$;

-- Déplacer un cours : ni hors des périodes de l'année, ni depuis ou vers une date passée d'une période figée (les absences comptent dans le bulletin).
create function public.cours_deplacable(p_cours uuid, p_debut timestamptz) returns text
language plpgsql stable security definer set search_path = public as $$
declare cl uuid; an uuid; av date; ap date := (p_debut at time zone 'Europe/Paris')::date; p1 uuid; p2 uuid; auj date := (now() at time zone 'Europe/Paris')::date;
begin
  select en.classe_id, k.annee_id, (c.debut at time zone 'Europe/Paris')::date into cl, an, av
    from cours c join enseignements en on en.id = c.enseignement_id join classes k on k.id = en.classe_id where c.id = p_cours;
  if not exists (select 1 from periodes where annee_id = an) then return null; end if;
  select id into p1 from periodes where annee_id = an and av between debut and fin limit 1;
  select id into p2 from periodes where annee_id = an and ap between debut and fin limit 1;
  if p2 is null then return 'cette date est hors des périodes de l''année scolaire'; end if;
  if not public.est_admin() and ((av < auj and p1 is not null and public.periode_figee(cl, p1)) or (ap < auj and public.periode_figee(cl, p2))) then
    return 'le bulletin de cette période est déjà validé (voir la direction)';
  end if;
  return null;
end $$;
revoke all on function public.cours_deplacable(uuid, timestamptz) from public, anon, authenticated;

create or replace function public.reporter_cours(p_cours uuid, p_debut timestamp with time zone, p_motif text DEFAULT NULL::text)
returns void
language plpgsql security definer set search_path = public as $$
declare c public.cours; x text; j date := (p_debut at time zone 'Europe/Paris')::date;
begin
  select * into c from cours where id = p_cours;
  if c.id is null then raise exception 'Cours introuvable'; end if;
  if not public.peut_modifier_cours(p_cours) then raise exception 'Seuls le professeur du cours, la vie scolaire et la direction peuvent le déplacer.'; end if;
  if c.annule then raise exception 'Ce cours est annulé.'; end if;
  if exists (select 1 from appels a where a.cours_id = p_cours and a.valide_a is not null) then raise exception 'L''appel de ce cours est déjà validé : il ne peut plus être déplacé.'; end if;
  if public.jour_ferme(j) then raise exception 'L''établissement est fermé ce jour-là.'; end if;
  x := public.cours_deplacable(p_cours, p_debut);
  if x is not null then raise exception 'Déplacement impossible : %.', x; end if;
  if extract(isodow from j) = 7 then raise exception 'Pas de cours le dimanche.'; end if;
  update cours set report_de = coalesce(report_de, debut), debut = p_debut, fin = p_debut + (fin - debut),
                   motif_report = coalesce(nullif(btrim(coalesce(p_motif, '')), ''), motif_report) where id = p_cours;
  x := public.conflit_cours(p_cours);
  if x is not null then raise exception 'Impossible : conflit avec %.', x; end if;
end $$;

create or replace function public.echanger_cours(p_a uuid, p_b uuid, p_motif text DEFAULT NULL::text)
returns void
language plpgsql security definer set search_path = public as $$
declare a public.cours; b public.cours; x text;
begin
  select * into a from cours where id = p_a; select * into b from cours where id = p_b;
  if a.id is null or b.id is null or a.id = b.id then raise exception 'Cours introuvables.'; end if;
  if not (public.peut_modifier_cours(p_a) and public.peut_modifier_cours(p_b)) then raise exception 'Vous ne pouvez échanger que vos propres cours.'; end if;
  if a.annule or b.annule then raise exception 'Un des cours est annulé.'; end if;
  if exists (select 1 from appels ap where ap.cours_id in (p_a, p_b) and ap.valide_a is not null) then raise exception 'L''appel d''un de ces cours est déjà validé.'; end if;
  x := coalesce(public.cours_deplacable(p_a, b.debut), public.cours_deplacable(p_b, a.debut));
  if x is not null then raise exception 'Échange impossible : %.', x; end if;
  update cours set report_de = coalesce(report_de, debut), debut = b.debut, fin = b.debut + (a.fin - a.debut), motif_report = coalesce(nullif(btrim(coalesce(p_motif, '')), ''), 'Échange de cours') where id = p_a;
  update cours set report_de = coalesce(report_de, debut), debut = a.debut, fin = a.debut + (b.fin - b.debut), motif_report = coalesce(nullif(btrim(coalesce(p_motif, '')), ''), 'Échange de cours') where id = p_b;
  x := coalesce(public.conflit_cours(p_a), public.conflit_cours(p_b));
  if x is not null then raise exception 'Échange impossible : conflit avec %.', x; end if;
end $$;


-- ---------- 7) Incidents et carnet de correspondance ----------

-- L'auteur corrige son récit tant que l'incident est ouvert ; les suites et la clôture appartiennent à la vie scolaire.
create function public.incident_regles() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or public.est_vie_scolaire() then return new; end if;
  if tg_op = 'INSERT' then new.statut := 'ouvert'; new.suites := null; return new; end if;
  if old.statut = 'traite' then raise exception 'Cet incident est traité : seule la vie scolaire peut encore le modifier.'; end if;
  if (new.statut, new.suites) is distinct from (old.statut, old.suites) then raise exception 'Les suites et la clôture d''un incident sont décidées par la vie scolaire.'; end if;
  return new;
end $$;
create trigger incident_regles before insert or update on public.incidents for each row execute function public.incident_regles();
create function public.incident_eleve_regles() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.est_vie_scolaire()
     and exists (select 1 from incidents i where i.statut = 'traite' and i.id in (case when tg_op <> 'INSERT' then old.incident_id end, case when tg_op <> 'DELETE' then new.incident_id end)) then
    raise exception 'Cet incident est traité : seule la vie scolaire peut encore le modifier.';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
create trigger incident_eleve_regles before insert or update or delete on public.incident_eleves for each row execute function public.incident_eleve_regles();

create or replace function public.carnet_regles()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then new.lu_famille_a := null; new.lu_famille_par := null;
  else
    if new.eleve_id is distinct from old.eleve_id then raise exception 'Modification interdite : l''élève ne change pas.'; end if;
    if old.lu_famille_a is not null and (new.objet, new.texte, new.categorie, new.visible_famille) is distinct from (old.objet, old.texte, old.categorie, old.visible_famille) then
      raise exception 'Ce message a été lu par la famille : il ne se modifie plus. Écrivez un nouveau message.';
    end if;
    if (new.objet, new.texte, new.categorie, new.visible_famille) is distinct from (old.objet, old.texte, old.categorie, old.visible_famille)
       and auth.uid() is not null and old.auteur_id is distinct from auth.uid() and not public.est_cpe() then
      raise exception 'Seuls l''auteur du message, le CPE et la direction le modifient.';
    end if;
    if coalesce(current_setting('lc.contexte', true), '') <> 'vu_famille' or old.lu_famille_a is not null then
      new.lu_famille_a := old.lu_famille_a; new.lu_famille_par := old.lu_famille_par;
    end if;
  end if;
  return new;
end $$;

create or replace function public.famille_carnet(p_eleve uuid)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.famille_lecture(p_eleve) then raise exception 'Accès refusé'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', cm.id, 'date', cm.created_at, 'categorie', cm.categorie, 'objet', cm.objet, 'texte', cm.texte,
      'auteur', (select p.prenom || ' ' || p.nom from profils p where p.id = cm.auteur_id), 'version', cm.updated_at, 'vu_le', cm.lu_famille_a,
      'vu_par', (select p.prenom || ' ' || p.nom from profils p where p.id = cm.lu_famille_par)) order by cm.created_at desc)
    from carnet_messages cm where cm.eleve_id = p_eleve and cm.visible_famille), '[]'::jsonb);
end $$;

-- « Vu » : la famille confirme la version qu'elle a sous les yeux, pas un texte changé entre-temps.
drop function public.famille_carnet_vu(uuid);
create function public.famille_carnet_vu(p_message uuid, p_version timestamptz) returns boolean
language plpgsql security definer set search_path = public as $$
declare m public.carnet_messages; nb int;
begin
  select * into m from carnet_messages where id = p_message and visible_famille for update;
  if m.id is null or not public.famille_ecriture(m.eleve_id) then raise exception 'Réservé aux responsables légaux de l''élève.'; end if;
  if m.lu_famille_a is not null then return false; end if;
  if p_version is distinct from m.updated_at then raise exception 'Ce message a été modifié entre-temps : relisez-le avant de confirmer.'; end if;
  perform set_config('lc.contexte', 'vu_famille', true);
  update carnet_messages set lu_famille_a = now(), lu_famille_par = auth.uid() where id = p_message and lu_famille_a is null;
  get diagnostics nb = row_count;
  perform set_config('lc.contexte', '', true);
  return nb > 0;
end $$;
revoke all on function public.famille_carnet_vu(uuid, timestamptz) from public, anon;
grant execute on function public.famille_carnet_vu(uuid, timestamptz) to authenticated;


-- ---------- 8) Accès des parents ----------

-- Relier un compte parent existant à un élève, ou lui (re)donner l'autorité parentale : CPE et direction seulement.
create function public.lien_parent_regles() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.est_cpe()
     and exists (select 1 from responsables_legaux r where r.id = new.responsable_id and r.profil_id is not null)
     and (tg_op = 'INSERT' and not exists (select 1 from eleve_responsables l where l.eleve_id = new.eleve_id and l.responsable_id = new.responsable_id and l.autorite_parentale = new.autorite_parentale)
          or tg_op = 'UPDATE' and (new.eleve_id, new.responsable_id, new.autorite_parentale) is distinct from (old.eleve_id, old.responsable_id, old.autorite_parentale)) then
    raise exception 'Ce responsable a un accès parent : seuls le CPE et la direction changent les élèves reliés et l''autorité parentale.';
  end if;
  return new;
end $$;
create trigger lien_parent_regles before insert or update on public.eleve_responsables for each row execute function public.lien_parent_regles();
-- Adresse corrigée sur une fiche qui a un accès : l'ancien compte (ancienne adresse) est coupé, le CPE crée un nouvel accès.
create function public.responsable_email_regles() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.profil_id is null or lower(btrim(coalesce(new.email, ''))) = lower(btrim(coalesce(old.email, ''))) then return new; end if;
  if auth.uid() is not null and not public.est_cpe() then raise exception 'Ce responsable a un accès parent : seuls le CPE et la direction changent son adresse électronique.'; end if;
  update profils set actif = false where id = old.profil_id and public.compte_parent_seul(old.profil_id);
  new.profil_id := null;
  return new;
end $$;
create trigger responsable_email_regles before update on public.responsables_legaux for each row execute function public.responsable_email_regles();
drop function public.creer_compte_parent(uuid, uuid);
drop function public.infos_invitation_parent(uuid);

create or replace function public.infos_invitation_parent(p_resp uuid, p_email text, p_eleves uuid[] default null)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r public.responsables_legaux;
begin
  if not public.est_cpe() then raise exception 'Réservé au CPE et à la direction.'; end if;
  select * into r from responsables_legaux where id = p_resp;
  if r.id is null then raise exception 'Responsable introuvable.'; end if;
  if r.profil_id is not null then raise exception 'Ce responsable a déjà un accès.'; end if;
  if r.email is null then raise exception 'Ajoutez d''abord l''adresse électronique du responsable.'; end if;
  -- Le CPE confirme l'adresse qu'il a sous les yeux : elle peut avoir été changée depuis par quelqu'un d'autre.
  if lower(btrim(coalesce(p_email, ''))) <> lower(btrim(r.email)) then raise exception 'L''adresse de la fiche a changé : rechargez la page et vérifiez-la avant de créer l''accès.'; end if;
  if not exists (select 1 from eleve_responsables l join eleves e on e.id = l.eleve_id and e.deleted_at is null
                  where l.responsable_id = p_resp and l.autorite_parentale) then
    raise exception 'Seul un responsable qui a l''autorité parentale sur un élève inscrit reçoit un accès.';
  end if;
  -- Élèves que ce parent verra : montrés au CPE, qui les confirme (un lien a pu être ajouté par quelqu'un d'autre).
  if p_eleves is not null and exists (select 1 from eleve_responsables l join eleves e on e.id = l.eleve_id and e.deleted_at is null
                                       where l.responsable_id = p_resp and l.autorite_parentale and not l.eleve_id = any(p_eleves)) then
    raise exception 'La liste des élèves reliés à ce responsable a changé : vérifiez-la avant de créer l''accès.';
  end if;
  return jsonb_build_object('email', lower(r.email), 'nom', r.nom, 'prenom', r.prenom,
    'eleves', (select jsonb_agg(jsonb_build_object('id', e.id, 'nom', e.nom || ' ' || e.prenom, 'classe', c.nom) order by e.nom, e.prenom)
                 from eleve_responsables l join eleves e on e.id = l.eleve_id and e.deleted_at is null left join classes c on c.id = e.classe_id
                where l.responsable_id = p_resp and l.autorite_parentale));
end $$;

create or replace function public.creer_compte_parent(p_id uuid, p_resp uuid, p_email text, p_eleves uuid[])
returns void
language plpgsql security definer set search_path = public, 'auth' as $$
declare r public.responsables_legaux;
begin
  perform public.infos_invitation_parent(p_resp, p_email, coalesce(p_eleves, '{}'));   -- mêmes contrôles
  if not exists (select 1 from auth.users u join responsables_legaux rl on rl.id = p_resp where u.id = p_id and lower(u.email) = lower(rl.email)) then
    raise exception 'Compte introuvable (ou adresse différente de celle de la fiche).';
  end if;
  if exists (select 1 from profils where id = p_id) then raise exception 'Ce compte existe déjà dans Luqmân Campus.'; end if;
  select * into r from responsables_legaux where id = p_resp;
  insert into profils(id, nom, prenom) values (p_id, r.nom, r.prenom);
  insert into user_roles(user_id, role, created_by) values (p_id, 'parent', auth.uid());
  update responsables_legaux set profil_id = p_id where id = p_resp;
end $$;

-- Un accès coupé parce que l'adresse avait changé se rattache si la fiche reprend cette adresse (sinon le compte resterait inutilisable).
create function public.rattacher_compte_parent(p_resp uuid, p_email text, p_eleves uuid[]) returns uuid
language plpgsql security definer set search_path = public as $$
declare v uuid;
begin
  perform public.infos_invitation_parent(p_resp, p_email, coalesce(p_eleves, '{}'));   -- mêmes contrôles (CPE, adresse, élèves, autorité)
  select u.id into v from auth.users u join profils p on p.id = u.id
   where lower(u.email) = lower(btrim(p_email)) and public.compte_parent_seul(u.id) and not exists (select 1 from responsables_legaux r where r.profil_id = u.id) limit 1;
  if v is null then return null; end if;
  update responsables_legaux set profil_id = v where id = p_resp;
  update profils set actif = true where id = v;
  return v;
end $$;
revoke all on function public.infos_invitation_parent(uuid, text, uuid[]), public.creer_compte_parent(uuid, uuid, text, uuid[]), public.rattacher_compte_parent(uuid, text, uuid[]) from public, anon;
grant execute on function public.infos_invitation_parent(uuid, text, uuid[]), public.creer_compte_parent(uuid, uuid, text, uuid[]), public.rattacher_compte_parent(uuid, text, uuid[]) to authenticated;

-- Le commentaire libre d'une famille reste dans sa demande (vie scolaire) : les professeurs ne lisent que « Autre motif ».

create or replace function public.traiter_justifications(p_ids uuid[], p_accepter boolean, p_reponse text DEFAULT NULL::text)
returns integer
language plpgsql security definer set search_path = public as $$
declare rep text := nullif(btrim(coalesce(p_reponse, '')), ''); nb int; pres uuid[];
begin
  if not public.est_vie_scolaire() then raise exception 'Réservé à la vie scolaire.'; end if;
  if p_accepter is null then raise exception 'Choisissez d''accepter ou de refuser.'; end if;
  if not p_accepter and rep is null then raise exception 'Indiquez la raison du refus (elle est visible de la famille).'; end if;
  if length(coalesce(rep, '')) > 300 then raise exception 'La réponse fait 300 caractères au plus.'; end if;
  with t as (update justifications_familles set statut = case when p_accepter then 'acceptee' else 'refusee' end, reponse = rep,
                    traite_par = auth.uid(), traite_a = now()
              where id = any(coalesce(p_ids, '{}')) and statut = 'en_attente' and public.parent_autorise(auteur_id, eleve_id) returning presence_id, motif)
  select array_agg(presence_id) into pres from t;
  nb := coalesce(array_length(pres, 1), 0);
  if p_accepter and nb > 0 then
    perform set_config('lc.contexte', 'justification', true);
    update presences pr set justifiee = true, justifie_par = auth.uid(), justifie_a = now(),
           motif = j.motif
      from justifications_familles j
     where pr.id = any(pres) and j.presence_id = pr.id and j.id = any(p_ids) and pr.statut in ('absent', 'retard') and not pr.justifiee;
    perform set_config('lc.contexte', '', true);
  end if;
  return nb;
end $$;


-- ---------- 9) Emploi du temps et progressions ----------

-- Le motif d'indisponibilité d'un professeur n'est lu que par lui et par la vie scolaire ; l'auteur est toujours le vrai.
create function public.voit_regle_edt(p_cible_type text, p_cible_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.est_personnel() and (p_cible_type <> 'professeur' or p_cible_id = auth.uid() or public.est_vie_scolaire())
$$;
revoke all on function public.voit_regle_edt(text, uuid) from public, anon;
grant execute on function public.voit_regle_edt(text, uuid) to authenticated;
drop policy edt_regles_lecture on public.edt_regles;
create policy edt_regles_lecture on public.edt_regles for select using (public.voit_regle_edt(cible_type, cible_id));
create function public.edt_regle_auteur() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op = 'UPDATE' then new.created_by := old.created_by; elsif auth.uid() is not null then new.created_by := auth.uid(); end if;
  return new;
end $$;
create trigger edt_regle_auteur before insert or update on public.edt_regles for each row execute function public.edt_regle_auteur();

create or replace function public.edt_donnees(p_annee uuid DEFAULT NULL::uuid)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare an uuid := coalesce(p_annee, (select id from annees_scolaires where active order by debut desc limit 1), (select id from annees_scolaires order by debut desc limit 1));
begin
  if not public.est_personnel() then raise exception 'Réservé au personnel de l''établissement.'; end if;
  return jsonb_build_object(
    'annee', (select jsonb_build_object('id', a.id, 'libelle', a.libelle, 'debut', a.debut, 'fin', a.fin) from annees_scolaires a where a.id = an),
    'max_matiere_jour', coalesce((select (valeur #>> '{}')::int from parametres where cle = 'edt_max_matiere_jour'), 2),
    'semaine_courante', public.edt_semaine_de((now() at time zone 'Europe/Paris')::date),
    'creneaux', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'jour', jour, 'debut', to_char(debut, 'HH24:MI'), 'fin', to_char(fin, 'HH24:MI')) order by jour, debut) from creneaux), '[]'::jsonb),
    'salles', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'nom', nom, 'type', type, 'capacite', capacite) order by nom) from salles where actif), '[]'::jsonb),
    'classes', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'nom', nom, 'niveau', niveau) order by nom) from classes where annee_id = an), '[]'::jsonb),
    'matieres', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'code', code, 'nom', nom) order by nom) from matieres), '[]'::jsonb),
    'groupes', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'classe_id', g.classe_id, 'nom', g.nom) order by g.nom) from groupes g join classes c on c.id = g.classe_id where c.annee_id = an), '[]'::jsonb),
    'professeurs', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'nom', p.prenom || ' ' || p.nom) order by p.nom, p.prenom)
        from profils p where p.id in (select professeur_id from enseignements) or exists (select 1 from user_roles r where r.user_id = p.id and r.role in ('professeur', 'professeur_principal'))), '[]'::jsonb),
    'enseignements', coalesce((select jsonb_agg(jsonb_build_object('id', e.id, 'classe_id', e.classe_id, 'matiere_id', e.matiere_id, 'professeur_id', e.professeur_id,
        'heures_hebdo', e.heures_hebdo, 'bloc', e.bloc, 'groupe_id', e.groupe_id, 'salle_id', e.salle_id))
        from enseignements e join classes c on c.id = e.classe_id where c.annee_id = an), '[]'::jsonb),
    'regles', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'cible_type', r.cible_type, 'cible_id', r.cible_id, 'jour', r.jour, 'debut', to_char(r.debut, 'HH24:MI'), 'fin', to_char(r.fin, 'HH24:MI'),
        'obligatoire', r.obligatoire, 'poids', r.poids, 'motif', case when public.voit_regle_edt(r.cible_type, r.cible_id) then r.motif end, 'created_at', r.created_at,
        'saisi_par', case when public.voit_regle_edt(r.cible_type, r.cible_id) then (select p.prenom || ' ' || p.nom from profils p where p.id = r.created_by) end) order by r.created_at) from edt_regles r where r.actif), '[]'::jsonb),
    'versions', coalesce((select jsonb_agg(jsonb_build_object('id', v.id, 'nom', v.nom, 'statut', v.statut, 'score', v.score, 'publie_du', v.publie_du, 'publie_au', v.publie_au, 'updated_at', v.updated_at,
        'seances', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'enseignement_id', s.enseignement_id, 'creneau_id', s.creneau_id, 'salle_id', s.salle_id, 'duree', s.duree, 'verrouillee', s.verrouillee, 'semaine', s.semaine))
                   from edt_seances s where s.version_id = v.id), '[]'::jsonb)) order by v.created_at desc) from edt_versions v where v.annee_id = an), '[]'::jsonb));
end $$;

-- Remarque de la direction sur une progression : lue par la direction et le professeur concerné seulement.
do $$ declare c text; begin
  revoke select on public.sequences from authenticated;
  select string_agg(quote_ident(attname), ', ') into c from pg_attribute where attrelid = 'public.sequences'::regclass and attnum > 0 and not attisdropped and attname <> 'commentaire_direction';
  execute 'grant select (' || c || ') on public.sequences to authenticated';
end $$;

create or replace function public.donnees_pedagogie(p_ens uuid)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare e record; d text; rt int; cy int;
begin
  if not public.est_personnel() then raise exception 'Réservé au personnel de l''établissement.'; end if;
  select en.*, c.niveau, c.nom classe, m.nom matiere into e from enseignements en join classes c on c.id = en.classe_id join matieres m on m.id = en.matiere_id where en.id = p_ens;
  if e.id is null then raise exception 'Enseignement introuvable'; end if;
  d := public.discipline_enseignement(p_ens); rt := public.rentree_de_classe(e.classe_id); cy := public.cycle_du_niveau(e.niveau);
  return jsonb_build_object(
    'enseignement', jsonb_build_object('id', e.id, 'classe', e.classe, 'niveau', e.niveau, 'matiere', e.matiere, 'professeur_id', e.professeur_id,
       'professeur', (select p.prenom || ' ' || p.nom from profils p where p.id = e.professeur_id), 'peut_editer', public.peut_editer_enseignement(p_ens)),
    'discipline', d, 'rentree', rt,
    'programme', (select to_jsonb(p) from public.programme_en_vigueur(d, e.niveau, rt) p where p.id is not null),
    'prochain', (select to_jsonb(p) from programmes_officiels p where p.actif and p.discipline = d and p.niveau = e.niveau and p.rentree_debut > rt order by p.rentree_debut limit 1),
    'programmes', coalesce((select jsonb_agg(to_jsonb(p) order by p.rentree_debut) from programmes_officiels p where p.actif and p.discipline = d and p.niveau = e.niveau), '[]'::jsonb),
    'competences', coalesce((select jsonb_agg(jsonb_build_object('id', k.id, 'code', k.code, 'libelle', k.libelle) order by k.ordre) from competences k where k.cycle = cy and k.actif), '[]'::jsonb),
    'sequences', coalesce((select jsonb_agg(case when public.est_admin() or e.professeur_id = auth.uid() then to_jsonb(s) else to_jsonb(s) - 'commentaire_direction' end order by s.ordre, s.date_debut nulls last, s.created_at) from sequences s where s.enseignement_id = p_ens), '[]'::jsonb),
    'fiches', coalesce((select jsonb_agg(to_jsonb(f) || jsonb_build_object('fichiers', coalesce((select jsonb_agg(jsonb_build_object('id', ff.id, 'nom', ff.nom, 'type_mime', ff.type_mime, 'taille', ff.taille, 'pour_eleves', ff.pour_eleves) order by ff.created_at)
         from fiches_fichiers ff where ff.fiche_id = f.id), '[]'::jsonb)) order by f.created_at desc)
       from fiches f where f.enseignement_id = p_ens and (f.auteur = auth.uid() or f.partagee or public.est_admin())), '[]'::jsonb),
    'evaluations', case when public.voit_notes_ens(p_ens)
       then coalesce((select jsonb_agg(jsonb_build_object('id', ev.id, 'titre', ev.titre, 'date_eval', ev.date_eval, 'type', ev.type, 'sequence_id', ev.sequence_id) order by ev.date_eval, ev.created_at)
         from evaluations ev where ev.enseignement_id = p_ens), '[]'::jsonb) else '[]'::jsonb end,
    'cours', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'debut', c.debut, 'fin', c.fin, 'annule', c.annule, 'cahier', (select to_jsonb(ct) from cahier_textes ct where ct.cours_id = c.id),
         'suivi', jsonb_build_object('total', (select count(*) from public.eleves_du_cours(c.id)),
            'vus', (select count(*) from suivi_cahier s where s.cours_id = c.id and s.vu_le is not null),
            'faits', (select count(*) from suivi_cahier s where s.cours_id = c.id and s.fait_le is not null))) order by c.debut)
       from cours c where c.enseignement_id = p_ens and c.debut > now() - interval '21 days' and c.debut < now() + interval '28 days'), '[]'::jsonb));
end $$;

-- Retirer une séquence d'une progression soumise ou validée : le reste repasse en brouillon, la direction revoit l'ensemble.
create function public.sequence_retiree() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.est_admin() and old.statut in ('soumise', 'validee') then
    update sequences set statut = 'brouillon' where enseignement_id = old.enseignement_id and statut in ('soumise', 'validee');
  end if;
  return null;
end $$;
create trigger sequence_retiree after delete on public.sequences for each row execute function public.sequence_retiree();

-- La direction valide ce qu'elle a lu : si le professeur a changé une séquence entre-temps, rien n'est validé.
drop function public.valider_progression(uuid, text, text);
create function public.valider_progression(p_ens uuid, p_decision text, p_commentaire text default null, p_vues jsonb default null) returns integer
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public.est_admin() then raise exception 'La validation des progressions est faite par la direction.'; end if;
  if p_decision is null or p_decision not in ('validee', 'a_revoir') then raise exception 'Décision inconnue'; end if;
  if p_decision = 'a_revoir' and nullif(btrim(coalesce(p_commentaire, '')), '') is null then raise exception 'Indique au professeur ce qu''il faut reprendre.'; end if;
  perform 1 from sequences where enseignement_id = p_ens and statut = 'soumise' for update;
  if exists (select 1 from sequences s where s.enseignement_id = p_ens and s.statut = 'soumise'
              and not exists (select 1 from jsonb_array_elements(coalesce(p_vues, '[]'::jsonb)) v where (v->>'id')::uuid = s.id and (v->>'version')::timestamptz = s.updated_at)) then
    raise exception 'La progression a changé depuis son affichage : relis-la avant de décider.';
  end if;
  update sequences set statut = p_decision, commentaire_direction = nullif(btrim(coalesce(p_commentaire, '')), '') where enseignement_id = p_ens and statut = 'soumise';
  get diagnostics n = row_count; return n;
end $$;
revoke all on function public.valider_progression(uuid, text, text, jsonb) from public, anon;
grant execute on function public.valider_progression(uuid, text, text, jsonb) to authenticated;


-- ---------- 10) Dossiers des élèves : professeur principal actuel seulement, années passées figées ----------

-- Vrai si la personne connectée est encore professeur et professeur principal de la classe de cet élève, présent, cette année.
create function public.est_pp_de_eleve(p_eleve uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.a_un_role(array['professeur','professeur_principal']::public.role_app[])
     and exists (select 1 from eleves e join classes c on c.id = e.classe_id join annees_scolaires a on a.id = c.annee_id and a.active
                  where e.id = p_eleve and e.deleted_at is null and c.prof_principal_id = auth.uid())
$$;
revoke all on function public.est_pp_de_eleve(uuid) from public, anon, authenticated;

create or replace function public.peut_dossier_eleve(p_eleve uuid)
returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  return public.est_admin() or public.est_cpe()
      or public.est_pp_de_eleve(p_eleve);
end $$;

create or replace function public.peut_engagement(p_eleve uuid)
returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  return public.est_vie_scolaire()
      or public.est_pp_de_eleve(p_eleve);
end $$;

create or replace function public.voit_anciens_bulletins(p_eleve uuid)
returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  return public.est_cpe()
      or public.est_pp_de_eleve(p_eleve);
end $$;

create or replace function public.peut_dossier_classe(p_classe uuid)
returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  return public.est_admin() or public.est_cpe()
      or (public.a_un_role(array['professeur','professeur_principal']::public.role_app[]) and exists (select 1 from classes c join annees_scolaires a on a.id = c.annee_id and a.active where c.id = p_classe and c.prof_principal_id = auth.uid()));
end $$;

create or replace function public.est_vs_ou_pp()
returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  return public.est_vie_scolaire() or (public.a_un_role(array['professeur','professeur_principal']::public.role_app[]) and exists (select 1 from classes c join annees_scolaires a on a.id = c.annee_id and a.active where c.prof_principal_id = auth.uid()));
end $$;

create or replace function public.dossier_regles()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    if auth.uid() is not null and not public.est_admin() and old.annee_id is distinct from (select id from annees_scolaires where active limit 1) then
      raise exception 'Seule la direction supprime une ligne du dossier d''une année passée.';
    end if;
    return old;
  end if;
  if tg_op = 'UPDATE' and (new.eleve_id is distinct from old.eleve_id or new.annee_id is distinct from old.annee_id) then
    raise exception 'Modification interdite : l''élève et l''année ne changent pas.';
  end if;
  if new.annee_id is null then new.annee_id := (select id from annees_scolaires where active limit 1); end if;
  -- Hors direction, on n'écrit que dans l'année active (les années passées sont figées).
  if not public.est_admin() and new.annee_id is distinct from (select id from annees_scolaires where active limit 1) then
    raise exception 'Seule la direction modifie le dossier d''une année passée ou à venir.';
  end if;
  if tg_op = 'UPDATE' and not public.est_admin() and old.annee_id is distinct from (select id from annees_scolaires where active limit 1) then
    raise exception 'Seule la direction modifie le dossier d''une année passée.';
  end if;
  if new.annee_id is null then raise exception 'Aucune année scolaire active.'; end if;
  return new;
end $$;

create trigger dossier_retrait_brevet_fiches before delete on public.brevet_fiches for each row execute function public.dossier_regles();
create trigger dossier_retrait_orientation_decisions before delete on public.orientation_decisions for each row execute function public.dossier_regles();
create trigger dossier_retrait_orientation_voeux before delete on public.orientation_voeux for each row execute function public.dossier_regles();
create trigger dossier_retrait_pix_resultats before delete on public.pix_resultats for each row execute function public.dossier_regles();
create trigger dossier_retrait_socle_brevet before delete on public.socle_brevet for each row execute function public.dossier_regles();
create trigger dossier_retrait_stages_eleves before delete on public.stages_eleves for each row execute function public.dossier_regles();
create trigger dossier_retrait_suivi_annuel_eleves before delete on public.suivi_annuel_eleves for each row execute function public.dossier_regles();

create or replace function public.orientation_regles()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    if old.decision is not null and not public.est_admin() then raise exception 'Seule la direction supprime une décision d''orientation.'; end if;
    return old;
  end if;
  if tg_op = 'UPDATE' and new.phase is distinct from old.phase then
    raise exception 'Modification interdite : la phase (provisoire ou définitive) ne change pas.';
  end if;
  if not public.est_admin() then
    if tg_op = 'INSERT' and (new.decision is not null or new.decision_le is not null) then
      raise exception 'Seule la direction enregistre la décision d''orientation.';
    end if;
    if tg_op = 'UPDATE' and (new.decision is distinct from old.decision or new.decision_le is distinct from old.decision_le) then
      raise exception 'Seule la direction enregistre la décision d''orientation.';
    end if;
    if tg_op = 'UPDATE' and old.decision is not null and (to_jsonb(new) - 'updated_at' - 'updated_by') is distinct from (to_jsonb(old) - 'updated_at' - 'updated_by') then
      raise exception 'La décision d''orientation est prise : la proposition et l''avis ne changent plus (voir la direction).';
    end if;
  end if;
  return new;
end $$;

create function public.orientation_voeux_regles() returns trigger
language plpgsql security definer set search_path = public as $$
declare v public.orientation_voeux := case when tg_op = 'DELETE' then old else new end;
begin
  if auth.uid() is null or public.est_admin() then return v; end if;
  -- (Un enregistrement qui ne change aucun vœu reste possible.)
  if tg_op <> 'DELETE' and exists (select 1 from orientation_voeux x where x.eleve_id = v.eleve_id and x.annee_id = v.annee_id and x.phase = v.phase and x.rang = v.rang and x.voie = v.voie) then return v; end if;
  if exists (select 1 from orientation_decisions d where d.eleve_id = v.eleve_id and d.annee_id = v.annee_id and d.phase = v.phase and d.decision is not null) then
    raise exception 'La décision d''orientation est prise : les vœux ne changent plus (voir la direction).';
  end if;
  return v;
end $$;
create trigger orientation_voeux_regles before insert or update or delete on public.orientation_voeux for each row execute function public.orientation_voeux_regles();


-- Bilan, appréciation générale, bulletins et conseil : professeur principal de cette année, élève présent.
create or replace function public.peut_bilan(p_eleve uuid) returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  return public.est_admin()
      or (public.a_un_role(array['professeur_principal']::public.role_app[])
          and exists (select 1 from public.eleves e join public.classes c on c.id = e.classe_id join public.annees_scolaires a on a.id = c.annee_id and a.active
                      where e.id = p_eleve and e.deleted_at is null and c.prof_principal_id = auth.uid()));
end $$;
create or replace function public.voit_toute_la_classe(p_classe uuid) returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  return public.est_admin()
      or (public.est_personnel() and coalesce((select (valeur #>> '{}')::boolean from public.parametres where cle = 'notes_visibles_tout_personnel'), false))
      or (public.est_personnel() and exists (select 1 from public.classes c join public.annees_scolaires a on a.id = c.annee_id and a.active where c.id = p_classe and c.prof_principal_id = auth.uid()));
end $$;
create or replace function public.peut_animer_conseil(p_classe uuid) returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  return public.est_admin() or (public.est_personnel() and exists (select 1 from public.classes c join public.annees_scolaires a on a.id = c.annee_id and a.active where c.id = p_classe and c.prof_principal_id = auth.uid()));
end $$;

-- ---------- 11) Conseil de classe, banque de phrases, photos, fichiers ----------

-- Remarques internes du conseil : direction et professeur principal, quel que soit le réglage « notes visibles par tous ».
drop policy conseil_eleves_lecture on public.conseil_eleves;
create policy conseil_eleves_lecture on public.conseil_eleves for select
  using (exists (select 1 from public.conseils c where c.id = conseil_eleves.conseil_id and public.peut_animer_conseil(c.classe_id)));
-- Phrase de départ (sans auteur) : un professeur corrige son texte, il ne se l'approprie pas et ne la cache pas aux autres.
create function public.phrase_regles() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or public.est_admin() then return new; end if;
  new.created_by := old.created_by;
  if old.created_by is null then new.partage := old.partage; end if;
  return new;
end $$;
create trigger phrase_regles before update on public.banque_phrases for each row execute function public.phrase_regles();
-- Fichier d'une fiche : lu par les élèves d'un cours si la fiche est partagée, ou si son auteur assure ce cours.
create function public.fiche_diffusee(p_fiche uuid, p_cours uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from fiches f, cours c join enseignements en on en.id = c.enseignement_id
                  where f.id = p_fiche and c.id = p_cours and (f.partagee or f.auteur in (en.professeur_id, c.remplacant_id)))
$$;
revoke all on function public.fiche_diffusee(uuid, uuid) from public, anon;
grant execute on function public.fiche_diffusee(uuid, uuid) to authenticated;
drop policy fichiers_lecture on public.fiches_fichiers;
create policy fichiers_lecture on public.fiches_fichiers for select using (
  exists (select 1 from public.fiches f where f.id = fiche_id)
  or (pour_eleves and exists (select 1 from public.cahier_textes ct where ct.fiche_id = fiches_fichiers.fiche_id and public.fiche_diffusee(ct.fiche_id, ct.cours_id))));
-- (« not valid » : contrôlé pour toute nouvelle ligne, sans relire les lignes fictives existantes.)
alter table public.photos_eleves add constraint photos_eleves_image_stricte check (image ~ '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$') not valid;
alter table public.fiches_fichiers add constraint fiches_fichiers_extension check (
  lower(substring(nom from '\.([A-Za-z0-9]+)$')) = any (case type_mime
    when 'application/pdf' then array['pdf'] when 'image/png' then array['png'] when 'image/jpeg' then array['jpg','jpeg'] when 'text/plain' then array['txt']
    when 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' then array['docx']
    when 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' then array['xlsx']
    when 'application/vnd.openxmlformats-officedocument.presentationml.presentation' then array['pptx']
    when 'application/vnd.oasis.opendocument.text' then array['odt'] when 'application/vnd.oasis.opendocument.spreadsheet' then array['ods']
    when 'application/vnd.oasis.opendocument.presentation' then array['odp'] else array[]::text[] end) is true) not valid;


-- ---------- 12) Comptes : sessions coupées, journal fidèle, fonctions internes fermées ----------

-- Appelées seulement par la fonction serveur gerer-comptes (clé secrète), une fois l'action autorisée puis réellement faite.
do $$ begin if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin; end if; end $$;
create function public.couper_sessions(p_cible uuid) returns integer
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  delete from auth.sessions where user_id = p_cible;
  get diagnostics n = row_count; return n;
end $$;
drop function public.journaliser_compte(text, uuid);
create function public.journaliser_compte(p_action text, p_cible uuid, p_auteur uuid) returns void
language sql security definer set search_path = public as $$
  insert into journal_audit(auteur, table_nom, operation, ligne_id, apres)
  values (p_auteur, 'comptes', upper(p_action), p_cible::text, jsonb_build_object('action', p_action))
$$;
revoke all on function public.couper_sessions(uuid), public.journaliser_compte(text, uuid, uuid) from public, anon, authenticated;
grant execute on function public.couper_sessions(uuid), public.journaliser_compte(text, uuid, uuid) to service_role;
revoke execute on function public.periode_figee(uuid, uuid), public.calcul_ens_fige(uuid, uuid), public.edt_semaine_de(date), public.arrondir_moyenne(numeric) from public, anon, authenticated;
revoke execute on function public.engagement_fige(uuid, uuid, date), public.cle_reference(uuid) from public, anon, authenticated;
