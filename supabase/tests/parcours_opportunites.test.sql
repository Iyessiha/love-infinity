-- Tests unitaires du parcours de découverte et des opportunités (migration 0063).
-- Tout s'exécute dans UNE transaction puis est annulé (rollback) : aucun effet sur les données réelles.
-- `opportunites_candidates` balaye tous les membres actifs : les assertions filtrent sur les membres de test.
-- Exécution : éditeur SQL Supabase, MCP, ou psql — le script entier en une seule fois.
--   psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/parcours_opportunites.test.sql
-- Succès = dernière ligne « tests OK » ; échec = exception « FAIL : … » (tout est annulé).

begin;

create function pg_temp.ok(c boolean, m text) returns void language plpgsql as $h$
begin
  if c is null or not c then raise exception 'FAIL : %', m; end if;
end $h$;
create function pg_temp.en_tant_que(u uuid) returns void language plpgsql as $h$
begin
  perform set_config('request.jwt.claims', json_build_object('role', 'authenticated', 'sub', u)::text, true);
end $h$;
create function pg_temp.type_de(u uuid) returns text language sql as $$
  select o.type from public.opportunites_candidates(1000) o where o.user_id = u limit 1
$$;

do $$
declare
  a uuid := '00000000-0000-4000-8000-0000000000a1'; b uuid := '00000000-0000-4000-8000-0000000000b2'; c uuid := '00000000-0000-4000-8000-0000000000c3';
  etoile uuid; rec uuid; r jsonb; pz jsonb; v_match uuid;
