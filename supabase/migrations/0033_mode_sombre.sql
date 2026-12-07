-- Mode d'affichage : clair, sombre ou automatique (selon l'appareil), gardé avec les autres réglages
-- d'apparence (reglages_utilisateur.accessibilite). Valeurs limitées à une liste fixe.
create or replace function public.accessibilite_regles() returns trigger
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
    elsif k = 'theme' then
      if jsonb_typeof(v) <> 'string' or (v #>> '{}') not in ('luqman', 'nuit', 'prune', 'ardoise', 'prairie') then raise exception 'Thème de couleurs inconnu.'; end if;
    elsif k = 'mode' then
      if jsonb_typeof(v) <> 'string' or (v #>> '{}') not in ('clair', 'sombre', 'auto') then raise exception 'Mode d''affichage inconnu.'; end if;
    elsif k = 'typo' then
      if jsonb_typeof(v) <> 'string' or (v #>> '{}') not in ('systeme', 'classique', 'lisible', 'arrondie') then raise exception 'Police inconnue.'; end if;
    else
      raise exception 'Réglage d''accessibilité inconnu : %.', k;
    end if;
  end loop;
  return new;
end $$;
revoke all on function public.accessibilite_regles() from public, anon, authenticated;
