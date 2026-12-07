-- Charge de travail : durée estimée de chaque devoir (cahier de textes), pour repérer les jours surchargés
-- d'une classe. Le seuil par jour se règle dans les paramètres (60 minutes par défaut, à valider avec le directeur).

alter table public.cahier_textes add column devoirs_minutes smallint
  check (devoirs_minutes is null or devoirs_minutes between 5 and 240);

insert into public.parametres(cle, valeur, description) values
 ('charge_devoirs_jour_max', '60', 'Durée totale de devoirs (en minutes) au-delà de laquelle une journée est signalée comme chargée pour une classe')
on conflict (cle) do nothing;

-- Le professeur du cours (ou son remplaçant) et la direction fixent la durée estimée (null = non renseignée).
create function public.fixer_duree_devoirs(p_cours uuid, p_minutes integer) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.peut_ecrire_cahier(p_cours) then raise exception 'Seuls le professeur du cours (ou son remplaçant) et la direction règlent la durée des devoirs.'; end if;
  if p_minutes is not null and (p_minutes < 5 or p_minutes > 240) then raise exception 'Durée estimée : entre 5 et 240 minutes.'; end if;
  update cahier_textes set devoirs_minutes = case when devoirs is null then null else p_minutes end where cours_id = p_cours;
  if not found and p_minutes is not null then raise exception 'Écrivez d''abord les devoirs dans le cahier de textes.'; end if;
end $$;
revoke all on function public.fixer_duree_devoirs(uuid, integer) from public, anon;
grant execute on function public.fixer_duree_devoirs(uuid, integer) to authenticated;

-- Devoirs de la semaine : la durée estimée est ajoutée à chaque devoir.
create or replace function public.devoirs_semaine(p_du date, p_au date, p_classe uuid default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.est_personnel() then raise exception 'Réservé au personnel de l''établissement.'; end if;
  if p_au < p_du or p_au - p_du > 35 then raise exception 'Période invalide (35 jours au plus).'; end if;
  return jsonb_build_object(
    'devoirs', coalesce((select jsonb_agg(x order by x->>'pour', x->>'classe', x->>'matiere') from (
      select jsonb_build_object('cours_id', c.id, 'classe_id', cl.id, 'classe', cl.nom, 'matiere', m.nom, 'enseignement_id', en.id, 'professeur_id', coalesce(c.remplacant_id, en.professeur_id),
         'professeur', (select p.prenom || ' ' || p.nom from profils p where p.id = coalesce(c.remplacant_id, en.professeur_id)),
         'debut', c.debut, 'devoirs', ct.devoirs, 'pour', coalesce(ct.devoirs_pour, (c.debut at time zone 'Europe/Paris')::date), 'date_precisee', ct.devoirs_pour is not null,
         'minutes', ct.devoirs_minutes,
         'total', (select count(*) from public.eleves_du_cours(c.id)),
         'vus', (select count(*) from suivi_cahier s where s.cours_id = c.id and s.vu_le is not null),
         'faits', (select count(*) from suivi_cahier s where s.cours_id = c.id and s.fait_le is not null)) x
      from cahier_textes ct join cours c on c.id = ct.cours_id join enseignements en on en.id = c.enseignement_id join classes cl on cl.id = en.classe_id join matieres m on m.id = en.matiere_id
      where ct.devoirs is not null and not c.annule and coalesce(ct.devoirs_pour, (c.debut at time zone 'Europe/Paris')::date) between p_du and p_au
        and (p_classe is null or cl.id = p_classe)) q), '[]'::jsonb),
    'evaluations', coalesce((select jsonb_agg(jsonb_build_object('id', ev.id, 'classe_id', cl.id, 'classe', cl.nom, 'matiere', m.nom, 'enseignement_id', en.id, 'titre', ev.titre, 'date_eval', ev.date_eval, 'type', ev.type,
         'sequence', (select s.titre from sequences s where s.id = ev.sequence_id)) order by ev.date_eval, cl.nom)
      from evaluations ev join enseignements en on en.id = ev.enseignement_id join classes cl on cl.id = en.classe_id join matieres m on m.id = en.matiere_id
      where ev.date_eval between p_du and p_au and (p_classe is null or cl.id = p_classe)), '[]'::jsonb),
    'charge_max', coalesce((select (valeur #>> '{}')::int from parametres where cle = 'charge_devoirs_jour_max'), 60));
end $$;