begin
  insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data) values
    (a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-a@invalid', 'x', now(), now(), now(), '{"provider":"email","providers":["email"]}', '{}'),
    (b, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-b@invalid', 'x', now(), now(), now(), '{"provider":"email","providers":["email"]}', '{}'),
    (c, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-c@invalid', 'x', now(), now(), now(), '{"provider":"email","providers":["email"]}', '{}');
  update public.profiles set account_status = 'active', verification_level = 3, prenom = 'Test A', genre = 'femme', recherche = 'homme', birth_date = '1995-01-01', ville = 'Abidjan', created_at = now() - interval '2 hours' where id = a;
  update public.profiles set account_status = 'active', verification_level = 3, prenom = 'Test B', genre = 'homme', recherche = 'femme', birth_date = '1994-01-01', ville = 'Abidjan' where id = b;
  update public.profiles set account_status = 'pending', verification_level = 0, prenom = 'Test C', created_at = now() - interval '2 hours' where id = c;
  select id into etoile from public.cadeaux_catalogue where code = 'etoile';

  -- 1) État initial : parcours vierge, opportunité = profil ; comptes trop récents ou en attente exclus.
  perform pg_temp.en_tant_que(a);
  pz := public.mon_parcours();
  perform pg_temp.ok(pz->>'prenom' = 'Test A' and (pz->>'actif')::boolean and not (pz->>'profil')::boolean and not (pz->>'like')::boolean and not (pz->>'match')::boolean and (pz->>'certifie')::boolean, 'mon_parcours (a) : état initial');
  perform pg_temp.ok(not (pz->>'guide_vu')::boolean, 'guide pas encore vu');
  perform pg_temp.ok(pg_temp.type_de(a) = 'profil', 'opportunité a = profil');
  perform pg_temp.ok(pg_temp.type_de(b) is null, 'b créé il y a 10 min : exclu');
  perform pg_temp.ok(pg_temp.type_de(c) is null, 'c en attente : exclu');

  -- 2) Chaque étape franchie fait passer à l'opportunité suivante, dans l'ordre de priorité.
  insert into public.profile_photos (user_id, path) values (a, 'ph/a/1.jpg'), (a, 'ph/a/2.jpg'), (a, 'ph/a/3.jpg');
  update public.profiles set bio = 'Bonjour' where id = a;
  perform pg_temp.ok((public.mon_parcours()->>'profil')::boolean and (public.mon_parcours()->>'photos')::int = 3, 'profil complet : 3 photos + bio');
  perform pg_temp.ok(pg_temp.type_de(a) = 'like', 'opportunité a = like');

  insert into public.swipes (from_user, to_user, action) values (a, b, 'like');
  perform pg_temp.ok((public.mon_parcours()->>'like')::boolean and not (public.mon_parcours()->>'match')::boolean, 'a a liké, pas encore de match');
  perform pg_temp.ok(pg_temp.type_de(a) = 'story', 'opportunité a = story');

  insert into public.stories (user_id, kind, texte, destination, fond) values (a, 'texte', 'Ma première story', 'story', 0);
  perform pg_temp.ok((public.mon_parcours()->>'story')::boolean, 'a a publié');
  perform pg_temp.ok(pg_temp.type_de(a) = 'recharge', 'opportunité a = recharge');

  insert into public.recharges (user_id, montant_xof) values (a, 1000) returning id into rec; perform public.crediter_recharge(rec, 1000);
  perform pg_temp.ok((public.mon_parcours()->>'recharge')::boolean, 'a a rechargé');
  perform pg_temp.ok(pg_temp.type_de(a) = 'cadeau', 'opportunité a = cadeau');

  insert into public.swipes (from_user, to_user, action) values (b, a, 'like');
  perform pg_temp.ok((public.mon_parcours()->>'match')::boolean, 'match a ↔ b');
  select id into v_match from public.matches where user_a = least(a, b) and user_b = greatest(a, b);
  r := public.envoyer_cadeau(etoile, b, 'match', v_match);
  perform pg_temp.ok((r->>'id') is not null and (public.mon_parcours()->>'cadeau_envoye')::boolean and (public.mon_parcours()->>'message')::boolean, 'a a offert un cadeau (message-cadeau)');
  perform pg_temp.ok(pg_temp.type_de(a) = 'ambassadeur', 'opportunité a = ambassadeur');

  insert into public.ambassadeurs (user_id, statut) values (a, 'en_attente');
  pz := public.mon_parcours();
  perform pg_temp.ok((pz->>'ambassadeur')::boolean and not (pz->>'ambassadeur_actif')::boolean, 'a candidat ambassadeur');
  perform pg_temp.ok(pg_temp.type_de(a) = 'parrainage', 'opportunité a = parrainage');

  insert into public.parrainages (parrain_id, filleul_id) values (a, c);
  perform pg_temp.ok((public.mon_parcours()->>'parrainage')::boolean, 'a a un filleul');
  perform pg_temp.ok(pg_temp.type_de(a) = 'abo', 'opportunité a = abo (certifié)');

  -- 3) Dédoublonnage : déjà proposée → plus jamais ; opportunité récente → silence 24 h.
  --    (clé exacte `opp:<type>:<uuid>`, même écrite par pousser() dans le cron)
  insert into public.notif_envoyees (user_id, cle, created_at) values (a, 'opp:abo:' || a::text, now() - interval '25 hours');
  perform pg_temp.ok(pg_temp.type_de(a) is null, 'abo déjà proposée (même il y a plus de 24 h) : plus jamais');
  delete from public.notif_envoyees where user_id = a;
  insert into public.notif_envoyees (user_id, cle, created_at) values (a, 'opp:like:' || a::text, now() - interval '25 hours');
  perform pg_temp.ok(pg_temp.type_de(a) = 'abo', 'autre type déjà proposé il y a plus de 24 h : abo proposée');
  delete from public.notif_envoyees where user_id = a;
  insert into public.notif_envoyees (user_id, cle, created_at) values (a, 'opp:xyz:' || a::text, now() - interval '2 hours');
  perform pg_temp.ok(pg_temp.type_de(a) is null, 'opportunité il y a 2 h : silence 24 h');
  delete from public.notif_envoyees where user_id = a;

  -- 4) Tout est fait : plus aucune opportunité ; le guide se marque comme vu.
  insert into public.subscriptions (user_id, plan, expires_at) values (a, 'essentiel', now() + interval '7 days');
  pz := public.mon_parcours();
  perform pg_temp.ok((pz->>'abo')::boolean, 'a abonné');
  perform pg_temp.ok(pg_temp.type_de(a) is null, 'tout est fait : aucune opportunité');

  perform public.guide_termine();
  perform pg_temp.ok((public.mon_parcours()->>'guide_vu')::boolean, 'guide_termine : guide vu');
  raise notice 'tests OK';
end $$;

rollback;
select 'tests OK (transaction annulée)' as resultat;
