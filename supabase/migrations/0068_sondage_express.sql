-- 0068 : sondage express du jour — un vote par membre et par jour.
--
-- La question et les réponses sont définies dans le code (lib/aujourdhui.ts, choisies par la date UTC) : la base ne
-- garde que les votes, pour afficher de vrais résultats. Aucune lecture ni écriture directe de la table : tout passe
-- par les deux fonctions ci-dessous (membre actif, date du jour uniquement, choix entre 0 et 5).

create table if not exists public.sondages_votes (
  jour date not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  choix smallint not null check (choix between 0 and 5),
  cree_le timestamptz not null default now(),
  primary key (jour, user_id)
);
create index if not exists sondages_votes_jour_idx on public.sondages_votes (jour, choix);
alter table public.sondages_votes enable row level security;

create or replace function public.sondage_voter(p_jour date, p_choix smallint)
returns boolean language plpgsql security definer set search_path = '' as $$
declare me public.profiles;
begin
  select * into me from public.profiles where id = auth.uid();
  if me.id is null or me.account_status <> 'active' then raise exception 'compte_inactif'; end if;
  if p_jour is null or p_jour <> (now() at time zone 'utc')::date then raise exception 'jour_invalide'; end if;
  if p_choix is null or p_choix < 0 or p_choix > 5 then raise exception 'choix_invalide'; end if;
  insert into public.sondages_votes (jour, user_id, choix) values (p_jour, me.id, p_choix)
    on conflict (jour, user_id) do nothing;
  return true;
end $$;
revoke execute on function public.sondage_voter(date, smallint) from public, anon;
grant execute on function public.sondage_voter(date, smallint) to authenticated;

-- Résultats du jour : total, nombre de votes par choix, et mon choix (null si je n'ai pas encore voté).
create or replace function public.sondage_resultats(p_jour date)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'total', (select count(*) from public.sondages_votes where jour = p_jour),
    'choix', (select coalesce(jsonb_object_agg(c.n::text, c.k), '{}'::jsonb)
              from (select choix as n, count(*) as k from public.sondages_votes where jour = p_jour group by choix) c),
    'moi', (select choix from public.sondages_votes where jour = p_jour and user_id = auth.uid())
  )
$$;
revoke execute on function public.sondage_resultats(date) from public, anon;
grant execute on function public.sondage_resultats(date) to authenticated;
