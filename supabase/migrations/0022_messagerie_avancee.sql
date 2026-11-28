-- Messagerie avancée : réponses, suppression douce, réactions emoji, infos de liste enrichies.
alter table public.messages add column if not exists reply_to uuid references public.messages (id) on delete set null;
alter table public.messages add column if not exists deleted_at timestamptz;

create table if not exists public.message_reactions (
  message_id uuid not null references public.messages (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  emoji text not null check (emoji in ('❤️','😂','👍','😮','😢','🔥')),
  created_at timestamptz not null default now(),
  primary key (message_id, user_id)
);
alter table public.message_reactions enable row level security;
create policy "reactions_lecture" on public.message_reactions for select to authenticated
  using (exists (select 1 from public.messages m where m.id = message_id and public.est_participant(m.match_id)));
alter publication supabase_realtime add table public.message_reactions;

-- Réagir : même emoji = retire, autre emoji = remplace.
create or replace function public.reagir(p_message uuid, p_emoji text)
returns void language plpgsql security definer set search_path = '' as $$
declare m public.messages; e text;
begin
  select * into m from public.messages where id = p_message;
  if m.id is null or not public.est_participant(m.match_id) then raise exception 'indisponible'; end if;
  select emoji into e from public.message_reactions where message_id = p_message and user_id = auth.uid();
  if e = p_emoji then
    delete from public.message_reactions where message_id = p_message and user_id = auth.uid();
  else
    insert into public.message_reactions (message_id, user_id, emoji) values (p_message, auth.uid(), p_emoji)
    on conflict (message_id, user_id) do update set emoji = excluded.emoji, created_at = now();
  end if;
end $$;
revoke execute on function public.reagir(uuid, text) from public, anon;
grant execute on function public.reagir(uuid, text) to authenticated;

-- Supprimer son propre message (suppression douce : le texte reste pour la modération).
create or replace function public.supprimer_message(p_message uuid)
returns void language sql security definer set search_path = '' as $$
  update public.messages set deleted_at = now()
  where id = p_message and sender_id = auth.uid() and deleted_at is null
$$;
revoke execute on function public.supprimer_message(uuid) from public, anon;
grant execute on function public.supprimer_message(uuid) to authenticated;

-- Une réponse doit citer un message du même match.
create or replace function public.messages_reponse_valide()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.reply_to is not null and not exists (select 1 from public.messages x where x.id = new.reply_to and x.match_id = new.match_id) then
    new.reply_to := null;
  end if;
  return new;
end $$;
drop trigger if exists messages_reponse on public.messages;
create trigger messages_reponse before insert on public.messages for each row execute function public.messages_reponse_valide();

-- Liste : ajoute « dernier message de moi » et « supprimé ».
drop function if exists public.mes_matchs();
create or replace function public.mes_matchs()
returns table (match_id uuid, autre_id uuid, prenom text, photo_path text, cree_le timestamptz,
               dernier_message text, dernier_le timestamptz, non_lus int, dernier_moi boolean, dernier_supprime boolean)
language sql stable security definer set search_path = '' as $$
  select m.id, p.id, p.prenom,
         (select pp.path from public.profile_photos pp where pp.user_id = p.id order by pp.position limit 1),
         m.created_at,
         (select x.body from public.messages x where x.match_id = m.id order by x.created_at desc limit 1),
         (select x.created_at from public.messages x where x.match_id = m.id order by x.created_at desc limit 1),
         (select count(*)::int from public.messages x where x.match_id = m.id and x.sender_id <> auth.uid() and x.read_at is null and x.deleted_at is null),
         coalesce((select x.sender_id = auth.uid() from public.messages x where x.match_id = m.id order by x.created_at desc limit 1), false),
         coalesce((select x.deleted_at is not null from public.messages x where x.match_id = m.id order by x.created_at desc limit 1), false)
  from public.matches m
  join public.profiles p on p.id = case when m.user_a = auth.uid() then m.user_b else m.user_a end
  where (m.user_a = auth.uid() or m.user_b = auth.uid())
    and not public.bloque_entre(auth.uid(), p.id)
  order by coalesce((select max(x.created_at) from public.messages x where x.match_id = m.id), m.created_at) desc
$$;
revoke execute on function public.mes_matchs() from public, anon;
grant execute on function public.mes_matchs() to authenticated;
