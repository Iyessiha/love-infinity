-- 0049 : champs complémentaires de la fiche profil signature (En bref & Lieux favoris)

alter table public.profiles
  add column if not exists style_vie text check (style_vie is null or char_length(style_vie) <= 60),
  add column if not exists premier_rdv text check (premier_rdv is null or char_length(premier_rdv) <= 60),
  add column if not exists musique text check (musique is null or char_length(musique) <= 80),
  add column if not exists lieux_favoris jsonb not null default '[]'::jsonb;

grant update (style_vie, premier_rdv, musique, lieux_favoris) on public.profiles to authenticated;
