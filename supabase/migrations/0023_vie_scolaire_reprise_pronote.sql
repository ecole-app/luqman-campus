-- Luqmân Campus — étape 9 : vie scolaire (reprise des fonctions de Pronote, docs/REPRISE-PRONOTE.md)
-- Rubriques de l'appel avec compteur, encouragements et valorisations (rubriques « positives »),
-- punition et exclusion ponctuelle de cours depuis l'appel, récapitulatif des absences renforcé
-- (demi-journées, réglées / non réglées, seuil légal, suivi des actions), récapitulatif des rubriques,
-- tableau des punitions et sanctions par type, carnet de correspondance (côté personnel).
-- Données fictives uniquement tant que l'étape 0b n'est pas faite.

-- ---------- Réglages ----------
insert into public.parametres(cle, valeur, description) values
 ('rubriques_compteur_depuis', 'null', 'Date de départ du compteur des rubriques de l''appel (AAAA-MM-JJ) ; vide = début de la période en cours'),
 ('absences_demi_journee_mode', '"un_cours"', 'Demi-journée d''absence comptée dès un cours manqué (un_cours) ou seulement si tous les cours de la demi-journée sont manqués (complete)'),
 ('absences_demi_journees_alerte_forte', '10', 'Demi-journées non justifiées dans le mois : seuil d''alerte renforcée'),
 ('exclusion_delai_accueil_min', '10', 'Minutes après lesquelles un élève exclu de cours et non arrivé en vie scolaire est signalé'),
 ('motifs_absence_legitimes', '["Maladie de l''élève","Maladie transmissible ou contagieuse d''un membre de la famille","Réunion solennelle de famille","Empêchement dû à une difficulté accidentelle des communications","Absence temporaire des responsables que l''élève accompagne"]',
  'Motifs réputés légitimes (code de l''éducation, art. L. 131-8) ; les autres motifs sont appréciés par la direction'),
 ('carnet_categories', '["Information","Travail","Comportement","Absence ou retard","Rendez-vous","Autre"]', 'Catégories du carnet de correspondance')
on conflict (cle) do nothing;

