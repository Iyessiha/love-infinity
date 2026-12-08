-- Love Infinity – parcours d'inscription en une question à la fois
--
-- 1. `qualites` : ce que quelqu'un recherche chez l'autre (sérieux, humour, famille, foi, voyages…), 3 choix maximum.
--    Distinct de `interets` (centres d'intérêt : cuisine, musique…).
-- 2. `recherche_age_min` : âge minimal de la personne rencontrée, choisi pendant l'inscription.
-- 3. `inscription_etapes` : mesure du parcours, étape par étape (où l'on décroche). Aucune donnée personnelle :
--    un identifiant aléatoire par parcours, le numéro d'étape et le pays. Écriture par le serveur uniquement.

alter table public.profiles
  add column if not exists qualites text[] check (qualites is null or cardinality(qualites) <= 3),
  add column if not exists recherche_age_min integer check (recherche_age_min is null or recherche_age_min between 18 and 99);

grant update (qualites, recherche_age_min) on public.profiles to authenticated;

create table if not exists public.inscription_etapes (
  id bigint generated always as identity primary key,
  session uuid not null,
  etape smallint not null check (etape between 1 and 9),
  pays text,
  created_at timestamptz not null default now()
);
create index if not exists inscription_etapes_session on public.inscription_etapes (session, etape);
create index if not exists inscription_etapes_date on public.inscription_etapes (created_at desc);
alter table public.inscription_etapes enable row level security;
revoke all on public.inscription_etapes from anon, authenticated;

-- Entonnoir, étape par étape (une ligne par étape atteinte, pour un même parcours) :
--   select etape, count(distinct session) from public.inscription_etapes
--   where created_at > now() - interval '30 days' group by etape order by etape;
