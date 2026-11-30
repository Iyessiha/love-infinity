-- 0025 : modifier / supprimer un message envoyé — réservé aux membres Premium actifs.

alter table public.messages add column if not exists edited_at timestamptz;

-- Historique des versions (modération : le texte d'origine n'est jamais perdu).
create table if not exists public.message_edits (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.messages(id) on delete cascade,
  ancien_texte text not null,
  edited_at timestamptz not null default now()
);
alter table public.message_edits enable row level security;
-- aucune policy : lisible uniquement via service role / fonctions SECURITY DEFINER.

create or replace function public.modifier_message(p_message uuid, p_body text)
returns void language plpgsql security definer set search_path = '' as $$
declare m public.messages; corps text; nb int; neuf text := btrim(coalesce(p_body, ''));
begin
  if auth.uid() is null then raise exception 'indisponible'; end if;
  if not public.est_premium(auth.uid()) then raise exception 'premium_requis'; end if;
  select * into m from public.messages where id = p_message and sender_id = auth.uid() and deleted_at is null;
  if m.id is null or m.media_type is not null then raise exception 'indisponible'; end if;
  if length(neuf) < 1 or length(neuf) > 2000 then raise exception 'indisponible'; end if;
  if neuf = m.body then return; end if;
  corps := lower(neuf);
  if corps ~ '(western\s*union|moneygram|bitcoin|usdt|gift\s*card|carte\s*cadeau|investissement\s+garanti)' then
    raise exception 'contenu_interdit';
  end if;
  select count(*) into nb from public.messages where match_id = m.match_id;
  if nb < 15 and (corps ~ '(https?://|www\.|\.(com|net|org|fr|ci)(\s|/|$))' or corps ~ '@[a-z0-9_.]{3,}'
                  or corps ~ '(\d[\s.\-]*){8,}' or corps ~ '(whatsapp|telegram|snapchat|signal\s)') then
    raise exception 'contact_externe';
  end if;
  insert into public.message_edits (message_id, ancien_texte) values (m.id, m.body);
  update public.messages set body = neuf, edited_at = now() where id = m.id;
end $$;
revoke execute on function public.modifier_message(uuid, text) from public, anon;
grant execute on function public.modifier_message(uuid, text) to authenticated;

-- La suppression devient elle aussi une fonction Premium (suppression douce, texte conservé pour la modération).
create or replace function public.supprimer_message(p_message uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.est_premium(auth.uid()) then raise exception 'premium_requis'; end if;
  update public.messages set deleted_at = now()
  where id = p_message and sender_id = auth.uid() and deleted_at is null;
end $$;
revoke execute on function public.supprimer_message(uuid) from public, anon;
grant execute on function public.supprimer_message(uuid) to authenticated;
