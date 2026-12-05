-- 0060 : petits cadeaux (50, 100 et 250 FCFA) et classement du catalogue par valeur.
--  • Prix autorisés : multiple de 50 à partir de 50 FCFA (au lieu de multiple de 100 à partir de 100) ;
--    la part plateforme (20 %) reste entière : 50 → 10/40, 100 → 20/80, 250 → 50/200.
--  • Trois nouvelles entrées en tête de gamme ; `ordre` = rang par prix croissant (1..14), recalculé pour tout le catalogue.
--  • Les visuels correspondants sont dans public/cadeaux/{etoile,cerises,ourson}-{640,192}.webp.

alter table public.cadeaux_catalogue drop constraint cadeaux_catalogue_prix_xof_check;
alter table public.cadeaux_catalogue add constraint cadeaux_catalogue_prix_xof_check check (prix_xof >= 50 and prix_xof % 50 = 0);

insert into public.cadeaux_catalogue (code, nom, prix_xof, icone, ordre) values
  ('etoile', 'Étoile', 50, 'etoile', 0),
  ('cerises', 'Cerises', 100, 'cerises', 0),
  ('ourson', 'Ourson', 250, 'ourson', 0)
on conflict (code) do nothing;

-- Classement par valeur : rang = position par prix croissant (code en tie-breaker), idempotent.
update public.cadeaux_catalogue c set ordre = v.rang
  from (select id, row_number() over (order by prix_xof, code)::integer as rang from public.cadeaux_catalogue) v
  where v.id = c.id;

-- Administrateur : créer ou modifier une entrée du catalogue (règle de prix alignée sur la contrainte).
create or replace function public.admin_cadeau_sauver(p_id uuid default null, p_code text default null, p_nom text default null, p_prix integer default null, p_icone text default null, p_actif boolean default true, p_ordre integer default 0)
returns uuid language plpgsql security definer set search_path = '' as $$
declare code text := lower(btrim(coalesce(p_code, ''))); nom text := btrim(coalesce(p_nom, '')); icone text := lower(btrim(coalesce(p_icone, ''))); v_id uuid;
begin
  if not public.is_admin() then raise exception 'interdit'; end if;
  if code !~ '^[a-z0-9_]{2,32}$' then raise exception 'code_invalide'; end if;
  if char_length(nom) < 1 or char_length(nom) > 40 then raise exception 'nom_invalide'; end if;
  if p_prix is null or p_prix < 50 or p_prix % 50 <> 0 then raise exception 'prix_invalide'; end if;
  if icone !~ '^[a-z0-9_]{2,32}$' then raise exception 'icone_invalide'; end if;
  if p_id is null then
    insert into public.cadeaux_catalogue (code, nom, prix_xof, icone, actif, ordre) values (code, nom, p_prix, p_icone, p_actif, p_ordre) returning id into v_id;
    return v_id;
  end if;
  update public.cadeaux_catalogue set code = code, nom = nom, prix_xof = p_prix, icone = p_icone, actif = p_actif, ordre = p_ordre where id = p_id returning id into v_id;
  if v_id is null then raise exception 'inconnu'; end if;
  return v_id;
end $$;
revoke execute on function public.admin_cadeau_sauver(uuid, text, text, integer, text, boolean, integer) from public, anon;
grant execute on function public.admin_cadeau_sauver(uuid, text, text, integer, text, boolean, integer) to authenticated;
