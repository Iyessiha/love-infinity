-- L'admin ne lit que la conversation liée à un signalement (100 derniers messages), jamais les autres.
create or replace function public.admin_conversation(p_report uuid)
returns table (id uuid, sender_id uuid, body text, created_at timestamptz, deleted_at timestamptz, media_path text, media_type text)
language plpgsql stable security definer set search_path = '' as $$
declare r public.reports;
begin
  if not public.is_admin() then raise exception 'interdit'; end if;
  select * into r from public.reports where reports.id = p_report;
  if r.id is null then return; end if;
  return query
    select m.id, m.sender_id, m.body, m.created_at, m.deleted_at, m.media_path, m.media_type
    from public.messages m join public.matches x on x.id = m.match_id
    where (x.user_a = r.reporter_id and x.user_b = r.reported_id) or (x.user_a = r.reported_id and x.user_b = r.reporter_id)
    order by m.created_at desc limit 100;
end $$;
revoke execute on function public.admin_conversation(uuid) from public, anon;
grant execute on function public.admin_conversation(uuid) to authenticated;
