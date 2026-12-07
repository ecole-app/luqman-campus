-- Accueil (visuel final, comme la démo) : les chiffres du jour en tête de page.
-- Uniquement des nombres (aucun nom d'élève), réservés au personnel. Les appels manquants : les miens pour un
-- professeur, tous ceux de l'établissement pour la vie scolaire et la direction.
create function public.accueil_chiffres() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare auj date := (now() at time zone 'Europe/Paris')::date; tous boolean;
begin
  if not public.est_personnel() then raise exception 'Réservé au personnel de l''établissement.'; end if;
  tous := public.est_admin() or public.est_vie_scolaire();
  return jsonb_build_object(
    'jour', auj,
    'absents', (select count(distinct p.eleve_id)::int from presences p join cours c on c.id = p.cours_id join eleves e on e.id = p.eleve_id
                 where p.statut = 'absent' and not c.annule and e.deleted_at is null and (c.debut at time zone 'Europe/Paris')::date = auj),
    'retards', (select count(distinct p.eleve_id)::int from presences p join cours c on c.id = p.cours_id join eleves e on e.id = p.eleve_id
                 where p.statut = 'retard' and not c.annule and e.deleted_at is null and (c.debut at time zone 'Europe/Paris')::date = auj),
    'coffre', (select count(*)::int from coffre_telephone t where t.jour = auj and t.depose_a is not null and t.restitue_a is null),
    'eleves', (select count(*)::int from eleves e where e.deleted_at is null),
    'tous', tous,
    'appels_manquants', (select coalesce(jsonb_agg(jsonb_build_object('cours_id', c.id, 'debut', c.debut, 'fin', c.fin, 'classe', cl.nom, 'matiere', m.nom) order by c.debut), '[]'::jsonb)
       from cours c join enseignements en on en.id = c.enseignement_id join classes cl on cl.id = en.classe_id join matieres m on m.id = en.matiere_id
      where (c.debut at time zone 'Europe/Paris')::date = auj and c.debut <= now() - interval '10 minutes' and not c.annule
        and not exists (select 1 from appels a where a.cours_id = c.id and a.valide_a is not null)
        and (tous or public.est_moi(coalesce(c.remplacant_id, en.professeur_id)))));
end $$;
revoke all on function public.accueil_chiffres() from public, anon;
grant execute on function public.accueil_chiffres() to authenticated;
