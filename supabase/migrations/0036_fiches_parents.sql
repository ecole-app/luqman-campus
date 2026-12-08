-- Fiches « parents » : pour chaque professeur, ce qu'il veut dire, demander ou transmettre à la famille d'un élève
-- (remise des bulletins, réunion parents-professeurs). Notes strictement personnelles : seul l'auteur les lit et les écrit
-- (ni la vie scolaire ni la direction : point à confirmer avec le directeur). Un seul mot par professeur et par élève.
create table public.fiches_parents (
  id uuid primary key default gen_random_uuid(),
  prof_id uuid not null default auth.uid() references public.profils(id) on delete cascade,
  eleve_id uuid not null references public.eleves(id) on delete cascade,
  a_dire text check (a_dire is null or length(a_dire) <= 600),
  a_demander text check (a_demander is null or length(a_demander) <= 600),
  a_transmettre text check (a_transmettre is null or length(a_transmettre) <= 600),
  traite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (prof_id, eleve_id)
);
create trigger horodater_fiches_parents before insert or update on public.fiches_parents for each row execute function public.horodater();
alter table public.fiches_parents enable row level security;
create policy fiches_parents_lecture on public.fiches_parents for select using (public.est_personnel() and prof_id = auth.uid());
-- Écriture : par la fonction ci-dessous seulement (on ne peut écrire que pour un élève dont on est le professeur).
revoke insert, update, delete on public.fiches_parents from anon, authenticated;
grant select on public.fiches_parents to authenticated;

-- Enregistre (ou efface si tout est vide) ma fiche pour un élève de l'une de mes classes.
create function public.noter_fiche_parents(p_eleve uuid, p_dire text, p_demander text, p_transmettre text, p_traite boolean default false) returns void
language plpgsql security definer set search_path = public as $$
declare d text := nullif(btrim(coalesce(p_dire, '')), '');
  q text := nullif(btrim(coalesce(p_demander, '')), '');
  t text := nullif(btrim(coalesce(p_transmettre, '')), '');
begin
  if not public.est_personnel() then raise exception 'Réservé au personnel de l''établissement.'; end if;
  if not exists (select 1 from eleves e join enseignements en on en.classe_id = e.classe_id
                  where e.id = p_eleve and e.deleted_at is null and (en.professeur_id = auth.uid() or public.est_admin()))
     and not exists (select 1 from eleves e join classes c on c.id = e.classe_id where e.id = p_eleve and c.prof_principal_id = auth.uid()) then
    raise exception 'Vous ne pouvez écrire une fiche que pour un élève de vos classes.'; end if;
  if d is null and q is null and t is null then delete from fiches_parents where prof_id = auth.uid() and eleve_id = p_eleve; return; end if;
  insert into fiches_parents(prof_id, eleve_id, a_dire, a_demander, a_transmettre, traite) values (auth.uid(), p_eleve, d, q, t, coalesce(p_traite, false))
  on conflict (prof_id, eleve_id) do update set a_dire = excluded.a_dire, a_demander = excluded.a_demander, a_transmettre = excluded.a_transmettre, traite = excluded.traite;
end $$;
revoke all on function public.noter_fiche_parents(uuid, text, text, text, boolean) from public, anon;
grant execute on function public.noter_fiche_parents(uuid, text, text, text, boolean) to authenticated;
