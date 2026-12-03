-- 0054 : Anniversaires des membres
--  • date_abidjan() / est_jour_anniversaire() : repère le jour J (29 fév. → 28 fév. hors année bissextile), marge J+1.
--  • boosts.cadeau : un boost cadeau ne consomme pas le boost hebdomadaire (etat_boost / lancer_boost l'ignorent).
--  • boost_anniversaire() : le membre active lui-même, le jour J (ou J+1), un Boost de 2 h offert — une fois par an,
--    sans être Premium. etat_cadeau_anniversaire() alimente la carte cadeau de /moi.

create or replace function public.date_abidjan(p timestamptz default now())
returns date language sql immutable as $$
  select (p at time zone 'Africa/Abidjan')::date
$$;

create or replace function public.est_jour_anniversaire(p_naissance date, p_jour date default public.date_abidjan(), p_marge int default 0)
returns boolean language plpgsql immutable as $$
declare d date; annee int; jj int; bis boolean;
begin
  if p_naissance is null then return false; end if;
  for k in 0..greatest(p_marge, 0) loop
    d := p_jour - k;
    annee := extract(year from d)::int;
    bis := (annee % 4 = 0 and annee % 100 <> 0) or annee % 400 = 0;
    jj := extract(day from p_naissance)::int;
    if jj = 29 and extract(month from p_naissance) = 2 and not bis then jj := 28; end if;
    if extract(month from d) = extract(month from p_naissance) and extract(day from d) = jj then return true; end if;
  end loop;
  return false;
end $$;

alter table public.boosts add column if not exists cadeau text;

-- Le prochain boost « normal » ne tient compte que des boosts non offerts.
create or replace function public.etat_boost()
returns table(actif_jusqua timestamptz, prochain timestamptz)
language sql stable security definer set search_path = '' as $$
  select (select max(fin) from public.boosts where user_id = auth.uid() and fin > now()),
         (select max(debut) + interval '7 days' from public.boosts where user_id = auth.uid() and cadeau is null)
$$;

create or replace function public.lancer_boost()
returns timestamptz language plpgsql security definer set search_path = '' as $$
declare derniere timestamptz; f timestamptz;
begin
  if auth.uid() is null or not public.est_premium(auth.uid()) then raise exception 'premium_requis'; end if;
  if not exists (select 1 from public.profiles where id = auth.uid() and account_status = 'active' and not en_pause) then raise exception 'compte_inactif'; end if;
  select max(debut) into derniere from public.boosts where user_id = auth.uid() and cadeau is null;
  if derniere is not null and derniere > now() - interval '7 days' then raise exception 'boost_deja_utilise'; end if;
  insert into public.boosts (user_id) values (auth.uid()) returning fin into f;
  return f;
end $$;

-- Clé du cadeau de l'année (J → année en cours ; J+1 né le 1er janv. → année précédente).
create or replace function public.cle_anniversaire(p_naissance date, p_jour date default public.date_abidjan())
returns text language sql immutable as $$
  select case
    when p_naissance is null then null
    when public.est_jour_anniversaire(p_naissance, p_jour, 0) then 'anniversaire-' || extract(year from p_jour)::int
    when public.est_jour_anniversaire(p_naissance, p_jour, 1) then 'anniversaire-' || (extract(year from p_jour)::int - 1)
    else null end
$$;

create or replace function public.boost_anniversaire()
returns timestamptz language plpgsql security definer set search_path = '' as $$
declare moi uuid := auth.uid(); naissance date; cle text; f timestamptz;
begin
  if moi is null then raise exception 'non_connecte'; end if;
  select birth_date into naissance from public.profiles where id = moi and account_status = 'active' and not en_pause;
  cle := public.cle_anniversaire(naissance);
  if cle is null then raise exception 'pas_anniversaire'; end if;
  if exists (select 1 from public.boosts where user_id = moi and cadeau = cle) then raise exception 'deja_offert'; end if;
  insert into public.boosts (user_id, fin, cadeau) values (moi, now() + interval '2 hours', cle) returning fin into f;
  return f;
end $$;
revoke execute on function public.boost_anniversaire() from public, anon;
grant execute on function public.boost_anniversaire() to authenticated;

create or replace function public.etat_cadeau_anniversaire()
returns table(jour_anniversaire boolean, disponible boolean, actif_jusqua timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare moi uuid := auth.uid(); naissance date; cle text;
begin
  if moi is null then
    return query select false, false, null::timestamptz;
    return;
  end if;
  select birth_date into naissance from public.profiles where id = moi;
  cle := public.cle_anniversaire(naissance);
  return query
    select cle is not null,
           cle is not null and not exists (select 1 from public.boosts where user_id = moi and cadeau = cle),
           (select max(fin) from public.boosts where user_id = moi and cadeau = cle and fin > now());
end $$;
revoke execute on function public.etat_cadeau_anniversaire() from public, anon;
grant execute on function public.etat_cadeau_anniversaire() to authenticated;
