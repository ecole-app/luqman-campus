-- Luqmân Campus — étape 13 : résultats de la classe, suivi de l'élève, orientation (3e), brevet et socle, Pix, stages, rencontres parents-professeurs.
-- Dossier de l'élève (suivi annuel, socle, brevet, Pix, orientation) : direction, CPE et professeur principal de la classe. Pas les assistants d'éducation.
-- Stages : vie scolaire (AE, CPE, direction) et professeur principal. Rencontres : la vie scolaire planifie, chaque professeur voit les siennes.
-- Les familles n'ont pas encore d'espace : les vœux et les souhaits de rendez-vous sont saisis par l'établissement.
-- Données fictives uniquement tant que l'étape 0b n'est pas faite.

-- ---------- Droits ----------
create function public.peut_dossier_classe(p_classe uuid) returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  return public.est_admin() or public.est_cpe()
      or (public.est_personnel() and exists (select 1 from classes c where c.id = p_classe and c.prof_principal_id = auth.uid()));
end $$;
create function public.peut_dossier_eleve(p_eleve uuid) returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  return public.est_admin() or public.est_cpe()
      or (public.est_personnel() and exists (select 1 from eleves e join classes c on c.id = e.classe_id
                                             where e.id = p_eleve and c.prof_principal_id = auth.uid()));
end $$;
-- Vie scolaire ou professeur principal d'une classe (stages, entreprises).
create function public.est_vs_ou_pp() returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  return public.est_vie_scolaire() or (public.est_personnel() and exists (select 1 from classes c where c.prof_principal_id = auth.uid()));
end $$;

-- Règles communes : l'élève et l'année ne changent pas ; l'année par défaut est l'année active.
create function public.dossier_regles() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and (new.eleve_id is distinct from old.eleve_id or new.annee_id is distinct from old.annee_id) then
    raise exception 'Modification interdite : l''élève et l''année ne changent pas.';
  end if;
  if new.annee_id is null then new.annee_id := (select id from annees_scolaires where active limit 1); end if;
  if new.annee_id is null then raise exception 'Aucune année scolaire active.'; end if;
  return new;
end $$;

-- ---------- 1) Suivi annuel de l'élève ----------
-- « projet d'accompagnement » : seulement le type. Donnée sensible : lecture limitée au dossier (voir A-VALIDER).
create table public.suivi_annuel_eleves (
  id uuid primary key default gen_random_uuid(),
  eleve_id uuid not null references public.eleves(id) on delete cascade,
  annee_id uuid not null references public.annees_scolaires(id) on delete cascade,
  redoublant boolean not null default false,
  etablissement_precedent text check (etablissement_precedent is null or length(etablissement_precedent) <= 120),
  projet_accompagnement text not null default 'aucun' check (projet_accompagnement in ('aucun', 'ppre', 'pap', 'pps', 'pai', 'autre')),
  observations text check (observations is null or length(observations) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (eleve_id, annee_id)
);

-- ---------- 2) Socle commun pour le brevet : 8 composantes, 4 niveaux (10 / 25 / 40 / 50 points, total sur 400) ----------
create table public.socle_brevet (
  id uuid primary key default gen_random_uuid(),
  eleve_id uuid not null references public.eleves(id) on delete cascade,
  annee_id uuid not null references public.annees_scolaires(id) on delete cascade,
  composante text not null check (composante in ('langue_francaise', 'langues_etrangeres', 'langages_maths_sciences', 'langages_arts_corps',
                                                  'methodes_outils', 'formation_personne_citoyen', 'systemes_naturels_techniques', 'representations_monde')),
  niveau int not null check (niveau between 1 and 4),   -- 1 insuffisante, 2 fragile, 3 satisfaisante, 4 très bonne
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (eleve_id, annee_id, composante)
);
create function public.points_socle(p_niveau int) returns int
language sql immutable as $$ select case p_niveau when 1 then 10 when 2 then 25 when 3 then 40 when 4 then 50 end $$;

