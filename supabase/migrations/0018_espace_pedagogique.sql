-- Luqmân Campus — étape 7 : espace pédagogique.
-- 1) Référentiel des programmes officiels (BO), vérifié sur éduscol le 29-11-2026 (voir docs/PROGRAMMES-OFFICIELS.md) :
--    une ligne par discipline et par niveau, avec les années de rentrée où le texte s'applique.
--    Un texte officiel ne se modifie ni ne se supprime depuis l'appli (on peut seulement le désactiver) ;
--    la direction peut ajouter des repères « non officiels », toujours affichés comme tels.
-- 2) Progressions : séquences d'un enseignement, rattachées au programme en vigueur, à une partie du programme et aux
--    composantes du socle ; soumises à la direction, qui les valide ou demande une reprise.
-- 3) Fiches de préparation, partageables dans la bibliothèque des professeurs (contenus de professeurs, pas des textes officiels).
-- 4) Cahier de textes : contenu de la séance et devoirs, visibles par les élèves de la classe à la fin du cours
--    (espace élèves et familles : phase 2 ; la lecture élève est déjà prévue par la base).
-- 5) Alertes : matière sans programme, progression absente, progression sur un programme qui n'est plus en vigueur,
--    programme qui change à la prochaine rentrée.
-- Données fictives uniquement tant que l'étape 0b n'est pas faite.

