-- Luqmân Campus — phase 2, étape 15 : espace familles (parents).
-- 1) Compte parent : il est lié à la fiche d'un responsable légal (onglet Responsables). Seul un responsable qui a
--    l'autorité parentale sur l'élève voit les informations de cet élève. La vie scolaire crée l'accès (lien à transmettre).
-- 2) Réglages de l'espace familles (direction) : ouverture, justification en ligne, moyenne de la classe, punitions.
--    Par défaut tout est fermé ou réservé : rien n'est visible des parents tant que la direction n'a pas ouvert l'espace.
-- 3) Lecture par les parents, uniquement par des fonctions qui vérifient le lien avec l'enfant : emploi du temps, cahier
--    de textes, notes publiées (case « visible des familles »), absences et retards, carnet (messages « pour la famille »),
--    bulletins publiés. Les parents n'ont aucun accès direct aux tables. La direction peut voir un aperçu de ce que voit
--    une famille (seulement ce qui est publié).
-- 4) Justification en ligne d'une absence ou d'un retard : le parent choisit un motif, la vie scolaire accepte ou refuse.
-- 5) « Vu » par la famille sur les messages du carnet de correspondance (qui et quand) ; un message vu ne se modifie plus.
-- 6) Comptes parents : la vie scolaire (assistants d'éducation) peut couper un accès ; créer un accès, donner un lien de
--    connexion, réactiver ou réinitialiser la double authentification : CPE et direction (le lien permet d'ouvrir la session).
-- Points à valider avec le directeur : 93 à 98 (docs/A-VALIDER-AVEC-LE-DIRECTEUR.md).
-- Après installation sur le projet de test : relancer supabase/dev_only/acces_libre.sql en entier, puis redéployer gerer-comptes.

-- ---------- 1) Compte parent ----------
alter table public.responsables_legaux add column profil_id uuid unique references public.profils(id) on delete set null;

-- La vie scolaire modifie les coordonnées d'un responsable, jamais le compte qui lui est lié (seules les fonctions ci-dessous).
revoke insert, update on public.responsables_legaux from authenticated;
grant insert (nom, prenom, telephone, telephone2, email, adresse) on public.responsables_legaux to authenticated;
grant update (nom, prenom, telephone, telephone2, email, adresse) on public.responsables_legaux to authenticated;

-- ---------- 2) Réglages ----------
insert into public.parametres(cle, valeur, description) values
 ('familles_ouvert', 'false', 'Espace familles ouvert : les parents qui ont un compte voient les informations de leurs enfants'),
 ('familles_justification_en_ligne', 'true', 'Les parents peuvent justifier en ligne une absence ou un retard (la vie scolaire accepte ou refuse)'),
 ('familles_moyenne_classe', 'false', 'Notes : les familles voient la moyenne de la classe à chaque évaluation (seulement à partir de 5 notes)'),
 ('familles_voir_punitions', 'false', 'Les familles voient les punitions et sanctions de leur enfant')
on conflict (cle) do nothing;

create function public.param_bool(p_cle text, p_defaut boolean) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select case when jsonb_typeof(valeur) = 'boolean' then (valeur #>> '{}')::boolean
                               when valeur #>> '{}' in ('true', 'false') then (valeur #>> '{}')::boolean end
                   from parametres where cle = p_cle), p_defaut)
$$;

-- Motifs proposés aux familles : motifs légitimes de l'art. L. 131-8 (réglage de l'établissement), plus « Autre motif ».
create function public.motifs_familles() returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce((select array_agg(x) from parametres p, jsonb_array_elements_text(p.valeur) x
                   where p.cle = 'motifs_absence_legitimes' and jsonb_typeof(p.valeur) = 'array'),
                  array['Maladie de l''élève', 'Maladie transmissible ou contagieuse d''un membre de la famille', 'Réunion solennelle de famille',
                        'Empêchement dû à une difficulté accidentelle des communications', 'Absence temporaire des responsables que l''élève accompagne'])
         || array['Autre motif']
$$;

