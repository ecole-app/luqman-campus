-- Luqmân Campus — étape 6, compléments (validés par Ahmed le 29-11-2026) :
-- 1) semaines A/B ; 2) les professeurs saisissent leurs indisponibilités, la vie scolaire peut le faire pour eux ;
-- 3) « Mon emploi du temps » ; 4) échange de deux séances (direction) ; 5) un professeur reporte ou échange
--    lui-même un de ses cours (la vie scolaire et la direction aussi), contrôlé contre les conflits.
-- Données fictives uniquement tant que l'étape 0b n'est pas faite.

-- ---------- 1) Semaines A/B ----------
alter table public.edt_seances add column semaine char(1) check (semaine in ('A', 'B'));  -- vide = toutes les semaines
alter table public.edt_seances drop constraint edt_seances_version_id_enseignement_id_creneau_id_key;
alter table public.edt_seances add constraint edt_seances_unique unique nulls not distinct (version_id, enseignement_id, creneau_id, semaine);
insert into public.parametres(cle, valeur, description) values
 ('edt_semaine_a', 'null', 'Emploi du temps : lundi d''une semaine A (vide = première semaine de l''année scolaire). Les semaines entièrement fermées (vacances) ne comptent pas.')
on conflict (cle) do nothing;

-- Semaine A ou B d'une date : on compte les semaines ouvertes (au moins un jour sans fermeture) depuis la semaine A de référence.
create function public.edt_semaine_de(p_date date) returns text
language plpgsql stable security definer set search_path = public as $$
declare ref date; lun date := p_date - (extract(isodow from p_date)::int - 1); n int;
begin
  ref := nullif(nullif(coalesce((select valeur #>> '{}' from parametres where cle = 'edt_semaine_a'), ''), 'null'), '')::date;
  if ref is null then
    ref := (select a.debut from annees_scolaires a where a.active order by a.debut desc limit 1);
    if ref is null then ref := (select a.debut from annees_scolaires a order by a.debut desc limit 1); end if;
  end if;
  if ref is null then return 'A'; end if;
  ref := ref - (extract(isodow from ref)::int - 1);
  if lun < ref then return 'A'; end if;
  select count(*) into n from generate_series(ref, lun - 7, interval '7 days') w(d)
   where exists (select 1 from generate_series(w.d, w.d + interval '4 days', interval '1 day') j(x) where not public.jour_ferme(j.x::date));
  return case when n % 2 = 0 then 'A' else 'B' end;
end $$;

drop function public.controler_edt(uuid);
drop function public.edt_occupation(uuid);
create function public.edt_occupation(p_version uuid)
returns table (seance_id uuid, enseignement_id uuid, classe_id uuid, professeur_id uuid, salle_id uuid, groupe_id uuid, matiere_id uuid,
               creneau_id uuid, jour smallint, debut time, fin time, rang int, bloc smallint, semaine text)
language sql stable security definer set search_path = public as $$
  with cr as (select c.id, c.jour, c.debut, c.fin, row_number() over (partition by c.jour order by c.debut)::int rn from creneaux c)
  select s.id, e.id, e.classe_id, e.professeur_id, coalesce(s.salle_id, e.salle_id), e.groupe_id, e.matiere_id,
         c2.id, c2.jour, c2.debut, c2.fin, (c2.rn - c1.rn)::int, coalesce(s.duree, e.bloc)::smallint, s.semaine::text
  from edt_seances s join enseignements e on e.id = s.enseignement_id
  join cr c1 on c1.id = s.creneau_id
  join cr c2 on c2.jour = c1.jour and c2.rn between c1.rn and c1.rn + coalesce(s.duree, e.bloc) - 1
  where s.version_id = p_version
$$;

-- Conflits : comme avant, mais semaine par semaine (une séance « semaine A » et une « semaine B » peuvent partager un créneau).
create function public.controler_edt(p_version uuid) returns table (nature text, message text)
language plpgsql stable security definer set search_path = public as $$
declare mx int := coalesce((select (valeur #>> '{}')::int from parametres where cle = 'edt_max_matiere_jour'), 2);
begin
  if not public.est_personnel() then raise exception 'Réservé au personnel de l''établissement.'; end if;
  return query
  with o as (select x.*, w.sem from public.edt_occupation(p_version) x cross join (values ('A'), ('B')) w(sem) where x.semaine is null or x.semaine = w.sem),
  nomc as (select o.*, cl.nom classe, m.nom matiere, to_char(o.debut, 'HH24:MI') h,
             (array['lundi','mardi','mercredi','jeudi','vendredi','samedi'])[o.jour] j,
             case when o.semaine is null then '' else ' (semaine ' || o.semaine || ')' end sw
           from o join classes cl on cl.id = o.classe_id join matieres m on m.id = o.matiere_id),
  res as (
    select 'bloc'::text nat, format('%s %s : la séance de %s h ne tient pas avant la pause (%s %s).', a.classe, a.matiere, a.bloc, a.j, a.h) msg
    from (select seance_id, min(classe) classe, min(matiere) matiere, min(bloc) bloc, min(j) j, min(h) h, count(*) n from nomc where sem = coalesce(semaine, 'A') group by seance_id) a
    where a.n < a.bloc
    union all
    select 'bloc', format('%s %s : la séance de %s h est coupée par une pause (%s %s).', a.classe, a.matiere, a.bloc, a.j, a.h)
    from nomc a join nomc b on b.seance_id = a.seance_id and b.sem = a.sem and b.rang = a.rang + 1 where b.debut - a.fin > interval '20 minutes'
    union all
    select 'classe', format('%s : deux cours en même temps (%s et %s, %s %s%s).', a.classe, a.matiere, b.matiere, a.j, a.h, case when a.semaine is null and b.semaine is null then '' else ', semaine ' || a.sem end)
    from nomc a join nomc b on b.creneau_id = a.creneau_id and b.sem = a.sem and b.classe_id = a.classe_id and b.seance_id > a.seance_id
    where not (a.groupe_id is not null and b.groupe_id is not null and a.groupe_id <> b.groupe_id)
    union all
    select 'professeur', format('%s : deux classes en même temps (%s et %s, %s %s%s).', coalesce((select p.prenom || ' ' || p.nom from profils p where p.id = a.professeur_id), 'Professeur'), a.classe, b.classe, a.j, a.h,
           case when a.semaine is null and b.semaine is null then '' else ', semaine ' || a.sem end)
    from nomc a join nomc b on b.creneau_id = a.creneau_id and b.sem = a.sem and b.professeur_id = a.professeur_id and b.seance_id > a.seance_id
    union all
    select 'salle', format('%s : deux cours en même temps (%s et %s, %s %s).', sa.nom, a.classe, b.classe, a.j, a.h)
    from nomc a join nomc b on b.creneau_id = a.creneau_id and b.sem = a.sem and b.salle_id = a.salle_id and b.seance_id > a.seance_id join salles sa on sa.id = a.salle_id
    union all
    select 'indisponible', format('%s %s placé %s %s%s alors que %s.', a.classe, a.matiere, a.j, a.h, a.sw, coalesce(r.motif, 'c''est une indisponibilité obligatoire'))
    from nomc a join edt_regles r on r.actif and r.obligatoire
      and (r.jour is null or r.jour = a.jour) and (r.debut is null or (a.debut < r.fin and a.fin > r.debut))
      and ((r.cible_type = 'professeur' and r.cible_id = a.professeur_id) or (r.cible_type = 'classe' and r.cible_id = a.classe_id)
        or (r.cible_type = 'salle' and r.cible_id = a.salle_id) or (r.cible_type = 'matiere' and r.cible_id = a.matiere_id))
    where a.sem = coalesce(a.semaine, 'A')
    union all
    select 'matiere_jour', format('%s : %s h de %s le %s, semaine %s (maximum %s).', min(a.classe), count(*), min(a.matiere), min(a.j), a.sem, mx)
    from nomc a group by a.classe_id, a.matiere_id, a.jour, a.groupe_id, a.sem having count(*) > mx)
  select distinct on (res.msg) res.nat, res.msg from res;
end $$;

-- Publication : une séance « semaine A » ne crée des cours que les semaines A.
create or replace function public.publier_edt(p_version uuid, p_debut date, p_fin date) returns integer
language plpgsql security definer set search_path = public as $$
declare v public.edt_versions; n int; c record;
begin
  if not public.est_admin() then raise exception 'L''emploi du temps est géré par la direction.'; end if;
  select * into v from edt_versions where id = p_version;
  if v.id is null then raise exception 'Version introuvable'; end if;
  if p_debut is null or p_fin is null or p_fin < p_debut then raise exception 'Dates de publication invalides.'; end if;
  if p_fin - p_debut > 380 then raise exception 'Publication limitée à une année scolaire.'; end if;
  select * into c from public.controler_edt(p_version) limit 1;
  if found then raise exception 'Conflit à corriger avant de publier : %', c.message; end if;
  perform set_config('lc.publication_edt', 'oui', true);
  delete from cours co where co.edt_version_id is not null
    and (co.debut at time zone 'Europe/Paris')::date between p_debut and p_fin
    and not exists (select 1 from appels a where a.cours_id = co.id);
  with sem as (select l::date lundi, public.edt_semaine_de(l::date) s
               from generate_series(p_debut - (extract(isodow from p_debut)::int - 1), p_fin, interval '7 days') l)
  insert into cours(enseignement_id, debut, fin, salle, groupe_id, edt_version_id)
  select o.enseignement_id, (x.d + min(o.debut)) at time zone 'Europe/Paris', (x.d + max(o.fin)) at time zone 'Europe/Paris',
         (select nom from salles where id = min(o.salle_id::text)::uuid), min(o.groupe_id::text)::uuid, p_version
  from public.edt_occupation(p_version) o
  join generate_series(p_debut, p_fin, interval '1 day') g(dd) on extract(isodow from g.dd) = o.jour
  cross join lateral (select g.dd::date d) x
  join sem on sem.lundi = x.d - (extract(isodow from x.d)::int - 1)
  where not public.jour_ferme(x.d) and (o.semaine is null or o.semaine = sem.s)
  group by o.seance_id, o.enseignement_id, x.d
  having not exists (select 1 from cours co where co.enseignement_id = o.enseignement_id and co.debut = (x.d + min(o.debut)) at time zone 'Europe/Paris');
  get diagnostics n = row_count;
  perform set_config('lc.publication_edt', '', true);
  update edt_versions set statut = 'brouillon', publie_le = null where annee_id = v.annee_id and id <> v.id and statut = 'publie';
  update edt_versions set statut = 'publie', publie_du = p_debut, publie_au = p_fin, publie_le = now() where id = v.id;
  return n;
end $$;

create or replace function public.enregistrer_edt(p_version uuid, p_nom text, p_seances jsonb, p_score jsonb default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare v uuid := p_version; an uuid; c record;
begin
  if not public.est_admin() then raise exception 'L''emploi du temps est géré par la direction.'; end if;
  if v is null then
    an := coalesce((select id from annees_scolaires where active order by debut desc limit 1), (select id from annees_scolaires order by debut desc limit 1));
    insert into edt_versions(annee_id, nom, score) values (an, coalesce(nullif(btrim(p_nom), ''), 'Emploi du temps'), p_score) returning id into v;
  else
    if not exists (select 1 from edt_versions where id = v) then raise exception 'Version introuvable'; end if;
    update edt_versions set nom = coalesce(nullif(btrim(p_nom), ''), nom), score = coalesce(p_score, score) where id = v;
    delete from edt_seances where version_id = v;
  end if;
  insert into edt_seances(version_id, enseignement_id, creneau_id, salle_id, duree, verrouillee, semaine)
  select v, (x->>'enseignement_id')::uuid, (x->>'creneau_id')::uuid, nullif(x->>'salle_id', '')::uuid, nullif(x->>'duree', '')::smallint,
         coalesce((x->>'verrouillee')::boolean, false), nullif(x->>'semaine', '')
  from jsonb_array_elements(coalesce(p_seances, '[]'::jsonb)) x;
  select * into c from public.controler_edt(v) limit 1;
  if found then raise exception 'Conflit : %', c.message; end if;
  return v;
end $$;

-- Données : ajouter la semaine des séances et le lundi de référence.
create or replace function public.edt_donnees(p_annee uuid default null) returns jsonb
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
        'obligatoire', r.obligatoire, 'poids', r.poids, 'motif', r.motif, 'created_at', r.created_at,
        'saisi_par', (select p.prenom || ' ' || p.nom from profils p where p.id = r.created_by)) order by r.created_at) from edt_regles r where r.actif), '[]'::jsonb),
    'versions', coalesce((select jsonb_agg(jsonb_build_object('id', v.id, 'nom', v.nom, 'statut', v.statut, 'score', v.score, 'publie_du', v.publie_du, 'publie_au', v.publie_au, 'updated_at', v.updated_at,
        'seances', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'enseignement_id', s.enseignement_id, 'creneau_id', s.creneau_id, 'salle_id', s.salle_id, 'duree', s.duree, 'verrouillee', s.verrouillee, 'semaine', s.semaine))
                   from edt_seances s where s.version_id = v.id), '[]'::jsonb)) order by v.created_at desc) from edt_versions v where v.annee_id = an), '[]'::jsonb));
