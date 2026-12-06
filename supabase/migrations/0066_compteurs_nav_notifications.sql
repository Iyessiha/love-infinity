-- 0066 : la pastille de l'icône « Messages » (barre du bas) compte aussi les notifications non lues de la cloche,
-- hors catégorie « messages » (déjà comptées une fois par les conversations non lues : un message reçu crée les deux).
-- Une notification reçue (like, cadeau, certification, compte…) se voit donc sur l'icône, pas seulement dans la cloche.
-- La fonction change de signature (troisième colonne) : on la recrée, puis on rétablit les droits.
drop function if exists public.compteurs_nav();

create function public.compteurs_nav()
returns table(likes integer, non_lus integer, notifications integer)
language sql stable set search_path to '' as $f$
  select (select count(*)::int from public.likes_recus()),
         (select coalesce(sum(m.non_lus), 0)::int from public.mes_matchs() m),
         (select count(*)::int from public.notifications n
           where n.user_id = auth.uid() and n.lue_le is null and n.cat <> 'messages')
$f$;

revoke execute on function public.compteurs_nav() from public, anon;
grant execute on function public.compteurs_nav() to authenticated;
