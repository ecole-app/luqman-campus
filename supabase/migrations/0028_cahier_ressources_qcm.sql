-- Luqmân Campus — étape 12 : cahier de textes (mode de rendu, suivi des rendus, visas), ressources, banque de QCM.
-- Côté élèves (dépôt de la copie en ligne, passage des QCM, résultats, travaux rendus) : à faire avec l'espace élèves (phase 2).
-- Les droits de lecture des élèves sur les ressources sont déjà posés ; les QCM ne leur sont pas lisibles (les bonnes réponses y sont).
-- Données fictives uniquement tant que l'étape 0b n'est pas faite.

-- ---------- 1) Mode de rendu du travail et suivi des rendus ----------
alter table public.cahier_textes add column rendu_mode text not null default 'aucun' check (rendu_mode in ('aucun', 'papier', 'en_ligne'));

create table public.rendus_devoirs (
  cours_id uuid not null references public.cours(id) on delete cascade,
  eleve_id uuid not null references public.eleves(id) on delete cascade,
  statut text not null check (statut in ('rendu', 'en_retard', 'non_rendu')),
  maj_par uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (cours_id, eleve_id)
);
create index rendus_devoirs_eleve on public.rendus_devoirs (eleve_id);
create function public.rendus_regles() returns trigger language plpgsql set search_path = public as $$
begin new.maj_par := auth.uid(); return new; end $$;
create trigger regles_rendus before insert or update on public.rendus_devoirs for each row execute function public.rendus_regles();