-- ---------- 3) Fiche brevet / certificat de formation générale ----------
create table public.brevet_fiches (
  id uuid primary key default gen_random_uuid(),
  eleve_id uuid not null references public.eleves(id) on delete cascade,
  annee_id uuid not null references public.annees_scolaires(id) on delete cascade,
  voie text not null default 'dnb_general' check (voie in ('dnb_general', 'dnb_professionnel', 'cfg')),
  observations text check (observations is null or length(observations) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (eleve_id, annee_id)
);

-- ---------- 4) Compétences numériques : résultats Pix saisis à la main (l'import du fichier Pix Orga viendra plus tard) ----------
create table public.pix_resultats (
  id uuid primary key default gen_random_uuid(),
  eleve_id uuid not null references public.eleves(id) on delete cascade,
  annee_id uuid not null references public.annees_scolaires(id) on delete cascade,
  type text not null check (type in ('sensibilisation', 'parcours_ia', 'certification')),
  date_passage date not null check (date_passage <= ((now() at time zone 'Europe/Paris')::date)),
  score int check (score is null or score between 0 and 1024),
  niveau_global int check (niveau_global is null or niveau_global between 0 and 8),
  niveaux jsonb check (niveaux is null or (jsonb_typeof(niveaux) = 'object' and length(niveaux::text) <= 600)),
  source text not null default 'saisie' check (source in ('saisie', 'import')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (eleve_id, type, date_passage)
);
create function public.pix_regles() returns trigger
language plpgsql security definer set search_path = public as $$
declare k text; v jsonb;
begin
  if new.niveaux is not null then
    for k, v in select * from jsonb_each(new.niveaux) loop
      if k !~ '^(1\.[1-3]|2\.[1-4]|3\.[1-4]|4\.[1-3]|5\.[1-2])$' or jsonb_typeof(v) <> 'number' or (v #>> '{}') !~ '^[0-8]$' then
        raise exception 'Niveaux Pix : une clé comme « 1.1 » et un niveau de 0 à 8.';
      end if;
    end loop;
  end if;
  return new;
end $$;

-- ---------- 5) Orientation (3e) ----------
-- Vœux de la famille, recueillis par l'établissement (provisoires au 2e trimestre, définitifs au 3e) ; proposition du conseil ; décision du chef d'établissement.
create table public.orientation_voeux (
  id uuid primary key default gen_random_uuid(),
  eleve_id uuid not null references public.eleves(id) on delete cascade,
  annee_id uuid not null references public.annees_scolaires(id) on delete cascade,
  phase text not null check (phase in ('provisoire', 'definitif')),
  rang int not null check (rang between 1 and 3),
  voie text not null check (voie in ('seconde_generale_techno', 'seconde_pro', 'cap', 'apprentissage', 'redoublement', 'autre')),
  precision text check (precision is null or length(precision) <= 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (eleve_id, annee_id, phase, rang)
);
create table public.orientation_decisions (
  id uuid primary key default gen_random_uuid(),
  eleve_id uuid not null references public.eleves(id) on delete cascade,
  annee_id uuid not null references public.annees_scolaires(id) on delete cascade,
  phase text not null check (phase in ('provisoire', 'definitif')),
  proposition_conseil text check (proposition_conseil is null or proposition_conseil in ('seconde_generale_techno', 'seconde_pro', 'cap', 'apprentissage', 'redoublement', 'autre')),
  avis_conseil text check (avis_conseil is null or length(avis_conseil) <= 300),
  decision text check (decision is null or decision in ('seconde_generale_techno', 'seconde_pro', 'cap', 'apprentissage', 'redoublement', 'autre')),
  decision_le date check (decision_le is null or decision_le <= ((now() at time zone 'Europe/Paris')::date)),
  observations text check (observations is null or length(observations) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (eleve_id, annee_id, phase)
);
-- La décision est prise par la direction : les autres ne peuvent ni la poser ni la changer.
create function public.orientation_regles() returns trigger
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
  end if;
  return new;
end $$;

-- ---------- 6) Stages ----------
create table public.entreprises_stage (
  id uuid primary key default gen_random_uuid(),
  nom text not null check (length(btrim(nom)) between 1 and 120),
  secteur text check (secteur is null or length(secteur) <= 80),
  ville text check (ville is null or length(ville) <= 80),
  adresse text check (adresse is null or length(adresse) <= 200),
  contact_nom text check (contact_nom is null or length(contact_nom) <= 120),
  contact_tel text check (contact_tel is null or contact_tel ~ '^[0-9 +().-]{6,30}$'),
  contact_mail text check (contact_mail is null or (length(contact_mail) <= 120 and contact_mail ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.stages_eleves (
  id uuid primary key default gen_random_uuid(),
  eleve_id uuid not null references public.eleves(id) on delete cascade,
  annee_id uuid not null references public.annees_scolaires(id) on delete cascade,
  type text not null check (type in ('decouverte', 'troisieme')),
  entreprise_id uuid references public.entreprises_stage(id) on delete set null,
  debut date not null,
  fin date not null,
  tuteur_nom text check (tuteur_nom is null or length(tuteur_nom) <= 120),
  convention_signee boolean not null default false,
  rapport_rendu boolean not null default false,
  observations text check (observations is null or length(observations) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (fin >= debut and fin - debut <= 60),
  unique (eleve_id, annee_id, type)
);

-- ---------- 7) Rencontres parents-professeurs ----------
create table public.rencontres_sessions (
  id uuid primary key default gen_random_uuid(),
  titre text not null check (length(btrim(titre)) between 1 and 120),
  jour date not null,
  debut time not null,
  fin time not null,
  duree_min int not null default 10 check (duree_min between 5 and 60),
  classe_id uuid references public.classes(id) on delete set null,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (fin > debut)
);
create table public.rencontres_rdv (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.rencontres_sessions(id) on delete cascade,
  professeur_id uuid not null references public.profils(id) on delete cascade,
  eleve_id uuid not null references public.eleves(id) on delete cascade,
  creneau time not null,
  statut text not null default 'confirme' check (statut in ('souhaite', 'confirme', 'annule')),
  note text check (note is null or length(note) <= 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index rencontres_prof_creneau on public.rencontres_rdv (session_id, professeur_id, creneau) where statut <> 'annule';
create unique index rencontres_eleve_creneau on public.rencontres_rdv (session_id, eleve_id, creneau) where statut <> 'annule';

-- ---------- Déclencheurs ----------
do $$
declare t text;
begin
  foreach t in array array['suivi_annuel_eleves', 'socle_brevet', 'brevet_fiches', 'pix_resultats', 'orientation_voeux', 'orientation_decisions', 'stages_eleves'] loop
    execute format('create trigger dossier_%1$s before insert or update on public.%1$s for each row execute function public.dossier_regles()', t);
  end loop;
  foreach t in array array['suivi_annuel_eleves', 'socle_brevet', 'brevet_fiches', 'pix_resultats', 'orientation_voeux', 'orientation_decisions',
                           'entreprises_stage', 'stages_eleves', 'rencontres_sessions', 'rencontres_rdv'] loop
    execute format('create trigger horodater_%1$s before insert or update on public.%1$s for each row execute function public.horodater()', t);
    execute format('create trigger auditer_%1$s after insert or update or delete on public.%1$s for each row execute function public.auditer()', t);
    execute format('alter table public.%1$s enable row level security', t);
  end loop;
end $$;
create trigger pix_regles before insert or update on public.pix_resultats for each row execute function public.pix_regles();
create trigger orientation_regles_voeux before insert or update or delete on public.orientation_decisions for each row execute function public.orientation_regles();

-- ---------- Politiques ----------
do $$
declare t text;
begin
  foreach t in array array['suivi_annuel_eleves', 'socle_brevet', 'brevet_fiches', 'pix_resultats', 'orientation_voeux', 'orientation_decisions'] loop
    execute format('create policy %1$s_lecture on public.%1$s for select using (public.peut_dossier_eleve(eleve_id))', t);
    execute format('create policy %1$s_ecriture on public.%1$s for all using (public.peut_dossier_eleve(eleve_id)) with check (public.peut_dossier_eleve(eleve_id))', t);
  end loop;
end $$;
create policy entreprises_lecture on public.entreprises_stage for select using (public.est_vs_ou_pp());
create policy entreprises_ecriture on public.entreprises_stage for all using (public.est_vs_ou_pp()) with check (public.est_vs_ou_pp());
create policy stages_lecture on public.stages_eleves for select using (public.peut_engagement(eleve_id));
create policy stages_ecriture on public.stages_eleves for all using (public.peut_engagement(eleve_id)) with check (public.peut_engagement(eleve_id));
create policy rencontres_sessions_lecture on public.rencontres_sessions for select using (public.est_personnel());
create policy rencontres_sessions_ecriture on public.rencontres_sessions for all using (public.est_vie_scolaire()) with check (public.est_vie_scolaire());
create policy rencontres_rdv_lecture on public.rencontres_rdv for select using (public.est_vie_scolaire() or (public.est_personnel() and professeur_id = auth.uid()));
-- les rendez-vous s'écrivent par les fonctions ci-dessous (contrôle du créneau et de la classe)

-- ---------- Rencontres : planifier, modifier, retirer ----------
create function public.planifier_rdv(p_session uuid, p_prof uuid, p_eleve uuid, p_creneau time, p_statut text default 'confirme', p_note text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare s public.rencontres_sessions; r uuid;
begin
  if not (public.est_vie_scolaire() or (public.est_personnel() and p_prof = auth.uid())) then
    raise exception 'Réservé à la vie scolaire, ou au professeur pour ses propres rendez-vous.';
  end if;
  if p_statut is null or p_statut not in ('souhaite', 'confirme') then raise exception 'Statut inconnu.'; end if;
  if p_creneau is null or date_trunc('minute', p_creneau) <> p_creneau then raise exception 'Ce créneau n''est pas dans la plage de la rencontre.'; end if;
  select * into s from rencontres_sessions where id = p_session;
  if s.id is null then raise exception 'Rencontre introuvable.'; end if;
  if p_creneau < s.debut or extract(epoch from p_creneau)::int / 60 + s.duree_min > extract(epoch from s.fin)::int / 60
     or (extract(epoch from (p_creneau - s.debut)) / 60)::int % s.duree_min <> 0 then
    raise exception 'Ce créneau n''est pas dans la plage de la rencontre.';
  end if;
  if not exists (select 1 from profils where id = p_prof and actif) then raise exception 'Professeur introuvable.'; end if;
  if not exists (select 1 from enseignements en join eleves e on e.classe_id = en.classe_id where en.professeur_id = p_prof and e.id = p_eleve and e.deleted_at is null) then
    raise exception 'Ce professeur n''enseigne pas à cet élève.';
  end if;
  if s.classe_id is not null and not exists (select 1 from eleves where id = p_eleve and classe_id = s.classe_id) then
    raise exception 'Cette rencontre concerne une autre classe.';
  end if;
  if exists (select 1 from rencontres_rdv where session_id = p_session and professeur_id = p_prof and creneau = p_creneau and statut <> 'annule') then
    raise exception 'Ce créneau est déjà pris pour ce professeur.';
  end if;
  if exists (select 1 from rencontres_rdv where session_id = p_session and eleve_id = p_eleve and creneau = p_creneau and statut <> 'annule') then
    raise exception 'Cette famille a déjà un rendez-vous à cette heure.';
  end if;
  insert into rencontres_rdv(session_id, professeur_id, eleve_id, creneau, statut, note)
  values (p_session, p_prof, p_eleve, p_creneau, p_statut, nullif(btrim(coalesce(p_note, '')), '')) returning id into r;
  return r;
end $$;
create function public.changer_rdv(p_id uuid, p_statut text, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
declare x public.rencontres_rdv;
begin
  select * into x from rencontres_rdv where id = p_id;
  if x.id is null then raise exception 'Rendez-vous introuvable.'; end if;
  if not (public.est_vie_scolaire() or (public.est_personnel() and x.professeur_id = auth.uid())) then
    raise exception 'Réservé à la vie scolaire, ou au professeur pour ses propres rendez-vous.';
  end if;
  if p_statut is null or p_statut not in ('souhaite', 'confirme', 'annule') then raise exception 'Statut inconnu.'; end if;
  update rencontres_rdv set statut = p_statut, note = case when p_note is null then note else nullif(btrim(p_note), '') end where id = p_id;
end $$;
create function public.retirer_rdv(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare x public.rencontres_rdv;
begin
  select * into x from rencontres_rdv where id = p_id;
  if x.id is null then return; end if;
  if not (public.est_vie_scolaire() or (public.est_personnel() and x.professeur_id = auth.uid())) then
    raise exception 'Réservé à la vie scolaire, ou au professeur pour ses propres rendez-vous.';
  end if;
  delete from rencontres_rdv where id = p_id;
end $$;
-- Créneaux d'un professeur : libres ou pris (le nom de l'élève n'est montré qu'à la vie scolaire et au professeur concerné).
create function public.creneaux_rencontre(p_session uuid, p_prof uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare s public.rencontres_sessions; res jsonb;
begin
  if not public.est_personnel() then raise exception 'Réservé au personnel.'; end if;
  select * into s from rencontres_sessions where id = p_session;
  if s.id is null then raise exception 'Rencontre introuvable.'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('creneau', to_char(c.t, 'HH24:MI'), 'rdv_id', case when voir then r.id end, 'pris', r.id is not null,
           'statut', case when voir then r.statut end, 'eleve', case when voir and r.id is not null then el.nom || ' ' || el.prenom end,
           'note', case when voir then r.note end) order by c.t), '[]'::jsonb) into res
  from (select (s.debut + make_interval(mins => n * s.duree_min))::time as t
        from generate_series(0, (extract(epoch from s.fin - s.debut)::int / 60) / s.duree_min - 1) n) c
  cross join lateral (select (public.est_vie_scolaire() or p_prof = auth.uid()) as voir) v(voir)
  left join rencontres_rdv r on r.session_id = p_session and r.professeur_id = p_prof and r.creneau = c.t and r.statut <> 'annule'
  left join eleves el on el.id = r.eleve_id;
  return res;
end $$;

-- ---------- Tableau des résultats de la classe ----------
create function public.tableau_resultats(p_classe uuid, p_periode uuid default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare annee uuid := (select id from annees_scolaires where active limit 1);
begin
  if not public.peut_dossier_classe(p_classe) then raise exception 'Réservé à la direction, au CPE et au professeur principal de la classe.'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'eleve_id', e.id, 'nom', e.nom, 'prenom', e.prenom,
      'moyenne', g.moyenne, 'rang', g.rang, 'nb_matieres', g.nb_matieres,
      'redoublant', coalesce(s.redoublant, false), 'etablissement_precedent', s.etablissement_precedent,
      'projet_accompagnement', coalesce(s.projet_accompagnement, 'aucun'),
      'socle_composantes', (select count(*) from socle_brevet b where b.eleve_id = e.id and b.annee_id = annee),
      'socle_total', (select sum(public.points_socle(b.niveau)) from socle_brevet b where b.eleve_id = e.id and b.annee_id = annee)
    ) order by g.rang nulls last, e.nom, e.prenom)
    from eleves e
    left join public.moyennes_generales(p_classe, p_periode) g on g.eleve_id = e.id
    left join suivi_annuel_eleves s on s.eleve_id = e.id and s.annee_id = annee
    where e.classe_id = p_classe and e.deleted_at is null), '[]'::jsonb);
end $$;

-- ---------- Fiche de suivi sur plusieurs années ----------
create function public.fiche_suivi_eleve(p_eleve uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.peut_dossier_eleve(p_eleve) then raise exception 'Réservé à la direction, au CPE et au professeur principal de l''élève.'; end if;
  return jsonb_build_object(
    'eleve', (select jsonb_build_object('id', e.id, 'nom', e.nom, 'prenom', e.prenom, 'classe', c.nom, 'niveau', c.niveau) from eleves e left join classes c on c.id = e.classe_id where e.id = p_eleve),
    'annees', coalesce((select jsonb_agg(jsonb_build_object(
        'annee_id', a.id, 'libelle', a.libelle, 'active', a.active,
        'suivi', (select to_jsonb(s) - 'id' - 'eleve_id' - 'annee_id' - 'created_at' - 'updated_at' from suivi_annuel_eleves s where s.eleve_id = p_eleve and s.annee_id = a.id),
        'brevet', (select to_jsonb(b) - 'id' - 'eleve_id' - 'annee_id' - 'created_at' - 'updated_at' from brevet_fiches b where b.eleve_id = p_eleve and b.annee_id = a.id),
        'socle', (select jsonb_build_object('composantes', jsonb_object_agg(x.composante, x.niveau), 'total', sum(public.points_socle(x.niveau)), 'nb', count(*))
                  from socle_brevet x where x.eleve_id = p_eleve and x.annee_id = a.id having count(*) > 0),
        'pix', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'type', p.type, 'date', p.date_passage, 'score', p.score, 'niveau_global', p.niveau_global, 'niveaux', p.niveaux) order by p.date_passage)
                         from pix_resultats p where p.eleve_id = p_eleve and p.annee_id = a.id), '[]'::jsonb),
        'voeux', coalesce((select jsonb_agg(jsonb_build_object('id', v.id, 'phase', v.phase, 'rang', v.rang, 'voie', v.voie, 'precision', v.precision) order by v.phase, v.rang)
                           from orientation_voeux v where v.eleve_id = p_eleve and v.annee_id = a.id), '[]'::jsonb),
        'decisions', coalesce((select jsonb_agg(to_jsonb(d) - 'eleve_id' - 'annee_id' - 'created_at' - 'updated_at' order by d.phase)
                               from orientation_decisions d where d.eleve_id = p_eleve and d.annee_id = a.id), '[]'::jsonb)
      ) order by a.debut desc) from annees_scolaires a), '[]'::jsonb));
end $$;

-- ---------- Conservation : purge ----------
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
   ('vie_scolaire', 'rendus_devoirs', 'exists (select 1 from cours c where c.id = t.cours_id and c.debut < $1)'),
   ('vie_scolaire', 'absences_prevues', 't.fin < $1'),
   ('vie_scolaire', 'coffre_telephone', 't.jour < $1'),
   ('vie_scolaire', 'seances_retenue', 't.fin < $1'),
   ('vie_scolaire', 'absences_professeurs', 't.fin < $1'),
   ('vie_scolaire', 'saisies_rubriques', 't.jour < $1'),
   ('vie_scolaire', 'suivis_absenteisme', 't.created_at < $1'),
   ('vie_scolaire', 'carnet_messages', 't.created_at < $1'),
   ('vie_scolaire', 'stages_eleves', 't.fin < $1'),
   ('vie_scolaire', 'rencontres_sessions', 't.jour < $1'),
   ('notes', 'notes', 'exists (select 1 from evaluations e join periodes p on p.id = e.periode_id where e.id = t.evaluation_id and p.fin < $1)'),
   ('notes', 'appreciations', 'exists (select 1 from periodes p where p.id = t.periode_id and p.fin < $1)'),
   ('notes', 'appreciations_generales', 'exists (select 1 from periodes p where p.id = t.periode_id and p.fin < $1)'),
   ('notes', 'appreciations_releve', 'exists (select 1 from periodes p where p.id = t.periode_id and p.fin < $1)'),
   ('notes', 'parcours_eleves', 'exists (select 1 from periodes p where p.id = t.periode_id and p.fin < $1)'),
   ('notes', 'engagements_eleves', 'exists (select 1 from annees_scolaires a where a.id = t.annee_id and a.fin < $1)'),
   ('notes', 'suivi_annuel_eleves', 'exists (select 1 from annees_scolaires a where a.id = t.annee_id and a.fin < $1)'),
   ('notes', 'socle_brevet', 'exists (select 1 from annees_scolaires a where a.id = t.annee_id and a.fin < $1)'),
   ('notes', 'brevet_fiches', 'exists (select 1 from annees_scolaires a where a.id = t.annee_id and a.fin < $1)'),
   ('notes', 'pix_resultats', 'exists (select 1 from annees_scolaires a where a.id = t.annee_id and a.fin < $1)'),
   ('notes', 'orientation_voeux', 'exists (select 1 from annees_scolaires a where a.id = t.annee_id and a.fin < $1)'),
   ('notes', 'orientation_decisions', 'exists (select 1 from annees_scolaires a where a.id = t.annee_id and a.fin < $1)'),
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
   ('eleves_partis', 'rendus_devoirs', 't.eleve_id in (select id from eleves where deleted_at < $1)'),
   ('eleves_partis', 'suivi_annuel_eleves', 't.eleve_id in (select id from eleves where deleted_at < $1)'),
   ('eleves_partis', 'socle_brevet', 't.eleve_id in (select id from eleves where deleted_at < $1)'),
   ('eleves_partis', 'brevet_fiches', 't.eleve_id in (select id from eleves where deleted_at < $1)'),
   ('eleves_partis', 'pix_resultats', 't.eleve_id in (select id from eleves where deleted_at < $1)'),
   ('eleves_partis', 'orientation_voeux', 't.eleve_id in (select id from eleves where deleted_at < $1)'),
   ('eleves_partis', 'orientation_decisions', 't.eleve_id in (select id from eleves where deleted_at < $1)'),
   ('eleves_partis', 'stages_eleves', 't.eleve_id in (select id from eleves where deleted_at < $1)'),
   ('eleves_partis', 'rencontres_rdv', 't.eleve_id in (select id from eleves where deleted_at < $1)'),
   ('eleves_partis', 'eleves', 't.deleted_at < $1'),
   ('journal', 'journal_audit', 't.horodatage < $1')
$$;

-- ---------- Droits d'exécution ----------
revoke all on public.suivi_annuel_eleves, public.socle_brevet, public.brevet_fiches, public.pix_resultats, public.orientation_voeux, public.orientation_decisions,
  public.entreprises_stage, public.stages_eleves, public.rencontres_sessions, public.rencontres_rdv from anon;
grant select, insert, update, delete on public.suivi_annuel_eleves, public.socle_brevet, public.brevet_fiches, public.pix_resultats, public.orientation_voeux, public.orientation_decisions,
  public.entreprises_stage, public.stages_eleves, public.rencontres_sessions to authenticated;
grant select on public.rencontres_rdv to authenticated;   -- l'écriture passe par les fonctions
revoke all on function public.peut_dossier_classe(uuid), public.peut_dossier_eleve(uuid), public.est_vs_ou_pp(), public.points_socle(int),
  public.planifier_rdv(uuid, uuid, uuid, time, text, text), public.changer_rdv(uuid, text, text), public.retirer_rdv(uuid), public.creneaux_rencontre(uuid, uuid),
  public.tableau_resultats(uuid, uuid), public.fiche_suivi_eleve(uuid) from public, anon;
grant execute on function public.peut_dossier_classe(uuid), public.peut_dossier_eleve(uuid), public.est_vs_ou_pp(), public.points_socle(int),
  public.planifier_rdv(uuid, uuid, uuid, time, text, text), public.changer_rdv(uuid, text, text), public.retirer_rdv(uuid), public.creneaux_rencontre(uuid, uuid),
  public.tableau_resultats(uuid, uuid), public.fiche_suivi_eleve(uuid) to authenticated;
revoke all on function public.dossier_regles(), public.pix_regles(), public.orientation_regles(), public.purge_regles() from public, anon, authenticated;