-- ---------- Rubriques de l'appel (réglables par la direction) ----------
create table public.rubriques_appel (
  id uuid primary key default gen_random_uuid(),
  libelle text not null check (length(btrim(libelle)) between 1 and 60),
  sens text not null default 'negatif' check (sens in ('negatif','positif')),   -- positif = encouragement / valorisation
  seuil smallint check (seuil between 1 and 99),                                 -- compteur atteint : signalé
  ordre smallint not null default 0,
  actif boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index rubriques_appel_libelle on public.rubriques_appel (lower(btrim(libelle)));
insert into public.rubriques_appel(libelle, sens, seuil, ordre) values
 ('Oubli de matériel', 'negatif', 3, 1), ('Travail non fait', 'negatif', 3, 2), ('Leçon non apprise', 'negatif', 3, 3),
 ('Carnet oublié', 'negatif', 3, 4), ('Tenue de sport oubliée', 'negatif', 3, 5),
 ('Encouragement', 'positif', null, 10), ('Participation active', 'positif', null, 11), ('Entraide', 'positif', null, 12), ('Progrès', 'positif', null, 13);

-- Une saisie = une rubrique pour un élève, dans un cours (ou hors cours pour une valorisation ou la vie scolaire).
create table public.saisies_rubriques (
  id uuid primary key default gen_random_uuid(),
  rubrique_id uuid not null references public.rubriques_appel(id),
  eleve_id uuid not null references public.eleves(id),
  cours_id uuid references public.cours(id) on delete cascade,
  jour date not null default ((now() at time zone 'Europe/Paris')::date),   -- jour du cours (ou de la saisie), fixé par le serveur
  commentaire text check (commentaire is null or length(commentaire) <= 300),
  auteur_id uuid references public.profils(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index saisies_rubriques_unique on public.saisies_rubriques (rubrique_id, eleve_id, cours_id) where cours_id is not null;
create index saisies_rubriques_eleve on public.saisies_rubriques (eleve_id, jour);

-- Règles d'une saisie : jour fixé par le serveur ; dans un cours, il faut pouvoir faire l'appel de ce cours
-- (professeur, remplaçant, vie scolaire) et l'élève doit être du cours ; hors cours, une rubrique négative
-- est réservée à la vie scolaire (le positif peut venir de tout le personnel). Seul le commentaire se modifie.
create function public.saisie_rubrique_regles() returns trigger
language plpgsql security definer set search_path = public as $$
declare r record;
begin
  if tg_op = 'UPDATE' then
    if (new.rubrique_id, new.eleve_id, new.jour, new.cours_id) is distinct from (old.rubrique_id, old.eleve_id, old.jour, old.cours_id) then
      raise exception 'Modification interdite : seule la remarque d''une saisie peut changer (supprimer puis recréer).';
    end if;
    return new;
  end if;
  select * into r from rubriques_appel where id = new.rubrique_id;
  if r.id is null or not r.actif then raise exception 'Rubrique inconnue ou retirée'; end if;
  if new.cours_id is not null then
    if not public.peut_appeler(new.cours_id) then raise exception 'Vous ne pouvez pas saisir dans ce cours'; end if;
    if exists (select 1 from cours c where c.id = new.cours_id and c.annule) then raise exception 'Ce cours est annulé'; end if;
    -- Professeur : un cours commencé, des 7 derniers jours (oubli rattrapable) ; la vie scolaire n'a pas cette limite.
    if not public.est_vie_scolaire() and not exists (select 1 from cours c where c.id = new.cours_id
         and c.debut <= now() + interval '15 minutes' and c.debut > now() - interval '7 days') then
      raise exception 'Saisie possible seulement pour un cours commencé, des 7 derniers jours';
    end if;
    if not public.est_vie_scolaire() and not exists (select 1 from public.eleves_du_cours(new.cours_id) x where x.eleve_id = new.eleve_id) then
      raise exception 'Cet élève n''est pas dans ce cours.';
    end if;
    new.jour := (select (c.debut at time zone 'Europe/Paris')::date from cours c where c.id = new.cours_id);
  else
    if r.sens = 'negatif' and not public.est_vie_scolaire() then
      raise exception 'Hors d''un cours, seule la vie scolaire saisit une rubrique de ce type';
    end if;
    new.jour := (now() at time zone 'Europe/Paris')::date;
  end if;
  new.commentaire := nullif(btrim(new.commentaire), '');
  return new;
end $$;
create trigger saisie_rubrique_regles before insert or update on public.saisies_rubriques
  for each row execute function public.saisie_rubrique_regles();

-- ---------- Punitions : depuis un cours, exclusion ponctuelle de cours ----------
-- L'exclusion ponctuelle d'un cours est une punition (non une sanction) : exceptionnelle, avec information écrite
-- à la vie scolaire et à la direction, et prise en charge de l'élève (repère : eduscol, fiche « L'exclusion »).
alter table public.punitions
  add column cours_id uuid references public.cours(id) on delete set null,
  add column exclusion_cours boolean not null default false,
  add column accueil_vs_a timestamptz,
  add column accueil_vs_par uuid references public.profils(id),
  add constraint punitions_exclusion_cours check (not exclusion_cours or nature = 'punition');
create unique index punitions_exclusion_unique on public.punitions (cours_id, eleve_id) where exclusion_cours and cours_id is not null;
create index punitions_cours on public.punitions (cours_id) where cours_id is not null;

create function public.punition_cours_regles() returns trigger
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
create trigger punition_cours_regles before insert or update on public.punitions
  for each row execute function public.punition_cours_regles();

-- Exclusion ponctuelle de cours : le rapport écrit (motif) est obligatoire ; la vie scolaire voit l'élève arriver.
create function public.exclure_de_cours(p_cours uuid, p_eleve uuid, p_motif text) returns uuid
language plpgsql security definer set search_path = public as $$
declare nid uuid;
begin
  if not public.peut_appeler(p_cours) then raise exception 'Vous ne pouvez pas exclure un élève de ce cours'; end if;
  if exists (select 1 from cours c where c.id = p_cours and c.annule) then raise exception 'Ce cours est annulé'; end if;
  if not public.est_vie_scolaire() and not exists (select 1 from cours c where c.id = p_cours
       and (c.debut at time zone 'Europe/Paris')::date = (now() at time zone 'Europe/Paris')::date and c.debut <= now() + interval '15 minutes') then
    raise exception 'Une exclusion se saisit pendant le cours (le jour même) ; sinon, voir la vie scolaire.';
  end if;
  if length(coalesce(btrim(p_motif), '')) < 10 then raise exception 'Décris les faits (au moins 10 caractères) : c''est l''information écrite due à la vie scolaire et à la direction.'; end if;
  if not exists (select 1 from public.eleves_du_cours(p_cours) x where x.eleve_id = p_eleve) then raise exception 'Cet élève n''est pas dans ce cours.'; end if;
  if exists (select 1 from punitions where cours_id = p_cours and eleve_id = p_eleve and exclusion_cours) then raise exception 'Cet élève est déjà exclu de ce cours.'; end if;
  perform set_config('lc.contexte', 'exclusion', true);
  insert into punitions (eleve_id, nature, type, motif, cours_id, exclusion_cours)
    values (p_eleve, 'punition', 'Exclusion ponctuelle de cours', btrim(p_motif), p_cours, true) returning id into nid;
  perform set_config('lc.contexte', '', true);
  return nid;
end $$;

-- Arrivée de l'élève exclu en vie scolaire (heure serveur).
create function public.accueillir_exclu(p_punition uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.est_vie_scolaire() then raise exception 'Réservé à la vie scolaire'; end if;
  perform set_config('lc.contexte', 'accueil', true);
  update punitions set accueil_vs_a = now(), accueil_vs_par = auth.uid(), statut = 'faite'
   where id = p_punition and exclusion_cours and accueil_vs_a is null;
  if not found then perform set_config('lc.contexte', '', true); raise exception 'Exclusion introuvable ou élève déjà accueilli'; end if;
  perform set_config('lc.contexte', '', true);
end $$;

-- ---------- Suivi de l'absentéisme (actions menées) ----------
create table public.suivis_absenteisme (
  id uuid primary key default gen_random_uuid(),
  eleve_id uuid not null references public.eleves(id),
  action text not null check (action in ('famille_contactee','courrier','convocation','equipe_educative','signalement','autre')),
  commentaire text check (commentaire is null or length(commentaire) <= 1000),
  auteur_id uuid references public.profils(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index suivis_absenteisme_eleve on public.suivis_absenteisme (eleve_id, created_at);
create trigger cle_suivis_absenteisme before update on public.suivis_absenteisme for each row execute function public.cle_immuable('eleve_id');

-- ---------- Carnet de correspondance (côté personnel ; les familles le verront avec la phase 2) ----------
create table public.carnet_messages (
  id uuid primary key default gen_random_uuid(),
  eleve_id uuid not null references public.eleves(id),
  categorie text not null default 'Information' check (length(btrim(categorie)) between 1 and 40),
  objet text not null check (length(btrim(objet)) between 1 and 120),
  texte text not null check (length(btrim(texte)) between 1 and 2000),
  visible_famille boolean not null default true,
  lu_famille_a timestamptz,                    -- phase 2 : « vu » par la famille
  auteur_id uuid references public.profils(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index carnet_messages_eleve on public.carnet_messages (eleve_id, created_at);
create function public.carnet_regles() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then new.lu_famille_a := null;
  else
    if new.eleve_id is distinct from old.eleve_id then raise exception 'Modification interdite : l''élève ne change pas.'; end if;
    new.lu_famille_a := old.lu_famille_a;
  end if;
  return new;
end $$;
create trigger carnet_regles before insert or update on public.carnet_messages
  for each row execute function public.carnet_regles();

-- ---------- Qui suit un élève : vie scolaire, professeur principal, professeurs de sa classe, remplaçant d'un de ses cours du jour ----------
create function public.voit_suivi_eleve(p_eleve uuid) returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  return public.est_vie_scolaire()
      or (public.est_personnel() and exists (
            select 1 from eleves e join classes cl on cl.id = e.classe_id
            where e.id = p_eleve and (cl.prof_principal_id = auth.uid()
               or exists (select 1 from enseignements en where en.classe_id = e.classe_id and en.professeur_id = auth.uid())
               or exists (select 1 from cours c join enseignements en on en.id = c.enseignement_id
                          where en.classe_id = e.classe_id and c.remplacant_id = auth.uid()
                            and (c.debut at time zone 'Europe/Paris')::date = (now() at time zone 'Europe/Paris')::date))));
end $$;

-- ---------- Auteur, horodatage, audit, RLS ----------
do $$
declare t text;
begin
  foreach t in array array['saisies_rubriques','suivis_absenteisme','carnet_messages'] loop
    execute format('create trigger forcer_auteur_%1$s before insert or update on public.%1$s
                    for each row execute function public.forcer_auteur()', t);
  end loop;
  foreach t in array array['rubriques_appel','saisies_rubriques','suivis_absenteisme','carnet_messages'] loop
    execute format('create trigger horodater_%1$s before insert or update on public.%1$s
                    for each row execute function public.horodater()', t);
    execute format('create trigger auditer_%1$s after insert or update or delete on public.%1$s
                    for each row execute function public.auditer()', t);
    execute format('alter table public.%1$s enable row level security', t);
  end loop;
end $$;

create policy rubriques_lecture on public.rubriques_appel for select using (public.est_personnel());
create policy rubriques_ecriture on public.rubriques_appel for all using (public.est_admin()) with check (public.est_admin());

create policy saisies_rub_lecture on public.saisies_rubriques for select using ((auteur_id = auth.uid() and public.est_personnel()) or public.voit_suivi_eleve(eleve_id));
create policy saisies_rub_ajout on public.saisies_rubriques for insert with check (public.est_personnel());
create policy saisies_rub_modif on public.saisies_rubriques for update
  using ((auteur_id = auth.uid() and public.est_personnel()) or public.est_vie_scolaire())
  with check ((auteur_id = auth.uid() and public.est_personnel()) or public.est_vie_scolaire());
create policy saisies_rub_suppr on public.saisies_rubriques for delete
  using ((auteur_id = auth.uid() and public.est_personnel()) or public.est_vie_scolaire());

create policy suivis_abs_lecture on public.suivis_absenteisme for select using (public.est_vie_scolaire());
create policy suivis_abs_ajout on public.suivis_absenteisme for insert with check (public.est_vie_scolaire());
create policy suivis_abs_modif on public.suivis_absenteisme for update
  using ((auteur_id = auth.uid() and public.est_vie_scolaire()) or public.est_admin())
  with check ((auteur_id = auth.uid() and public.est_vie_scolaire()) or public.est_admin());
create policy suivis_abs_suppr on public.suivis_absenteisme for delete using (public.est_admin());

create policy carnet_lecture on public.carnet_messages for select using ((auteur_id = auth.uid() and public.est_personnel()) or public.voit_suivi_eleve(eleve_id));
create policy carnet_ajout on public.carnet_messages for insert with check (public.est_personnel());
create policy carnet_modif on public.carnet_messages for update
  using ((auteur_id = auth.uid() and public.est_personnel()) or public.est_vie_scolaire())
  with check ((auteur_id = auth.uid() and public.est_personnel()) or public.est_vie_scolaire());
create policy carnet_suppr on public.carnet_messages for delete using (public.est_admin());

revoke all on public.rubriques_appel, public.saisies_rubriques, public.suivis_absenteisme, public.carnet_messages from anon;
grant select, insert, update, delete on public.rubriques_appel, public.saisies_rubriques, public.suivis_absenteisme, public.carnet_messages to authenticated;

-- ---------- Rubriques : saisie (aussi depuis la file hors ligne) et compteurs ----------
-- Pose ou retire une rubrique pour un élève dans un cours. Idempotent : rejouable après une coupure réseau.
-- Renvoie l'état final (vrai = la rubrique est posée).
-- Exécutée avec les droits de la personne connectée (règles RLS et règles de la table).
create function public.basculer_rubrique(p_cours uuid, p_eleve uuid, p_rubrique uuid, p_actif boolean) returns boolean
language plpgsql set search_path = public as $$
begin
  if p_actif then
    insert into saisies_rubriques (rubrique_id, eleve_id, cours_id) values (p_rubrique, p_eleve, p_cours)
      on conflict (rubrique_id, eleve_id, cours_id) where cours_id is not null do nothing;
  else
    delete from saisies_rubriques where rubrique_id = p_rubrique and eleve_id = p_eleve and cours_id = p_cours;
  end if;
  -- état réel après l'opération (une saisie d'une autre personne ne peut être retirée que par elle ou la vie scolaire)
  return exists (select 1 from saisies_rubriques where rubrique_id = p_rubrique and eleve_id = p_eleve and cours_id = p_cours);
end $$;

-- Date de départ du compteur : réglage, sinon début de la période en cours, sinon début de l'année active.
create function public.rubriques_depart() returns date
language plpgsql stable security definer set search_path = public as $$
declare v text; d date;
begin
  select valeur #>> '{}' into v from parametres where cle = 'rubriques_compteur_depuis';
  if v ~ '^\d{4}-\d{2}-\d{2}$' then
    begin return v::date; exception when others then null; end;   -- date impossible : on revient au début de période
  end if;
  select p.debut into d from periodes p join annees_scolaires a on a.id = p.annee_id
   where a.active and (now() at time zone 'Europe/Paris')::date between p.debut and p.fin limit 1;
  if d is null then select a.debut into d from annees_scolaires a where a.active limit 1; end if;
  return coalesce(d, (now() at time zone 'Europe/Paris')::date - 90);
end $$;

create function public.compteurs_rubriques(p_eleves uuid[])
returns table (eleve_id uuid, rubrique_id uuid, nb int, depuis date)
language plpgsql stable security definer set search_path = public as $$
declare dep date := public.rubriques_depart();
begin
  if not public.est_personnel() then raise exception 'Réservé au personnel'; end if;
  return query
    select s.eleve_id, s.rubrique_id, count(*)::int, dep
    from saisies_rubriques s
    where s.eleve_id = any(p_eleves) and s.jour >= dep and public.voit_suivi_eleve(s.eleve_id)
    group by s.eleve_id, s.rubrique_id;
end $$;

-- ---------- Demi-journées d'absence (base commune du récapitulatif et des alertes) ----------
create function public.demi_journees_absence(p_debut date, p_fin date)
returns table (eleve_id uuid, jour date, demi text, cours int, absences int, non_justifiees int, non_reglees int, compte boolean)
language sql stable security definer set search_path = public as $$
  with s as (
    select coalesce((select (valeur #>> '{}')::time from parametres where cle = 'heure_fin_matinee'), time '12:30') as midi,
           coalesce((select valeur #>> '{}' from parametres where cle = 'absences_demi_journee_mode'), 'un_cours') as mode),
  d as (
    select pr.eleve_id, (c.debut at time zone 'Europe/Paris')::date as jour,
           case when (c.debut at time zone 'Europe/Paris')::time < s.midi then 'M' else 'A' end as demi,
           count(*)::int as cours,
           count(*) filter (where pr.statut = 'absent')::int as absences,
           count(*) filter (where pr.statut = 'absent' and not pr.justifiee)::int as non_justifiees,
           count(*) filter (where pr.statut = 'absent' and pr.justifie_a is null and not pr.justifiee)::int as non_reglees,
           s.mode
    from presences pr join cours c on c.id = pr.cours_id, s
    where not c.annule and (c.debut at time zone 'Europe/Paris')::date between p_debut and p_fin
    group by pr.eleve_id, 2, 3, s.mode)
  select d.eleve_id, d.jour, d.demi, d.cours, d.absences, d.non_justifiees, d.non_reglees,
         case when d.mode = 'complete' then d.absences = d.cours and d.cours > 0 else d.absences > 0 end
  from d
$$;

-- ---------- Récapitulatif des absences ----------
-- Vie scolaire et direction : tous les élèves ; professeur principal : sa ou ses classes.
create function public.recap_absences(p_debut date, p_fin date, p_classe uuid default null)
returns table (eleve_id uuid, classe_id uuid, cours_saisis int, heures_absence int, demi_journees int, dj_non_justifiees int,
               dj_non_reglees int, retards int, retards_non_justifies int, minutes_retard int, taux_absence numeric,
               max_dj_nj_mois int, mois_max text, dernier_suivi text, dernier_suivi_le timestamptz)
language plpgsql stable security definer set search_path = public as $$
declare vs boolean := public.est_vie_scolaire();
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
         coalesce(mx.n, 0), case when mx.n > 0 then mx.m end, su.action, su.created_at
  from el left join pr on pr.eleve_id = el.id left join mx on mx.eleve_id = el.id left join su on su.eleve_id = el.id;
end $$;

-- Élèves à surveiller : mêmes colonnes qu'avant ; les demi-journées suivent désormais le réglage de comptage.
create or replace function public.eleves_a_surveiller()
returns table (eleve_id uuid, retards_periode int, demi_journees_mois int, non_depots int, motifs text[])
language sql stable security definer set search_path = public as $$
  with s as (
    select coalesce((select (valeur #>> '{}')::int from parametres where cle = 'retards_seuil_alerte'), 3) as s_ret,
           coalesce((select (valeur #>> '{}')::int from parametres where cle = 'absences_demi_journees_seuil'), 4) as s_abs,
           coalesce((select (valeur #>> '{}')::int from parametres where cle = 'telephone_non_depots_avant_sanction'), 3) as s_tel,
           coalesce((select p.debut from periodes p join annees_scolaires a on a.id = p.annee_id
                     where a.active and current_date between p.debut and p.fin limit 1), current_date - 90) as debut_periode,
           date_trunc('month', now() at time zone 'Europe/Paris')::date as debut_mois),
  r as (select pr.eleve_id, count(*)::int n from presences pr join cours c on c.id = pr.cours_id, s
        where pr.statut = 'retard' and (c.debut at time zone 'Europe/Paris')::date >= s.debut_periode group by pr.eleve_id),
  d as (select x.eleve_id, count(*)::int n from s, public.demi_journees_absence(s.debut_mois, (now() at time zone 'Europe/Paris')::date) x
        where x.compte and x.non_justifiees > 0 group by x.eleve_id),
  t as (select k.eleve_id, count(*)::int n from coffre_telephone k, s where k.non_depose and k.jour >= s.debut_periode group by k.eleve_id)
  select e.id, coalesce(r.n, 0), coalesce(d.n, 0), coalesce(t.n, 0),
         array_remove(array[case when r.n >= s.s_ret then 'retards' end,
                            case when d.n >= s.s_abs then 'absences' end,
                            case when t.n >= s.s_tel then 'telephone' end], null)
  from s, eleves e left join r on r.eleve_id = e.id left join d on d.eleve_id = e.id left join t on t.eleve_id = e.id
  where e.deleted_at is null and public.est_personnel()
    and (r.n >= s.s_ret or d.n >= s.s_abs or t.n >= s.s_tel)
  order by coalesce(d.n, 0) desc, coalesce(r.n, 0) desc
$$;

-- ---------- Récapitulatif des rubriques ----------
-- Vie scolaire : tout ; professeurs : les élèves de leurs classes (et leurs propres saisies).
create function public.recap_rubriques(p_debut date, p_fin date, p_classe uuid default null, p_moi boolean default false)
returns table (eleve_id uuid, classe_id uuid, rubrique_id uuid, nb int)
language plpgsql stable security definer set search_path = public as $$
declare vs boolean := public.est_vie_scolaire();
begin
  if not public.est_personnel() then raise exception 'Réservé au personnel'; end if;
  return query
    select s.eleve_id, e.classe_id, s.rubrique_id, count(*)::int
    from saisies_rubriques s join eleves e on e.id = s.eleve_id
    where s.jour between p_debut and p_fin and e.deleted_at is null
      and (p_classe is null or e.classe_id = p_classe)
      and (not p_moi or s.auteur_id = auth.uid())
      and (vs or s.auteur_id = auth.uid() or public.voit_suivi_eleve(s.eleve_id))
    group by s.eleve_id, e.classe_id, s.rubrique_id;
end $$;

-- ---------- Punitions et sanctions : par type, et élèves qui cumulent ----------
create function public.recap_punitions(p_debut date, p_fin date)
returns table (nature text, type text, nb int, eleves int, a_faire int, faites int, non_faites int, annulees int)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.est_personnel() then raise exception 'Réservé au personnel'; end if;
  return query
    select p.nature, p.type, count(*)::int, count(distinct p.eleve_id)::int,
           count(*) filter (where p.statut in ('demandee','a_faire'))::int, count(*) filter (where p.statut = 'faite')::int,
           count(*) filter (where p.statut = 'non_faite')::int, count(*) filter (where p.statut = 'annulee')::int
    from punitions p
    where (p.created_at at time zone 'Europe/Paris')::date between p_debut and p_fin
    group by p.nature, p.type order by p.nature desc, count(*) desc;
end $$;

create function public.cumul_punitions(p_debut date, p_fin date)
returns table (eleve_id uuid, nb_punitions int, nb_sanctions int, nb_exclusions int, nb_retenues int, heures_retenue numeric)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.est_personnel() then raise exception 'Réservé au personnel'; end if;
  return query
    select p.eleve_id, count(*) filter (where p.nature = 'punition')::int, count(*) filter (where p.nature = 'sanction')::int,
           count(*) filter (where p.exclusion_cours)::int, count(*) filter (where p.type ~* 'retenue')::int,
           coalesce(sum(p.duree_heures) filter (where p.type ~* 'retenue'), 0)
    from punitions p
    where p.statut <> 'annulee' and (p.created_at at time zone 'Europe/Paris')::date between p_debut and p_fin
    group by p.eleve_id order by 3 desc, 2 desc, 4 desc;
end $$;

-- ---------- Droits de la personne connectée pour ces écrans ----------
create function public.mes_droits_vie_scolaire() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  return jsonb_build_object('admin', public.est_admin(), 'vie_scolaire', public.est_vie_scolaire(), 'personnel', public.est_personnel(),
    'classes_pp', coalesce((select jsonb_agg(c.id) from classes c where c.prof_principal_id = auth.uid()), '[]'::jsonb));
end $$;

-- ---------- Conservation : les nouvelles tables entrent dans la purge (même catégorie que la vie scolaire) ----------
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
   ('vie_scolaire', 'saisies_rubriques', 't.jour < $1'),
   ('vie_scolaire', 'suivis_absenteisme', 't.created_at < $1'),
   ('vie_scolaire', 'carnet_messages', 't.created_at < $1'),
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
   ('eleves_partis', 'saisies_rubriques', 't.eleve_id in (select id from eleves where deleted_at < $1)'),
   ('eleves_partis', 'suivis_absenteisme', 't.eleve_id in (select id from eleves where deleted_at < $1)'),
   ('eleves_partis', 'carnet_messages', 't.eleve_id in (select id from eleves where deleted_at < $1)'),
   ('eleves_partis', 'notes', 't.eleve_id in (select id from eleves where deleted_at < $1)'),
   ('eleves_partis', 'acquisitions', 't.eleve_id in (select id from eleves where deleted_at < $1)'),
   ('eleves_partis', 'bilans_competences', 't.eleve_id in (select id from eleves where deleted_at < $1)'),
   ('eleves_partis', 'eleves', 't.deleted_at < $1'),
   ('journal', 'journal_audit', 't.horodatage < $1')
$$;

-- ---------- Droits sur les fonctions ----------
revoke all on function public.saisie_rubrique_regles(), public.punition_cours_regles(), public.carnet_regles(),
  public.rubriques_depart(), public.demi_journees_absence(date, date), public.purge_regles() from public, anon, authenticated;
revoke all on function public.voit_suivi_eleve(uuid) from public, anon;
grant execute on function public.voit_suivi_eleve(uuid) to authenticated;
revoke all on function public.exclure_de_cours(uuid, uuid, text), public.accueillir_exclu(uuid),
  public.basculer_rubrique(uuid, uuid, uuid, boolean), public.compteurs_rubriques(uuid[]),
  public.recap_absences(date, date, uuid), public.recap_rubriques(date, date, uuid, boolean),
  public.recap_punitions(date, date), public.cumul_punitions(date, date), public.mes_droits_vie_scolaire(),
  public.eleves_a_surveiller() from public, anon;
grant execute on function public.exclure_de_cours(uuid, uuid, text), public.accueillir_exclu(uuid),
  public.basculer_rubrique(uuid, uuid, uuid, boolean), public.compteurs_rubriques(uuid[]),
  public.recap_absences(date, date, uuid), public.recap_rubriques(date, date, uuid, boolean),
  public.recap_punitions(date, date), public.cumul_punitions(date, date), public.mes_droits_vie_scolaire(),
  public.eleves_a_surveiller() to authenticated;