-- ---------- 1) Programmes officiels ----------
create table public.programmes_officiels (
  id uuid primary key default gen_random_uuid(),
  discipline text not null check (discipline in ('FR','MA','LVE','LVR','EMC','HG','EPS','SCT','SVT','PC','TECH','AP','EM','HDA','EMI','EVARS')),
  niveau text not null check (niveau in ('6e','5e','4e','3e')),
  libelle text not null,
  reference text not null,               -- ex. « BO n° 10 du 5-3-2026 »
  bo_date date,
  nor text,
  url text check (url is null or url ~ '^https://'),
  rentree_debut integer not null check (rentree_debut between 2015 and 2100),  -- première rentrée d'application (ex. 2026 pour 2026-2027)
  rentree_fin integer check (rentree_fin is null or rentree_fin >= rentree_debut), -- dernière rentrée d'application (vide = toujours en vigueur)
  officiel boolean not null default true,
  actif boolean not null default true,
  note text,
  verifie_le date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index programmes_officiels_cle on public.programmes_officiels (discipline, niveau, rentree_debut);

-- Disciplines officielles des matières du collège (réglable par la direction).
alter table public.matieres add column discipline text check (discipline is null or discipline in ('FR','MA','LVE','LVR','EMC','HG','EPS','SCT','SVT','PC','TECH','AP','EM','HDA','EMI','EVARS'));
create function public.discipline_devinee(p_nom text, p_code text) returns text language sql immutable as $$
  select case
    when p_nom ilike 'fran%' then 'FR'
    when p_nom ilike 'math%' then 'MA'
    when p_nom ~* '^(anglais|arabe|espagnol|allemand|italien|portugais|chinois|langue)' then 'LVE'
    when p_nom ilike '%moral%civique%' then 'EMC'
    when p_nom ilike 'hist%g_og%' or p_nom ilike 'histoire%' then 'HG'
    when p_nom ilike '%physique et sportive%' or p_code ilike 'EPS' then 'EPS'
    when p_nom ilike '%vie et de la terre%' or p_code ilike 'SVT' then 'SVT'
    when p_nom ilike 'physique%chimie%' then 'PC'
    when p_nom ilike 'techno%' then 'TECH'
    when p_nom ilike 'arts plast%' then 'AP'
    when p_nom ilike '%musical%' then 'EM'
    else null end
$$;
update public.matieres set discipline = public.discipline_devinee(nom, code) where discipline is null;
create function public.matiere_discipline() returns trigger language plpgsql as $$
begin if new.discipline is null then new.discipline := public.discipline_devinee(new.nom, new.code); end if; return new; end $$;
create trigger discipline_matieres before insert on public.matieres for each row execute function public.matiere_discipline();

-- Références vérifiées le 29-11-2026 (éduscol, tableaux « programmes à la rentrée 2026-2027 », et BO).
do $$
declare
  c3 constant text := 'https://eduscol.education.gouv.fr/4356/enseigner-au-cycle-3';
  c4 constant text := 'https://eduscol.education.gouv.fr/4362/enseigner-au-cycle-4';
  bo16 constant text := 'https://education.gouv.fr/bo/2025/Hebdo16/MENE2504620A';
  bo10 constant text := 'https://www.education.gouv.fr/bo/2026/Hebdo10/MENE2602912A';
  bo22 constant text := 'https://www.education.gouv.fr/bo/2026/Hebdo22/MENE2608631A';
  emc constant text := 'https://eduscol.education.gouv.fr/4752/ressources-d-accompagnement-pour-l-enseignement-moral-et-civique-au-college';
  tech constant text := 'https://eduscol.education.gouv.fr/5745/ressources-d-accompagnement-du-programme-de-technologie-au-cycle-4';
  evars constant text := 'https://education.gouv.fr/bo/2025/Hebdo6/MENE2503064A';
  r record;
begin
  for r in select * from (values
    -- discipline, niveau, libellé, référence, date du BO, NOR, lien, rentrée début, rentrée fin, note
    ('FR','6e','Français — cycle 3','BO n° 16 du 17-4-2025','2025-04-17','MENE2504620A',bo16,2025,null::int,null::text),
    ('MA','6e','Mathématiques — cycle 3','BO n° 16 du 17-4-2025','2025-04-17','MENE2504620A',bo16,2025,null,null),
    ('LVE','6e','Langues vivantes étrangères — 6e','BO n° 22 du 29-5-2025','2025-05-29',null,c3,2025,null,'Anglais, arabe et autres langues vivantes étrangères.'),
    ('LVR','6e','Langues vivantes régionales — 6e','BO n° 21 du 21-5-2026','2026-05-21',null,c3,2026,null,null),
    ('EMC','6e','Enseignement moral et civique','BO n° 24 du 13-6-2024','2024-06-13',null,emc,2026,null,'Nouveau en 6e à la rentrée 2026.'),
    ('HG','6e','Histoire-géographie — cycle 3','BO n° 31 du 30-7-2020','2020-07-30',null,c3,2016,2026,'Remplacé en 6e à la rentrée 2027 (BO n° 22 du 28-5-2026).'),
    ('HG','6e','Histoire-géographie — cycle 3 (nouveau programme)','BO n° 22 du 28-5-2026','2026-05-28','MENE2608631A',bo22,2027,null,'En 6e à la rentrée 2027.'),
    ('EPS','6e','Éducation physique et sportive — cycle 3','BO n° 31 du 30-7-2020','2020-07-30',null,c3,2016,2026,'Remplacé en 6e à la rentrée 2027 (BO n° 22 du 28-5-2026).'),
    ('EPS','6e','Éducation physique et sportive — cycle 3 (nouveau programme)','BO n° 22 du 28-5-2026','2026-05-28','MENE2608631A',bo22,2027,null,'En 6e à la rentrée 2027.'),
    ('SCT','6e','Sciences et technologie — cycle 3','BO n° 25 du 22-6-2023','2023-06-22',null,c3,2023,null,'Un nouveau programme (BO n° 24 du 11-6-2026) s''applique au CM1 en 2026 ; date pour la 6e à vérifier.'),
    ('AP','6e','Arts plastiques — cycle 3','BO n° 31 du 30-7-2020','2020-07-30',null,c3,2016,null,null),
    ('EM','6e','Éducation musicale — cycle 3','BO n° 31 du 30-7-2020','2020-07-30',null,c3,2016,null,null),
    ('HDA','6e','Histoire des arts — cycle 3','BO n° 31 du 30-7-2020','2020-07-30',null,c3,2016,null,null),
    ('EVARS','6e','Éducation à la vie affective et relationnelle, et à la sexualité','BO n° 6 du 6-2-2025','2025-02-06','MENE2503064A',evars,2025,null,null),
    ('FR','5e','Français — cycle 4 (nouveau programme)','BO n° 10 du 5-3-2026','2026-03-05','MENE2602912A',bo10,2026,null,null),
    ('FR','4e','Français — cycle 4','BO n° 31 du 30-7-2020','2020-07-30',null,c4,2016,2026,'Remplacé en 4e à la rentrée 2027 (BO n° 10 du 5-3-2026).'),
    ('FR','4e','Français — cycle 4 (nouveau programme)','BO n° 10 du 5-3-2026','2026-03-05','MENE2602912A',bo10,2027,null,null),
    ('FR','3e','Français — cycle 4','BO n° 31 du 30-7-2020','2020-07-30',null,c4,2016,2027,'Remplacé en 3e à la rentrée 2028 (BO n° 10 du 5-3-2026).'),
    ('FR','3e','Français — cycle 4 (nouveau programme)','BO n° 10 du 5-3-2026','2026-03-05','MENE2602912A',bo10,2028,null,null),
    ('MA','5e','Mathématiques — cycle 4 (nouveau programme)','BO n° 10 du 5-3-2026','2026-03-05','MENE2602912A',bo10,2026,null,null),
    ('MA','4e','Mathématiques — cycle 4','BO n° 31 du 30-7-2020','2020-07-30',null,c4,2016,2026,'Remplacé en 4e à la rentrée 2027 (BO n° 10 du 5-3-2026).'),
    ('MA','4e','Mathématiques — cycle 4 (nouveau programme)','BO n° 10 du 5-3-2026','2026-03-05','MENE2602912A',bo10,2027,null,null),
    ('MA','3e','Mathématiques — cycle 4','BO n° 31 du 30-7-2020','2020-07-30',null,c4,2016,2027,'Remplacé en 3e à la rentrée 2028 (BO n° 10 du 5-3-2026).'),
    ('MA','3e','Mathématiques — cycle 4 (nouveau programme)','BO n° 10 du 5-3-2026','2026-03-05','MENE2602912A',bo10,2028,null,null),
    ('LVE','5e','Langues vivantes étrangères — cycle 4 (nouveau programme)','BO n° 22 du 29-5-2025','2025-05-29',null,c4,2026,null,null),
    ('LVE','4e','Langues vivantes étrangères ou régionales — cycle 4','BO n° 31 du 30-7-2020','2020-07-30',null,c4,2016,2026,'Remplacé en 4e à la rentrée 2027 (BO n° 22 du 29-5-2025).'),
    ('LVE','4e','Langues vivantes étrangères — cycle 4 (nouveau programme)','BO n° 22 du 29-5-2025','2025-05-29',null,c4,2027,null,null),
    ('LVE','3e','Langues vivantes étrangères ou régionales — cycle 4','BO n° 31 du 30-7-2020','2020-07-30',null,c4,2016,2027,'Remplacé en 3e à la rentrée 2028 (BO n° 22 du 29-5-2025).'),
    ('LVE','3e','Langues vivantes étrangères — cycle 4 (nouveau programme)','BO n° 22 du 29-5-2025','2025-05-29',null,c4,2028,null,null),
    ('LVR','5e','Langues vivantes régionales — cycle 4 (nouveau programme)','BO n° 21 du 21-5-2026','2026-05-21',null,c4,2026,null,null),
    ('LVR','4e','Langues vivantes étrangères ou régionales — cycle 4','BO n° 31 du 30-7-2020','2020-07-30',null,c4,2016,null,null),
    ('LVR','3e','Langues vivantes étrangères ou régionales — cycle 4','BO n° 31 du 30-7-2020','2020-07-30',null,c4,2016,null,null),
    ('EMC','5e','Enseignement moral et civique','BO n° 24 du 13-6-2024','2024-06-13',null,emc,2025,null,null),
    ('EMC','4e','Enseignement moral et civique','BO n° 24 du 13-6-2024','2024-06-13',null,emc,2025,null,null),
    ('EMC','3e','Enseignement moral et civique','BO n° 24 du 13-6-2024','2024-06-13',null,emc,2026,null,'Nouveau en 3e à la rentrée 2026.'),
    ('TECH','5e','Technologie — cycle 4','BO n° 9 du 29-2-2024','2024-02-29',null,tech,2024,null,null),
    ('TECH','4e','Technologie — cycle 4','BO n° 9 du 29-2-2024','2024-02-29',null,tech,2025,null,null),
    ('TECH','3e','Technologie — cycle 4','BO n° 9 du 29-2-2024','2024-02-29',null,tech,2026,null,'Nouveau en 3e à la rentrée 2026.')
  ) v(d, n, l, ref, dt, nor, u, deb, fin, note) loop
    insert into public.programmes_officiels(discipline, niveau, libelle, reference, bo_date, nor, url, rentree_debut, rentree_fin, note, verifie_le)
    values (r.d, r.n, r.l, r.ref, r.dt::date, r.nor, r.u, r.deb, r.fin, r.note, '2026-11-29');
  end loop;
  -- Cycle 4 : disciplines encore au programme du BO n° 31 du 30-7-2020 aux trois niveaux (projets du CSP non adoptés).
  insert into public.programmes_officiels(discipline, niveau, libelle, reference, bo_date, url, rentree_debut, note, verifie_le)
  select d, n, l || ' — cycle 4', 'BO n° 31 du 30-7-2020', '2020-07-30', c4, 2016, 'Projet de nouveau programme soumis à consultation en 2026, non adopté.', '2026-11-29'
  from (values ('HG','Histoire-géographie'), ('SVT','Sciences de la vie et de la Terre'), ('PC','Physique-chimie'), ('EPS','Éducation physique et sportive'),
               ('AP','Arts plastiques'), ('EM','Éducation musicale'), ('EMI','Éducation aux médias et à l''information'), ('HDA','Histoire des arts')) x(d, l)
  cross join (values ('5e'), ('4e'), ('3e')) y(n);
  insert into public.programmes_officiels(discipline, niveau, libelle, reference, bo_date, nor, url, rentree_debut, verifie_le)
  select 'EVARS', n, 'Éducation à la vie affective et relationnelle, et à la sexualité', 'BO n° 6 du 6-2-2025', '2025-02-06', 'MENE2503064A', evars, 2025, '2026-11-29'
  from (values ('5e'), ('4e'), ('3e')) y(n);
end $$;

-- Un texte officiel ne se modifie ni ne se supprime depuis l'appli (seul « actif » peut changer).
create function public.programme_officiel_protege() returns trigger language plpgsql as $$
begin
  if tg_op = 'DELETE' and old.officiel then raise exception 'Un texte officiel ne se supprime pas (on peut le désactiver).'; end if;
  if tg_op = 'UPDATE' and old.officiel and (to_jsonb(new) - 'actif' - 'updated_at' - 'created_at') <> (to_jsonb(old) - 'actif' - 'updated_at' - 'created_at') then
    raise exception 'Un texte officiel ne se modifie pas depuis l''appli : sa mise à jour se fait après vérification sur le Bulletin officiel.';
  end if;
  if tg_op = 'INSERT' and new.officiel and current_user in ('authenticated', 'anon') then
    new.officiel := false;  -- un ajout depuis l'appli est toujours « non officiel »
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
create trigger proteger_programmes before insert or update or delete on public.programmes_officiels for each row execute function public.programme_officiel_protege();

-- Discipline officielle d'un enseignement (en 6e, SVT / physique-chimie / technologie relèvent de « Sciences et technologie »).
create function public.discipline_enseignement(p_ens uuid) returns text
language sql stable security definer set search_path = public as $$
  select case when c.niveau = '6e' and m.discipline in ('SVT', 'PC', 'TECH') then 'SCT' else m.discipline end
  from enseignements e join classes c on c.id = e.classe_id join matieres m on m.id = e.matiere_id where e.id = p_ens
$$;
create function public.rentree_de_classe(p_classe uuid) returns integer
language sql stable security definer set search_path = public as $$
  select extract(year from a.debut)::int from classes c join annees_scolaires a on a.id = c.annee_id where c.id = p_classe
$$;
-- Programme en vigueur pour une discipline, un niveau et une rentrée.
create function public.programme_en_vigueur(p_discipline text, p_niveau text, p_rentree integer) returns public.programmes_officiels
language sql stable security definer set search_path = public as $$
  select * from programmes_officiels
  where actif and discipline = p_discipline and niveau = p_niveau and rentree_debut <= p_rentree and (rentree_fin is null or rentree_fin >= p_rentree)
  order by officiel desc, rentree_debut desc limit 1
$$;

-- ---------- 2) Progressions ----------
create table public.sequences (
  id uuid primary key default gen_random_uuid(),
  enseignement_id uuid not null references public.enseignements(id) on delete cascade,
  programme_id uuid references public.programmes_officiels(id),
  titre text not null check (length(btrim(titre)) between 1 and 160),
  partie_programme text check (partie_programme is null or length(partie_programme) <= 300),  -- partie / thème du programme officiel
  objectifs text check (objectifs is null or length(objectifs) <= 2000),
  competences uuid[] not null default '{}',     -- composantes du socle (table competences)
  date_debut date,
  date_fin date check (date_fin is null or date_debut is null or date_fin >= date_debut),
  nb_seances smallint check (nb_seances is null or nb_seances between 1 and 60),
  ordre integer not null default 0,
  statut text not null default 'brouillon' check (statut in ('brouillon', 'soumise', 'validee', 'a_revoir')),
  commentaire_direction text check (commentaire_direction is null or length(commentaire_direction) <= 1000),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index sequences_ens on public.sequences (enseignement_id, ordre);

create function public.peut_editer_enseignement(p_ens uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.est_admin() or exists (select 1 from enseignements e where e.id = p_ens and e.professeur_id = auth.uid() and public.est_personnel())
$$;
-- Règles : seule la direction valide ou demande une reprise ; une séquence validée modifiée par le professeur repasse en brouillon.
create function public.sequence_regles() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.est_admin() then
    if new.statut in ('validee', 'a_revoir') and (tg_op = 'INSERT' or old.statut is distinct from new.statut) then
      raise exception 'Seule la direction valide une progression ou demande une reprise.';
    end if;
    if tg_op = 'UPDATE' then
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
create trigger regles_sequences before insert or update on public.sequences for each row execute function public.sequence_regles();

-- ---------- 3) Fiches de préparation et bibliothèque ----------
create table public.fiches (
  id uuid primary key default gen_random_uuid(),
  enseignement_id uuid references public.enseignements(id) on delete set null,
  sequence_id uuid references public.sequences(id) on delete set null,
  titre text not null check (length(btrim(titre)) between 1 and 160),
  objectifs text check (objectifs is null or length(objectifs) <= 2000),
  deroule text check (deroule is null or length(deroule) <= 8000),
  materiel text check (materiel is null or length(materiel) <= 1000),
  duree_min smallint check (duree_min is null or duree_min between 5 and 600),
  documents jsonb not null default '[]'::jsonb,   -- [{"titre":"…","url":"https://…"}]
  matiere_id uuid references public.matieres(id),
  niveau text check (niveau is null or niveau in ('6e','5e','4e','3e')),
  partagee boolean not null default false,
  auteur uuid default auth.uid(),
  auteur_nom text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (jsonb_typeof(documents) = 'array')
);
create function public.fiche_completer() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.enseignement_id is not null then
    select e.matiere_id, c.niveau into new.matiere_id, new.niveau from enseignements e join classes c on c.id = e.classe_id where e.id = new.enseignement_id;
  end if;
  if tg_op = 'INSERT' then new.auteur_nom := (select p.prenom || ' ' || p.nom from profils p where p.id = new.auteur); end if;
  if exists (select 1 from jsonb_array_elements(new.documents) d where coalesce(d->>'url', '') !~ '^https?://') then
    raise exception 'Chaque document doit être un lien web (http ou https).';
  end if;
  return new;
end $$;
create trigger completer_fiches before insert or update on public.fiches for each row execute function public.fiche_completer();

-- ---------- 4) Cahier de textes ----------
create table public.cahier_textes (
  id uuid primary key default gen_random_uuid(),
  cours_id uuid not null unique references public.cours(id) on delete cascade,
  contenu text check (contenu is null or length(contenu) <= 4000),
  devoirs text check (devoirs is null or length(devoirs) <= 2000),
  devoirs_pour date,
  fiche_id uuid references public.fiches(id) on delete set null,
  documents jsonb not null default '[]'::jsonb,
  visible_a timestamptz not null,       -- = fin du cours : élèves (et familles en phase 2) le voient à partir de là
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (jsonb_typeof(documents) = 'array')
);
create function public.peut_ecrire_cahier(p_cours uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.est_admin() or exists (select 1 from cours c join enseignements e on e.id = c.enseignement_id
    where c.id = p_cours and public.est_personnel() and (e.professeur_id = auth.uid() or c.remplacant_id = auth.uid()))
$$;
create function public.cahier_visible() returns trigger language plpgsql security definer set search_path = public as $$
begin new.visible_a := (select fin from cours where id = new.cours_id); return new; end $$;
create trigger visible_cahier before insert or update on public.cahier_textes for each row execute function public.cahier_visible();
-- Un cours déplacé ou reporté : le cahier suit.
create function public.cahier_suit_cours() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.fin is distinct from old.fin then update cahier_textes set visible_a = new.fin where cours_id = new.id; end if;
  return null;
end $$;
create trigger cahier_suit after update of fin on public.cours for each row execute function public.cahier_suit_cours();

-- ---------- Horodatage, journal, droits ----------
do $$
declare t text;
begin
  foreach t in array array['programmes_officiels', 'sequences', 'fiches', 'cahier_textes'] loop
    execute format('create trigger horodater_%1$s before insert or update on public.%1$s for each row execute function public.horodater()', t);
    execute format('create trigger auditer_%1$s after insert or update or delete on public.%1$s for each row execute function public.auditer()', t);
    execute format('alter table public.%1$s enable row level security', t);
    execute format('revoke all on public.%1$s from anon', t);
    execute format('grant select, insert, update, delete on public.%1$s to authenticated', t);
  end loop;
end $$;
create policy programmes_lecture on public.programmes_officiels for select using (public.est_personnel());
create policy programmes_ecriture on public.programmes_officiels for all using (public.est_admin()) with check (public.est_admin());
create policy sequences_lecture on public.sequences for select using (public.est_personnel());
create policy sequences_ecriture on public.sequences for all using (public.peut_editer_enseignement(enseignement_id)) with check (public.peut_editer_enseignement(enseignement_id));
create policy fiches_lecture on public.fiches for select using (partagee and public.est_personnel() or auteur = auth.uid() or public.est_admin());
create policy fiches_ecriture on public.fiches for all using (auteur = auth.uid() or public.est_admin()) with check ((auteur = auth.uid() and public.est_personnel()) or public.est_admin());
create policy cahier_lecture_personnel on public.cahier_textes for select using (public.est_personnel());
create policy cahier_lecture_eleve on public.cahier_textes for select using (
  visible_a <= now() and exists (select 1 from eleves el where el.profil_id = auth.uid() and el.id in (select public.eleves_du_cours(cours_id))));
create policy cahier_ecriture on public.cahier_textes for all using (public.peut_ecrire_cahier(cours_id)) with check (public.peut_ecrire_cahier(cours_id));

-- ---------- Fonctions ----------
-- Tout pour l'écran d'un enseignement : programme en vigueur et prochain, socle, séquences, fiches, cours récents et à venir avec le cahier.
create function public.donnees_pedagogie(p_ens uuid) returns jsonb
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
    'sequences', coalesce((select jsonb_agg(to_jsonb(s) order by s.ordre, s.date_debut nulls last, s.created_at) from sequences s where s.enseignement_id = p_ens), '[]'::jsonb),
    'fiches', coalesce((select jsonb_agg(to_jsonb(f) order by f.created_at desc) from fiches f where f.enseignement_id = p_ens and (f.auteur = auth.uid() or f.partagee or public.est_admin())), '[]'::jsonb),
    'cours', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'debut', c.debut, 'fin', c.fin, 'annule', c.annule, 'cahier', (select to_jsonb(ct) from cahier_textes ct where ct.cours_id = c.id)) order by c.debut)
       from cours c where c.enseignement_id = p_ens and c.debut > now() - interval '21 days' and c.debut < now() + interval '28 days'), '[]'::jsonb));
