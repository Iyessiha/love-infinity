-- 0027 : pays du membre (inscription ouverte à tous les pays) — affiché avec la ville, filtrable dans Découvrir.

alter table public.profiles add column if not exists pays text not null default 'CI';
alter table public.profiles drop constraint if exists profiles_pays_format;
alter table public.profiles add constraint profiles_pays_format check (pays ~ '^[A-Z]{2}$');
update public.profiles set pays = phone_country where phone_country ~ '^[A-Z]{2}$' and pays = 'CI';
grant update (pays) on public.profiles to authenticated;

-- Découvrir : nouveau filtre p_pays, colonne pays, et priorité aux membres du même pays que moi.
drop function if exists public.decouvrir(integer,integer,integer,text,text,integer,integer,text,text,text,integer);
create or replace function public.decouvrir(
  p_limit integer default 10, p_age_min integer default 18, p_age_max integer default 99,
  p_ville text default null, p_intention text default null, p_taille_min integer default null, p_taille_max integer default null,
  p_etudes text default null, p_enfants text default null, p_religion text default null, p_verif_min integer default null,
  p_pays text default null)
returns table(id uuid, prenom text, age integer, ville text, bio text, intention text, profession text, interets text[], langues text[],
              verification_level integer, photo_path text, taille_cm integer, etudes text, photos text[], membre_depuis timestamptz,
              theme text, prompts jsonb, premium boolean, pays text)
language sql stable security definer set search_path to '' as $$
  with moi as (select me.*, public.est_premium(me.id) as prem from public.profiles me where me.id = auth.uid() and me.account_status = 'active')
  select p.id, p.prenom, extract(year from age(p.birth_date))::int, p.ville, p.bio, p.intention, p.profession,
         p.interets, p.langues, p.verification_level,
         (select pp.path from public.profile_photos pp where pp.user_id = p.id order by pp.position limit 1),
         p.taille_cm, p.etudes,
         coalesce((select array_agg(pp.path order by pp.position) from public.profile_photos pp where pp.user_id = p.id), '{}'),
         p.created_at,
         case when public.est_premium(p.id) then p.theme else 'classique' end,
         p.prompts,
         public.est_premium(p.id),
         p.pays
  from moi me
  join public.profiles p on p.id <> me.id
  where p.account_status = 'active' and not p.en_pause and p.genre = me.recherche and p.recherche = me.genre
    and extract(year from age(p.birth_date)) between greatest(p_age_min, 18) and least(p_age_max, 99)
    and (nullif(btrim(p_ville), '') is null or p.ville ilike '%' || btrim(p_ville) || '%')
    and (nullif(btrim(p_pays), '') is null or p.pays = upper(btrim(p_pays)))
    and (nullif(p_intention, '') is null or p.intention = p_intention)
    and (not me.prem or (
          (p_taille_min is null or p.taille_cm >= p_taille_min)
      and (p_taille_max is null or p.taille_cm <= p_taille_max)
      and (nullif(p_etudes, '') is null or p.etudes = p_etudes)
      and (nullif(p_enfants, '') is null or p.enfants = p_enfants)
      and (nullif(p_religion, '') is null or p.religion = p_religion)
      and (p_verif_min is null or p.verification_level >= p_verif_min)))
    and not exists (select 1 from public.swipes s where s.from_user = me.id and s.to_user = p.id)
    and not exists (select 1 from public.blocks b where (b.blocker = me.id and b.blocked = p.id) or (b.blocker = p.id and b.blocked = me.id))
  order by exists (select 1 from public.boosts bo where bo.user_id = p.id and bo.fin > now()) desc,
           (p.pays = me.pays) desc, public.est_premium(p.id) desc, p.verification_level desc, random()
  limit least(greatest(p_limit, 1), 20)
$$;
revoke execute on function public.decouvrir(integer,integer,integer,text,text,integer,integer,text,text,text,integer,text) from public, anon;
grant execute on function public.decouvrir(integer,integer,integer,text,text,integer,integer,text,text,text,integer,text) to authenticated;

