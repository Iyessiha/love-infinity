-- 0070 : nombre d'enfants des membres — profiles.enfants_nb, en complément du projet (profiles.enfants :
-- aucun / j'en ai / j'en veux / je n'en veux pas). 1 à 3 = nombre, 4 = « 4 et plus », null = non renseigné.
-- Droit d'update colonne par colonne, comme pour situation_pro (0055).

alter table public.profiles add column if not exists enfants_nb integer;

alter table public.profiles drop constraint if exists profiles_enfants_nb_check;
alter table public.profiles
  add constraint profiles_enfants_nb_check
  check (enfants_nb is null or enfants_nb between 1 and 4);

grant update (enfants_nb) on public.profiles to authenticated;