end $$;

create function public.ecrire_cahier(p_cours uuid, p_contenu text, p_devoirs text, p_devoirs_pour date default null, p_fiche uuid default null, p_documents jsonb default '[]'::jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.cahier_textes;
begin
  if not public.peut_ecrire_cahier(p_cours) then raise exception 'Seuls le professeur du cours (ou son remplaçant) et la direction écrivent le cahier de textes.'; end if;
  if nullif(btrim(coalesce(p_contenu, '')), '') is null and nullif(btrim(coalesce(p_devoirs, '')), '') is null then
    delete from cahier_textes where cours_id = p_cours; return null;
  end if;
  if p_devoirs_pour is not null and p_devoirs_pour < (select (debut at time zone 'Europe/Paris')::date from cours where id = p_cours) then
    raise exception 'La date des devoirs doit être après le cours.';
  end if;
  insert into cahier_textes(cours_id, contenu, devoirs, devoirs_pour, fiche_id, documents)
  values (p_cours, nullif(btrim(p_contenu), ''), nullif(btrim(p_devoirs), ''), p_devoirs_pour, p_fiche, coalesce(p_documents, '[]'::jsonb))
  on conflict (cours_id) do update set contenu = excluded.contenu, devoirs = excluded.devoirs, devoirs_pour = excluded.devoirs_pour,
    fiche_id = excluded.fiche_id, documents = excluded.documents
  returning * into r;
  return to_jsonb(r);
end $$;

-- Ce que voit un élève (ou sa famille, phase 2) : cahier de textes visible, cours par cours, et devoirs à faire.
create function public.cahier_eleve(p_eleve uuid, p_du date, p_au date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not (public.est_personnel() or exists (select 1 from eleves where id = p_eleve and profil_id = auth.uid())) then raise exception 'Accès refusé'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('cours_id', c.id, 'debut', c.debut, 'matiere', m.nom,
      'professeur', (select p.prenom || ' ' || p.nom from profils p where p.id = coalesce(c.remplacant_id, en.professeur_id)),
      'contenu', ct.contenu, 'devoirs', ct.devoirs, 'devoirs_pour', ct.devoirs_pour, 'documents', ct.documents) order by c.debut)
    from cahier_textes ct join cours c on c.id = ct.cours_id join enseignements en on en.id = c.enseignement_id join matieres m on m.id = en.matiere_id
    where ct.visible_a <= now() and not c.annule and (c.debut at time zone 'Europe/Paris')::date between p_du and p_au
      and p_eleve in (select public.eleves_du_cours(c.id))), '[]'::jsonb);