-- ---------- 3) Droits ----------
-- Parent de l'élève : compte actif, rôle parent, lié à une fiche de responsable qui a l'autorité parentale sur cet élève.
create function public.est_parent_de(p_eleve uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and exists (
    select 1 from responsables_legaux r
      join eleve_responsables l on l.responsable_id = r.id and l.autorite_parentale
      join eleves e on e.id = l.eleve_id and e.deleted_at is null
      join profils p on p.id = r.profil_id and p.actif
    where r.profil_id = auth.uid() and l.eleve_id = p_eleve
      and exists (select 1 from user_roles ur where ur.user_id = r.profil_id and ur.role = 'parent'))
$$;

-- Lire l'espace famille d'un élève : son parent (espace ouvert), ou la direction (aperçu de ce qui est publié).
create function public.famille_lecture(p_eleve uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from eleves where id = p_eleve and deleted_at is null)
     and ((public.est_parent_de(p_eleve) and public.param_bool('familles_ouvert', false)) or public.est_admin())
$$;

-- Un compte donné est-il toujours parent (autorité parentale) de cet élève inscrit ? Sert à revérifier une demande déjà envoyée.
create function public.parent_autorise(p_profil uuid, p_eleve uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from responsables_legaux r
      join eleve_responsables l on l.responsable_id = r.id and l.autorite_parentale
      join eleves e on e.id = l.eleve_id and e.deleted_at is null
      join profils p on p.id = r.profil_id and p.actif
    where r.profil_id = p_profil and l.eleve_id = p_eleve)
$$;

-- Agir dans l'espace famille (justifier, marquer « vu ») : le parent seulement, espace ouvert. Jamais l'aperçu.
create function public.famille_ecriture(p_eleve uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.est_parent_de(p_eleve) and public.param_bool('familles_ouvert', false)
$$;

-- ---------- 4) Demandes de justification des familles ----------
create table public.justifications_familles (
  id uuid primary key default gen_random_uuid(),
  eleve_id uuid not null references public.eleves(id) on delete cascade,
  presence_id uuid not null references public.presences(id) on delete cascade,
  auteur_id uuid references public.profils(id) on delete set null,
  motif text not null check (length(btrim(motif)) between 1 and 120),
  commentaire text check (commentaire is null or length(commentaire) <= 500),
  statut text not null default 'en_attente' check (statut in ('en_attente', 'acceptee', 'refusee', 'annulee')),
  reponse text check (reponse is null or length(reponse) <= 300),
  traite_par uuid references public.profils(id) on delete set null,
  traite_a timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index justif_famille_une_en_attente on public.justifications_familles (presence_id) where statut = 'en_attente';
create index justif_famille_eleve on public.justifications_familles (eleve_id);
create trigger horodater_justifications_familles before insert or update on public.justifications_familles for each row execute function public.horodater();
create trigger auditer_justifications_familles after insert or update or delete on public.justifications_familles for each row execute function public.auditer();
alter table public.justifications_familles enable row level security;
create policy justif_familles_lecture on public.justifications_familles for select using (public.est_vie_scolaire());
-- Aucune écriture directe : uniquement par demander_justification et traiter_justifications.
revoke all on public.justifications_familles from anon;
revoke insert, update, delete on public.justifications_familles from authenticated;
grant select on public.justifications_familles to authenticated;

-- Une absence réglée autrement (fiche élève, correction de l'appel) clôt la demande en attente.
create function public.presence_clot_demande() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.statut not in ('absent', 'retard') then
    update justifications_familles set statut = 'annulee', reponse = 'L''élève n''est plus noté absent ni en retard.', traite_a = now()
     where presence_id = new.id and statut = 'en_attente';
  elsif new.justifie_a is not null and new.justifie_a is distinct from old.justifie_a then
    update justifications_familles set statut = case when new.justifiee then 'acceptee' else 'refusee' end,
           reponse = coalesce(reponse, case when new.justifiee then null else 'Motif non recevable : voir la vie scolaire.' end),
           traite_par = new.justifie_par, traite_a = now()
     where presence_id = new.id and statut = 'en_attente';
  end if;
  return null;
end $$;
create trigger clot_demande_justification after update of statut, justifiee, justifie_a on public.presences
  for each row execute function public.presence_clot_demande();

-- Le parent envoie une demande pour une ou plusieurs absences ou retards (appel validé, pas encore réglés).
create function public.demander_justification(p_eleve uuid, p_presences uuid[], p_motif text, p_commentaire text default null) returns integer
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
  insert into justifications_familles(eleve_id, presence_id, auteur_id, motif, commentaire)
  select p_eleve, x.id, auth.uid(), m, com from (select distinct unnest(p_presences) as id) x
   where not exists (select 1 from justifications_familles j where j.presence_id = x.id and j.statut = 'en_attente');
  get diagnostics nb = row_count;
  return nb;
end $$;

-- Demandes en attente (vie scolaire).
create function public.justifications_en_attente() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.est_vie_scolaire() then raise exception 'Réservé à la vie scolaire.'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', j.id, 'eleve_id', e.id, 'eleve', e.nom || ' ' || e.prenom, 'classe', cl.nom,
      'debut', c.debut, 'fin', c.fin, 'matiere', m.nom, 'statut', pr.statut, 'minutes_retard', pr.minutes_retard,
      'motif', j.motif, 'commentaire', j.commentaire, 'auteur', (select p.prenom || ' ' || p.nom from profils p where p.id = j.auteur_id),
      'envoye_le', j.created_at) order by j.created_at, c.debut)
    from justifications_familles j join presences pr on pr.id = j.presence_id join cours c on c.id = pr.cours_id
    join enseignements en on en.id = c.enseignement_id join matieres m on m.id = en.matiere_id
    join eleves e on e.id = j.eleve_id left join classes cl on cl.id = e.classe_id
    where j.statut = 'en_attente' and public.parent_autorise(j.auteur_id, j.eleve_id)), '[]'::jsonb);
