-- Ramène dans Découvrir les profils féminins actifs que l'on a seulement passés (pas likés), pour la seule journée du 2026-12-12.
-- Aucun swipe n'est supprimé : la règle « passé = caché » est levée, uniquement pour ce jour, sur ces profils.
-- Au lendemain, la clause redevient exactement la règle d'origine (les passages excluent à nouveau).
do $$
declare
  d text;
  ancienne text := 'and not exists (select 1 from public.swipes s where s.from_user = me.id and s.to_user = p.id)';
  nouvelle text := 'and not exists (select 1 from public.swipes s where s.from_user = me.id and s.to_user = p.id and not (s.action = ''pass'' and p.genre = ''femme'' and p.account_status = ''active'' and current_date = date ''2026-12-12''))';
begin
  d := pg_get_functiondef('public.decouvrir(integer,integer,integer,text,text,integer,integer,text,text,text,integer,text,text)'::regprocedure);
  if position(ancienne in d) = 0 then raise exception 'clause introuvable'; end if;
  execute replace(d, ancienne, nouvelle);
end $$;