end $$;

-- Soumettre une progression à la direction, puis la valider ou demander une reprise.
create function public.soumettre_progression(p_ens uuid) returns integer
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public.peut_editer_enseignement(p_ens) then raise exception 'Seul le professeur de la classe (ou la direction) soumet sa progression.'; end if;
  update sequences set statut = 'soumise' where enseignement_id = p_ens and statut in ('brouillon', 'a_revoir');
  get diagnostics n = row_count;
  if n = 0 and not exists (select 1 from sequences where enseignement_id = p_ens) then raise exception 'Ajoute au moins une séquence avant de soumettre.'; end if;
  return n;
end $$;
create function public.valider_progression(p_ens uuid, p_decision text, p_commentaire text default null) returns integer
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public.est_admin() then raise exception 'La validation des progressions est faite par la direction.'; end if;
  if p_decision not in ('validee', 'a_revoir') then raise exception 'Décision inconnue'; end if;
  if p_decision = 'a_revoir' and nullif(btrim(coalesce(p_commentaire, '')), '') is null then raise exception 'Indique au professeur ce qu''il faut reprendre.'; end if;
  update sequences set statut = p_decision, commentaire_direction = nullif(btrim(coalesce(p_commentaire, '')), '') where enseignement_id = p_ens and statut = 'soumise';
  get diagnostics n = row_count; return n;
