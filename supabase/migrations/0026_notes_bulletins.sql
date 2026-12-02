-- Luqmân Campus — étape 10 : notes et bulletins (reprise des fonctions de Pronote).
-- 1) Calcul de la moyenne : devoir facultatif (compté seulement s'il monte la moyenne), bonus, malus, pondération
--    de la meilleure et de la plus mauvaise note, arrondi réglable, moyenne de référence (groupe ou classe).
-- 2) Sous-matières avec leur coefficient (ex. Français : grammaire, rédaction).
-- 3) Relevé de notes, séparé du bulletin, avec ses propres appréciations.
-- 4) Parcours éducatifs (avenir, citoyen, santé, éducation artistique et culturelle) et engagements de l'élève,
--    repris sur le bulletin (comme le bilan périodique du livret scolaire).
-- 5) Anciens bulletins (PDF des années précédentes) rangés par élève. Données fictives seulement avant l'étape 0b.
-- Après installation sur le projet de test : relancer supabase/dev_only/acces_libre.sql en entier.

-- ---------- Réglages (à valider avec le directeur, points 60 à 64) ----------
insert into public.parametres(cle, valeur, description) values
 ('moyenne_arrondi_pas', '0.01', 'Arrondi des moyennes : 0.01 (centième), 0.1 (dixième), 0.25 (quart de point), 0.5 (demi-point) ou 1 (point)'),
 ('moyenne_arrondi_mode', '"proche"', 'Arrondi au plus proche (proche) ou toujours vers le haut (superieur)'),
 ('moyenne_reference', '"groupe"', 'Moyenne de la classe affichée par matière : élèves de l''enseignement (groupe) ou tous les élèves de la classe dans cette matière (classe)'),
 ('releve_appreciation_longueur_max', '300', 'Longueur maximale d''une appréciation du relevé de notes'),
 ('bulletin_afficher_parcours', 'true', 'Afficher les parcours éducatifs sur le bulletin'),
 ('bulletin_afficher_engagements', 'true', 'Afficher les engagements de l''élève sur le bulletin'),
 ('engagements_types', '["Délégué de classe","Délégué suppléant","Éco-délégué","Membre du conseil de la vie collégienne","Membre du conseil d''administration","Tuteur ou tutrice d''un camarade","Autre engagement"]', 'Engagements proposés'),
 ('dictee_vocale_active', 'false', 'Dictée vocale des appréciations (le son peut passer par le service de reconnaissance vocale du navigateur : à valider avec le DPD)')
on conflict (cle) do nothing;

