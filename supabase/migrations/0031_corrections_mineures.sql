-- Luqmân Campus — corrections mineures issues des relectures des étapes 12 et 13.
-- Cahier : les marques de rendus suivent le mode et la ligne du cahier. QCM : limite de 60 questions sans course. Dossier de l'élève : année active seulement
-- (hors direction). Entreprises : suppression réservée à la vie scolaire. Rencontres : plus de modification d'une rencontre qui a des rendez-vous, plus de
-- réservation dans le passé. Professeur principal : doit être professeur (ou direction, CPE, administrateur). Orientation : enregistrement atomique.

-- ---------- Cahier et rendus ----------
create function public.cahier_rendus_suivi() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then delete from rendus_devoirs where cours_id = old.cours_id; return old; end if;
  if new.rendu_mode = 'aucun' and old.rendu_mode <> 'aucun' then delete from rendus_devoirs where cours_id = new.cours_id; end if;
  return new;
end $$;
create trigger cahier_rendus_maj after update of rendu_mode on public.cahier_textes for each row execute function public.cahier_rendus_suivi();
create trigger cahier_rendus_suppr after delete on public.cahier_textes for each row execute function public.cahier_rendus_suivi();

-- ---------- QCM : limite de 60 questions ----------
create or replace function public.qcm_question_regles() returns trigger language plpgsql set search_path = public as $$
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
  if tg_op = 'INSERT' then
    perform pg_advisory_xact_lock(hashtext('qcm_questions:' || new.qcm_id::text));   -- deux ajouts simultanés ne dépassent plus la limite
  end if;
  if tg_op = 'INSERT' and (select count(*) from qcm_questions where qcm_id = new.qcm_id) >= 60 then raise exception '60 questions au plus par QCM.'; end if;
  if tg_op = 'UPDATE' then new.qcm_id := old.qcm_id; end if;
  return new;
end $$;

-- ---------- Dossier de l'élève : année active ----------
create or replace function public.dossier_regles() returns trigger
language plpgsql security definer set search_path = public as $$
begin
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

-- ---------- Entreprises de stage : suppression par la vie scolaire ----------
drop policy entreprises_ecriture on public.entreprises_stage;
create policy entreprises_ajout on public.entreprises_stage for insert with check (public.est_vs_ou_pp());
create policy entreprises_modif on public.entreprises_stage for update using (public.est_vs_ou_pp()) with check (public.est_vs_ou_pp());
create policy entreprises_suppr on public.entreprises_stage for delete using (public.est_vie_scolaire());

-- ---------- Rencontres ----------
create function public.rencontre_figee() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (new.jour, new.debut, new.fin, new.duree_min, new.classe_id) is distinct from (old.jour, old.debut, old.fin, old.duree_min, old.classe_id)
     and exists (select 1 from rencontres_rdv where session_id = old.id and statut <> 'annule') then
    raise exception 'Cette rencontre a déjà des rendez-vous : retirez-les avant de changer le jour, les horaires ou la classe.';
  end if;
  return new;
end $$;
create trigger rencontre_figee before update on public.rencontres_sessions for each row execute function public.rencontre_figee();
create or replace function public.planifier_rdv(p_session uuid, p_prof uuid, p_eleve uuid, p_creneau time, p_statut text default 'confirme', p_note text default null) returns uuid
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
  if s.jour < (now() at time zone 'Europe/Paris')::date then raise exception 'Cette rencontre est déjà passée.'; end if;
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

-- ---------- Professeur principal : un professeur, pas un assistant d'éducation ----------
create function public.prof_principal_regles() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.prof_principal_id is not null and (tg_op = 'INSERT' or new.prof_principal_id is distinct from old.prof_principal_id)
     and not exists (select 1 from user_roles r where r.user_id = new.prof_principal_id and r.role::text in ('professeur', 'professeur_principal', 'direction', 'administrateur', 'cpe')) then
    raise exception 'Le professeur principal doit avoir le rôle professeur (ou direction, CPE, administrateur).';
  end if;
  return new;
end $$;
create trigger prof_principal_regles before insert or update on public.classes for each row execute function public.prof_principal_regles();

-- ---------- Orientation : un enregistrement atomique (vœux + proposition + décision) ----------
-- Droits de l'appelant (RLS et déclencheurs s'appliquent) : la décision n'est écrite que si p_avec_decision, réservé à la direction par le déclencheur.
create function public.enregistrer_orientation(p_eleve uuid, p_phase text, p_voeux text[], p_proposition text, p_avis text,
  p_decision text default null, p_decision_le date default null, p_avec_decision boolean default false) returns void
language plpgsql set search_path = public as $$
declare a uuid; r int; v text; existe boolean; vide boolean;
begin
  select id into a from annees_scolaires where active limit 1;
  if a is null then raise exception 'Aucune année scolaire active.'; end if;
  if p_phase is null or p_phase not in ('provisoire', 'definitif') then raise exception 'Phase inconnue.'; end if;
  if p_voeux is null or cardinality(p_voeux) <> 3 then raise exception 'Trois vœux (vides ou non) sont attendus.'; end if;
  for r in 1..3 loop
    v := nullif(btrim(coalesce(p_voeux[r], '')), '');
    if v is null then delete from orientation_voeux where eleve_id = p_eleve and annee_id = a and phase = p_phase and rang = r;
    else insert into orientation_voeux(eleve_id, annee_id, phase, rang, voie) values (p_eleve, a, p_phase, r, v)
         on conflict (eleve_id, annee_id, phase, rang) do update set voie = excluded.voie;
    end if;
  end loop;
  p_proposition := nullif(btrim(coalesce(p_proposition, '')), ''); p_avis := nullif(btrim(coalesce(p_avis, '')), '');
  select exists (select 1 from orientation_decisions where eleve_id = p_eleve and annee_id = a and phase = p_phase) into existe;
  vide := p_proposition is null and p_avis is null and (not p_avec_decision or (p_decision is null and p_decision_le is null));
  if existe or not vide then
    insert into orientation_decisions(eleve_id, annee_id, phase, proposition_conseil, avis_conseil, decision, decision_le)
    values (p_eleve, a, p_phase, p_proposition, p_avis, case when p_avec_decision then p_decision end, case when p_avec_decision then p_decision_le end)
    on conflict (eleve_id, annee_id, phase) do update set proposition_conseil = excluded.proposition_conseil, avis_conseil = excluded.avis_conseil,
      decision = case when p_avec_decision then excluded.decision else orientation_decisions.decision end,
      decision_le = case when p_avec_decision then excluded.decision_le else orientation_decisions.decision_le end;
  end if;
end $$;

-- ---------- Droits ----------
revoke all on function public.cahier_rendus_suivi(), public.rencontre_figee(), public.prof_principal_regles(), public.qcm_question_regles(), public.dossier_regles() from public, anon, authenticated;
revoke all on function public.enregistrer_orientation(uuid, text, text[], text, text, text, date, boolean) from public, anon;
grant execute on function public.enregistrer_orientation(uuid, text, text[], text, text, text, date, boolean) to authenticated;
revoke all on function public.planifier_rdv(uuid, uuid, uuid, time, text, text) from public, anon;
grant execute on function public.planifier_rdv(uuid, uuid, uuid, time, text, text) to authenticated;
