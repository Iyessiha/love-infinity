-- 0081 : vœux du Nouvel An 2027 (31 décembre 18 h, 1er janvier 12 h). Créés ÉTEINTS.
--  • `reactivation_reveillon` : message du 31 décembre ; `reactivation_voeux` : vœux du 1er janvier, à la place de la relance « Nouvel An ».
--  • Le message du 31 au soir ne bloque pas celui du 1er janvier (moins de 20 h les séparent).
insert into public.parametres (cle, valeur) values ('reactivation_reveillon', 0), ('reactivation_voeux', 0) on conflict (cle) do nothing;

create or replace function public.reactivation_candidats(p_type text, p_limite integer default 200)
returns table(user_id uuid, cle text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if p_type is null or p_type not in ('reveillon', 'nouvel_an', 'dimanche', 'mois', 'saint_valentin') then raise exception 'type_invalide'; end if;
  return query
  with membres as (
    select p.id, p.genre, p.recherche, p.pays,
      greatest(p.created_at, u.last_sign_in_at,
        (select max(greatest(s.refreshed_at at time zone 'UTC', s.updated_at)) from auth.sessions s where s.user_id = p.id)) as vu
    from public.profiles p
    join auth.users u on u.id = p.id
    left join public.notif_prefs np on np.user_id = p.id
    where p.account_status = 'active' and not p.en_pause and not coalesce(p.is_official, false) and coalesce(np.compte, true)
  ),
  cibles as (
    select m.*,
      'react:' || p_type || ':' || case p_type
        when 'mois' then to_char(m.vu at time zone 'UTC', 'YYYY-MM-DD')
        when 'dimanche' then to_char(now() at time zone 'UTC', 'YYYY-MM-DD')
        else to_char(now() at time zone 'UTC', 'YYYY') end as k
    from membres m
    where case p_type
      when 'mois' then m.vu <= now() - interval '30 days'
      when 'dimanche' then m.vu > now() - interval '30 days'
      else true end
  )
  select c.id, c.k
  from cibles c
  where not exists (select 1 from public.notif_envoyees n where n.user_id = c.id and n.cle = c.k)
    and not exists (select 1 from public.notif_envoyees n where n.user_id = c.id and n.cle like 'react:%' and not (p_type = 'nouvel_an' and n.cle like 'react:reveillon:%') and n.created_at > now() - interval '20 hours')
    and (p_type not in ('dimanche', 'mois') or (
      select count(*) from public.profiles q
      where q.id <> c.id and q.account_status = 'active' and not q.en_pause and not coalesce(q.is_official, false)
        and q.genre = c.recherche and q.recherche = c.genre
        and (p_type <> 'dimanche' or q.pays = c.pays)
        and not exists (select 1 from public.swipes s where s.from_user = c.id and s.to_user = q.id)
        and not public.bloque_entre(c.id, q.id)
    ) >= case p_type when 'mois' then 3 else 1 end)
  order by c.id
  limit least(greatest(coalesce(p_limite, 200), 1), 1000);
end $$;
revoke execute on function public.reactivation_candidats(text, integer) from public, anon, authenticated;
grant execute on function public.reactivation_candidats(text, integer) to service_role;
