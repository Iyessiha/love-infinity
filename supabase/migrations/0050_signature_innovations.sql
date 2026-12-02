-- 0050 : Innovations signature Love Infinity
-- 1) Voix du profil (15 s), Diaspora / Origines & Prochain séjour, Code parrain
-- 2) Programme Cercle de Confiance (parrainage récompensé après vérification Selfie)
-- 3) Algorithme decouvrir() enrichi par l'affinité relationnelle (ville, intention, famille, intérêts, langues, séjour)

alter table public.profiles
  add column if not exists origine_pays text check (origine_pays is null or origine_pays ~ '^[A-Z]{2}$'),
  add column if not exists sejour_pays text check (sejour_pays is null or sejour_pays ~ '^[A-Z]{2}$'),
  add column if not exists sejour_ville text check (sejour_ville is null or char_length(sejour_ville) <= 60),
  add column if not exists sejour_fin date,
  add column if not exists vocal_path text check (vocal_path is null or char_length(vocal_path) <= 240),
  add column if not exists vocal_question text check (vocal_question is null or char_length(vocal_question) <= 40),
  add column if not exists vocal_ms integer check (vocal_ms is null or vocal_ms between 500 and 20000),
  add column if not exists code_parrain text;

create unique index if not exists profiles_code_parrain_idx on public.profiles (code_parrain) where code_parrain is not null;

grant update (origine_pays, sejour_pays, sejour_ville, sejour_fin, vocal_path, vocal_question, vocal_ms) on public.profiles to authenticated;

-- Table de parrainage « Cercle de Confiance »
create table if not exists public.parrainages (
  id uuid primary key default gen_random_uuid(),
  parrain_id uuid not null references auth.users (id) on delete cascade,
  filleul_id uuid not null unique references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  recompense_le timestamptz,
  check (parrain_id <> filleul_id)
);
create index if not exists parrainages_parrain_idx on public.parrainages (parrain_id);
alter table public.parrainages enable row level security;

drop policy if exists "parrainages_lecture_perso" on public.parrainages;
create policy "parrainages_lecture_perso" on public.parrainages
  for select to authenticated
  using (auth.uid() in (parrain_id, filleul_id) or public.is_admin());

-- Prolonge ou active 7 jours d'Essentiel lorsqu'un filleul atteint verification_level >= 2 (Selfie validé)
create or replace function public.crediter_jours_essentiel(p_user uuid, p_jours int)
returns void language plpgsql security definer set search_path = '' as $$
declare
  actuel public.subscriptions;
  base_dt timestamptz;
begin
  select * into actuel from public.subscriptions where user_id = p_user;
  if actuel.user_id is null then
    insert into public.subscriptions (user_id, plan, expires_at)
    values (p_user, 'essentiel', now() + make_interval(days => p_jours));
  else
    base_dt := greatest(actuel.expires_at, now());
    update public.subscriptions
       set expires_at = base_dt + make_interval(days => p_jours)
     where user_id = p_user;
  end if;
end $$;
revoke execute on function public.crediter_jours_essentiel(uuid, int) from public, anon, authenticated;

create or replace function public.verifier_recompense_parrainage()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  pr public.parrainages;
begin
  if coalesce(new.verification_level, 0) >= 2 and coalesce(old.verification_level, 0) < 2 then
    select * into pr from public.parrainages where filleul_id = new.id and recompense_le is null;
    if pr.id is not null then
      update public.parrainages set recompense_le = now() where id = pr.id;
      perform public.crediter_jours_essentiel(pr.parrain_id, 7);
      perform public.crediter_jours_essentiel(pr.filleul_id, 7);
    end if;
  end if;
  return new;
end $$;

drop trigger if exists parrainage_recompense_trg on public.profiles;
create trigger parrainage_recompense_trg
  after update of verification_level on public.profiles
  for each row execute function public.verifier_recompense_parrainage();

-- Découvrir : conserve exactement la signature existante tout en triant par affinité relationnelle réelle
create or replace function public.decouvrir(
  p_limit integer default 10, p_age_min integer default 18, p_age_max integer default 99,
  p_ville text default null, p_intention text default null, p_taille_min integer default null, p_taille_max integer default null,
  p_etudes text default null, p_enfants text default null, p_religion text default null, p_verif_min integer default null,
  p_pays text default null)
returns table(id uuid, prenom text, age integer, ville text, bio text, intention text, profession text, interets text[], langues text[],
              verification_level integer, photo_path text, taille_cm integer, etudes text, photos text[], membre_depuis timestamptz,
              theme text, prompts jsonb, premium boolean, pays text)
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
         p.pays
  from moi me
  join public.profiles p on p.id <> me.id
  where p.account_status = 'active' and not p.en_pause and p.genre = me.recherche and p.recherche = me.genre
    and extract(year from age(p.birth_date)) between greatest(p_age_min, 18) and least(p_age_max, 99)
    and (nullif(btrim(p_ville), '') is null or p.ville ilike '%' || btrim(p_ville) || '%')
    and (nullif(btrim(p_pays), '') is null or p.pays = upper(btrim(p_pays)) or (p.sejour_pays = upper(btrim(p_pays)) and p.sejour_fin >= current_date))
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
  order by
    exists (select 1 from public.boosts bo where bo.user_id = p.id and bo.fin > now()) desc,
    (
      (case when p.pays = me.pays or (p.sejour_pays = me.pays and p.sejour_fin >= current_date) then 25 else 0 end) +
      (case when lower(btrim(coalesce(p.ville, ''))) = lower(btrim(coalesce(me.ville, ''))) and btrim(coalesce(me.ville, '')) <> '' then 18 else 0 end) +
      (case when p.intention is not null and p.intention = me.intention then 22 else 0 end) +
      (case when p.enfants is not null and p.enfants = me.enfants then 10 else 0 end) +
      coalesce((select count(*)::int * 5 from unnest(coalesce(p.interets, '{}')) x where x = any(coalesce(me.interets, '{}'))), 0) +
      coalesce((select count(*)::int * 4 from unnest(coalesce(p.langues, '{}')) x where x = any(coalesce(me.langues, '{}'))), 0) +
      (case when public.est_premium(p.id) then 8 else 0 end) +
      coalesce(p.verification_level, 0) * 4
    ) desc,
    random()
  limit least(greatest(p_limit, 1), 20)
$$;
revoke execute on function public.decouvrir(integer,integer,integer,text,text,integer,integer,text,text,text,integer,text) from public, anon;
grant execute on function public.decouvrir(integer,integer,integer,text,text,integer,integer,text,text,text,integer,text) to authenticated;