end $$;

-- Copier une fiche de la bibliothèque dans ses fiches.
create function public.copier_fiche(p_fiche uuid, p_enseignement uuid default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare f public.fiches; nid uuid;
begin
  select * into f from fiches where id = p_fiche;
  if f.id is null or not (f.partagee or f.auteur = auth.uid() or public.est_admin()) then raise exception 'Fiche introuvable'; end if;
  if p_enseignement is not null and not public.peut_editer_enseignement(p_enseignement) then raise exception 'Ce n''est pas votre classe.'; end if;
  insert into fiches(enseignement_id, titre, objectifs, deroule, materiel, duree_min, documents, matiere_id, niveau, partagee)
  values (p_enseignement, f.titre, f.objectifs, f.deroule, f.materiel, f.duree_min, f.documents, f.matiere_id, f.niveau, false) returning id into nid;
  return nid;
end $$;

-- Alertes pour la direction (et chaque professeur sur ses classes).
create function public.alertes_programmes() returns table (enseignement_id uuid, classe text, matiere text, niveau text, gravite text, message text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.est_personnel() then raise exception 'Réservé au personnel de l''établissement.'; end if;
  return query
  with ens as (
    select en.id, c.nom classe, m.nom matiere, c.niveau, public.discipline_enseignement(en.id) d, public.rentree_de_classe(c.id) rt
    from enseignements en join classes c on c.id = en.classe_id join matieres m on m.id = en.matiere_id
    join annees_scolaires a on a.id = c.annee_id
    where a.active and (public.est_admin() or en.professeur_id = auth.uid() or public.est_vie_scolaire()))
  select ens.id, ens.classe, ens.matiere, ens.niveau, 'info'::text, 'Matière non reliée à un programme officiel : à régler par la direction (Programmes officiels).'
  from ens where ens.d is null
  union all
  select ens.id, ens.classe, ens.matiere, ens.niveau, 'attention', 'Aucun programme officiel en vigueur trouvé pour ce niveau : vérifier le référentiel.'
  from ens where ens.d is not null and (select p.id from public.programme_en_vigueur(ens.d, ens.niveau, ens.rt) p) is null
  union all
  select ens.id, ens.classe, ens.matiere, ens.niveau, 'info', 'Pas encore de progression.'
  from ens where ens.d is not null and not exists (select 1 from sequences s where s.enseignement_id = ens.id)
  union all
  select distinct ens.id, ens.classe, ens.matiere, ens.niveau, 'grave', format('Progression rattachée au %s, qui n''est plus en vigueur en %s : la mettre à jour.', p.reference, ens.niveau)
  from ens join sequences s on s.enseignement_id = ens.id join programmes_officiels p on p.id = s.programme_id
  where not (p.rentree_debut <= ens.rt and (p.rentree_fin is null or p.rentree_fin >= ens.rt))
  union all
  select ens.id, ens.classe, ens.matiere, ens.niveau, 'info', format('Nouveau programme à la rentrée %s en %s : %s.', p.rentree_debut, ens.niveau, p.reference)
  from ens join programmes_officiels p on p.actif and p.discipline = ens.d and p.niveau = ens.niveau and p.rentree_debut = ens.rt + 1;
end $$;

revoke all on function public.programme_officiel_protege(), public.sequence_regles(), public.fiche_completer(), public.cahier_visible(), public.cahier_suit_cours(),
  public.discipline_enseignement(uuid), public.rentree_de_classe(uuid), public.programme_en_vigueur(text, text, integer), public.peut_editer_enseignement(uuid), public.peut_ecrire_cahier(uuid),
  public.donnees_pedagogie(uuid), public.ecrire_cahier(uuid, text, text, date, uuid, jsonb), public.cahier_eleve(uuid, date, date),
  public.soumettre_progression(uuid), public.valider_progression(uuid, text, text), public.copier_fiche(uuid, uuid), public.alertes_programmes() from public, anon;
grant execute on function public.programme_en_vigueur(text, text, integer), public.donnees_pedagogie(uuid), public.ecrire_cahier(uuid, text, text, date, uuid, jsonb),
  public.cahier_eleve(uuid, date, date), public.soumettre_progression(uuid), public.valider_progression(uuid, text, text), public.copier_fiche(uuid, uuid),
  public.alertes_programmes() to authenticated;
-- Utilisées par les règles d'accès (RLS) : exécutables par les comptes connectés.
grant execute on function public.peut_editer_enseignement(uuid), public.peut_ecrire_cahier(uuid) to authenticated;
