-- Plans mieux définis : Essentiel gagne retour en arrière, filtres avancés, noms des vues de stories et 5 stories.
create or replace function public.est_abonne(p_user uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.subscriptions s where s.user_id = p_user and s.plan in ('essentiel','premium') and s.expires_at > now())
$$;
revoke execute on function public.est_abonne(uuid) from public, anon, authenticated;

create or replace function public.decouvrir(
  p_limit integer default 10, p_age_min integer default 18, p_age_max integer default 99,
  p_ville text default null, p_intention text default null, p_taille_min integer default null, p_taille_max integer default null,
  p_etudes text default null, p_enfants text default null, p_religion text default null, p_verif_min integer default null,
  p_pays text default null)
returns table(id uuid, prenom text, age integer, ville text, bio text, intention text, profession text, interets text[], langues text[],
              verification_level integer, photo_path text, taille_cm integer, etudes text, photos text[], membre_depuis timestamptz,
              theme text, prompts jsonb, premium boolean, pays text)
language sql stable security definer set search_path to '' as $$
  with moi as (select me.*, public.est_abonne(me.id) as prem from public.profiles me where me.id = auth.uid() and me.account_status = 'active')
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

create or replace function public.annuler_swipe(p_to uuid)
returns text language plpgsql security definer set search_path to '' as $f$
declare dernier public.swipes; a uuid; b uuid;
begin
  if not public.est_abonne(auth.uid()) then raise exception 'premium_requis'; end if;
  select * into dernier from public.swipes where from_user = auth.uid() order by created_at desc limit 1;
  if dernier.from_user is null or dernier.to_user <> p_to then raise exception 'pas_le_dernier'; end if;
  if dernier.created_at < now() - interval '1 hour' then raise exception 'trop_tard'; end if;
  a := least(auth.uid(), p_to); b := greatest(auth.uid(), p_to);
  if exists (select 1 from public.matches m where m.user_a = a and m.user_b = b) then raise exception 'match_existe'; end if;
  delete from public.swipes where from_user = dernier.from_user and to_user = dernier.to_user;
  return dernier.action;
end $f$;

create or replace function public.vues_story(p_story uuid)
returns table (nb bigint, viewer_id uuid, prenom text)
language plpgsql stable security definer set search_path = '' as $$
declare total bigint; prem boolean;
begin
  if not exists (select 1 from public.stories where id = p_story and user_id = auth.uid()) then return; end if;
  select count(*) into total from public.story_vues where story_id = p_story;
  prem := public.est_abonne(auth.uid());
  if prem and total > 0 then
    return query select total, v.viewer_id, p.prenom from public.story_vues v join public.profiles p on p.id = v.viewer_id
      where v.story_id = p_story order by v.vu_le desc limit 50;
  else
    return query select total, null::uuid, null::text;
  end if;
end $$;

create or replace function public.ajouter_story(p_path text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  me public.profiles;
  maxi int;
  nb int;
  nouvel uuid;
begin
  select * into me from public.profiles where id = auth.uid();
  if me.id is null or me.account_status <> 'active' then raise exception 'compte_inactif'; end if;
  if p_path is null or p_path not like auth.uid()::text || '/%' then raise exception 'chemin_invalide'; end if;
  maxi := case
    when public.est_premium(auth.uid()) then 10
    when exists (select 1 from public.subscriptions s where s.user_id = auth.uid() and s.plan = 'essentiel' and s.expires_at > now()) then 5
    else 1 end;
  select count(*) into nb from public.stories where user_id = auth.uid() and expires_at > now();
  if nb >= maxi then raise exception 'limite_stories'; end if;
  insert into public.stories (user_id, path) values (auth.uid(), p_path) returning id into nouvel;
  return nouvel;
end $$;
