-- 0080 : notifications de réactivation (Nouvel An, dimanche, un mois d'absence, like reçu, Saint-Valentin).
-- Tout est créé ÉTEINT (valeur 0) : chaque interrupteur s'allume depuis /admin/notifications.
insert into public.parametres (cle, valeur) values
  ('reactivation_nouvel_an', 0),
  ('reactivation_dimanche', 0),
  ('reactivation_mois', 0),
  ('reactivation_like', 0),
  ('reactivation_saint_valentin', 0),
  ('reactivation_emails', 0)
on conflict (cle) do nothing;

-- Refus des emails de relance (lien « Se désinscrire »), distinct des préférences push.
alter table public.notif_prefs add column if not exists emails_relance boolean not null default true;

-- Membres à qui envoyer une relance maintenant, avec la clé de dédoublonnage à poser. Règles :
--  • membre actif, ni en pause ni compte officiel, qui n'a pas coupé les notifications « compte » ;
--  • jamais deux fois la même clé, et au plus une relance par membre sur 20 h (le 14 février - 7 j peut tomber un dimanche) ;
--  • le texte doit être vrai : « dimanche » exige un profil compatible jamais vu dans le même pays,
--    « mois » exige au moins trois profils compatibles jamais vus.
-- Dernière activité : dernière connexion ou dernier rafraîchissement de session (Supabase Auth).
create or replace function public.reactivation_candidats(p_type text, p_limite integer default 200)
returns table(user_id uuid, cle text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if p_type is null or p_type not in ('nouvel_an', 'dimanche', 'mois', 'saint_valentin') then raise exception 'type_invalide'; end if;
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
    and not exists (select 1 from public.notif_envoyees n where n.user_id = c.id and n.cle like 'react:%' and n.created_at > now() - interval '20 hours')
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
