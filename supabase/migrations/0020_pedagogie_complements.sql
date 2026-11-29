-- Luqmân Campus — étape 7, compléments (décisions d'Ahmed du 29-11-2026) :
-- 1) évaluations rattachées aux séquences de la progression ;
-- 2) devoirs de la semaine par classe (vie scolaire, direction, professeurs) avec les évaluations de la semaine ;
-- 3) suivi « vu / fait » : l'élève marque qu'il a vu le cours ou fait son exercice, le professeur le voit (et peut le marquer pour lui) ;
-- 4) fichiers joints aux fiches de préparation (petits fichiers, 1,5 Mo au plus, 5 par fiche), partageables avec les élèves via le cahier de textes ;
-- 5) rappel annuel de contrôle des programmes officiels (chaque année avant la rentrée).
-- Données fictives uniquement tant que l'étape 0b n'est pas faite.

-- ---------- 1) Évaluations ↔ séquences ----------
alter table public.evaluations add column sequence_id uuid references public.sequences(id) on delete set null;
create index evaluations_sequence on public.evaluations (sequence_id);
create function public.evaluation_sequence_ok() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.sequence_id is not null and not exists (select 1 from sequences s where s.id = new.sequence_id and s.enseignement_id = new.enseignement_id) then
    raise exception 'Cette séquence n''est pas celle de la même classe et de la même matière.';
  end if;
  return new;
end $$;
create trigger evaluation_sequence before insert or update on public.evaluations for each row execute function public.evaluation_sequence_ok();

-- ---------- 2) Suivi « vu / fait » du cahier de textes ----------
create table public.suivi_cahier (
  cours_id uuid not null references public.cours(id) on delete cascade,
  eleve_id uuid not null references public.eleves(id) on delete cascade,
  vu_le timestamptz,
  fait_le timestamptz,
  maj_par uuid,
  updated_at timestamptz not null default now(),
  primary key (cours_id, eleve_id),
  check (vu_le is not null or fait_le is not null)
);
create index suivi_cahier_eleve on public.suivi_cahier (eleve_id);
alter table public.suivi_cahier enable row level security;
revoke all on public.suivi_cahier from anon;
grant select on public.suivi_cahier to authenticated;   -- l'écriture passe uniquement par marquer_cahier()
create policy suivi_lecture_personnel on public.suivi_cahier for select using (public.est_personnel());
create policy suivi_lecture_eleve on public.suivi_cahier for select using (exists (select 1 from eleves el where el.id = eleve_id and el.profil_id = auth.uid()));

-- p_eleve vide = l'élève connecté. Le professeur du cours (ou le remplaçant, ou la direction) peut le marquer pour un élève.
create function public.marquer_cahier(p_cours uuid, p_eleve uuid default null, p_vu boolean default null, p_fait boolean default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare el uuid; soi boolean; prof boolean; ancien public.suivi_cahier; nvu timestamptz; nfait timestamptz;
begin
  if p_eleve is null then
    select id into el from eleves where profil_id = auth.uid() and deleted_at is null;
    if el is null then raise exception 'Aucun élève n''est associé à ce compte : indique l''élève concerné.'; end if;
  else el := p_eleve; end if;
  soi := exists (select 1 from eleves where id = el and profil_id = auth.uid());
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

-- Pour le professeur : qui a vu, qui a fait (élèves du cours, y compris ceux qui n'ont rien marqué).
create function public.suivi_cahier_cours(p_cours uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.est_personnel() then raise exception 'Réservé au personnel de l''établissement.'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('eleve_id', el.id, 'nom', el.nom, 'prenom', el.prenom, 'vu_le', s.vu_le, 'fait_le', s.fait_le) order by el.nom, el.prenom)
    from public.eleves_du_cours(p_cours) x join eleves el on el.id = x.eleve_id left join suivi_cahier s on s.cours_id = p_cours and s.eleve_id = el.id), '[]'::jsonb);
end $$;

