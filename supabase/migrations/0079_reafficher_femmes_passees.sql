-- Découvrir : un homme revoit les femmes qu'il a seulement passées, après les profils nouveaux. Les profils likés restent exclus.
-- (Remplace la levée d'un jour posée par 0076.)
do $$
declare
  d text;
  ancienne text := 'and not exists (select 1 from public.swipes s where s.from_user = me.id and s.to_user = p.id and not (s.action = ''pass'' and p.genre = ''femme'' and p.account_status = ''active'' and current_date = date ''2026-12-12''))';
  nouvelle text := 'and not exists (select 1 from public.swipes s where s.from_user = me.id and s.to_user = p.id and not (s.action = ''pass'' and me.genre = ''homme'' and p.genre = ''femme''))';
  tri text := 'exists (select 1 from public.boosts bo where bo.user_id = p.id and bo.fin > now()) desc,';
begin
  d := pg_get_functiondef('public.decouvrir(integer,integer,integer,text,text,integer,integer,text,text,text,integer,text,text)'::regprocedure);
  if position(ancienne in d) = 0 or position(tri in d) = 0 then raise exception 'clause introuvable'; end if;
  d := replace(d, ancienne, nouvelle);
  d := replace(d, tri, 'exists (select 1 from public.swipes s where s.from_user = me.id and s.to_user = p.id) asc,' || chr(10) || '    ' || tri);
  execute d;
end $$;

-- Un nouveau choix remplace un ancien « passer » : sans cela, la clé (from_user, to_user) ferait perdre le like.
-- Placé après tous les contrôles ; un like existant n'est jamais remplacé.
do $$
declare
  d text;
  fin text := E'    raise exception ''limite_likes'';\n  end if;\n  return new;';
begin
  d := pg_get_functiondef('public.swipes_avant_insertion()'::regprocedure);
  if position(fin in d) = 0 then raise exception 'clause introuvable'; end if;
  execute replace(d, fin, E'    raise exception ''limite_likes'';\n  end if;\n  delete from public.swipes s where s.from_user = new.from_user and s.to_user = new.to_user and s.action = ''pass'';\n  return new;');
end $$;

-- Like avec cadeau : seul un like déjà envoyé bloque, plus un ancien « passer ».
do $$
declare
  d text;
  ancienne text := 'if deja is not null then raise exception ''deja_swipe''; end if;';
begin
  d := pg_get_functiondef('public.aimer_avec_cadeau(uuid,uuid,text)'::regprocedure);
  if position(ancienne in d) = 0 then raise exception 'clause introuvable'; end if;
  execute replace(d, ancienne, 'if deja = ''like'' then raise exception ''deja_swipe''; end if;');
end $$;
