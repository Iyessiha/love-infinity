-- 0035 : fil vertical (stories en plein écran) + emplacements publicitaires gérés par l'admin.
create table if not exists public.annonces (
  id uuid primary key default gen_random_uuid(),
  annonceur text not null check (char_length(annonceur) between 1 and 80),
  titre text not null check (char_length(titre) between 1 and 80),
  texte text check (char_length(texte) <= 160),
  media_url text not null check (media_url like 'https://%'),
  media_kind text not null default 'photo' check (media_kind in ('photo','video')),
  lien text not null check (lien like 'https://%'),
  cta text not null default 'Découvrir' check (char_length(cta) between 1 and 24),
  pays text[],
  debut timestamptz not null default now(),
  fin timestamptz not null,
  actif boolean not null default true,
  vues integer not null default 0,
  clics integer not null default 0,
  created_at timestamptz not null default now(),
  check (fin > debut)
);
alter table public.annonces enable row level security;
revoke all on public.annonces from anon, authenticated;

-- Annonces diffusables aujourd'hui, pour le pays du membre (aucun pays = tous les pays).
create or replace function public.annonces_actives(p_pays text)
returns table (id uuid, annonceur text, titre text, texte text, media_url text, media_kind text, lien text, cta text)
language sql stable security definer set search_path = '' as $$
  select a.id, a.annonceur, a.titre, a.texte, a.media_url, a.media_kind, a.lien, a.cta
  from public.annonces a
  where auth.uid() is not null and a.actif and now() between a.debut and a.fin
    and (a.pays is null or cardinality(a.pays) = 0 or upper(coalesce(p_pays, '')) = any (a.pays))
  order by a.created_at desc limit 10
$$;
revoke execute on function public.annonces_actives(text) from public, anon;
grant execute on function public.annonces_actives(text) to authenticated;

-- Compte une vue ou un clic (ne renvoie rien).
create or replace function public.compter_annonce(p_id uuid, p_type text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return; end if;
  if p_type = 'vue' then update public.annonces set vues = vues + 1 where id = p_id;
  elsif p_type = 'clic' then update public.annonces set clics = clics + 1 where id = p_id;
  end if;
end $$;
revoke execute on function public.compter_annonce(uuid, text) from public, anon;
grant execute on function public.compter_annonce(uuid, text) to authenticated;