end $$;

-- Accepter (l'absence devient justifiée avec le motif de la famille) ou refuser (raison visible de la famille).
-- Refuser ne déclare pas l'absence « non justifiée » : le CPE le fait depuis la fiche élève s'il le faut.
create function public.traiter_justifications(p_ids uuid[], p_accepter boolean, p_reponse text default null) returns integer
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
           motif = case when j.motif = 'Autre motif' and j.commentaire is not null then left('Autre motif : ' || j.commentaire, 300) else j.motif end
      from justifications_familles j
     where pr.id = any(pres) and j.presence_id = pr.id and j.id = any(p_ids) and pr.statut in ('absent', 'retard') and not pr.justifiee;
    perform set_config('lc.contexte', '', true);
  end if;
  return nb;
end $$;

-- ---------- 5) Lecture par la famille ----------
-- Enfants du compte connecté, réglages utiles à l'écran. La direction (aperçu) reçoit une liste vide : elle choisit l'élève.
create function public.mes_enfants() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'ouvert', public.param_bool('familles_ouvert', false),
    'apercu', public.est_admin(),
    'reglages', jsonb_build_object('justification', public.param_bool('familles_justification_en_ligne', true),
       'moyenne_classe', public.param_bool('familles_moyenne_classe', false), 'punitions', public.param_bool('familles_voir_punitions', false),
       'motifs', to_jsonb(public.motifs_familles())),
    'enfants', case when public.param_bool('familles_ouvert', false) then coalesce((
       select jsonb_agg(jsonb_build_object('id', e.id, 'nom', e.nom, 'prenom', e.prenom, 'classe', c.nom, 'niveau', c.niveau) order by e.prenom, e.nom)
         from eleves e left join classes c on c.id = e.classe_id
        where e.id in (select l.eleve_id from eleve_responsables l join responsables_legaux r on r.id = l.responsable_id where r.profil_id = auth.uid())
          and public.est_parent_de(e.id)), '[]'::jsonb) else '[]'::jsonb end)
$$;

-- Emploi du temps de l'élève (31 jours au plus) : cours de sa classe et de ses groupes ; annulés et remplacements indiqués.
create function public.famille_edt(p_eleve uuid, p_du date, p_au date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare el public.eleves;
begin
  if not public.famille_lecture(p_eleve) then raise exception 'Accès refusé'; end if;
  if p_du is null or p_au is null or p_au < p_du or p_au - p_du > 31 then raise exception 'Période invalide (31 jours au plus).'; end if;
  select * into el from eleves where id = p_eleve;
  return coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'debut', c.debut, 'fin', c.fin, 'matiere', m.nom,
      'professeur', (select p.prenom || ' ' || p.nom from profils p where p.id = coalesce(c.remplacant_id, en.professeur_id)),
      'remplace', c.remplacant_id is not null and not c.annule, 'salle', coalesce(c.lieu, c.salle), 'annule', c.annule,
      'devoirs', exists (select 1 from cahier_textes ct where ct.cours_id = c.id and ct.visible_a <= now() and coalesce(btrim(ct.devoirs), '') <> ''))
      order by c.debut)
    from cours c join enseignements en on en.id = c.enseignement_id join matieres m on m.id = en.matiere_id
    where en.classe_id = el.classe_id
      and (c.groupe_id is null or exists (select 1 from groupe_eleves g where g.groupe_id = c.groupe_id and g.eleve_id = el.id))
      and (c.debut at time zone 'Europe/Paris')::date between p_du and p_au), '[]'::jsonb);