-- Sélection VIP : colonne pays
drop function if exists public.selection_vip(integer);
create or replace function public.selection_vip(p_limit integer default 24)
returns table(id uuid, prenom text, age integer, ville text, verification_level integer, photo_path text, premium boolean, pays text)
language sql stable security definer set search_path to '' as $f$
  select p.id, p.prenom, extract(year from age(p.birth_date))::int, p.ville, p.verification_level,
         (select pp.path from public.profile_photos pp where pp.user_id = p.id order by pp.position limit 1),
         public.est_premium(p.id), p.pays
  from public.profiles me
  join public.profiles p on p.id <> me.id
  where me.id = auth.uid() and me.account_status = 'active'
    and p.account_status = 'active' and not p.en_pause
    and p.genre = me.recherche and p.recherche = me.genre
    and (p.verification_level >= 3 or (p.verification_level >= 2 and public.est_premium(p.id)))
    and not exists (select 1 from public.swipes s where s.from_user = me.id and s.to_user = p.id)
    and not exists (select 1 from public.blocks b where (b.blocker = me.id and b.blocked = p.id) or (b.blocker = p.id and b.blocked = me.id))
  order by (p.pays = me.pays) desc, p.verification_level desc, public.est_premium(p.id) desc, random()
  limit least(greatest(p_limit, 1), 40)
$f$;
revoke execute on function public.selection_vip(integer) from public, anon;
grant execute on function public.selection_vip(integer) to authenticated;

-- Fiche VIP : colonne pays
drop function if exists public.fiche_vip(uuid);
create or replace function public.fiche_vip(p_id uuid)
returns table (id uuid, prenom text, age int, ville text, bio text, intention text, profession text,
               interets text[], langues text[], verification_level int, photo_path text,
               taille_cm int, etudes text, photos text[], membre_depuis timestamptz,
               theme text, prompts jsonb, pays text)
language sql stable security definer set search_path = '' as $$
  select p.id, p.prenom, extract(year from age(p.birth_date))::int, p.ville, p.bio, p.intention, p.profession,
         p.interets, p.langues, p.verification_level,
         (select pp.path from public.profile_photos pp where pp.user_id = p.id order by pp.position limit 1),
         p.taille_cm, p.etudes,
         coalesce((select array_agg(pp.path order by pp.position) from public.profile_photos pp where pp.user_id = p.id), '{}'),
         p.created_at,
         case when public.est_premium(p.id) then p.theme else 'classique' end,
         p.prompts, p.pays
  from public.profiles me
  join public.profiles p on p.id = p_id and p.id <> me.id
  where me.id = auth.uid() and me.account_status = 'active'
    and public.est_premium(me.id)
    and p.account_status = 'active' and not p.en_pause
    and p.genre = me.recherche and p.recherche = me.genre
    and (p.verification_level >= 3 or (p.verification_level >= 2 and public.est_premium(p.id)))
    and not exists (select 1 from public.swipes s where s.from_user = me.id and s.to_user = p.id)
    and not exists (select 1 from public.blocks b where (b.blocker = me.id and b.blocked = p.id) or (b.blocker = p.id and b.blocked = me.id))
$$;
revoke execute on function public.fiche_vip(uuid) from public, anon;
grant execute on function public.fiche_vip(uuid) to authenticated;

-- Likes reçus : colonne pays
drop function if exists public.likes_recus();
create or replace function public.likes_recus()
returns table(id uuid, prenom text, age integer, ville text, verification_level integer, photo_path text, note text, cree_le timestamptz, pays text)
language sql stable security definer set search_path to '' as $$
  select p.id, p.prenom, extract(year from age(p.birth_date))::int, p.ville, p.verification_level,
         (select pp.path from public.profile_photos pp where pp.user_id = p.id order by pp.position limit 1),
         s.note, s.created_at, p.pays
  from public.swipes s
  join public.profiles p on p.id = s.from_user
  join public.profiles me on me.id = s.to_user
  where s.to_user = auth.uid() and s.action = 'like' and me.account_status = 'active'
    and p.account_status = 'active' and not p.en_pause and p.genre = me.recherche and p.recherche = me.genre
    and not exists (select 1 from public.swipes m where m.from_user = me.id and m.to_user = p.id)
    and not exists (select 1 from public.blocks b where (b.blocker = me.id and b.blocked = p.id) or (b.blocker = p.id and b.blocked = me.id))
  order by s.created_at desc
$$;
revoke execute on function public.likes_recus() from public, anon;
grant execute on function public.likes_recus() to authenticated;