end $$;

-- ---------- 2) Indisponibilités saisies par le professeur, ou par la vie scolaire pour lui ----------
alter table public.edt_regles add column created_by uuid default auth.uid();
drop policy edt_regles_ecriture on public.edt_regles;
create policy edt_regles_direction on public.edt_regles for all using (public.est_admin()) with check (public.est_admin());
create policy edt_regles_ajout_prof on public.edt_regles for insert with check (cible_type = 'professeur' and (public.est_vie_scolaire() or (public.est_personnel() and cible_id = auth.uid())));
create policy edt_regles_retrait_prof on public.edt_regles for delete using (cible_type = 'professeur' and (public.est_vie_scolaire() or (public.est_personnel() and cible_id = auth.uid())));

create function public.mes_droits_edt() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('admin', public.est_admin(), 'vie_scolaire', public.est_vie_scolaire(), 'personnel', public.est_personnel(), 'profil_id', auth.uid())
$$;

-- ---------- 4) Échanger deux séances d'une version (direction) ----------
create function public.echanger_seances(p_a uuid, p_b uuid) returns void
language plpgsql security definer set search_path = public as $$
declare a public.edt_seances; b public.edt_seances; c record;
begin
  if not public.est_admin() then raise exception 'L''emploi du temps est géré par la direction.'; end if;
  select * into a from edt_seances where id = p_a; select * into b from edt_seances where id = p_b;
  if a.id is null or b.id is null or a.version_id <> b.version_id then raise exception 'Séances introuvables ou de versions différentes.'; end if;
  update edt_seances set creneau_id = b.creneau_id, semaine = b.semaine where id = a.id;
  update edt_seances set creneau_id = a.creneau_id, semaine = a.semaine where id = b.id;
  select * into c from public.controler_edt(a.version_id) limit 1;
  if found then raise exception 'Échange impossible : %', c.message; end if;
