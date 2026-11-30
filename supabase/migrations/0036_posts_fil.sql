-- 0036 : posts du Fil (photo/vidéo + légende, visibles 7 jours), distincts des stories de 24 h.
alter table public.stories
  add column if not exists destination text not null default 'story' check (destination in ('story','fil')),
  add column if not exists legende text check (legende is null or char_length(legende) <= 150);

-- La liste renvoie aussi la destination et la légende (changement de type de retour => drop + create).
drop function if exists public.stories_actives();
create function public.stories_actives()
returns table (user_id uuid, prenom text, story_id uuid, path text, created_at timestamptz, est_moi boolean, kind text, texte text, fond smallint, destination text, legende text)
language sql stable security definer set search_path = '' as $$
  select s.user_id, p.prenom, s.id, s.path, s.created_at, (s.user_id = me.id), s.kind, s.texte, s.fond, s.destination, s.legende
  from public.profiles me
  join public.stories s on s.expires_at > now()
  join public.profiles p on p.id = s.user_id
  where me.id = auth.uid() and me.account_status = 'active'
    and (s.user_id = me.id or (
      p.account_status = 'active' and not p.en_pause and p.genre = me.recherche and p.recherche = me.genre
      and not exists (select 1 from public.blocks b
                      where (b.blocker = me.id and b.blocked = p.id) or (b.blocker = p.id and b.blocked = me.id))))
  order by (s.user_id = me.id) desc, s.user_id, s.created_at
$$;
revoke execute on function public.stories_actives() from public, anon;
grant execute on function public.stories_actives() to authenticated;

-- Les limites de stories ne comptent que les vraies stories (pas les posts du Fil).
create or replace function public.ajouter_story(p_path text, p_kind text default 'photo')
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  me public.profiles; maxi int; nb int; nouvel uuid;
begin
  select * into me from public.profiles where id = auth.uid();
  if me.id is null or me.account_status <> 'active' then raise exception 'compte_inactif'; end if;
  if p_kind not in ('photo','video') then raise exception 'type_invalide'; end if;
  if p_path is null or p_path not like auth.uid()::text || '/%' then raise exception 'chemin_invalide'; end if;
  maxi := case
    when public.est_premium(auth.uid()) then 10
    when exists (select 1 from public.subscriptions s where s.user_id = auth.uid() and s.plan = 'essentiel' and s.expires_at > now()) then 3
    else 1 end;
  select count(*) into nb from public.stories where user_id = auth.uid() and expires_at > now() and destination = 'story';
  if nb >= maxi then raise exception 'limite_stories'; end if;
  insert into public.stories (user_id, path, kind) values (auth.uid(), p_path, p_kind) returning id into nouvel;
  return nouvel;
end $$;

create or replace function public.ajouter_story_texte(p_texte text, p_fond integer default 0)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  me public.profiles; maxi int; nb int; nouvel uuid; txt text := btrim(coalesce(p_texte,''));
begin
  select * into me from public.profiles where id = auth.uid();
  if me.id is null or me.account_status <> 'active' then raise exception 'compte_inactif'; end if;
  if char_length(txt) < 1 or char_length(txt) > 200 then raise exception 'texte_invalide'; end if;
  if txt ~* '(https?://|www\.|\.com|\.net|@[a-z0-9_]{3,})' or txt ~ '(\d[\s.\-]*){8,}' then raise exception 'contact_interdit'; end if;
  if p_fond < 0 or p_fond > 5 then raise exception 'fond_invalide'; end if;
  maxi := case
    when public.est_premium(auth.uid()) then 10
    when exists (select 1 from public.subscriptions s where s.user_id = auth.uid() and s.plan = 'essentiel' and s.expires_at > now()) then 3
    else 1 end;
  select count(*) into nb from public.stories where user_id = auth.uid() and expires_at > now() and destination = 'story';
  if nb >= maxi then raise exception 'limite_stories'; end if;
  insert into public.stories (user_id, kind, texte, fond) values (auth.uid(), 'texte', txt, p_fond) returning id into nouvel;
  return nouvel;
end $$;

-- Nouveau : post du Fil (7 jours, légende de 150 caractères sans contact). Limite : 3 actifs, 10 pour Premium.
create or replace function public.ajouter_post_fil(p_path text, p_kind text, p_legende text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  me public.profiles; maxi int; nb int; nouvel uuid; leg text := nullif(btrim(coalesce(p_legende,'')), '');
begin
  select * into me from public.profiles where id = auth.uid();
  if me.id is null or me.account_status <> 'active' then raise exception 'compte_inactif'; end if;
  if p_kind not in ('photo','video') then raise exception 'type_invalide'; end if;
  if p_path is null or p_path not like auth.uid()::text || '/%' then raise exception 'chemin_invalide'; end if;
  if leg is not null then
    if char_length(leg) > 150 then raise exception 'texte_invalide'; end if;
    if leg ~* '(https?://|www\.|\.com|\.net|@[a-z0-9_]{3,})' or leg ~ '(\d[\s.\-]*){8,}' then raise exception 'contact_interdit'; end if;
  end if;
  maxi := case when public.est_premium(auth.uid()) then 10 else 3 end;
  select count(*) into nb from public.stories where user_id = auth.uid() and expires_at > now() and destination = 'fil';
  if nb >= maxi then raise exception 'limite_posts'; end if;
  insert into public.stories (user_id, path, kind, destination, legende, expires_at)
  values (auth.uid(), p_path, p_kind, 'fil', leg, now() + interval '7 days') returning id into nouvel;
  return nouvel;
end $$;
revoke execute on function public.ajouter_post_fil(text, text, text) from public, anon;
grant execute on function public.ajouter_post_fil(text, text, text) to authenticated;
