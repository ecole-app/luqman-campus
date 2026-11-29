-- Luqmân Campus — étape 6, réglage : le directeur choisit si les semaines de vacances comptent dans l'alternance A/B
-- (décision d'Ahmed du 29-11-2026). Par défaut elles ne comptent pas (comportement de la migration 0017).
-- (Numérotée 0019 : installable avant ou après 0018, indépendantes.)

insert into public.parametres(cle, valeur, description) values
 ('edt_semaines_ab_vacances', 'false', 'Emploi du temps : les semaines de vacances (entièrement fermées) comptent-elles dans l''alternance des semaines A/B ?')
on conflict (cle) do nothing;

create or replace function public.edt_semaine_de(p_date date) returns text
language plpgsql stable security definer set search_path = public as $$
declare ref date; lun date := p_date - (extract(isodow from p_date)::int - 1); n int;
  vac boolean := coalesce((select (valeur #>> '{}')::boolean from parametres where cle = 'edt_semaines_ab_vacances'), false);
begin
  ref := nullif(nullif(coalesce((select valeur #>> '{}' from parametres where cle = 'edt_semaine_a'), ''), 'null'), '')::date;
  if ref is null then
    ref := (select a.debut from annees_scolaires a where a.active order by a.debut desc limit 1);
    if ref is null then ref := (select a.debut from annees_scolaires a order by a.debut desc limit 1); end if;
  end if;
  if ref is null then return 'A'; end if;
  ref := ref - (extract(isodow from ref)::int - 1);
  if lun < ref then return 'A'; end if;
  if vac then
    n := (lun - ref) / 7;   -- toutes les semaines comptent, vacances comprises
  else
    select count(*) into n from generate_series(ref, lun - 7, interval '7 days') w(d)
     where exists (select 1 from generate_series(w.d, w.d + interval '4 days', interval '1 day') j(x) where not public.jour_ferme(j.x::date));
  end if;
  return case when n % 2 = 0 then 'A' else 'B' end;
end $$;
