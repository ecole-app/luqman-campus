-- Luqmân Campus — étape 14 : annuaire de l'équipe, responsables légaux, notifications (droit à la déconnexion), accessibilité et langue.
-- Responsables légaux : données personnelles des familles. Écriture par la vie scolaire (AE, CPE, direction) ; lecture par la vie scolaire et par le
-- professeur principal pour les élèves de sa classe. Pas de copie des coordonnées dans le journal d'audit (seuls les liens élève ↔ responsable y figurent).
-- À ne pas utiliser avec de vraies familles avant l'information des familles et l'étape 0b.
-- Notifications : l'appli n'en envoie pas encore ; les réglages sont enregistrés pour que l'envoi les respecte dès qu'il existera.

-- ---------- 1) Responsables légaux ----------
create table public.responsables_legaux (
  id uuid primary key default gen_random_uuid(),
  nom text not null check (length(btrim(nom)) between 1 and 80),
  prenom text not null check (length(btrim(prenom)) between 1 and 80),
  telephone text check (telephone is null or telephone ~ '^[0-9 +().-]{6,30}$'),
  telephone2 text check (telephone2 is null or telephone2 ~ '^[0-9 +().-]{6,30}$'),
  email text check (email is null or (length(email) <= 120 and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')),
  adresse text check (adresse is null or length(adresse) <= 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.eleve_responsables (
  id uuid primary key default gen_random_uuid(),
  eleve_id uuid not null references public.eleves(id) on delete cascade,
  responsable_id uuid not null references public.responsables_legaux(id) on delete cascade,
  lien text not null check (lien in ('pere', 'mere', 'tuteur', 'tutrice', 'grand_parent', 'autre')),
  principal boolean not null default false,
  autorite_parentale boolean not null default true,
  contact_urgence boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (eleve_id, responsable_id)
);
create unique index eleve_responsable_principal on public.eleve_responsables (eleve_id) where principal;

-- Un responsable est visible du professeur principal s'il est lié à un élève de sa classe (aide à contourner la RLS des sous-requêtes).
create function public.responsable_visible(p_resp uuid) returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  return public.est_vie_scolaire()
      or exists (select 1 from eleve_responsables l where l.responsable_id = p_resp and public.peut_engagement(l.eleve_id));
end $$;

-- Lier (ou relier) un responsable à un élève ; un seul responsable principal par élève (le précédent est remplacé).
create function public.lier_responsable(p_eleve uuid, p_resp uuid, p_lien text, p_principal boolean default false, p_autorite boolean default true, p_urgence boolean default false) returns uuid
language plpgsql security definer set search_path = public as $$
declare r uuid;
begin
  if not public.est_vie_scolaire() then raise exception 'Réservé à la vie scolaire (assistants d''éducation, CPE, direction).'; end if;
  if not exists (select 1 from eleves where id = p_eleve) then raise exception 'Élève introuvable.'; end if;
  if not exists (select 1 from responsables_legaux where id = p_resp) then raise exception 'Responsable introuvable.'; end if;
  if p_lien is null or p_lien not in ('pere', 'mere', 'tuteur', 'tutrice', 'grand_parent', 'autre') then raise exception 'Lien inconnu.'; end if;
  if coalesce(p_principal, false) then update eleve_responsables set principal = false where eleve_id = p_eleve and responsable_id <> p_resp and principal; end if;
  insert into eleve_responsables(eleve_id, responsable_id, lien, principal, autorite_parentale, contact_urgence)
  values (p_eleve, p_resp, p_lien, coalesce(p_principal, false), coalesce(p_autorite, true), coalesce(p_urgence, false))
  on conflict (eleve_id, responsable_id) do update set lien = excluded.lien, principal = excluded.principal, autorite_parentale = excluded.autorite_parentale, contact_urgence = excluded.contact_urgence
  returning id into r;
  return r;
end $$;

-- Fiche des responsables d'un élève (vie scolaire, professeur principal).
create function public.responsables_eleve(p_eleve uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.peut_engagement(p_eleve) then raise exception 'Réservé à la vie scolaire et au professeur principal de l''élève.'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('lien_id', l.id, 'responsable_id', r.id, 'nom', r.nom, 'prenom', r.prenom, 'lien', l.lien, 'principal', l.principal,
      'autorite_parentale', l.autorite_parentale, 'contact_urgence', l.contact_urgence, 'telephone', r.telephone, 'telephone2', r.telephone2, 'email', r.email, 'adresse', r.adresse)
      order by l.principal desc, r.nom, r.prenom)
    from eleve_responsables l join responsables_legaux r on r.id = l.responsable_id where l.eleve_id = p_eleve), '[]'::jsonb);
end $$;

-- ---------- 2) Notifications : droit à la déconnexion ----------
create table public.reglages_notifications (
  user_id uuid primary key default auth.uid() references public.profils(id) on delete cascade,
  actives boolean not null default true,
  plage_debut time not null default '19:00',
  plage_fin time not null default '07:00',
  jours_repos int[] not null default '{6,7}' check (cardinality(jours_repos) <= 7 and jours_repos <@ array[1, 2, 3, 4, 5, 6, 7]),   -- 1 lundi … 7 dimanche
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- Vrai si une notification peut être envoyée à cette personne à cet instant (heure de Paris). Chacun ne peut interroger que ses propres réglages.
create function public.notifications_autorisees(p_user uuid, p_instant timestamptz default now()) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare s public.reglages_notifications; t time; d int;
begin
  if not coalesce(public.est_moi(p_user), false) then raise exception 'Chacun ne consulte que ses propres réglages de notification.'; end if;
  select * into s from reglages_notifications where user_id = p_user;
  if s.user_id is null then s.actives := true; s.plage_debut := '19:00'; s.plage_fin := '07:00'; s.jours_repos := '{6,7}'; end if;
  if not s.actives then return false; end if;
  t := (p_instant at time zone 'Europe/Paris')::time; d := extract(isodow from (p_instant at time zone 'Europe/Paris'))::int;
  if d = any(s.jours_repos) then return false; end if;
  if s.plage_debut > s.plage_fin then return not (t >= s.plage_debut or t < s.plage_fin);
  elsif s.plage_debut < s.plage_fin then return not (t >= s.plage_debut and t < s.plage_fin);
  end if;
  return true;
end $$;

-- ---------- 3) Accessibilité et langue (dans les réglages personnels existants) ----------
alter table public.reglages_utilisateur add column accessibilite jsonb
  check (accessibilite is null or (jsonb_typeof(accessibilite) = 'object' and length(accessibilite::text) <= 300));
create function public.accessibilite_regles() returns trigger
language plpgsql security definer set search_path = public as $$
declare k text; v jsonb;
begin
  if new.accessibilite is null then return new; end if;
  for k, v in select * from jsonb_each(new.accessibilite) loop
    if k = 'taille' then
      if jsonb_typeof(v) <> 'number' or (v #>> '{}') !~ '^[0-9]+$' or (v #>> '{}')::int not between 100 and 160 then raise exception 'Taille du texte : entre 100 et 160 %%.'; end if;
    elsif k in ('contraste', 'police_dys', 'mouvement_reduit') then
      if jsonb_typeof(v) <> 'boolean' then raise exception 'Réglage d''accessibilité « % » : vrai ou faux.', k; end if;
    elsif k = 'langue' then
      if jsonb_typeof(v) <> 'string' or (v #>> '{}') not in ('fr') then raise exception 'Langue indisponible pour le moment.'; end if;
    else
      raise exception 'Réglage d''accessibilité inconnu : %.', k;
    end if;
  end loop;
  return new;
end $$;
create trigger accessibilite_regles before insert or update on public.reglages_utilisateur for each row execute function public.accessibilite_regles();

-- ---------- 4) Annuaire de l'équipe ----------
create function public.annuaire_equipe() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.est_personnel() then raise exception 'Réservé au personnel.'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'nom', p.nom, 'prenom', p.prenom,
      'roles', (select coalesce(jsonb_agg(r.role::text order by r.role::text), '[]'::jsonb) from user_roles r where r.user_id = p.id and r.role::text not in ('eleve', 'parent', 'gestionnaire')),
      'matieres', (select coalesce(jsonb_agg(distinct m.nom), '[]'::jsonb) from enseignements en join matieres m on m.id = en.matiere_id join classes c on c.id = en.classe_id
                   join annees_scolaires a on a.id = c.annee_id and a.active where en.professeur_id = p.id),
      'classes', (select coalesce(jsonb_agg(distinct c.nom), '[]'::jsonb) from enseignements en join classes c on c.id = en.classe_id join annees_scolaires a on a.id = c.annee_id and a.active where en.professeur_id = p.id),
      'pp_classes', (select coalesce(jsonb_agg(c.nom order by c.nom), '[]'::jsonb) from classes c join annees_scolaires a on a.id = c.annee_id and a.active where c.prof_principal_id = p.id))
      order by p.nom, p.prenom)
    from profils p
    where p.actif and exists (select 1 from user_roles r where r.user_id = p.id and r.role::text not in ('eleve', 'parent', 'gestionnaire'))), '[]'::jsonb);
