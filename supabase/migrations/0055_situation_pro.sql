--
-- 0055 : Situation professionnelle des membres
--  • profiles.situation_pro : situation actuelle (salarié, fonctionnaire, indépendant, entrepreneur, étudiant,
--    sans emploi, retraité, préfère ne pas dire) — distincte du métier (profiles.profession).
--    Mêmes libellés que SITUATIONS_PRO dans lib/profile.ts ; contrainte de cohérence + droit d'update.
--  • découvrir() : nouveau filtre p_situation_pro (réservé aux abonnés, comme études / enfants / religion)
--    et colonne situation_pro renvoyée avec chaque profil.

alter table public.profiles add column if not exists situation_pro text;

alter table public.profiles drop constraint if exists profiles_situation_pro_check;
alter table public.profiles
  add constraint profiles_situation_pro_check
  check (situation_pro is null or situation_pro in (
    'Salarié(e)', 'Fonctionnaire', 'Indépendant(e) / Freelance', 'Entrepreneur(e)',
    'Étudiant(e)', 'Sans emploi', 'Retraité(e)', 'Je préfère ne pas dire'));

grant update (situation_pro) on public.profiles to authenticated;

-- Découvrir : filtre p_situation_pro + colonne situation_pro.
drop function if exists public.decouvrir(integer,integer,integer,text,text,integer,integer,text,text,text,integer,text);

create function public.decouvrir(
  p_limit integer default 10, p_age_min integer default 18, p_age_max integer default 99,
  p_ville text default null, p_intention text default null, p_taille_min integer default null, p_taille_max integer default null,
  p_etudes text default null, p_enfants text default null, p_religion text default null, p_verif_min integer default null,
  p_pays text default null, p_situation_pro text default null)
returns table(id uuid, prenom text, age integer, ville text, bio text, intention text, profession text, interets text[], langues text[],
              verification_level integer, photo_path text, taille_cm integer, etudes text, photos text[], membre_depuis timestamptz,
              theme text, prompts jsonb, premium boolean, pays text, situation_pro text)
language sql stable security definer set search_path to '' as $$
  with moi as (
    select me.*, public.est_abonne(me.id) as prem
    from public.profiles me
    where me.id = auth.uid() and me.account_status = 'active'
  )
  select p.id, p.prenom, extract(year from age(p.birth_date))::int, p.ville, p.bio, p.intention, p.profession,
         p.interets, p.langues, p.verification_level,
         (select pp.path from public.profile_photos pp where pp.user_id = p.id order by pp.position limit 1),
         p.taille_cm, p.etudes,
         coalesce((select array_agg(pp.path order by pp.position) from public.profile_photos pp where pp.user_id = p.id), '{}'),
         p.created_at,
         case when public.est_premium(p.id) then p.theme else 'classique' end,
         p.prompts,
         public.est_premium(p.id),
         p.pays,
         p.situation_pro
  from moi me
  join public.profiles p on p.id <> me.id
  where p.account_status = 'active' and not p.en_pause and p.genre = me.recherche and p.recherche = me.genre
    and extract(year from age(p.birth_date)) between greatest(p_age_min, 18) and least(p_age_max, 99)
    and (nullif(btrim(p_ville), '') is null or p.ville ilike '%' || btrim(p_ville) || '%')
    and (nullif(btrim(p_pays), '') is null or p.pays = upper(btrim(p_pays)) or (p.verification_level >= 3 and p.sejour_pays = upper(btrim(p_pays)) and p.sejour_fin >= current_date))
    and (nullif(p_intention, '') is null or p.intention = p_intention)
    and (not me.prem or (
          (p_taille_min is null or p.taille_cm >= p_taille_min)
      and (p_taille_max is null or p.taille_cm <= p_taille_max)
      and (nullif(p_etudes, '') is null or p.etudes = p_etudes)
      and (nullif(p_situation_pro, '') is null or p.situation_pro = p_situation_pro)
      and (nullif(p_enfants, '') is null or p.enfants = p_enfants)
      and (nullif(p_religion, '') is null or p.religion = p_religion)
      and (p_verif_min is null or p.verification_level >= p_verif_min)))
    and not exists (select 1 from public.swipes s where s.from_user = me.id and s.to_user = p.id)
    and not exists (select 1 from public.blocks b where (b.blocker = me.id and b.blocked = p.id) or (b.blocker = p.id and b.blocked = me.id))
  order by
    exists (select 1 from public.boosts bo where bo.user_id = p.id and bo.fin > now()) desc,
    (
      (case when p.pays = me.pays or (p.verification_level >= 3 and p.sejour_pays = me.pays and p.sejour_fin >= current_date) then 25 else 0 end) +
      (case when lower(btrim(coalesce(p.ville, ''))) = lower(btrim(coalesce(me.ville, ''))) and btrim(coalesce(me.ville, '')) <> '' then 18 else 0 end) +
      (case when p.intention is not null and p.intention = me.intention then 22 else 0 end) +
      (case when p.enfants is not null and p.enfants = me.enfants then 10 else 0 end) +
      coalesce((select count(*)::int * 5 from unnest(coalesce(p.interets, '{}')) x where x = any(coalesce(me.interets, '{}'))), 0) +
      coalesce((select count(*)::int * 4 from unnest(coalesce(p.langues, '{}')) x where x = any(coalesce(me.langues, '{}'))), 0) +
      (case when public.est_premium(p.id) then 8 else 0 end) +
      (case when coalesce(p.verification_level, 0) >= 3 then 20 else coalesce(p.verification_level, 0) * 4 end)
    ) desc,
    random()
  limit least(greatest(p_limit, 1), 20)
$$;
revoke execute on function public.decouvrir(integer,integer,integer,text,text,integer,integer,text,text,text,integer,text,text) from public, anon;
grant execute on function public.decouvrir(integer,integer,integer,text,text,integer,integer,text,text,text,integer,text,text) to authenticated;