end $$;

-- Cahier de textes : l'élève, le personnel, et maintenant ses parents (et l'aperçu de la direction).
create or replace function public.cahier_eleve(p_eleve uuid, p_du date, p_au date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not (public.est_personnel() or exists (select 1 from eleves where id = p_eleve and profil_id = auth.uid()) or public.famille_lecture(p_eleve)) then raise exception 'Accès refusé'; end if;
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

-- Notes publiées (case « visible des familles » de l'évaluation), année en cours. Pas de moyenne calculée ici :
-- les moyennes figurent sur le bulletin. Moyenne de la classe de l'évaluation : si le réglage l'ouvre et à partir de 5 notes.
create function public.famille_notes(p_eleve uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare moyc boolean := public.param_bool('familles_moyenne_classe', false); an uuid;
begin
  if not public.famille_lecture(p_eleve) then raise exception 'Accès refusé'; end if;
  select id into an from annees_scolaires where active;
  return jsonb_build_object(
    'periodes', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'libelle', p.libelle, 'debut', p.debut, 'fin', p.fin) order by p.numero)
                          from periodes p where p.annee_id = an), '[]'::jsonb),
    'notes', coalesce((select jsonb_agg(jsonb_build_object('id', ev.id, 'date', ev.date_eval, 'periode_id', ev.periode_id, 'matiere', m.nom,
        'titre', ev.titre, 'type', ev.type, 'bareme', ev.bareme, 'coefficient', ev.coefficient, 'statut', n.statut, 'valeur', n.valeur,
        'moyenne_classe', case when moyc and (select count(*) from notes n2 where n2.evaluation_id = ev.id and n2.statut = 'note') >= 5
                               then (select round(avg(n2.valeur), 2) from notes n2 where n2.evaluation_id = ev.id and n2.statut = 'note') end)
        order by ev.date_eval desc, m.nom)
      from notes n join evaluations ev on ev.id = n.evaluation_id and ev.visible_familles
      join periodes p on p.id = ev.periode_id and p.annee_id = an
      join enseignements en on en.id = ev.enseignement_id join matieres m on m.id = en.matiere_id
      where n.eleve_id = p_eleve), '[]'::jsonb));
end $$;