end $$;

-- ---------- Déclencheurs, RLS, politiques ----------
create trigger horodater_responsables_legaux before insert or update on public.responsables_legaux for each row execute function public.horodater();
create trigger horodater_eleve_responsables before insert or update on public.eleve_responsables for each row execute function public.horodater();
create trigger horodater_reglages_notifications before insert or update on public.reglages_notifications for each row execute function public.horodater();
create trigger auditer_eleve_responsables after insert or update or delete on public.eleve_responsables for each row execute function public.auditer();
alter table public.responsables_legaux enable row level security;
alter table public.eleve_responsables enable row level security;
alter table public.reglages_notifications enable row level security;
create policy responsables_lecture on public.responsables_legaux for select using (public.responsable_visible(id));
create policy responsables_ecriture on public.responsables_legaux for all using (public.est_vie_scolaire()) with check (public.est_vie_scolaire());
create policy liens_lecture on public.eleve_responsables for select using (public.peut_engagement(eleve_id));
create policy liens_ecriture on public.eleve_responsables for all using (public.est_vie_scolaire()) with check (public.est_vie_scolaire());
create policy reglages_notifications_perso on public.reglages_notifications for all
  using (public.est_personnel() and user_id = auth.uid()) with check (public.est_personnel() and user_id = auth.uid());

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
   ('eleves_partis', 'eleve_responsables', 't.eleve_id in (select id from eleves where deleted_at < $1)'),
   ('eleves_partis', 'eleves', 't.deleted_at < $1'),
   -- Responsables sans aucun élève encore présent (les liens des élèves partis comptent comme déjà effacés : le bilan à blanc est exact)
   ('eleves_partis', 'responsables_legaux', 't.created_at < $1 and not exists (select 1 from eleve_responsables l where l.responsable_id = t.id and not exists (select 1 from eleves e where e.id = l.eleve_id and e.deleted_at < $1))'),
   ('journal', 'journal_audit', 't.horodatage < $1')
$$;

-- ---------- Droits ----------
revoke all on public.responsables_legaux, public.eleve_responsables, public.reglages_notifications from anon;
grant select, insert, update, delete on public.responsables_legaux, public.eleve_responsables, public.reglages_notifications to authenticated;
revoke all on function public.responsable_visible(uuid), public.lier_responsable(uuid, uuid, text, boolean, boolean, boolean), public.responsables_eleve(uuid),
  public.notifications_autorisees(uuid, timestamptz), public.annuaire_equipe() from public, anon;
grant execute on function public.responsable_visible(uuid), public.lier_responsable(uuid, uuid, text, boolean, boolean, boolean), public.responsables_eleve(uuid),
  public.notifications_autorisees(uuid, timestamptz), public.annuaire_equipe() to authenticated;
revoke all on function public.accessibilite_regles(), public.purge_regles() from public, anon, authenticated;