create function public.peut_voir_rendus(p_cours uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.peut_ecrire_cahier(p_cours) or public.est_vie_scolaire()
$$;

-- Le professeur du cours (ou son remplaçant, ou la direction) choisit : pas de rendu, copie papier ou copie en ligne.
create function public.definir_rendu(p_cours uuid, p_mode text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.peut_ecrire_cahier(p_cours) then raise exception 'Seuls le professeur du cours (ou son remplaçant) et la direction règlent le rendu du travail.'; end if;
  if p_mode is null or p_mode not in ('aucun', 'papier', 'en_ligne') then raise exception 'Mode de rendu inconnu.'; end if;
  if not exists (select 1 from cahier_textes where cours_id = p_cours) then raise exception 'Écris d''abord le cahier de textes de ce cours.'; end if;
  update cahier_textes set rendu_mode = p_mode where cours_id = p_cours;
  if p_mode = 'aucun' then delete from rendus_devoirs where cours_id = p_cours; end if;
end $$;

-- p_statut vide = on efface la marque. Un seul professeur (ou la direction) marque, pour un élève du cours.
create function public.marquer_rendu(p_cours uuid, p_eleve uuid, p_statut text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.peut_ecrire_cahier(p_cours) then raise exception 'Seuls le professeur du cours (ou son remplaçant) et la direction marquent les rendus.'; end if;
  if not exists (select 1 from cahier_textes where cours_id = p_cours and rendu_mode <> 'aucun') then raise exception 'Le travail de ce cours n''est pas à rendre.'; end if;
  if not exists (select 1 from public.eleves_du_cours(p_cours) x where x.eleve_id = p_eleve) then raise exception 'Cet élève n''est pas dans ce cours.'; end if;
  if p_statut is null or p_statut = '' then delete from rendus_devoirs where cours_id = p_cours and eleve_id = p_eleve; return; end if;
  if p_statut not in ('rendu', 'en_retard', 'non_rendu') then raise exception 'Statut inconnu.'; end if;
  insert into rendus_devoirs(cours_id, eleve_id, statut) values (p_cours, p_eleve, p_statut)
  on conflict (cours_id, eleve_id) do update set statut = excluded.statut;
end $$;

-- Un cours : le travail, et chaque élève avec sa marque.
create function public.rendus_cours(p_cours uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare ct public.cahier_textes;
begin
  if not public.peut_voir_rendus(p_cours) then raise exception 'Réservé au professeur du cours, à la vie scolaire et à la direction.'; end if;
  select * into ct from cahier_textes where cours_id = p_cours;
  if ct.id is null then raise exception 'Rien n''est saisi dans le cahier de textes pour ce cours.'; end if;
  return jsonb_build_object('mode', ct.rendu_mode, 'devoirs', ct.devoirs, 'pour', ct.devoirs_pour,
    'eleves', coalesce((select jsonb_agg(jsonb_build_object('id', el.id, 'nom', el.nom, 'prenom', el.prenom, 'statut', r.statut) order by el.nom, el.prenom)
      from public.eleves_du_cours(p_cours) x join eleves el on el.id = x.eleve_id left join rendus_devoirs r on r.cours_id = p_cours and r.eleve_id = el.id), '[]'::jsonb));
end $$;

-- Les travaux à rendre de mes classes (toutes pour la direction), du plus récent au plus ancien.
create function public.travaux_a_rendre(p_du date default null, p_au date default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare du date := coalesce(p_du, (now() at time zone 'Europe/Paris')::date - 45); au date := coalesce(p_au, (now() at time zone 'Europe/Paris')::date + 30);
begin
  if not public.est_personnel() then raise exception 'Réservé au personnel de l''établissement.'; end if;
  if au - du > 400 then raise exception 'Période trop longue : 400 jours au plus.'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('cours_id', c.id, 'debut', c.debut, 'classe', cl.nom, 'matiere', m.nom, 'groupe', g.nom,
      'devoirs', ct.devoirs, 'pour', ct.devoirs_pour, 'mode', ct.rendu_mode,
      'eleves', (select count(*) from public.eleves_du_cours(c.id)),
      'rendus', (select count(*) from rendus_devoirs r where r.cours_id = c.id and r.statut in ('rendu', 'en_retard')),
      'en_retard', (select count(*) from rendus_devoirs r where r.cours_id = c.id and r.statut = 'en_retard'),
      'non_rendus', (select count(*) from rendus_devoirs r where r.cours_id = c.id and r.statut = 'non_rendu')) order by c.debut desc)
    from cahier_textes ct join cours c on c.id = ct.cours_id join enseignements e on e.id = c.enseignement_id
      join classes cl on cl.id = e.classe_id join matieres m on m.id = e.matiere_id left join groupes g on g.id = e.groupe_id
    where ct.rendu_mode <> 'aucun' and not c.annule and (c.debut at time zone 'Europe/Paris')::date between du and au and public.peut_ecrire_cahier(c.id)), '[]'::jsonb);
end $$;

alter table public.rendus_devoirs enable row level security;
create policy rendus_lecture on public.rendus_devoirs for select using (public.peut_voir_rendus(cours_id));
create trigger horodater_rendus_devoirs before insert or update on public.rendus_devoirs for each row execute function public.horodater();
create trigger auditer_rendus_devoirs after insert or update or delete on public.rendus_devoirs for each row execute function public.auditer();

-- ---------- 2) Visas du cahier de textes (direction, inspecteur) ----------
-- L'inspecteur n'a pas de compte : la direction note son nom et la date de son visa.
create table public.visas_cahier (
  id uuid primary key default gen_random_uuid(),
  enseignement_id uuid not null references public.enseignements(id) on delete cascade,
  type text not null check (type in ('direction', 'inspecteur')),
  nom_visa text not null check (length(btrim(nom_visa)) between 1 and 120),
  date_visa date not null,
  remarque text check (remarque is null or length(remarque) <= 500),
  saisi_par uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index visas_cahier_ens on public.visas_cahier (enseignement_id, date_visa desc);
alter table public.visas_cahier enable row level security;
create policy visas_lecture on public.visas_cahier for select using (
  public.est_admin() or exists (select 1 from enseignements e where e.id = enseignement_id and e.professeur_id = auth.uid() and public.est_personnel()));
create trigger horodater_visas_cahier before insert or update on public.visas_cahier for each row execute function public.horodater();
create trigger auditer_visas_cahier after insert or update or delete on public.visas_cahier for each row execute function public.auditer();

create function public.viser_cahier(p_ens uuid, p_type text, p_nom text default null, p_date date default null, p_remarque text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare nom text; d date := coalesce(p_date, (now() at time zone 'Europe/Paris')::date); r uuid;
begin
  if not public.est_admin() then raise exception 'Seule la direction appose un visa.'; end if;
  if p_type is null or p_type not in ('direction', 'inspecteur') then raise exception 'Type de visa inconnu.'; end if;
  if not exists (select 1 from enseignements where id = p_ens) then raise exception 'Enseignement introuvable.'; end if;
  if d > (now() at time zone 'Europe/Paris')::date then raise exception 'La date du visa ne peut pas être dans le futur.'; end if;
  if p_type = 'direction' then nom := coalesce((select pr.prenom || ' ' || pr.nom from profils pr where pr.id = auth.uid()), 'Direction');
  else nom := nullif(btrim(coalesce(p_nom, '')), ''); end if;
  if nom is null then raise exception 'Indique le nom de l''inspecteur.'; end if;
  select v.id into r from visas_cahier v where v.enseignement_id = p_ens and v.type = p_type and v.date_visa = d and v.nom_visa = left(nom, 120) and v.remarque is not distinct from nullif(btrim(coalesce(p_remarque, '')), '');
  if r is not null then return r; end if;
  insert into visas_cahier(enseignement_id, type, nom_visa, date_visa, remarque) values (p_ens, p_type, left(nom, 120), d, nullif(btrim(coalesce(p_remarque, '')), '')) returning id into r;
  return r;
end $$;
create function public.retirer_visa(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.est_admin() then raise exception 'Seule la direction retire un visa.'; end if;
  delete from visas_cahier where id = p_id;
end $$;

-- Pour chaque enseignement de l'année : cahiers saisis, dernier cahier, dernier visa de la direction et de l'inspecteur. Le professeur ne voit que les siens.
create function public.etat_visas() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.est_personnel() then raise exception 'Réservé au personnel de l''établissement.'; end if;
  return coalesce((select jsonb_agg(x order by x->>'classe', x->>'matiere') from (
    select jsonb_build_object('id', e.id, 'classe', cl.nom, 'matiere', m.nom, 'groupe', g.nom, 'professeur', pr.prenom || ' ' || pr.nom, 'professeur_id', e.professeur_id,
      'cahiers', (select count(*) from cahier_textes ct join cours c on c.id = ct.cours_id where c.enseignement_id = e.id),
      'dernier_cahier', (select max(c.debut) from cahier_textes ct join cours c on c.id = ct.cours_id where c.enseignement_id = e.id),
      'direction', (select jsonb_build_object('id', v.id, 'nom', v.nom_visa, 'date', v.date_visa, 'remarque', v.remarque) from visas_cahier v where v.enseignement_id = e.id and v.type = 'direction' order by v.date_visa desc, v.created_at desc limit 1),
      'inspecteur', (select jsonb_build_object('id', v.id, 'nom', v.nom_visa, 'date', v.date_visa, 'remarque', v.remarque) from visas_cahier v where v.enseignement_id = e.id and v.type = 'inspecteur' order by v.date_visa desc, v.created_at desc limit 1)) x
    from enseignements e join classes cl on cl.id = e.classe_id join annees_scolaires an on an.id = cl.annee_id and an.active
      join matieres m on m.id = e.matiere_id left join groupes g on g.id = e.groupe_id left join profils pr on pr.id = e.professeur_id
    where public.est_admin() or e.professeur_id = auth.uid()) t), '[]'::jsonb);
end $$;

-- ---------- 3) Ressources pour les élèves (liens) ----------
-- Que des liens web : pas de fichier stocké ici. Un corrigé garde sa date de publication : il n'est visible des élèves qu'à partir de là.
create table public.ressources_pedagogiques (
  id uuid primary key default gen_random_uuid(),
  enseignement_id uuid not null references public.enseignements(id) on delete cascade,
  titre text not null check (length(btrim(titre)) between 1 and 120),
  type text not null default 'document' check (type in ('document', 'site', 'sujet', 'corrige', 'autre')),
  url text not null check (url ~* '^https?://[^[:space:]]+$' and length(url) <= 2000),
  description text check (description is null or length(description) <= 500),
  pour_eleves boolean not null default false,
  publie_le timestamptz not null default now(),
  auteur uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index ressources_ens on public.ressources_pedagogiques (enseignement_id, created_at desc);
-- L'élève connecté suit cet enseignement (sa classe, et son groupe si l'enseignement en a un). Fonction à part : les règles ne lisent pas les enseignements avec les droits de l'élève.
create function public.eleve_a_enseignement(p_ens uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from enseignements en join eleves el on el.classe_id = en.classe_id and el.deleted_at is null
    where en.id = p_ens and el.profil_id = auth.uid()
      and (en.groupe_id is null or exists (select 1 from groupe_eleves ge where ge.groupe_id = en.groupe_id and ge.eleve_id = el.id)))
$$;
create function public.ressource_regles() returns trigger language plpgsql set search_path = public as $$
begin
  if tg_op = 'INSERT' then new.auteur := auth.uid(); else new.auteur := old.auteur; new.enseignement_id := old.enseignement_id; end if;
  return new;
end $$;
create trigger regles_ressource before insert or update on public.ressources_pedagogiques for each row execute function public.ressource_regles();
alter table public.ressources_pedagogiques enable row level security;
create policy ressources_lecture_personnel on public.ressources_pedagogiques for select using (public.peut_editer_enseignement(enseignement_id) or public.est_vie_scolaire());
create policy ressources_lecture_eleve on public.ressources_pedagogiques for select using (pour_eleves and publie_le <= now() and public.eleve_a_enseignement(enseignement_id));
create policy ressources_insertion on public.ressources_pedagogiques for insert with check (public.peut_editer_enseignement(enseignement_id));
create policy ressources_modification on public.ressources_pedagogiques for update using (public.peut_editer_enseignement(enseignement_id)) with check (public.peut_editer_enseignement(enseignement_id));
create policy ressources_suppression on public.ressources_pedagogiques for delete using (public.peut_editer_enseignement(enseignement_id));
create trigger horodater_ressources before insert or update on public.ressources_pedagogiques for each row execute function public.horodater();
create trigger auditer_ressources after insert or update or delete on public.ressources_pedagogiques for each row execute function public.auditer();

-- ---------- 4) Banque de QCM (création et partage entre professeurs) ----------
create table public.qcm_banque (
  id uuid primary key default gen_random_uuid(),
  titre text not null check (length(btrim(titre)) between 1 and 120),
  matiere_id uuid references public.matieres(id),
  niveau text check (niveau is null or niveau in ('6e', '5e', '4e', '3e')),
  description text check (description is null or length(description) <= 500),
  partage boolean not null default false,
  copie_de uuid references public.qcm_banque(id) on delete set null,
  auteur uuid default auth.uid(),
  auteur_nom text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.qcm_questions (
  id uuid primary key default gen_random_uuid(),
  qcm_id uuid not null references public.qcm_banque(id) on delete cascade,
  ordre int not null default 0,
  enonce text not null check (length(btrim(enonce)) between 1 and 500),
  choix jsonb not null,   -- [{"texte":"…","correct":true|false}], de 2 à 6 choix dont au moins un correct
  explication text check (explication is null or length(explication) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index qcm_questions_qcm on public.qcm_questions (qcm_id, ordre);
create function public.qcm_lisible(p_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.est_personnel() and (public.est_admin() or exists (select 1 from qcm_banque q where q.id = p_id and (q.auteur = auth.uid() or q.partage)))
$$;
create function public.qcm_modifiable(p_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.est_personnel() and (public.est_admin() or exists (select 1 from qcm_banque q where q.id = p_id and q.auteur = auth.uid()))
$$;
create function public.qcm_regles() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then new.auteur := auth.uid(); new.auteur_nom := (select p.prenom || ' ' || p.nom from profils p where p.id = auth.uid());
  else new.auteur := old.auteur; new.auteur_nom := old.auteur_nom; new.copie_de := old.copie_de; end if;
  return new;
end $$;
create trigger regles_qcm before insert or update on public.qcm_banque for each row execute function public.qcm_regles();
create function public.qcm_question_regles() returns trigger language plpgsql set search_path = public as $$
declare n int; bonnes int := 0; c jsonb;
begin
  if jsonb_typeof(new.choix) <> 'array' then raise exception 'Les choix doivent former une liste.'; end if;
  n := jsonb_array_length(new.choix);
  if n < 2 or n > 6 then raise exception 'Une question a de 2 à 6 choix.'; end if;
  for c in select * from jsonb_array_elements(new.choix) loop
    if jsonb_typeof(c) <> 'object' or length(btrim(coalesce(c->>'texte', ''))) not between 1 and 200 or jsonb_typeof(c->'correct') is distinct from 'boolean' then
      raise exception 'Chaque choix a un texte (200 caractères au plus) et « correct » vrai ou faux.';
    end if;
    if c->>'correct' = 'true' then bonnes := bonnes + 1; end if;
  end loop;
  if bonnes < 1 then raise exception 'Au moins un choix doit être correct.'; end if;
  if tg_op = 'INSERT' and (select count(*) from qcm_questions where qcm_id = new.qcm_id) >= 60 then raise exception '60 questions au plus par QCM.'; end if;
  if tg_op = 'UPDATE' then new.qcm_id := old.qcm_id; end if;
  return new;
end $$;
create trigger regles_qcm_question before insert or update on public.qcm_questions for each row execute function public.qcm_question_regles();
alter table public.qcm_banque enable row level security;
alter table public.qcm_questions enable row level security;
-- Les règles de la table lisent la ligne elle-même (une fonction ne verrait pas la ligne qu'on vient d'ajouter).
create policy qcm_lecture on public.qcm_banque for select using (public.est_personnel() and (public.est_admin() or auteur = auth.uid() or partage));
create policy qcm_insertion on public.qcm_banque for insert with check (public.est_personnel());
create policy qcm_modification on public.qcm_banque for update using (public.est_personnel() and (public.est_admin() or auteur = auth.uid())) with check (public.est_personnel() and (public.est_admin() or auteur = auth.uid()));
create policy qcm_suppression on public.qcm_banque for delete using (public.est_personnel() and (public.est_admin() or auteur = auth.uid()));
create policy qcm_questions_lecture on public.qcm_questions for select using (public.qcm_lisible(qcm_id));
create policy qcm_questions_insertion on public.qcm_questions for insert with check (public.qcm_modifiable(qcm_id));
create policy qcm_questions_modification on public.qcm_questions for update using (public.qcm_modifiable(qcm_id)) with check (public.qcm_modifiable(qcm_id));
create policy qcm_questions_suppression on public.qcm_questions for delete using (public.qcm_modifiable(qcm_id));
create trigger horodater_qcm_banque before insert or update on public.qcm_banque for each row execute function public.horodater();
create trigger horodater_qcm_questions before insert or update on public.qcm_questions for each row execute function public.horodater();
create trigger auditer_qcm_banque after insert or update or delete on public.qcm_banque for each row execute function public.auditer();
create trigger auditer_qcm_questions after insert or update or delete on public.qcm_questions for each row execute function public.auditer();

-- Copier un QCM partagé (ou le sien) dans sa propre banque : la copie n'est pas partagée.
create function public.copier_qcm(p_id uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare q public.qcm_banque; r uuid;
begin
  if not public.qcm_lisible(p_id) then raise exception 'Ce QCM n''est pas disponible.'; end if;
  select * into q from qcm_banque where id = p_id;
  insert into qcm_banque(titre, matiere_id, niveau, description, partage, copie_de) values (left(q.titre, 108) || ' (copie)', q.matiere_id, q.niveau, q.description, false, q.id) returning id into r;
  insert into qcm_questions(qcm_id, ordre, enonce, choix, explication) select r, k.ordre, k.enonce, k.choix, k.explication from qcm_questions k where k.qcm_id = p_id order by k.ordre, k.created_at;
  return r;
end $$;

-- ---------- Purge : les rendus partent avec la vie scolaire (voir docs/RGPD/durees-de-conservation.md) ----------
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
   ('eleves_partis', 'rendus_devoirs', 't.eleve_id in (select id from eleves where deleted_at < $1)'),
   ('eleves_partis', 'eleves', 't.deleted_at < $1'),
   ('journal', 'journal_audit', 't.horodatage < $1')
$$;

-- ---------- Droits ----------
revoke all on public.rendus_devoirs, public.visas_cahier, public.ressources_pedagogiques, public.qcm_banque, public.qcm_questions from anon;
grant select on public.rendus_devoirs, public.visas_cahier to authenticated;   -- l'écriture passe par les fonctions
grant select, insert, update, delete on public.ressources_pedagogiques, public.qcm_banque, public.qcm_questions to authenticated;
revoke all on function public.peut_voir_rendus(uuid), public.definir_rendu(uuid, text), public.marquer_rendu(uuid, uuid, text), public.rendus_cours(uuid),
  public.travaux_a_rendre(date, date), public.viser_cahier(uuid, text, text, date, text), public.retirer_visa(uuid), public.etat_visas(),
  public.qcm_lisible(uuid), public.qcm_modifiable(uuid), public.copier_qcm(uuid), public.eleve_a_enseignement(uuid) from public, anon;
grant execute on function public.peut_voir_rendus(uuid), public.definir_rendu(uuid, text), public.marquer_rendu(uuid, uuid, text), public.rendus_cours(uuid),
  public.travaux_a_rendre(date, date), public.viser_cahier(uuid, text, text, date, text), public.retirer_visa(uuid), public.etat_visas(),
  public.qcm_lisible(uuid), public.qcm_modifiable(uuid), public.copier_qcm(uuid), public.eleve_a_enseignement(uuid) to authenticated;
revoke all on function public.rendus_regles(), public.ressource_regles(), public.qcm_regles(), public.qcm_question_regles(), public.purge_regles() from public, anon, authenticated;
