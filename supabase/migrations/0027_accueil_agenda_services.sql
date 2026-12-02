-- Luqmân Campus — étape 11 : accueil, agenda, absences de professeurs et remplacements, planning, services.
-- Tout est réservé au personnel connecté. Rien de nouveau n'est ouvert aux élèves ni aux familles.
-- Données fictives uniquement tant que l'étape 0b n'est pas faite.

-- ---------- Savoir si une personne est la personne connectée ----------
-- Fonction à part pour que le mode test (acces_libre.sql) puisse la redéfinir : sans connexion, « tout le monde est moi ».
create function public.est_moi(p_id uuid) returns boolean
language sql stable set search_path = public as $$ select p_id is not null and p_id = auth.uid() $$;

-- ---------- Agenda de l'établissement ----------
create table public.agenda_evenements (
  id uuid primary key default gen_random_uuid(),
  titre text not null check (length(btrim(titre)) between 1 and 120),
  type text not null default 'autre' check (type in ('conseil', 'reunion', 'portes_ouvertes', 'sortie', 'examen', 'fete', 'autre')),
  debut timestamptz not null,
  fin timestamptz not null,
  journee_entiere boolean not null default false,
  lieu text check (lieu is null or length(lieu) <= 120),
  description text check (description is null or length(description) <= 1000),
  classe_id uuid references public.classes(id) on delete cascade,   -- classe concernée (par exemple pour un conseil de classe)
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (fin >= debut)
);
create index agenda_evenements_debut on public.agenda_evenements (debut);
create function public.agenda_regles() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op = 'INSERT' then new.created_by := auth.uid(); else new.created_by := old.created_by; end if;
  return new;
end $$;
create trigger regles_agenda before insert or update on public.agenda_evenements for each row execute function public.agenda_regles();

-- ---------- Absences des professeurs (pour proposer des remplacements) ----------
-- Pas de motif libre ni de « maladie » : la nature reste générale, pour ne pas enregistrer de donnée de santé.
create table public.absences_professeurs (
  id uuid primary key default gen_random_uuid(),
  professeur_id uuid not null references public.profils(id) on delete cascade,
  debut timestamptz not null,
  fin timestamptz not null,
  nature text not null default 'absence' check (nature in ('absence', 'formation', 'sortie', 'mission', 'autre')),
  saisi_par uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (fin > debut)
);
create index absences_professeurs_prof on public.absences_professeurs (professeur_id, debut);
create function public.absence_prof_regles() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then new.saisi_par := auth.uid();
  else new.saisi_par := old.saisi_par; new.professeur_id := old.professeur_id; end if;
  if tg_op = 'INSERT' and not exists (select 1 from user_roles r where r.user_id = new.professeur_id and r.role in ('professeur', 'professeur_principal')) then
    raise exception 'Cette personne n''est pas professeur.';
  end if;
  return new;
end $$;
create trigger regles_absence_prof before insert or update on public.absences_professeurs for each row execute function public.absence_prof_regles();

-- ---------- Cours non assurés : ce qui est fait pour les élèves ----------
alter table public.cours
  add column suite_non_assure text check (suite_non_assure is null or suite_non_assure in ('permanence', 'regroupement', 'rattrapage', 'autre')),
  add column note_suite text check (note_suite is null or length(note_suite) <= 200);
-- Un cours qui reçoit un remplaçant n'est plus « non assuré » (quel que soit le chemin).
create function public.cours_suite_coherente() returns trigger
language plpgsql as $$
begin
  if new.remplacant_id is not null and new.suite_non_assure is not null then
    new.suite_non_assure := null; new.note_suite := null;
    if new.annule and coalesce(new.motif_annulation, '') like 'Cours non assuré%' then new.annule := false; new.motif_annulation := null; end if;
  end if;
  -- Un cours rétabli (non annulé) n'a plus de « suite » à donner aux élèves.
  if not new.annule and (new.suite_non_assure is not null or new.note_suite is not null) then
    new.suite_non_assure := null; new.note_suite := null;
  end if;
  return new;
end $$;
create trigger coherence_suite before update on public.cours for each row execute function public.cours_suite_coherente();