-- Absences et retards (appels validés, année en cours), état de la justification, dernière demande de la famille ;
-- bilan en demi-journées (même découpage matin / après-midi que le bulletin, mais seulement les appels validés) ;
-- punitions et sanctions (pas les retenues seulement demandées) si le réglage l'ouvre.
create function public.famille_vie_scolaire(p_eleve uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare an public.annees_scolaires; midi time;
begin
  if not public.famille_lecture(p_eleve) then raise exception 'Accès refusé'; end if;
  select * into an from annees_scolaires where active;
  midi := coalesce((select (valeur #>> '{}')::time from parametres where cle = 'heure_fin_matinee'), time '12:30');
  return (with ev as (
      select pr.*, c.debut, c.fin, m.nom as matiere
        from presences pr join cours c on c.id = pr.cours_id and not c.annule
        join appels a on a.cours_id = c.id and a.valide_a is not null
        join enseignements en on en.id = c.enseignement_id join matieres m on m.id = en.matiere_id
       where pr.eleve_id = p_eleve and pr.statut in ('absent', 'retard')
         and (c.debut at time zone 'Europe/Paris')::date between coalesce(an.debut, '-infinity'::date) and coalesce(an.fin, 'infinity'::date))
    select jsonb_build_object(
      'evenements', coalesce((select jsonb_agg(jsonb_build_object('id', ev.id, 'debut', ev.debut, 'fin', ev.fin, 'matiere', ev.matiere,
          'statut', ev.statut, 'minutes_retard', ev.minutes_retard,
          'etat', case when ev.justifiee then 'justifiee' when ev.justifie_a is not null then 'non_justifiee' else 'a_justifier' end,
          'motif', case when ev.justifie_a is not null or ev.justifiee then ev.motif end,
          'demande', (select jsonb_build_object('statut', j.statut, 'motif', j.motif, 'reponse', j.reponse, 'envoye_le', j.created_at)
                        from justifications_familles j where j.presence_id = ev.id order by j.created_at desc limit 1))
          order by ev.debut desc) from ev), '[]'::jsonb),
      'demi_journees', (select count(distinct ((debut at time zone 'Europe/Paris')::date::text || case when (debut at time zone 'Europe/Paris')::time < midi then 'M' else 'A' end))
                          from ev where statut = 'absent'),
      'non_justifiees', (select count(distinct ((debut at time zone 'Europe/Paris')::date::text || case when (debut at time zone 'Europe/Paris')::time < midi then 'M' else 'A' end))
                          from ev where statut = 'absent' and not justifiee),
      'retards', (select count(*) from ev where statut = 'retard'),
      'punitions', case when public.param_bool('familles_voir_punitions', false) then coalesce((
          select jsonb_agg(jsonb_build_object('date', pu.created_at, 'nature', pu.nature, 'type', pu.type, 'motif', pu.motif,
                   'statut', pu.statut, 'echeance', pu.echeance, 'duree_heures', pu.duree_heures) order by pu.created_at desc)
            from punitions pu where pu.eleve_id = p_eleve and pu.statut not in ('annulee', 'demandee')
             and (pu.created_at at time zone 'Europe/Paris')::date between coalesce(an.debut, '-infinity'::date) and coalesce(an.fin, 'infinity'::date)), '[]'::jsonb) end));
end $$;

alter table public.carnet_messages add column lu_famille_par uuid references public.profils(id) on delete set null;

-- Carnet de correspondance : messages « pour la famille ».
create function public.famille_carnet(p_eleve uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.famille_lecture(p_eleve) then raise exception 'Accès refusé'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', cm.id, 'date', cm.created_at, 'categorie', cm.categorie, 'objet', cm.objet, 'texte', cm.texte,
      'auteur', (select p.prenom || ' ' || p.nom from profils p where p.id = cm.auteur_id), 'vu_le', cm.lu_famille_a,
      'vu_par', (select p.prenom || ' ' || p.nom from profils p where p.id = cm.lu_famille_par)) order by cm.created_at desc)
    from carnet_messages cm where cm.eleve_id = p_eleve and cm.visible_famille), '[]'::jsonb);
end $$;

-- « Vu » : seule la famille le marque (jamais l'aperçu de la direction), une seule fois, avec le nom du parent.
-- Un message vu par la famille ne se modifie plus (le « vu » vaut signature) : écrire un nouveau message.
create or replace function public.carnet_regles() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then new.lu_famille_a := null; new.lu_famille_par := null;
  else
    if new.eleve_id is distinct from old.eleve_id then raise exception 'Modification interdite : l''élève ne change pas.'; end if;
    if old.lu_famille_a is not null and (new.objet, new.texte, new.categorie, new.visible_famille) is distinct from (old.objet, old.texte, old.categorie, old.visible_famille) then
      raise exception 'Ce message a été lu par la famille : il ne se modifie plus. Écrivez un nouveau message.';
    end if;
    if coalesce(current_setting('lc.contexte', true), '') <> 'vu_famille' or old.lu_famille_a is not null then
      new.lu_famille_a := old.lu_famille_a; new.lu_famille_par := old.lu_famille_par;
    end if;
  end if;
  return new;
end $$;

create function public.famille_carnet_vu(p_message uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare el uuid; nb int;
begin
  select eleve_id into el from carnet_messages where id = p_message and visible_famille;
  if el is null or not public.famille_ecriture(el) then raise exception 'Réservé aux responsables légaux de l''élève.'; end if;
  perform set_config('lc.contexte', 'vu_famille', true);
  update carnet_messages set lu_famille_a = now(), lu_famille_par = auth.uid() where id = p_message and lu_famille_a is null;
  get diagnostics nb = row_count;
  perform set_config('lc.contexte', '', true);
  return nb > 0;
end $$;

-- Bulletins publiés : la classe et la période sont « publiées » (onglet Bulletins) et le réglage
-- « Bulletins visibles par les familles » est ouvert.
create function public.bulletin_publie_pour(p_eleve uuid, p_periode uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.param_bool('bulletin_publie_familles', false) and exists (
    select 1 from eleves e join bulletins_periode b on b.classe_id = e.classe_id and b.periode_id = p_periode and b.statut = 'publie'
     where e.id = p_eleve and e.deleted_at is null)
$$;

create function public.famille_bulletins(p_eleve uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.famille_lecture(p_eleve) then raise exception 'Accès refusé'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'libelle', p.libelle, 'debut', p.debut, 'fin', p.fin,
      'publie_le', (select b.publie_le from bulletins_periode b join eleves e on e.classe_id = b.classe_id where e.id = p_eleve and b.periode_id = p.id)) order by p.numero)
    from periodes p join annees_scolaires a on a.id = p.annee_id and a.active
    where public.bulletin_publie_pour(p_eleve, p.id)), '[]'::jsonb);
end $$;

-- Bilan des compétences sans contrôle d'accès (le contrôle est fait par la fonction qui l'appelle) : même calcul que
-- bilan_competences (0005), utilisé seulement par famille_bulletin. Jamais ouvert aux comptes.
create function public.bilan_competences_brut(p_classe uuid, p_periode uuid default null)
returns table (eleve_id uuid, competence_id uuid, nb int, moyenne numeric,
               niveau_propose smallint, niveau_retenu smallint, modifie boolean)