-- ---------- 3) Fichiers joints aux fiches ----------
create table public.fiches_fichiers (
  id uuid primary key default gen_random_uuid(),
  fiche_id uuid not null references public.fiches(id) on delete cascade,
  nom text not null check (length(btrim(nom)) between 1 and 200 and nom !~ '[/\\<>"]'),
  type_mime text not null check (type_mime in ('application/pdf', 'image/png', 'image/jpeg', 'text/plain',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'application/vnd.oasis.opendocument.text',
    'application/vnd.oasis.opendocument.spreadsheet', 'application/vnd.oasis.opendocument.presentation')),
  taille integer not null check (taille between 1 and 1500000),
  contenu text not null check (length(contenu) <= 2100000 and contenu ~ '^[A-Za-z0-9+/]+=*$'),   -- fichier en base 64
  pour_eleves boolean not null default false,   -- visible par les élèves si la fiche est reliée au cahier de textes
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index fiches_fichiers_fiche on public.fiches_fichiers (fiche_id);
create function public.fichier_fiche_regles() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' and (select count(*) from fiches_fichiers where fiche_id = new.fiche_id) >= 5 then
    raise exception 'Cinq fichiers au plus par fiche.';
  end if;
  return new;
end $$;
create trigger regles_fiches_fichiers before insert on public.fiches_fichiers for each row execute function public.fichier_fiche_regles();
alter table public.fiches_fichiers enable row level security;
revoke all on public.fiches_fichiers from anon;
grant select, insert, update, delete on public.fiches_fichiers to authenticated;
-- Lecture : qui voit la fiche (auteur, direction, collègues si partagée) ; un élève voit les fichiers « pour les élèves » d'une fiche reliée à un cahier visible.
create policy fichiers_lecture on public.fiches_fichiers for select using (
  exists (select 1 from fiches f where f.id = fiche_id)
  or (pour_eleves and exists (select 1 from cahier_textes ct where ct.fiche_id = fiches_fichiers.fiche_id)));
create policy fichiers_ecriture on public.fiches_fichiers for all
  using (exists (select 1 from fiches f where f.id = fiche_id and ((f.auteur = auth.uid() and public.est_personnel()) or public.est_admin())))
  with check (exists (select 1 from fiches f where f.id = fiche_id and ((f.auteur = auth.uid() and public.est_personnel()) or public.est_admin())));

-- Copier une fiche : les fichiers suivent (non visibles par les élèves tant que le nouveau propriétaire ne le décide pas).
create or replace function public.copier_fiche(p_fiche uuid, p_enseignement uuid default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare f public.fiches; nid uuid;
begin
  select * into f from fiches where id = p_fiche;
  if f.id is null or not (f.partagee or f.auteur = auth.uid() or public.est_admin()) then raise exception 'Fiche introuvable'; end if;
  if p_enseignement is not null and not public.peut_editer_enseignement(p_enseignement) then raise exception 'Ce n''est pas votre classe.'; end if;
  insert into fiches(enseignement_id, titre, objectifs, deroule, materiel, duree_min, documents, matiere_id, niveau, partagee)
  values (p_enseignement, f.titre, f.objectifs, f.deroule, f.materiel, f.duree_min, f.documents, f.matiere_id, f.niveau, false) returning id into nid;
  insert into fiches_fichiers(fiche_id, nom, type_mime, taille, contenu, pour_eleves)
  select nid, nom, type_mime, taille, contenu, false from fiches_fichiers where fiche_id = p_fiche;
  return nid;
end $$;

-- ---------- Données d'un enseignement : + évaluations, fichiers des fiches, suivi vu / fait ----------
create or replace function public.donnees_pedagogie(p_ens uuid) returns jsonb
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

-- Ce que voit l'élève : + ce qu'il a marqué (vu / fait) et les fichiers que le professeur lui destine.
create or replace function public.cahier_eleve(p_eleve uuid, p_du date, p_au date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not (public.est_personnel() or exists (select 1 from eleves where id = p_eleve and profil_id = auth.uid())) then raise exception 'Accès refusé'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('cours_id', c.id, 'debut', c.debut, 'matiere', m.nom,
      'professeur', (select p.prenom || ' ' || p.nom from profils p where p.id = coalesce(c.remplacant_id, en.professeur_id)),
      'contenu', ct.contenu, 'devoirs', ct.devoirs, 'devoirs_pour', ct.devoirs_pour, 'documents', ct.documents,
      'fichiers', coalesce((select jsonb_agg(jsonb_build_object('id', ff.id, 'nom', ff.nom, 'type_mime', ff.type_mime, 'taille', ff.taille) order by ff.created_at)
         from fiches_fichiers ff where ff.fiche_id = ct.fiche_id and ff.pour_eleves), '[]'::jsonb),
      'vu_le', (select s.vu_le from suivi_cahier s where s.cours_id = c.id and s.eleve_id = p_eleve),
      'fait_le', (select s.fait_le from suivi_cahier s where s.cours_id = c.id and s.eleve_id = p_eleve)) order by c.debut)
    from cahier_textes ct join cours c on c.id = ct.cours_id join enseignements en on en.id = c.enseignement_id join matieres m on m.id = en.matiere_id
    where ct.visible_a <= now() and not c.annule and (c.debut at time zone 'Europe/Paris')::date between p_du and p_au
      and p_eleve in (select public.eleves_du_cours(c.id))), '[]'::jsonb);
end $$;