end $$;

-- ---------- 5) Reporter ou échanger un cours (une date précise) ----------
alter table public.cours add column report_de timestamptz, add column motif_report text check (motif_report is null or length(motif_report) <= 200);

create function public.peut_modifier_cours(p_cours uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.est_vie_scolaire() or exists (select 1 from cours c join enseignements e on e.id = c.enseignement_id
    where c.id = p_cours and public.est_personnel() and (e.professeur_id = auth.uid() or c.remplacant_id = auth.uid()))
$$;
-- Premier conflit d'un cours avec les autres cours (même classe ou même groupe, même professeur), ou null.
create function public.conflit_cours(p_cours uuid) returns text
language sql stable security definer set search_path = public as $$
  select format('%s %s le %s à %s', cl.nom, m.nom, to_char(o.debut at time zone 'Europe/Paris', 'DD/MM'), to_char(o.debut at time zone 'Europe/Paris', 'HH24:MI'))
  from cours c join enseignements e on e.id = c.enseignement_id
  join cours o on o.id <> c.id and not o.annule and o.debut < c.fin and o.fin > c.debut
  join enseignements eo on eo.id = o.enseignement_id join classes cl on cl.id = eo.classe_id join matieres m on m.id = eo.matiere_id
  where c.id = p_cours
    and ((eo.classe_id = e.classe_id and not (coalesce(o.groupe_id, eo.groupe_id) is not null and coalesce(c.groupe_id, e.groupe_id) is not null and coalesce(o.groupe_id, eo.groupe_id) <> coalesce(c.groupe_id, e.groupe_id)))
      or coalesce(o.remplacant_id, eo.professeur_id) = coalesce(c.remplacant_id, e.professeur_id))
  limit 1
$$;
create function public.reporter_cours(p_cours uuid, p_debut timestamptz, p_motif text default null) returns void
language plpgsql security definer set search_path = public as $$
declare c public.cours; x text; j date := (p_debut at time zone 'Europe/Paris')::date;
begin
  select * into c from cours where id = p_cours;
  if c.id is null then raise exception 'Cours introuvable'; end if;
  if not public.peut_modifier_cours(p_cours) then raise exception 'Seuls le professeur du cours, la vie scolaire et la direction peuvent le déplacer.'; end if;
  if c.annule then raise exception 'Ce cours est annulé.'; end if;
  if exists (select 1 from appels a where a.cours_id = p_cours and a.valide_a is not null) then raise exception 'L''appel de ce cours est déjà validé : il ne peut plus être déplacé.'; end if;
  if public.jour_ferme(j) then raise exception 'L''établissement est fermé ce jour-là.'; end if;
  if extract(isodow from j) = 7 then raise exception 'Pas de cours le dimanche.'; end if;
  update cours set report_de = coalesce(report_de, debut), debut = p_debut, fin = p_debut + (fin - debut),
                   motif_report = coalesce(nullif(btrim(coalesce(p_motif, '')), ''), motif_report) where id = p_cours;
  x := public.conflit_cours(p_cours);
  if x is not null then raise exception 'Impossible : conflit avec %.', x; end if;
end $$;
create function public.echanger_cours(p_a uuid, p_b uuid, p_motif text default null) returns void
language plpgsql security definer set search_path = public as $$
declare a public.cours; b public.cours; x text;
begin
  select * into a from cours where id = p_a; select * into b from cours where id = p_b;
  if a.id is null or b.id is null or a.id = b.id then raise exception 'Cours introuvables.'; end if;
  if not (public.peut_modifier_cours(p_a) and public.peut_modifier_cours(p_b)) then raise exception 'Vous ne pouvez échanger que vos propres cours.'; end if;
  if a.annule or b.annule then raise exception 'Un des cours est annulé.'; end if;
  if exists (select 1 from appels ap where ap.cours_id in (p_a, p_b) and ap.valide_a is not null) then raise exception 'L''appel d''un de ces cours est déjà validé.'; end if;
  update cours set report_de = coalesce(report_de, debut), debut = b.debut, fin = b.debut + (a.fin - a.debut), motif_report = coalesce(nullif(btrim(coalesce(p_motif, '')), ''), 'Échange de cours') where id = p_a;
  update cours set report_de = coalesce(report_de, debut), debut = a.debut, fin = a.debut + (b.fin - b.debut), motif_report = coalesce(nullif(btrim(coalesce(p_motif, '')), ''), 'Échange de cours') where id = p_b;
  x := coalesce(public.conflit_cours(p_a), public.conflit_cours(p_b));
  if x is not null then raise exception 'Échange impossible : conflit avec %.', x; end if;
end $$;

revoke all on function public.edt_semaine_de(date), public.edt_occupation(uuid), public.controler_edt(uuid), public.mes_droits_edt(), public.echanger_seances(uuid, uuid),
  public.peut_modifier_cours(uuid), public.conflit_cours(uuid), public.reporter_cours(uuid, timestamptz, text), public.echanger_cours(uuid, uuid, text) from public, anon;
grant execute on function public.edt_semaine_de(date), public.controler_edt(uuid), public.mes_droits_edt(), public.echanger_seances(uuid, uuid),
  public.reporter_cours(uuid, timestamptz, text), public.echanger_cours(uuid, uuid, text) to authenticated;