language sql stable security definer set search_path = public as $$
  with a as (
    select ac.eleve_id, ac.competence_id, count(*)::int as nb, avg(ac.niveau) as m
    from acquisitions ac
    join evaluations ev on ev.id = ac.evaluation_id
    join enseignements en on en.id = ev.enseignement_id and en.classe_id = p_classe
    join eleves e on e.id = ac.eleve_id and e.classe_id = p_classe and e.deleted_at is null
    where p_periode is null or ev.periode_id = p_periode
    group by ac.eleve_id, ac.competence_id),
  o as (
    select b.eleve_id, b.competence_id, b.niveau
    from bilans_competences b
    join eleves e on e.id = b.eleve_id and e.classe_id = p_classe and e.deleted_at is null
    where p_periode is not null and b.periode_id = p_periode)
  select coalesce(a.eleve_id, o.eleve_id), coalesce(a.competence_id, o.competence_id),
         coalesce(a.nb, 0), round(a.m, 2), round(a.m)::smallint,
         coalesce(o.niveau, round(a.m)::smallint), o.niveau is not null
  from a full join o on o.eleve_id = a.eleve_id and o.competence_id = a.competence_id
$$;

-- Bulletin publié d'un élève, pour sa famille : même calcul que donnees_bulletins (0026), réduit à cet élève
-- (les moyennes de la classe, min et max restent celles de toute la classe). Garder les deux fonctions identiques :
-- un test compare leurs résultats pour le même élève.
create function public.famille_bulletin(p_eleve uuid, p_periode uuid) returns jsonb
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
                                   from sous_matieres sm where sm.enseignement_id = en.id), '[]'::jsonb)) order by m.nom)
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
      where e.classe_id = p_classe and e.deleted_at is null and e.id = p_eleve), '[]'::jsonb),
    'effectif', (select count(*) from eleves e where e.classe_id = p_classe and e.deleted_at is null)
  ) into res;
  return res;
end $$;