-- Arrondi d'une moyenne selon les réglages. Valeur de réglage illisible : arrondi au centième.
create function public.arrondir_moyenne(m numeric) returns numeric
language sql stable security definer set search_path = public as $$
  with s as (
    select case when v.pas in (0.01, 0.1, 0.25, 0.5, 1) then v.pas else 0.01 end as pas, v.mode
    from (select (select case when valeur #>> '{}' ~ '^[0-9]+(\.[0-9]+)?$' then (valeur #>> '{}')::numeric end
                  from parametres where cle = 'moyenne_arrondi_pas') as pas,
                 coalesce((select valeur #>> '{}' from parametres where cle = 'moyenne_arrondi_mode'), 'proche') as mode) v)
  select case when m is null then null
              when s.mode = 'superieur' then round(ceil(round(m / s.pas, 6)) * s.pas, 2)
              else round(round(m / s.pas) * s.pas, 2) end
  from s
$$;

-- ---------- Sous-matières ----------
create table public.sous_matieres (
  id uuid primary key default gen_random_uuid(),
  enseignement_id uuid not null references public.enseignements(id) on delete cascade,
  libelle text not null check (length(btrim(libelle)) between 1 and 60),
  coefficient numeric(4,2) not null default 1 check (coefficient > 0 and coefficient <= 20),
  ordre smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (enseignement_id, libelle)
);

-- ---------- Évaluation : façon de compter, sous-matière ----------
alter table public.evaluations
  add column mode text not null default 'normal' check (mode in ('normal', 'facultatif', 'bonus', 'malus')),
  add column sous_matiere_id uuid references public.sous_matieres(id) on delete set null;

-- Pondération de la meilleure et de la plus mauvaise note (1 = rien de particulier ; 0 = la plus mauvaise note est ignorée).
alter table public.enseignements
  add column coef_meilleure numeric(3,2) not null default 1 check (coef_meilleure > 0 and coef_meilleure <= 5),
  add column coef_pire numeric(3,2) not null default 1 check (coef_pire >= 0 and coef_pire <= 5);

-- Une période est figée pour une classe si elle est verrouillée ou si le bulletin de la classe est validé.
create function public.periode_figee(p_classe uuid, p_periode uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.periode_est_verrouillee(p_periode)
      or coalesce((select statut from bulletins_periode where classe_id = p_classe and periode_id = p_periode), 'ouvert') <> 'ouvert'
$$;
-- Le calcul d'un enseignement ne change plus (sauf direction) dès qu'il a des évaluations dans une période figée :
-- sinon les moyennes déjà publiées changeraient. p_sm : limiter à une sous-matière.
create function public.calcul_ens_fige(p_ens uuid, p_sm uuid default null) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from evaluations ev join enseignements en on en.id = ev.enseignement_id
                 where ev.enseignement_id = p_ens and (p_sm is null or ev.sous_matiere_id = p_sm)
                   and public.periode_figee(en.classe_id, ev.periode_id))
$$;

create function public.sous_matiere_regles() returns trigger
language plpgsql security definer set search_path = public as $$
declare ens uuid := case when tg_op = 'DELETE' then old.enseignement_id else new.enseignement_id end;
begin
  if tg_op = 'UPDATE' and new.enseignement_id is distinct from old.enseignement_id then
    raise exception 'Une sous-matière ne change pas d''enseignement.';
  end if;
  if ((tg_op = 'UPDATE' and new.coefficient is distinct from old.coefficient) or tg_op = 'DELETE')
     and public.calcul_ens_fige(ens, case when tg_op = 'DELETE' then old.id else new.id end) and not public.est_admin() then
    raise exception 'Période verrouillée ou bulletin validé : seule la direction peut encore changer le calcul de cette matière.';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  new.libelle := btrim(new.libelle);
  return new;
end $$;
create trigger sous_matiere_regles before insert or update or delete on public.sous_matieres
  for each row execute function public.sous_matiere_regles();

create function public.evaluation_sous_matiere_ok() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.sous_matiere_id is not null and not exists (select 1 from sous_matieres s where s.id = new.sous_matiere_id and s.enseignement_id = new.enseignement_id) then
    raise exception 'Cette sous-matière n''appartient pas à cette matière.';
  end if;
  return new;
end $$;
create trigger evaluation_sous_matiere_ok before insert or update of sous_matiere_id, enseignement_id on public.evaluations
  for each row execute function public.evaluation_sous_matiere_ok();

-- Bulletin validé (période non verrouillée) : ce qui change la moyenne d'une évaluation ne bouge plus, sauf pour la direction.
-- (Le verrouillage de la période est déjà contrôlé par la règle des évaluations, étape 3.)
create function public.evaluation_bulletin_fige() returns trigger
language plpgsql security definer set search_path = public as $$
declare cl uuid;
begin
  if public.est_admin() then return case when tg_op = 'DELETE' then old else new end; end if;
  select classe_id into cl from enseignements where id = case when tg_op = 'DELETE' then old.enseignement_id else new.enseignement_id end;
  if tg_op = 'DELETE' then
    if public.periode_figee(cl, old.periode_id) then raise exception 'Bulletin validé : seule la direction peut encore supprimer cette évaluation.'; end if;
    return old;
  end if;
  if (new.mode, new.sous_matiere_id, new.coefficient, new.bareme, new.date_eval, new.periode_id) is distinct from (old.mode, old.sous_matiere_id, old.coefficient, old.bareme, old.date_eval, old.periode_id)
     and (public.periode_figee(cl, old.periode_id) or public.periode_figee(cl, new.periode_id)) then
    raise exception 'Bulletin validé : seule la direction peut encore changer le calcul de cette évaluation.';
  end if;
  return new;
end $$;
create trigger evaluation_bulletin_fige before update or delete on public.evaluations
  for each row execute function public.evaluation_bulletin_fige();

-- Pondération de la meilleure et de la plus mauvaise note : le professeur de la matière (ou la direction).
create function public.regler_calcul_enseignement(p_ens uuid, p_meilleure numeric, p_pire numeric) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.peut_noter(p_ens) then raise exception 'Réservé au professeur de cette matière et à la direction.'; end if;
  if public.calcul_ens_fige(p_ens) and not public.est_admin() then
    raise exception 'Période verrouillée ou bulletin validé : seule la direction peut encore changer le calcul de cette matière.';
  end if;
  if p_meilleure is null or p_pire is null or p_meilleure <= 0 or p_meilleure > 5 or p_pire < 0 or p_pire > 5 then
    raise exception 'Coefficients : meilleure note plus de 0 et jusqu''à 5, plus mauvaise note entre 0 et 5.';
  end if;
  update enseignements set coef_meilleure = p_meilleure, coef_pire = p_pire where id = p_ens;
end $$;

-- ---------- Calcul des moyennes ----------
-- Par élève, enseignement et sous-matière (vide = évaluations sans sous-matière). Notes ramenées sur 20.
--  * normal : comptée (« non rendu » = 0 selon le réglage ; absent et dispensé ignorés).
--  * facultatif : comptée seulement si elle monte la moyenne (on garde les meilleures tant qu'elles la montent).
--  * bonus : les points au-dessus de 10 s'ajoutent ; malus : les points sous 10 se retirent ;
--    multipliés par le coefficient du devoir et divisés par la somme des coefficients comptés. Résultat entre 0 et 20.
--  * meilleure / plus mauvaise note (devoirs normaux, au moins 2 notes) : leur coefficient est multiplié par le réglage de la matière.
create function public.calcul_moyennes_parts(p_classe uuid, p_periode uuid)
returns table (eleve_id uuid, enseignement_id uuid, sous_matiere_id uuid, moy numeric, nb int)
language sql stable security definer set search_path = public as $$
  with reg as (select coalesce((select (valeur #>> '{}')::boolean from parametres where cle = 'note_non_rendu_compte_zero'), true) as zero),
  b as (
    select n.id, n.eleve_id, ev.enseignement_id, ev.sous_matiere_id as sm, ev.mode, (n.statut = 'note') as vraie,
           case when n.statut = 'note' then n.valeur / ev.bareme * 20 else 0 end as x, ev.coefficient as w
    from reg, notes n
    join evaluations ev on ev.id = n.evaluation_id
    join enseignements en on en.id = ev.enseignement_id and en.classe_id = p_classe
    join eleves e on e.id = n.eleve_id and e.classe_id = p_classe and e.deleted_at is null
    where (p_periode is null or ev.periode_id = p_periode)
      and (n.statut = 'note' or (n.statut = 'non_rendu' and reg.zero and ev.mode = 'normal'))),
  r as (
    select b.*,
           count(*) filter (where b.mode = 'normal' and b.vraie) over (partition by b.eleve_id, b.enseignement_id) as nb_vraies,
           case when b.mode = 'normal' and b.vraie then row_number() over (partition by b.eleve_id, b.enseignement_id, (b.mode = 'normal' and b.vraie) order by b.x desc, b.id) end as rg_haut,
           case when b.mode = 'normal' and b.vraie then row_number() over (partition by b.eleve_id, b.enseignement_id, (b.mode = 'normal' and b.vraie) order by b.x asc, b.id desc) end as rg_bas
    from b),
  p as (
    select r.id, r.eleve_id, r.enseignement_id, r.sm, r.mode, r.x, r.w,
           r.w * case when r.nb_vraies >= 2 and r.rg_haut = 1 then en.coef_meilleure
                      when r.nb_vraies >= 2 and r.rg_bas = 1 then en.coef_pire else 1 end as w2
    from r join enseignements en on en.id = r.enseignement_id),
  parts as (select p.eleve_id, p.enseignement_id, p.sm from p group by 1, 2, 3),
  base as (
    select p.eleve_id, p.enseignement_id, p.sm, sum(p.x * p.w2) as s, sum(p.w2) as w, count(*)::int as nb
    from p where p.mode = 'normal' group by 1, 2, 3),
  fac as (
    select p.eleve_id, p.enseignement_id, p.sm,
           sum(p.x * p.w) over f as cs, sum(p.w) over f as cw, row_number() over f as k
    from p where p.mode = 'facultatif'
    window f as (partition by p.eleve_id, p.enseignement_id, p.sm order by p.x desc, p.id rows between unbounded preceding and current row)),
  cand as (
    select pa.eleve_id, pa.enseignement_id, pa.sm, 0::bigint as k, bs.s / nullif(bs.w, 0) as m, bs.w as ww
    from parts pa left join base bs on bs.eleve_id = pa.eleve_id and bs.enseignement_id = pa.enseignement_id and bs.sm is not distinct from pa.sm
    union all
    select f.eleve_id, f.enseignement_id, f.sm, f.k, (coalesce(bs.s, 0) + f.cs) / nullif(coalesce(bs.w, 0) + f.cw, 0), coalesce(bs.w, 0) + f.cw
    from fac f left join base bs on bs.eleve_id = f.eleve_id and bs.enseignement_id = f.enseignement_id and bs.sm is not distinct from f.sm),
  best as (
    select distinct on (c.eleve_id, c.enseignement_id, c.sm) c.eleve_id, c.enseignement_id, c.sm, c.k, c.m, c.ww
    from cand c where c.m is not null
    order by c.eleve_id, c.enseignement_id, c.sm, c.m desc, c.k),
  bm as (
    select p.eleve_id, p.enseignement_id, p.sm,
           sum(case when p.mode = 'bonus' then greatest(p.x - 10, 0) * p.w else -greatest(10 - p.x, 0) * p.w end) as pts, count(*)::int as nb
    from p where p.mode in ('bonus', 'malus') group by 1, 2, 3)
  select bt.eleve_id, bt.enseignement_id, bt.sm,
         least(20::numeric, greatest(0::numeric, bt.m + coalesce(bm.pts, 0) / bt.ww)),
         (coalesce(bs.nb, 0) + bt.k + coalesce(bm.nb, 0))::int
  from best bt
  left join base bs on bs.eleve_id = bt.eleve_id and bs.enseignement_id = bt.enseignement_id and bs.sm is not distinct from bt.sm
  left join bm on bm.eleve_id = bt.eleve_id and bm.enseignement_id = bt.enseignement_id and bm.sm is not distinct from bt.sm
$$;

-- Moyenne d'un enseignement : moyenne des sous-matières pondérée par leur coefficient (les évaluations sans
-- sous-matière comptent comme une partie de coefficient 1), puis arrondie selon le réglage.
-- Même signature qu'avant : les moyennes, bulletins et conseils de classe s'appuient dessus.
create or replace function public.calcul_moyennes_ens(p_classe uuid, p_periode uuid)
returns table (eleve_id uuid, enseignement_id uuid, moy numeric, nb int)
language sql stable security definer set search_path = public as $$
  select x.eleve_id, x.enseignement_id,
         public.arrondir_moyenne(sum(x.moy * coalesce(s.coefficient, 1)) / sum(coalesce(s.coefficient, 1))),
         sum(x.nb)::int
  from public.calcul_moyennes_parts(p_classe, p_periode) x
  left join sous_matieres s on s.id = x.sous_matiere_id
  group by x.eleve_id, x.enseignement_id
$$;

-- Clé de la moyenne de référence : l'enseignement (groupe) ou la matière dans la classe.
create function public.cle_reference(p_ens uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select case when coalesce((select valeur #>> '{}' from parametres where cle = 'moyenne_reference'), 'groupe') = 'classe'
              then (select matiere_id from enseignements where id = p_ens) else p_ens end
$$;

create or replace function public.moyennes_matieres(p_classe uuid, p_periode uuid default null)
returns table (eleve_id uuid, enseignement_id uuid, matiere_id uuid, moyenne numeric, nb_notes int,
               moyenne_classe numeric, minimum numeric, maximum numeric)
language sql stable security definer set search_path = public as $$
  with x as (select y.*, public.cle_reference(y.enseignement_id) as ref from public.calcul_moyennes_ens(p_classe, p_periode) y where y.moy is not null),
  st as (select x.eleve_id, x.enseignement_id, en.matiere_id, round(x.moy, 2) as moyenne, x.nb,
                round(avg(x.moy) over (partition by x.ref), 2) as moyenne_classe,
                round(min(x.moy) over (partition by x.ref), 2) as minimum,
                round(max(x.moy) over (partition by x.ref), 2) as maximum
         from x join enseignements en on en.id = x.enseignement_id)
  -- statistiques de classe calculées sur tous les élèves, puis filtre de droits sur les lignes
  select st.* from st where public.voit_notes_ens(st.enseignement_id)
$$;

create or replace function public.moyennes_generales(p_classe uuid, p_periode uuid default null)
returns table (eleve_id uuid, moyenne numeric, nb_matieres int, rang int,
               moyenne_classe numeric, minimum numeric, maximum numeric)
language sql stable security definer set search_path = public as $$
  with g as (
    select x.eleve_id, public.arrondir_moyenne(sum(x.moy * en.coefficient) / sum(en.coefficient)) as m, count(*)::int as nb
    from public.calcul_moyennes_ens(p_classe, p_periode) x
    join enseignements en on en.id = x.enseignement_id
    where x.moy is not null
    group by x.eleve_id)
  select g.eleve_id, g.m, g.nb, (rank() over (order by g.m desc))::int,
         round(avg(g.m) over (), 2), round(min(g.m) over (), 2), round(max(g.m) over (), 2)
  from g
  where public.voit_toute_la_classe(p_classe)
  order by 4, 1
$$;

-- ---------- Relevé de notes : appréciations du relevé ----------
create table public.appreciations_releve (
  id uuid primary key default gen_random_uuid(),
  eleve_id uuid not null references public.eleves(id) on delete cascade,
  enseignement_id uuid not null references public.enseignements(id) on delete cascade,
  periode_id uuid not null references public.periodes(id) on delete cascade,
  texte text not null check (length(btrim(texte)) > 0),
  auteur_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (eleve_id, enseignement_id, periode_id)
);

create function public.appreciation_releve_regles() returns trigger
language plpgsql security definer set search_path = public as $$
declare per uuid := case when tg_op = 'DELETE' then old.periode_id else new.periode_id end; maxl int;
begin
  if public.periode_est_verrouillee(per) and not public.est_admin() then
    raise exception 'Période verrouillée : seule la direction peut encore modifier le relevé.';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  if tg_op = 'UPDATE' and (new.eleve_id, new.enseignement_id, new.periode_id) is distinct from (old.eleve_id, old.enseignement_id, old.periode_id) then
    raise exception 'Modification interdite : élève, matière et période ne changent pas.';
  end if;
  if not exists (select 1 from eleves e join enseignements en on en.classe_id = e.classe_id
                 where e.id = new.eleve_id and en.id = new.enseignement_id and e.deleted_at is null) then
    raise exception 'Cet élève n''est pas dans la classe de cet enseignement.';
  end if;
  new.texte := btrim(new.texte);
  maxl := coalesce((select (valeur #>> '{}')::int from parametres where cle = 'releve_appreciation_longueur_max'), 300);
  if length(new.texte) > maxl then raise exception 'Texte trop long : % caractères maximum.', maxl; end if;
  return new;
end $$;
create trigger appreciation_releve_regles before insert or update or delete on public.appreciations_releve
  for each row execute function public.appreciation_releve_regles();

-- ---------- Parcours éducatifs et engagements ----------
create table public.parcours_eleves (
  id uuid primary key default gen_random_uuid(),
  eleve_id uuid not null references public.eleves(id) on delete cascade,
  periode_id uuid not null references public.periodes(id) on delete cascade,
  parcours text not null check (parcours in ('avenir', 'citoyen', 'sante', 'eac')),
  intitule text not null check (length(btrim(intitule)) between 1 and 150),
  detail text check (detail is null or length(detail) <= 600),
  auteur_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index parcours_eleve on public.parcours_eleves (eleve_id, periode_id);

create table public.engagements_eleves (
  id uuid primary key default gen_random_uuid(),
  eleve_id uuid not null references public.eleves(id) on delete cascade,
  annee_id uuid references public.annees_scolaires(id) on delete cascade,
  type text not null check (length(btrim(type)) between 1 and 80),
  detail text check (detail is null or length(detail) <= 300),
  debut date not null default ((now() at time zone 'Europe/Paris')::date),   -- repris sur les bulletins des périodes qui finissent après
  auteur_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index engagements_unique on public.engagements_eleves (eleve_id, annee_id, type, coalesce(detail, ''));

-- Parcours : figés avec le bulletin (bulletin validé ou période verrouillée : direction seulement).
create function public.parcours_regles() returns trigger
language plpgsql security definer set search_path = public as $$
declare el uuid := case when tg_op = 'DELETE' then old.eleve_id else new.eleve_id end;
        per uuid := case when tg_op = 'DELETE' then old.periode_id else new.periode_id end; st text;
begin
  st := coalesce((select b.statut from bulletins_periode b join eleves e on e.classe_id = b.classe_id where e.id = el and b.periode_id = per), 'ouvert');
  if (st <> 'ouvert' or public.periode_est_verrouillee(per)) and not public.est_admin() then
    raise exception 'Bulletin validé ou période verrouillée : seule la direction peut encore modifier.';
  end if;
  if tg_op = 'UPDATE' and (new.eleve_id is distinct from old.eleve_id or new.periode_id is distinct from old.periode_id) then
    raise exception 'Modification interdite : élève et période ne changent pas.';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  new.intitule := btrim(new.intitule); new.detail := nullif(btrim(coalesce(new.detail, '')), '');
  return new;
end $$;
create trigger parcours_regles before insert or update or delete on public.parcours_eleves
  for each row execute function public.parcours_regles();

-- Un engagement apparaît sur les bulletins des périodes de son année qui finissent après sa date de début :
-- si l'un d'eux est figé (période verrouillée ou bulletin validé), seule la direction peut l'ajouter, le modifier ou le retirer.
create function public.engagement_fige(p_eleve uuid, p_annee uuid, p_debut date) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from periodes p join eleves e on e.id = p_eleve
                 where p.annee_id = p_annee and p.fin >= p_debut and public.periode_figee(e.classe_id, p.id))
$$;
create function public.engagement_regles() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and new.eleve_id is distinct from old.eleve_id then raise exception 'Modification interdite : l''élève ne change pas.'; end if;
  if tg_op in ('UPDATE', 'DELETE') and public.engagement_fige(old.eleve_id, old.annee_id, old.debut) and not public.est_admin() then
    raise exception 'Bulletin validé ou période verrouillée : seule la direction peut encore modifier cet engagement.';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  if new.annee_id is null then new.annee_id := (select id from annees_scolaires where active limit 1); end if;
  if new.annee_id is null then raise exception 'Aucune année scolaire active.'; end if;
  if public.engagement_fige(new.eleve_id, new.annee_id, new.debut) and not public.est_admin() then
    raise exception 'Bulletin validé ou période verrouillée : seule la direction peut encore ajouter cet engagement à cette date.';
  end if;
  new.type := btrim(new.type); new.detail := nullif(btrim(coalesce(new.detail, '')), '');
  return new;
end $$;
create trigger engagement_regles before insert or update or delete on public.engagements_eleves
  for each row execute function public.engagement_regles();

-- Engagements : vie scolaire (CPE, assistants d'éducation), direction, professeur principal de l'élève.
create function public.peut_engagement(p_eleve uuid) returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  return public.est_vie_scolaire()
      or (public.est_personnel() and exists (select 1 from eleves e join classes c on c.id = e.classe_id
                                             where e.id = p_eleve and c.prof_principal_id = auth.uid()));
end $$;

-- ---------- Anciens bulletins (PDF), rangés par élève ----------
create table public.anciens_bulletins (
  id uuid primary key default gen_random_uuid(),
  eleve_id uuid not null references public.eleves(id) on delete cascade,
  annee text not null check (annee ~ '^\d{4}-\d{4}$'),
  libelle text not null check (length(btrim(libelle)) between 1 and 80),
  nom text not null check (length(btrim(nom)) between 1 and 200 and nom !~ '[/\\<>"]'),
  taille integer not null check (taille between 1 and 1500000),
  contenu text not null check (length(contenu) <= 2100000 and left(contenu, 5) = 'JVBER' and contenu ~ '^[A-Za-z0-9+/]+=*$'),  -- PDF en base 64
  auteur_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index anciens_bulletins_eleve on public.anciens_bulletins (eleve_id);

-- Qui consulte les anciens bulletins : direction, CPE, professeur principal de l'élève.
create function public.voit_anciens_bulletins(p_eleve uuid) returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  return public.est_cpe()
      or (public.est_personnel() and exists (select 1 from eleves e join classes c on c.id = e.classe_id
                                             where e.id = p_eleve and c.prof_principal_id = auth.uid()));
end $$;

-- ---------- Auteur, horodatage, audit, RLS ----------
do $$
declare t text;
begin
  foreach t in array array['appreciations_releve', 'parcours_eleves', 'engagements_eleves', 'anciens_bulletins'] loop
    execute format('create trigger forcer_auteur_%1$s before insert or update on public.%1$s
                    for each row execute function public.forcer_auteur()', t);
  end loop;
  foreach t in array array['sous_matieres', 'appreciations_releve', 'parcours_eleves', 'engagements_eleves', 'anciens_bulletins'] loop
    execute format('create trigger horodater_%1$s before insert or update on public.%1$s
                    for each row execute function public.horodater()', t);
    execute format('alter table public.%1$s enable row level security', t);
  end loop;
  -- Journal d'audit (pas pour les anciens bulletins : le contenu du PDF n'est pas recopié dans le journal).
  foreach t in array array['sous_matieres', 'appreciations_releve', 'parcours_eleves', 'engagements_eleves'] loop
    execute format('create trigger auditer_%1$s after insert or update or delete on public.%1$s
                    for each row execute function public.auditer()', t);
  end loop;
end $$;

create policy sous_matieres_lecture on public.sous_matieres for select using (public.est_personnel());
create policy sous_matieres_ecriture on public.sous_matieres for all using (public.peut_noter(enseignement_id)) with check (public.peut_noter(enseignement_id));

create policy releve_lecture on public.appreciations_releve for select using (public.voit_notes_ens(enseignement_id));
create policy releve_ecriture on public.appreciations_releve for all using (public.peut_noter(enseignement_id)) with check (public.peut_noter(enseignement_id));

create policy parcours_lecture on public.parcours_eleves for select using (public.voit_suivi_eleve(eleve_id));
create policy parcours_ajout on public.parcours_eleves for insert with check (public.est_personnel() and public.voit_suivi_eleve(eleve_id));
create policy parcours_modif on public.parcours_eleves for update
  using ((auteur_id = auth.uid() and public.est_personnel()) or public.est_admin())
  with check ((auteur_id = auth.uid() and public.est_personnel()) or public.est_admin());
create policy parcours_suppr on public.parcours_eleves for delete using ((auteur_id = auth.uid() and public.est_personnel()) or public.est_admin());

create policy engagements_lecture on public.engagements_eleves for select using (public.voit_suivi_eleve(eleve_id));
create policy engagements_ecriture on public.engagements_eleves for all using (public.peut_engagement(eleve_id)) with check (public.peut_engagement(eleve_id));

create policy anciens_lecture on public.anciens_bulletins for select using (public.voit_anciens_bulletins(eleve_id));
create policy anciens_ajout on public.anciens_bulletins for insert with check (public.est_admin());
create policy anciens_suppr on public.anciens_bulletins for delete using (public.est_admin());

revoke all on public.sous_matieres, public.appreciations_releve, public.parcours_eleves, public.engagements_eleves, public.anciens_bulletins from anon;
grant select, insert, update, delete on public.sous_matieres, public.appreciations_releve, public.parcours_eleves, public.engagements_eleves to authenticated;
grant select, insert, delete on public.anciens_bulletins to authenticated;

-- ---------- Données des bulletins (redéfinie) : sous-matières, parcours, engagements, arrondi, moyenne de référence ----------
create or replace function public.donnees_bulletins(p_classe uuid, p_periode uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare per public.periodes; cl public.classes; midi time; rang boolean; ref_classe boolean; res jsonb;
begin
  if not public.voit_toute_la_classe(p_classe) then
    raise exception 'Les bulletins sont réservés au professeur principal et à la direction.';
  end if;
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
         from public.bilan_competences(p_classe, p_periode) b join competences k on k.id = b.competence_id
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
      where e.classe_id = p_classe and e.deleted_at is null), '[]'::jsonb)
  ) into res;
  return res;
end $$;

-- ---------- Relevé de notes d'une classe pour une période ----------
-- Toutes les notes, par matière (et sous-matière), avec la moyenne de l'élève, celle de la classe et l'appréciation du relevé.
-- Même accès que les bulletins (professeur principal, direction, ou tout le personnel si le réglage l'ouvre).
create function public.donnees_releve(p_classe uuid, p_periode uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare per public.periodes; cl public.classes; ref_classe boolean; res jsonb;
begin
  if not public.voit_toute_la_classe(p_classe) then
    raise exception 'Le relevé de notes est réservé au professeur principal et à la direction.';
  end if;
  select * into per from periodes where id = p_periode;
  select * into cl from classes where id = p_classe;
  if per.id is null or cl.id is null then raise exception 'Classe ou période introuvable'; end if;
  ref_classe := coalesce((select valeur #>> '{}' from parametres where cle = 'moyenne_reference'), 'groupe') = 'classe';

  with mm as (select * from public.calcul_moyennes_ens(p_classe, p_periode)),
  sp as (select * from public.calcul_moyennes_parts(p_classe, p_periode) where sous_matiere_id is not null),
  st as (select en.id as enseignement_id, avg(x.moy) a
         from enseignements en
         join enseignements e2 on e2.classe_id = en.classe_id and (e2.id = en.id or (ref_classe and e2.matiere_id = en.matiere_id))
         join mm x on x.enseignement_id = e2.id and x.moy is not null
         where en.classe_id = p_classe group by en.id),
  gen as (select x.eleve_id, public.arrondir_moyenne(sum(x.moy * en.coefficient) / sum(en.coefficient)) m
          from mm x join enseignements en on en.id = x.enseignement_id where x.moy is not null group by x.eleve_id),
  evs as (select ev.*, (select round(avg(n.valeur / ev.bareme * 20), 2) from notes n join eleves e on e.id = n.eleve_id and e.deleted_at is null and e.classe_id = p_classe
                        where n.evaluation_id = ev.id and n.statut = 'note') as moy_classe
          from evaluations ev join enseignements en on en.id = ev.enseignement_id
          where en.classe_id = p_classe and ev.periode_id = p_periode)
  select jsonb_build_object(
    'etablissement', jsonb_build_object(
       'nom', coalesce((select valeur #>> '{}' from parametres where cle = 'etablissement_nom'), ''),
       'adresse', coalesce((select valeur #>> '{}' from parametres where cle = 'etablissement_adresse'), '')),
    'classe', jsonb_build_object('id', cl.id, 'nom', cl.nom,
       'prof_principal', (select p.prenom || ' ' || p.nom from profils p where p.id = cl.prof_principal_id)),
    'periode', jsonb_build_object('id', per.id, 'libelle', per.libelle, 'debut', per.debut, 'fin', per.fin,
       'annee', (select libelle from annees_scolaires where id = per.annee_id)),
    'moyenne_classe', (select round(avg(m), 2) from gen),
    'enseignements', coalesce((select jsonb_agg(jsonb_build_object(
        'id', en.id, 'matiere', m.nom, 'coefficient', en.coefficient,
        'professeur', (select p.prenom || ' ' || p.nom from profils p where p.id = en.professeur_id),
        'moyenne_classe', round(s.a, 2),
        'sous_matieres', coalesce((select jsonb_agg(jsonb_build_object('id', sm.id, 'libelle', sm.libelle, 'coefficient', sm.coefficient) order by sm.ordre, sm.libelle)
                                   from sous_matieres sm where sm.enseignement_id = en.id), '[]'::jsonb),
        'evaluations', coalesce((select jsonb_agg(jsonb_build_object('id', v.id, 'titre', v.titre, 'date', v.date_eval, 'bareme', v.bareme,
                                   'coefficient', v.coefficient, 'mode', v.mode, 'sous_matiere_id', v.sous_matiere_id, 'moyenne_classe', v.moy_classe) order by v.date_eval, v.titre)
                                 from evs v where v.enseignement_id = en.id), '[]'::jsonb)) order by m.nom)
      from enseignements en join matieres m on m.id = en.matiere_id
      left join st s on s.enseignement_id = en.id
      where en.classe_id = p_classe), '[]'::jsonb),
    'eleves', coalesce((select jsonb_agg(jsonb_build_object(
        'id', e.id, 'nom', e.nom, 'prenom', e.prenom, 'moyenne', g.m,
        'notes', coalesce((select jsonb_object_agg(n.evaluation_id::text, jsonb_build_object('statut', n.statut, 'valeur', n.valeur))
                           from notes n join evs v on v.id = n.evaluation_id where n.eleve_id = e.id), '{}'::jsonb),
        'resultats', coalesce((select jsonb_object_agg(en.id::text, jsonb_build_object('moyenne', x.moy, 'appreciation', a.texte,
                         'sous', coalesce((select jsonb_object_agg(z.sous_matiere_id::text, public.arrondir_moyenne(z.moy)) from sp z
                                           where z.eleve_id = e.id and z.enseignement_id = en.id), '{}'::jsonb)))
                      from enseignements en
                      left join mm x on x.enseignement_id = en.id and x.eleve_id = e.id
                      left join appreciations_releve a on a.enseignement_id = en.id and a.eleve_id = e.id and a.periode_id = p_periode
                      where en.classe_id = p_classe), '{}'::jsonb)) order by e.nom, e.prenom)
      from eleves e left join gen g on g.eleve_id = e.id
      where e.classe_id = p_classe and e.deleted_at is null), '[]'::jsonb)
  ) into res;
  return res;
end $$;

-- ---------- Conservation : les nouvelles tables entrent dans la purge ----------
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
   ('vie_scolaire', 'absences_prevues', 't.fin < $1'),
   ('vie_scolaire', 'coffre_telephone', 't.jour < $1'),
   ('vie_scolaire', 'seances_retenue', 't.fin < $1'),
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
   ('eleves_partis', 'eleves', 't.deleted_at < $1'),
   ('journal', 'journal_audit', 't.horodatage < $1')
$$;

-- ---------- Droits sur les fonctions ----------
revoke all on function public.calcul_moyennes_parts(uuid, uuid), public.sous_matiere_regles(), public.evaluation_sous_matiere_ok(), public.evaluation_bulletin_fige(),
  public.appreciation_releve_regles(), public.parcours_regles(), public.engagement_regles() from public, anon, authenticated;
revoke all on function public.arrondir_moyenne(numeric), public.calcul_ens_fige(uuid, uuid), public.cle_reference(uuid), public.periode_figee(uuid, uuid), public.engagement_fige(uuid, uuid, date),
  public.regler_calcul_enseignement(uuid, numeric, numeric), public.peut_engagement(uuid), public.voit_anciens_bulletins(uuid),
  public.donnees_releve(uuid, uuid) from public, anon;
grant execute on function public.arrondir_moyenne(numeric), public.calcul_ens_fige(uuid, uuid), public.cle_reference(uuid), public.periode_figee(uuid, uuid), public.engagement_fige(uuid, uuid, date),
  public.regler_calcul_enseignement(uuid, numeric, numeric), public.peut_engagement(uuid), public.voit_anciens_bulletins(uuid),
  public.donnees_releve(uuid, uuid) to authenticated;