-- ---------- 4) Devoirs et évaluations de la semaine ----------
create function public.devoirs_semaine(p_du date, p_au date, p_classe uuid default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.est_personnel() then raise exception 'Réservé au personnel de l''établissement.'; end if;
  if p_au < p_du or p_au - p_du > 35 then raise exception 'Période invalide (35 jours au plus).'; end if;
  return jsonb_build_object(
    'devoirs', coalesce((select jsonb_agg(x order by x->>'pour', x->>'classe', x->>'matiere') from (
      select jsonb_build_object('cours_id', c.id, 'classe_id', cl.id, 'classe', cl.nom, 'matiere', m.nom, 'enseignement_id', en.id, 'professeur_id', coalesce(c.remplacant_id, en.professeur_id),
         'professeur', (select p.prenom || ' ' || p.nom from profils p where p.id = coalesce(c.remplacant_id, en.professeur_id)),
         'debut', c.debut, 'devoirs', ct.devoirs, 'pour', coalesce(ct.devoirs_pour, (c.debut at time zone 'Europe/Paris')::date), 'date_precisee', ct.devoirs_pour is not null,
         'total', (select count(*) from public.eleves_du_cours(c.id)),
         'vus', (select count(*) from suivi_cahier s where s.cours_id = c.id and s.vu_le is not null),
         'faits', (select count(*) from suivi_cahier s where s.cours_id = c.id and s.fait_le is not null)) x
      from cahier_textes ct join cours c on c.id = ct.cours_id join enseignements en on en.id = c.enseignement_id join classes cl on cl.id = en.classe_id join matieres m on m.id = en.matiere_id
      where ct.devoirs is not null and not c.annule and coalesce(ct.devoirs_pour, (c.debut at time zone 'Europe/Paris')::date) between p_du and p_au
        and (p_classe is null or cl.id = p_classe)) q), '[]'::jsonb),
    'evaluations', coalesce((select jsonb_agg(jsonb_build_object('id', ev.id, 'classe_id', cl.id, 'classe', cl.nom, 'matiere', m.nom, 'enseignement_id', en.id, 'titre', ev.titre, 'date_eval', ev.date_eval, 'type', ev.type,
         'sequence', (select s.titre from sequences s where s.id = ev.sequence_id)) order by ev.date_eval, cl.nom)
      from evaluations ev join enseignements en on en.id = ev.enseignement_id join classes cl on cl.id = en.classe_id join matieres m on m.id = en.matiere_id
      where ev.date_eval between p_du and p_au and (p_classe is null or cl.id = p_classe)), '[]'::jsonb));
end $$;

-- ---------- 5) Contrôle annuel des programmes officiels ----------
create table public.verifications_programmes (
  id uuid primary key default gen_random_uuid(),
  fait_le date not null default current_date,
  par uuid default auth.uid(),
  remarque text check (remarque is null or length(remarque) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger horodater_verifications_programmes before insert or update on public.verifications_programmes for each row execute function public.horodater();
create trigger auditer_verifications_programmes after insert or update or delete on public.verifications_programmes for each row execute function public.auditer();
alter table public.verifications_programmes enable row level security;
revoke all on public.verifications_programmes from anon;
grant select, insert, update, delete on public.verifications_programmes to authenticated;
create policy verifications_lecture on public.verifications_programmes for select using (public.est_personnel());
create policy verifications_ecriture on public.verifications_programmes for all using (public.est_admin()) with check (public.est_admin());

-- À faire une fois par an, avant la rentrée : la dernière vérification doit être postérieure au 1er juin le plus récent.
create function public.veille_programmes() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare der date; ref date; faire boolean;
begin
  if not public.est_personnel() then raise exception 'Réservé au personnel de l''établissement.'; end if;
  der := greatest((select max(fait_le) from verifications_programmes), (select max(verifie_le) from programmes_officiels where officiel and actif));
  ref := make_date(extract(year from current_date)::int, 6, 1);
  if ref > current_date then ref := (ref - interval '1 year')::date; end if;
  faire := der is null or der < ref;
  return jsonb_build_object('derniere', der, 'a_faire', faire, 'echeance', case when faire then ref else (ref + interval '1 year')::date end,
    'historique', coalesce((select jsonb_agg(jsonb_build_object('fait_le', v.fait_le, 'par', (select p.prenom || ' ' || p.nom from profils p where p.id = v.par), 'remarque', v.remarque) order by v.fait_le desc, v.created_at desc)
      from (select * from verifications_programmes order by fait_le desc, created_at desc limit 5) v), '[]'::jsonb));
end $$;
create function public.enregistrer_verification_programmes(p_remarque text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not public.est_admin() then raise exception 'Le contrôle des programmes est enregistré par la direction.'; end if;
  insert into verifications_programmes(remarque) values (nullif(btrim(coalesce(p_remarque, '')), ''));
  return public.veille_programmes();
end $$;

-- ---------- Droits d'exécution ----------
revoke all on function public.evaluation_sequence_ok(), public.fichier_fiche_regles(), public.marquer_cahier(uuid, uuid, boolean, boolean), public.suivi_cahier_cours(uuid),
  public.devoirs_semaine(date, date, uuid), public.veille_programmes(), public.enregistrer_verification_programmes(text) from public, anon;
grant execute on function public.marquer_cahier(uuid, uuid, boolean, boolean), public.suivi_cahier_cours(uuid), public.devoirs_semaine(date, date, uuid),
  public.veille_programmes(), public.enregistrer_verification_programmes(text) to authenticated;