-- ---------- Réglages personnels : blocs de l'accueil et pense-bête ----------
-- Privé : seule la personne concernée lit et écrit (même la direction n'y a pas accès). Pas de copie dans le journal d'audit.
create table public.reglages_utilisateur (
  user_id uuid primary key default auth.uid() references public.profils(id) on delete cascade,
  accueil jsonb check (accueil is null or (jsonb_typeof(accueil) = 'array' and jsonb_array_length(accueil) <= 20 and length(accueil::text) <= 4000)),
  pense_bete text check (pense_bete is null or length(pense_bete) <= 3000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

do $$
declare t text;
begin
  foreach t in array array['agenda_evenements', 'absences_professeurs', 'reglages_utilisateur'] loop
    execute format('create trigger horodater_%1$s before insert or update on public.%1$s for each row execute function public.horodater()', t);
    execute format('alter table public.%1$s enable row level security', t);
  end loop;
  foreach t in array array['agenda_evenements', 'absences_professeurs'] loop
    execute format('create trigger auditer_%1$s after insert or update or delete on public.%1$s for each row execute function public.auditer()', t);
  end loop;
end $$;
create policy agenda_lecture on public.agenda_evenements for select using (public.est_personnel());
create policy agenda_ecriture on public.agenda_evenements for all using (public.est_cpe()) with check (public.est_cpe());
-- Une absence : lue par la vie scolaire et par le professeur concerné ; saisie par la vie scolaire.
create policy absences_prof_lecture on public.absences_professeurs for select using (public.est_vie_scolaire() or (public.est_personnel() and public.est_moi(professeur_id)));
create policy absences_prof_ecriture on public.absences_professeurs for all using (public.est_vie_scolaire()) with check (public.est_vie_scolaire());
create policy reglages_utilisateur_perso on public.reglages_utilisateur for all
  using (public.est_personnel() and user_id = auth.uid()) with check (public.est_personnel() and user_id = auth.uid());

-- ---------- Planning : mes cours entre deux dates (jusqu'à 400 jours) ----------
create function public.mon_planning(p_du date, p_au date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.est_personnel() then raise exception 'Réservé au personnel de l''établissement.'; end if;
  if p_du is null or p_au is null or p_au < p_du then raise exception 'Période invalide.'; end if;
  if p_au - p_du > 400 then raise exception 'Période trop longue (400 jours au plus).'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', c.id, 'enseignement_id', e.id, 'classe_id', cl.id, 'classe', cl.nom, 'matiere', m.nom, 'groupe', g.nom,
      'debut', c.debut, 'fin', c.fin, 'salle', coalesce(c.salle, c.lieu),
      'annule', c.annule, 'motif_annulation', c.motif_annulation, 'suite', c.suite_non_assure,
      'remplacant', case when c.remplacant_id is not null and not public.est_moi(c.remplacant_id)
                         then (select p.prenom || ' ' || p.nom from profils p where p.id = c.remplacant_id) end,
      'je_remplace', c.remplacant_id is not null and public.est_moi(c.remplacant_id) and not public.est_moi(e.professeur_id),
      'titulaire', case when c.remplacant_id is not null and public.est_moi(c.remplacant_id) and not public.est_moi(e.professeur_id)
                        then (select p.prenom || ' ' || p.nom from profils p where p.id = e.professeur_id) end,
      'appel', exists (select 1 from appels a where a.cours_id = c.id and a.valide_a is not null),
      'cahier', exists (select 1 from cahier_textes k where k.cours_id = c.id)) order by c.debut)
    from cours c
      join enseignements e on e.id = c.enseignement_id
      join classes cl on cl.id = e.classe_id
      join matieres m on m.id = e.matiere_id
      left join groupes g on g.id = coalesce(c.groupe_id, e.groupe_id)
    where c.debut >= (p_du::timestamp at time zone 'Europe/Paris')
      and c.debut < ((p_au + 1)::timestamp at time zone 'Europe/Paris')
      and (public.est_moi(e.professeur_id) or public.est_moi(c.remplacant_id))), '[]'::jsonb);
end $$;

-- ---------- Accueil : tout ce qu'il faut à la personne connectée, en un appel ----------
create function public.accueil_donnees() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare auj date := (now() at time zone 'Europe/Paris')::date; per record; res jsonb;
begin
  if not public.est_personnel() then raise exception 'Réservé au personnel de l''établissement.'; end if;
  select p.id, p.libelle, p.debut, p.fin, p.annee_id into per
    from periodes p join annees_scolaires a on a.id = p.annee_id
   where a.active
   order by (auj between p.debut and p.fin) desc, least(abs(p.debut - auj), abs(p.fin - auj)), p.numero limit 1;
  res := jsonb_build_object(
    'periode', case when per.id is null then null else jsonb_build_object('id', per.id, 'libelle', per.libelle, 'debut', per.debut, 'fin', per.fin) end,
    'semaine', public.edt_semaine_de(auj),
    -- Mes enseignements : état de la période (appréciations, devoirs, bulletin, prochain conseil de la classe).
    'bulletins', case when per.id is null then '[]'::jsonb else coalesce((
      select jsonb_agg(jsonb_build_object(
        'enseignement_id', e.id, 'classe_id', cl.id, 'classe', cl.nom, 'matiere', m.nom, 'groupe', g.nom,
        'statut', coalesce(bp.statut, 'ouvert'),
        'appreciations', (select count(*)::int from appreciations a where a.enseignement_id = e.id and a.periode_id = per.id),
        'attendues', (select count(*)::int from eleves el where el.classe_id = e.classe_id and el.deleted_at is null
                        and (e.groupe_id is null or exists (select 1 from groupe_eleves ge where ge.groupe_id = e.groupe_id and ge.eleve_id = el.id))),
        'evaluations', (select count(*)::int from evaluations ev where ev.enseignement_id = e.id and ev.periode_id = per.id),
        'conseil', (select min(ae.debut) from agenda_evenements ae where ae.type = 'conseil' and ae.classe_id = cl.id and ae.fin >= now())) order by cl.nom, m.nom)
      from enseignements e join classes cl on cl.id = e.classe_id and cl.annee_id = per.annee_id
        join matieres m on m.id = e.matiere_id
        left join groupes g on g.id = e.groupe_id
        left join bulletins_periode bp on bp.classe_id = cl.id and bp.periode_id = per.id
      where public.est_moi(e.professeur_id)), '[]'::jsonb) end,
    -- Cahiers de textes à remplir : mes cours terminés depuis moins de 45 jours, sans cahier.
    'cahiers', (select jsonb_build_object('total', count(*)::int, 'liste', coalesce(jsonb_agg(x.j order by x.d desc) filter (where x.rang <= 15), '[]'::jsonb))
      from (select c.debut d, jsonb_build_object('id', c.id, 'enseignement_id', e.id, 'classe_id', cl.id, 'debut', c.debut, 'fin', c.fin, 'classe', cl.nom, 'matiere', m.nom, 'groupe', g.nom) j,
                   row_number() over (order by c.debut desc) rang
              from cours c join enseignements e on e.id = c.enseignement_id join classes cl on cl.id = e.classe_id
                join matieres m on m.id = e.matiere_id left join groupes g on g.id = coalesce(c.groupe_id, e.groupe_id)
             where c.fin < now() and c.debut >= now() - interval '45 days' and not c.annule
               and public.est_moi(coalesce(c.remplacant_id, e.professeur_id))
               and not exists (select 1 from cahier_textes k where k.cours_id = c.id)) x),
    -- Remplacements des 15 prochains jours : ceux que j'assure, mes cours remplacés, mes cours non assurés.
    'remplacements', coalesce((
      select jsonb_agg(x.j order by x.d)
      from (select c.debut d, jsonb_build_object('id', c.id, 'debut', c.debut, 'fin', c.fin, 'classe', cl.nom, 'matiere', m.nom,
              'etat', case when c.remplacant_id is not null and public.est_moi(c.remplacant_id) then 'assure'
                           when c.remplacant_id is not null then 'remplace' else 'non_assure' end,
              'autre', case when c.remplacant_id is not null and public.est_moi(c.remplacant_id) then (select p.prenom || ' ' || p.nom from profils p where p.id = e.professeur_id)
                            when c.remplacant_id is not null then (select p.prenom || ' ' || p.nom from profils p where p.id = c.remplacant_id)
                            else c.suite_non_assure end) j
              from cours c join enseignements e on e.id = c.enseignement_id join classes cl on cl.id = e.classe_id join matieres m on m.id = e.matiere_id
             where c.fin >= now() and c.debut < ((auj + 15)::timestamp at time zone 'Europe/Paris')
               and ((c.remplacant_id is not null and (public.est_moi(c.remplacant_id) or public.est_moi(e.professeur_id)))
                    or (public.est_moi(e.professeur_id) and c.suite_non_assure is not null))
             order by c.debut limit 30) x), '[]'::jsonb),
    -- Agenda : les 10 prochains événements et les 5 prochaines fermetures.
    'agenda', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'titre', x.titre, 'type', x.type, 'debut', x.debut, 'fin', x.fin,
        'journee_entiere', x.journee_entiere, 'lieu', x.lieu, 'classe', (select nom from classes where id = x.classe_id)) order by x.debut)
        from (select * from agenda_evenements where fin >= now() order by debut limit 10) x), '[]'::jsonb),
    'fermetures', coalesce((select jsonb_agg(jsonb_build_object('debut', x.debut, 'fin', x.fin, 'motif', x.motif) order by x.debut)
        from (select * from fermetures where fin >= auj order by debut limit 5) x), '[]'::jsonb));
  return res;