-- Accueil de la famille : cours du jour (ou du prochain jour de cours), devoirs à venir, dernières notes,
-- absences à justifier, messages non lus, bulletins publiés.
create function public.famille_accueil(p_eleve uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare auj date := (now() at time zone 'Europe/Paris')::date; jour date; edt jsonb; vs jsonb; cah jsonb; nt jsonb;
begin
  if not public.famille_lecture(p_eleve) then raise exception 'Accès refusé'; end if;
  edt := public.famille_edt(p_eleve, auj, auj + 7);
  select min(((x->>'debut')::timestamptz at time zone 'Europe/Paris')::date) into jour from jsonb_array_elements(edt) x
   where ((x->>'fin')::timestamptz > now() or ((x->>'debut')::timestamptz at time zone 'Europe/Paris')::date > auj);
  vs := public.famille_vie_scolaire(p_eleve);
  cah := public.cahier_eleve(p_eleve, auj - 21, auj + 7);
  nt := public.famille_notes(p_eleve);
  return jsonb_build_object(
    'jour', jour,
    'cours', coalesce((select jsonb_agg(x order by x->>'debut') from jsonb_array_elements(edt) x
                        where ((x->>'debut')::timestamptz at time zone 'Europe/Paris')::date = jour), '[]'::jsonb),
    'devoirs', coalesce((select jsonb_agg(jsonb_build_object('matiere', x->>'matiere', 'devoirs', x->>'devoirs', 'pour', x->>'devoirs_pour', 'fait_le', x->>'fait_le')
                          order by x->>'devoirs_pour', x->>'matiere') from jsonb_array_elements(cah) x
                         where coalesce(btrim(x->>'devoirs'), '') <> '' and (x->>'devoirs_pour')::date >= auj), '[]'::jsonb),
    'notes', coalesce((select jsonb_agg(x) from (select x from jsonb_array_elements(nt->'notes') x limit 5) s), '[]'::jsonb),
    'a_justifier', (select count(*) from jsonb_array_elements(vs->'evenements') x where x->>'etat' = 'a_justifier' and (x->'demande' is null or x->'demande'->>'statut' <> 'en_attente')),
    'demandes_en_attente', (select count(*) from jsonb_array_elements(vs->'evenements') x where x->'demande'->>'statut' = 'en_attente'),
    'carnet_non_lus', (select count(*) from carnet_messages cm where cm.eleve_id = p_eleve and cm.visible_famille and cm.lu_famille_a is null),
    'bulletins', jsonb_array_length(public.famille_bulletins(p_eleve)));
end $$;

-- ---------- 6) Comptes parents (création par le CPE ou la direction, avec la fonction serveur gerer-comptes) ----------
-- Adresse, nom et prénom du responsable à inviter, après contrôles. Exécutée au nom de la personne connectée.
create function public.infos_invitation_parent(p_resp uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r public.responsables_legaux;
begin
  if not public.est_cpe() then raise exception 'Réservé au CPE et à la direction.'; end if;
  select * into r from responsables_legaux where id = p_resp;
  if r.id is null then raise exception 'Responsable introuvable.'; end if;
  if r.profil_id is not null then raise exception 'Ce responsable a déjà un accès.'; end if;
  if r.email is null then raise exception 'Ajoutez d''abord l''adresse électronique du responsable.'; end if;
  if not exists (select 1 from eleve_responsables l join eleves e on e.id = l.eleve_id and e.deleted_at is null
                  where l.responsable_id = p_resp and l.autorite_parentale) then
    raise exception 'Seul un responsable qui a l''autorité parentale sur un élève inscrit reçoit un accès.';
  end if;
  return jsonb_build_object('email', lower(r.email), 'nom', r.nom, 'prenom', r.prenom);
end $$;

-- Profil et rôle « parent » du compte qui vient d'être créé, et lien avec la fiche du responsable.
create function public.creer_compte_parent(p_id uuid, p_resp uuid) returns void
language plpgsql security definer set search_path = public, auth as $$
declare r public.responsables_legaux;
begin
  perform public.infos_invitation_parent(p_resp);   -- mêmes contrôles
  if not exists (select 1 from auth.users u join responsables_legaux rl on rl.id = p_resp where u.id = p_id and lower(u.email) = lower(rl.email)) then
    raise exception 'Compte introuvable (ou adresse différente de celle de la fiche).';
  end if;
  if exists (select 1 from profils where id = p_id) then raise exception 'Ce compte existe déjà dans Luqmân Campus.'; end if;
  select * into r from responsables_legaux where id = p_resp;
  insert into profils(id, nom, prenom) values (p_id, r.nom, r.prenom);
  insert into user_roles(user_id, role, created_by) values (p_id, 'parent', auth.uid());
  update responsables_legaux set profil_id = p_id where id = p_resp;
end $$;

-- Compte « parent seulement » : aucun autre rôle.
create function public.compte_parent_seul(p_cible uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from user_roles where user_id = p_cible and role = 'parent')
     and not exists (select 1 from user_roles where user_id = p_cible and role <> 'parent')
$$;

-- Droits de la fonction serveur : comptes parents gérés aussi par le CPE (et coupés par la vie scolaire).
create or replace function public.peut_gerer_compte(p_action text, p_cible uuid default null, p_roles public.role_app[] default '{}') returns boolean
language plpgsql stable security definer set search_path = public as $$
declare moi_gest boolean := public.a_un_role(array['gestionnaire']::public.role_app[]);
begin
  -- Comptes « parent seulement » : la vie scolaire coupe un accès ; le CPE et la direction font le reste
  -- (créer, lien de connexion, réactiver, double authentification), car un lien permet d'ouvrir la session du parent.
  if p_action = 'inviter_parent' then return p_cible is null and public.est_cpe(); end if;
  if p_cible is not null and p_cible <> auth.uid() and public.compte_parent_seul(p_cible) then
    if p_action = 'desactiver' and public.est_vie_scolaire() then return true; end if;
    if p_action in ('reactiver','reinitialiser_2fa','lien_mot_de_passe') and public.est_cpe() then return true; end if;
  end if;
  if not public.est_admin() then return false; end if;
  if p_action = 'inviter' then
    return p_cible is null and ('gestionnaire' <> all(coalesce(p_roles, '{}')) or moi_gest) and 'parent' <> all(coalesce(p_roles, '{}')) and 'eleve' <> all(coalesce(p_roles, '{}'));
  end if;
  if p_action not in ('desactiver','reactiver','reinitialiser_2fa','lien_mot_de_passe') or p_cible is null then return false; end if;
  if not exists (select 1 from profils where id = p_cible) then return false; end if;
  if p_cible = auth.uid() and p_action in ('desactiver','reinitialiser_2fa') then return false; end if;
  if exists (select 1 from user_roles where user_id = p_cible and role = 'gestionnaire') and not moi_gest then return false; end if;
  return true;
end $$;

-- Activer ou désactiver un compte (appelée par la fonction serveur, avec les mêmes droits).
create function public.passer_compte_actif(p_cible uuid, p_actif boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.peut_gerer_compte(case when p_actif then 'reactiver' else 'desactiver' end, p_cible) then raise exception 'Action non autorisée.'; end if;
  update profils set actif = p_actif where id = p_cible;
end $$;

-- Fiche des responsables : + état de l'accès parent.
create or replace function public.responsables_eleve(p_eleve uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.peut_engagement(p_eleve) then raise exception 'Réservé à la vie scolaire et au professeur principal de l''élève.'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('lien_id', l.id, 'responsable_id', r.id, 'nom', r.nom, 'prenom', r.prenom, 'lien', l.lien, 'principal', l.principal,
      'autorite_parentale', l.autorite_parentale, 'contact_urgence', l.contact_urgence, 'telephone', r.telephone, 'telephone2', r.telephone2, 'email', r.email, 'adresse', r.adresse,
      'compte', case when r.profil_id is null then null else jsonb_build_object('id', r.profil_id, 'actif', (select p.actif from profils p where p.id = r.profil_id)) end)
      order by l.principal desc, r.nom, r.prenom)
    from eleve_responsables l join responsables_legaux r on r.id = l.responsable_id where l.eleve_id = p_eleve), '[]'::jsonb);
