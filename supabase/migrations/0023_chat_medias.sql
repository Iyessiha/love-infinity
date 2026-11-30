-- Notes vocales et photos dans le chat (bucket privé, accès limité aux deux membres du match + admin).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('chat', 'chat', false, 8388608, array['audio/webm','audio/mp4','audio/ogg','audio/mpeg','audio/aac','image/jpeg','image/webp','image/png'])
on conflict (id) do update set file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types, public = false;

create or replace function public.chat_acces(p_name text)
returns boolean language sql stable security definer set search_path = '' as $$
  select case when (storage.foldername(p_name))[1] ~ '^[0-9a-f-]{36}$'
              then public.est_participant(((storage.foldername(p_name))[1])::uuid) else false end
$$;
revoke execute on function public.chat_acces(text) from public, anon;
grant execute on function public.chat_acces(text) to authenticated;

create policy "chat_envoi" on storage.objects for insert to authenticated
  with check (bucket_id = 'chat' and public.chat_acces(name) and (storage.foldername(name))[2] = auth.uid()::text);
create policy "chat_lecture" on storage.objects for select to authenticated
  using (bucket_id = 'chat' and (public.chat_acces(name) or public.is_admin()));
create policy "chat_suppression" on storage.objects for delete to authenticated
  using (bucket_id = 'chat' and (storage.foldername(name))[2] = auth.uid()::text);

alter table public.messages add column if not exists media_path text;
alter table public.messages add column if not exists media_type text check (media_type in ('audio','image'));
alter table public.messages add column if not exists media_ms int check (media_ms is null or media_ms between 1 and 61000);

create or replace function public.messages_reponse_valide()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.reply_to is not null and not exists (select 1 from public.messages x where x.id = new.reply_to and x.match_id = new.match_id) then
    new.reply_to := null;
  end if;
  if new.media_path is not null and (new.media_type is null or new.media_path not like new.match_id::text || '/' || new.sender_id::text || '/%') then
    raise exception 'media_invalide';
  end if;
  return new;
end $$;