end $$;

-- ---------- Remplacements et cours non assurés (vie scolaire) ----------
create function public.remplacements_a_traiter(p_du date, p_au date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.est_vie_scolaire() then raise exception 'Droits insuffisants'; end if;
  if p_du is null or p_au is null or p_au < p_du then raise exception 'Période invalide.'; end if;
  if p_au - p_du > 400 then raise exception 'Période trop longue (400 jours au plus).'; end if;
  return jsonb_build_object(
    'cours', coalesce((
      select jsonb_agg(x.j order by x.d)
      from (select c.debut d, jsonb_build_object('id', c.id, 'debut', c.debut, 'fin', c.fin, 'classe', cl.nom, 'matiere', m.nom, 'groupe', g.nom,
              'salle', coalesce(c.salle, c.lieu), 'professeur_id', e.professeur_id, 'professeur', (select p.prenom || ' ' || p.nom from profils p where p.id = e.professeur_id),
              'nature', (select a.nature from absences_professeurs a where a.professeur_id = e.professeur_id and c.debut < a.fin and c.fin > a.debut order by a.debut limit 1),
              'etat', case when c.remplacant_id is not null then 'remplace' when c.suite_non_assure is not null then 'non_assure' when c.annule then 'annule' else 'a_pourvoir' end,
              'remplacant_id', c.remplacant_id, 'remplacant', (select p.prenom || ' ' || p.nom from profils p where p.id = c.remplacant_id),
              'suite', c.suite_non_assure, 'note_suite', c.note_suite, 'annule', c.annule, 'motif_annulation', c.motif_annulation) j
              from cours c join enseignements e on e.id = c.enseignement_id join classes cl on cl.id = e.classe_id join matieres m on m.id = e.matiere_id
                left join groupes g on g.id = coalesce(c.groupe_id, e.groupe_id)
             where c.debut >= (p_du::timestamp at time zone 'Europe/Paris') and c.debut < ((p_au + 1)::timestamp at time zone 'Europe/Paris')
               and (c.remplacant_id is not null or c.suite_non_assure is not null
                    or exists (select 1 from absences_professeurs a where a.professeur_id = e.professeur_id and c.debut < a.fin and c.fin > a.debut))) x), '[]'::jsonb),
    -- Cumul par professeur sur la période : remplacements assurés, cours manqués, cours non assurés.
    'bilan', coalesce((
      select jsonb_agg(jsonb_build_object('id', b.id, 'nom', b.nom, 'remplacements', b.rempl, 'minutes', b.minutes, 'cours_manques', b.manques, 'non_assures', b.non_assures) order by b.nom)
      from (select p.id, p.prenom || ' ' || p.nom nom,
              (select count(*)::int from cours c join enseignements e on e.id = c.enseignement_id
                where c.remplacant_id = p.id and e.professeur_id is distinct from p.id and not c.annule
                  and c.debut >= (p_du::timestamp at time zone 'Europe/Paris') and c.debut < ((p_au + 1)::timestamp at time zone 'Europe/Paris')) rempl,
              (select coalesce(sum(extract(epoch from c.fin - c.debut) / 60), 0)::int from cours c join enseignements e on e.id = c.enseignement_id
                where c.remplacant_id = p.id and e.professeur_id is distinct from p.id and not c.annule
                  and c.debut >= (p_du::timestamp at time zone 'Europe/Paris') and c.debut < ((p_au + 1)::timestamp at time zone 'Europe/Paris')) minutes,
              (select count(*)::int from cours c join enseignements e on e.id = c.enseignement_id
                where e.professeur_id = p.id and c.debut >= (p_du::timestamp at time zone 'Europe/Paris') and c.debut < ((p_au + 1)::timestamp at time zone 'Europe/Paris')
                  and exists (select 1 from absences_professeurs a where a.professeur_id = p.id and c.debut < a.fin and c.fin > a.debut)) manques,
              (select count(*)::int from cours c join enseignements e on e.id = c.enseignement_id
                where e.professeur_id = p.id and c.suite_non_assure is not null
                  and c.debut >= (p_du::timestamp at time zone 'Europe/Paris') and c.debut < ((p_au + 1)::timestamp at time zone 'Europe/Paris')) non_assures
              from profils p where p.actif and exists (select 1 from user_roles r where r.user_id = p.id and r.role in ('professeur', 'professeur_principal'))) b
      where b.rempl > 0 or b.manques > 0 or b.non_assures > 0), '[]'::jsonb));
end $$;

-- Professeurs libres pour remplacer un cours (ni en cours, ni absents), les moins sollicités d'abord.
create function public.profs_disponibles(p_cours uuid) returns table (id uuid, nom text, prenom text, remplacements integer, minutes integer)
language sql stable security definer set search_path = public as $$
  with cible as (
    select c.debut, c.fin, e.professeur_id from cours c join enseignements e on e.id = c.enseignement_id where c.id = p_cours),
  annee as (select coalesce((select a.debut from annees_scolaires a where a.active order by a.debut desc limit 1), date '1900-01-01') debut)
  select p.id, p.nom, p.prenom,
    (select count(*)::int from cours r join enseignements er on er.id = r.enseignement_id, annee
      where r.remplacant_id = p.id and er.professeur_id is distinct from p.id and not r.annule and r.debut >= (annee.debut::timestamp at time zone 'Europe/Paris')),
    (select coalesce(sum(extract(epoch from r.fin - r.debut) / 60), 0)::int from cours r join enseignements er on er.id = r.enseignement_id, annee
      where r.remplacant_id = p.id and er.professeur_id is distinct from p.id and not r.annule and r.debut >= (annee.debut::timestamp at time zone 'Europe/Paris'))
  from profils p, cible
  where public.est_vie_scolaire() and p.actif
    and exists (select 1 from user_roles r where r.user_id = p.id and r.role in ('professeur', 'professeur_principal'))
    and p.id is distinct from cible.professeur_id
    and not exists (select 1 from cours c2 join enseignements e2 on e2.id = c2.enseignement_id
                     where not c2.annule and c2.debut < cible.fin and c2.fin > cible.debut and coalesce(c2.remplacant_id, e2.professeur_id) = p.id)
    and not exists (select 1 from absences_professeurs a where a.professeur_id = p.id and a.debut < cible.fin and a.fin > cible.debut)
  order by 4, 5, p.nom, p.prenom
$$;

-- Cours non assuré : ce qui est fait pour les élèves (null = retirer). Le cours est alors annulé : pas d'appel attendu.
create function public.declarer_suite_cours(p_cours uuid, p_suite text, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
declare c public.cours; lib text;
begin
  if not public.est_vie_scolaire() then raise exception 'Droits insuffisants'; end if;
  select * into c from cours where id = p_cours for update;
  if c.id is null then raise exception 'Cours introuvable'; end if;
  if p_suite is null then
    update cours set suite_non_assure = null, note_suite = null,
        annule = case when coalesce(motif_annulation, '') like 'Cours non assuré%' then false else annule end,
        motif_annulation = case when coalesce(motif_annulation, '') like 'Cours non assuré%' then null else motif_annulation end
     where id = p_cours;
    return;
  end if;
  if p_suite not in ('permanence', 'regroupement', 'rattrapage', 'autre') then raise exception 'Suite inconnue'; end if;
  if c.remplacant_id is not null then raise exception 'Ce cours a un remplaçant : retirez d''abord le remplacement.'; end if;
  if length(coalesce(p_note, '')) > 200 then raise exception 'La précision est limitée à 200 caractères.'; end if;
  lib := case p_suite when 'permanence' then 'élèves en permanence' when 'regroupement' then 'élèves répartis dans d''autres classes'
                      when 'rattrapage' then 'à rattraper' else 'autre suite' end;
  update cours set suite_non_assure = p_suite, note_suite = nullif(btrim(p_note), ''), annule = true,
      motif_annulation = case when c.annule and coalesce(c.motif_annulation, '') not like 'Cours non assuré%' then c.motif_annulation
                              else 'Cours non assuré (' || lib || ')' end
   where id = p_cours;
end $$;

-- ---------- Services : volume horaire, devoirs, périodes, sous-services ----------
-- Toute la direction (p_prof vide) ou une seule personne (la direction, ou la personne elle-même).
create function public.services_professeurs(p_prof uuid default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare an record;
begin
  if not public.est_personnel() then raise exception 'Réservé au personnel de l''établissement.'; end if;
  if p_prof is null then
    if not public.est_admin() then raise exception 'Réservé à la direction.'; end if;
  elsif not (public.est_admin() or public.est_moi(p_prof)) then
    raise exception 'Vous ne pouvez consulter que votre propre service.';
  end if;
  select a.id, a.debut, a.fin into an from annees_scolaires a where a.active order by a.debut desc limit 1;
  if an.id is null then return '[]'::jsonb; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', p.id, 'nom', p.prenom || ' ' || p.nom,
      'heures_hebdo', (select coalesce(sum(e.heures_hebdo), 0) from enseignements e join classes cl on cl.id = e.classe_id and cl.annee_id = an.id where e.professeur_id = p.id),
      'enseignements', coalesce((select jsonb_agg(jsonb_build_object('id', e.id, 'classe', cl.nom, 'matiere', m.nom, 'groupe', g.nom, 'heures_hebdo', e.heures_hebdo,
          'sous_matieres', coalesce((select jsonb_agg(jsonb_build_object('libelle', sm.libelle, 'coefficient', sm.coefficient) order by sm.ordre, sm.libelle)
                                       from sous_matieres sm where sm.enseignement_id = e.id), '[]'::jsonb),
          'evaluations', coalesce((select jsonb_object_agg(pe.numero::text, x.n) from (select ev.periode_id, count(*)::int n from evaluations ev where ev.enseignement_id = e.id group by 1) x
                                     join periodes pe on pe.id = x.periode_id), '{}'::jsonb)) order by cl.nom, m.nom)
        from enseignements e join classes cl on cl.id = e.classe_id and cl.annee_id = an.id join matieres m on m.id = e.matiere_id left join groupes g on g.id = e.groupe_id
        where e.professeur_id = p.id), '[]'::jsonb),
      'cours', (select jsonb_build_object(
          'prevus_min', coalesce(sum(extract(epoch from c.fin - c.debut) / 60) filter (where e.professeur_id = p.id and not c.annule), 0)::int,
          'faits_min', coalesce(sum(extract(epoch from c.fin - c.debut) / 60) filter (where e.professeur_id = p.id and not c.annule and c.remplacant_id is null and c.fin < now()), 0)::int,
          'annules_min', coalesce(sum(extract(epoch from c.fin - c.debut) / 60) filter (where e.professeur_id = p.id and c.annule), 0)::int,
          'remplaces_min', coalesce(sum(extract(epoch from c.fin - c.debut) / 60) filter (where e.professeur_id = p.id and not c.annule and c.remplacant_id is not null and c.remplacant_id <> p.id), 0)::int,
          'assures_min', coalesce(sum(extract(epoch from c.fin - c.debut) / 60) filter (where c.remplacant_id = p.id and e.professeur_id is distinct from p.id and not c.annule), 0)::int)
        from cours c join enseignements e on e.id = c.enseignement_id
        where (e.professeur_id = p.id or c.remplacant_id = p.id)
          and c.debut >= (an.debut::timestamp at time zone 'Europe/Paris') and c.debut < ((an.fin + 1)::timestamp at time zone 'Europe/Paris'))) order by p.nom, p.prenom)
    from profils p
    where (p_prof is not null and p.id = p_prof)
       or (p_prof is null and p.actif and exists (select 1 from enseignements e join classes cl on cl.id = e.classe_id and cl.annee_id = an.id where e.professeur_id = p.id))), '[]'::jsonb);