end $$;

-- ---------- 7) Droits d'exécution ----------
revoke all on function public.param_bool(text, boolean), public.motifs_familles(), public.est_parent_de(uuid), public.famille_lecture(uuid),
  public.famille_ecriture(uuid), public.presence_clot_demande(), public.bulletin_publie_pour(uuid, uuid), public.compte_parent_seul(uuid), public.bilan_competences_brut(uuid, uuid),
  public.parent_autorise(uuid, uuid) from public, anon, authenticated;
revoke all on function public.creer_compte_parent(uuid, uuid) from public, anon;
revoke all on function public.demander_justification(uuid, uuid[], text, text), public.justifications_en_attente(), public.traiter_justifications(uuid[], boolean, text),
  public.mes_enfants(), public.famille_edt(uuid, date, date), public.famille_notes(uuid), public.famille_vie_scolaire(uuid), public.famille_carnet(uuid),
  public.famille_carnet_vu(uuid), public.famille_bulletins(uuid), public.famille_bulletin(uuid, uuid), public.famille_accueil(uuid), public.infos_invitation_parent(uuid),
  public.passer_compte_actif(uuid, boolean), public.carnet_regles() from public, anon;
grant execute on function public.demander_justification(uuid, uuid[], text, text), public.justifications_en_attente(), public.traiter_justifications(uuid[], boolean, text),
  public.mes_enfants(), public.famille_edt(uuid, date, date), public.famille_notes(uuid), public.famille_vie_scolaire(uuid), public.famille_carnet(uuid),
  public.famille_carnet_vu(uuid), public.famille_bulletins(uuid), public.famille_bulletin(uuid, uuid), public.famille_accueil(uuid), public.infos_invitation_parent(uuid),
  public.passer_compte_actif(uuid, boolean) to authenticated;
-- creer_compte_parent : appelée par la fonction serveur au nom de la personne connectée (mêmes contrôles à l'intérieur).
grant execute on function public.creer_compte_parent(uuid, uuid) to authenticated;