end $$;

-- ---------- Conservation : les absences de professeurs partent avec la vie scolaire ----------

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
   ('vie_scolaire', 'absences_professeurs', 't.fin < $1'),
   ('vie_scolaire', 'saisies_rubriques', 't.jour < $1'),
   ('vie_scolaire', 'suivis_absenteisme', 't.created_at < $1'),
   ('vie_scolaire', 'carnet_messages', 't.created_at < $1'),
   ('notes', 'notes', 'exists (select 1 from evaluations e join periodes p on p.id = e.periode_id where e.id = t.evaluation_id and p.fin < $1)'),
   ('notes', 'appreciations', 'exists (select 1 from periodes p where p.id = t.periode_id and p.fin < $1)'),
   ('notes', 'appreciations_generales', 'exists (select 1 from periodes p where p.id = t.periode_id and p.fin < $1)'),
   ('notes', 'appreciations_releve', 'exists (select 1 from periodes p where p.id = t.periode_id and p.fin < $1)'),
   ('notes', 'parcours_eleves', 'exists (select 1 from periodes p where p.id = t.periode_id and p.fin < $1)'),
   ('notes', 'engagements_eleves', 'exists (select 1 from annees_scolaires a where a.id = t.annee_id and a.fin < $1)'),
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
   ('eleves_partis', 'saisies_rubriques', 't.eleve_id in (select id from eleves where deleted_at < $1)'),
   ('eleves_partis', 'suivis_absenteisme', 't.eleve_id in (select id from eleves where deleted_at < $1)'),
   ('eleves_partis', 'carnet_messages', 't.eleve_id in (select id from eleves where deleted_at < $1)'),
   ('eleves_partis', 'notes', 't.eleve_id in (select id from eleves where deleted_at < $1)'),
   ('eleves_partis', 'acquisitions', 't.eleve_id in (select id from eleves where deleted_at < $1)'),
   ('eleves_partis', 'bilans_competences', 't.eleve_id in (select id from eleves where deleted_at < $1)'),
   ('eleves_partis', 'appreciations_releve', 't.eleve_id in (select id from eleves where deleted_at < $1)'),
   ('eleves_partis', 'parcours_eleves', 't.eleve_id in (select id from eleves where deleted_at < $1)'),
   ('eleves_partis', 'engagements_eleves', 't.eleve_id in (select id from eleves where deleted_at < $1)'),
   ('eleves_partis', 'anciens_bulletins', 't.eleve_id in (select id from eleves where deleted_at < $1)'),
   ('eleves_partis', 'eleves', 't.deleted_at < $1'),
   ('journal', 'journal_audit', 't.horodatage < $1')
$$;

-- ---------- Droits ----------
revoke all on public.agenda_evenements, public.absences_professeurs, public.reglages_utilisateur from anon;
grant select, insert, update, delete on public.agenda_evenements, public.absences_professeurs, public.reglages_utilisateur to authenticated;
revoke all on function public.est_moi(uuid), public.mon_planning(date, date), public.accueil_donnees(), public.remplacements_a_traiter(date, date),
  public.profs_disponibles(uuid), public.declarer_suite_cours(uuid, text, text), public.services_professeurs(uuid) from public, anon;
grant execute on function public.est_moi(uuid), public.mon_planning(date, date), public.accueil_donnees(), public.remplacements_a_traiter(date, date),
  public.profs_disponibles(uuid), public.declarer_suite_cours(uuid, text, text), public.services_professeurs(uuid) to authenticated;
revoke all on function public.agenda_regles(), public.absence_prof_regles(), public.cours_suite_coherente(), public.purge_regles() from public, anon, authenticated;
