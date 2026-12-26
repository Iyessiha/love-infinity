-- Tests de `reactivation_candidats` (migration 0080). Tout est annulé à la fin (rollback).
--   psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/reactivation.test.sql
begin;
create function pg_temp.ok(c boolean, m text) returns void language plpgsql as $h$
begin if c is null or not c then raise exception 'FAIL : %', m; end if; end $h$;
create function pg_temp.vise(t text, u uuid) returns boolean language sql as $$
  select exists (select 1 from public.reactivation_candidats(t, 1000) r where r.user_id = u) $$;
do $$
declare
  f uuid := '00000000-0000-4000-8000-0000000000f0'; h uuid[] := array['00000000-0000-4000-8000-0000000000e1','00000000-0000-4000-8000-0000000000e2','00000000-0000-4000-8000-0000000000e3']::uuid[];
  x uuid; k text;
begin
  -- Pays fictif « ZZ » et genres de test : aucun vrai membre ne peut entrer dans les comptes « même pays ».
  foreach x in array h || f loop
    insert into auth.users (id, instance_id, aud, role, email, created_at, updated_at, last_sign_in_at)
      values (x, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', x || '@invalid', now() - interval '60 days', now(), now() - interval '2 days');
    insert into public.profiles (id) values (x) on conflict (id) do nothing;
    update public.profiles set account_status = 'active', prenom = 'Test', birth_date = '1995-01-01', pays = 'ZZ', created_at = now() - interval '60 days',
      genre = case when x = f then 'femme' else 'homme' end, recherche = case when x = f then 'homme' else 'femme' end where id = x;
  end loop;

  perform pg_temp.ok(pg_temp.vise('nouvel_an', f) and pg_temp.vise('saint_valentin', f), 'fêtes : membre actif visé');
  perform pg_temp.ok(pg_temp.vise('dimanche', f), 'dimanche : profil compatible du même pays');
  perform pg_temp.ok(not pg_temp.vise('mois', f), 'mois : connectée il y a 2 jours, exclue');

  update public.profiles set en_pause = true where id = f;
  perform pg_temp.ok(not pg_temp.vise('nouvel_an', f), 'en pause : exclue');
  update public.profiles set en_pause = false, account_status = 'pending' where id = f;
  perform pg_temp.ok(not pg_temp.vise('nouvel_an', f), 'inscription non finie : exclue');
  update public.profiles set account_status = 'active' where id = f;
  insert into public.notif_prefs (user_id, compte) values (f, false);
  perform pg_temp.ok(not pg_temp.vise('nouvel_an', f), 'notifications coupées : exclue');
  update public.notif_prefs set compte = true where user_id = f;

  update auth.users set last_sign_in_at = now() - interval '31 days' where id = f;
  perform pg_temp.ok(pg_temp.vise('mois', f), 'mois : 31 jours, 3 profils');
  perform pg_temp.ok(not pg_temp.vise('dimanche', f), 'dimanche : absente depuis un mois, exclue');
  insert into auth.sessions (id, user_id, created_at, updated_at, refreshed_at) values (gen_random_uuid(), f, now() - interval '40 days', now() - interval '40 days', (now() - interval '1 day') at time zone 'UTC');
  perform pg_temp.ok(not pg_temp.vise('mois', f), 'mois : session rafraîchie hier, exclue');
  delete from auth.sessions where user_id = f;

  select r.cle into k from public.reactivation_candidats('mois', 1000) r where r.user_id = f;
  insert into public.notif_envoyees (user_id, cle, created_at) values (f, k, now() - interval '5 days');
  perform pg_temp.ok(not pg_temp.vise('mois', f), 'mois : une seule fois par absence');
  perform pg_temp.ok(pg_temp.vise('nouvel_an', f), 'autre relance 5 jours après : permise');
  update public.notif_envoyees set created_at = now() - interval '2 hours' where user_id = f;
  perform pg_temp.ok(not pg_temp.vise('nouvel_an', f), 'au plus une relance par 20 h');
  delete from public.notif_envoyees where user_id = f;
  insert into public.notif_envoyees (user_id, cle, created_at) values (f, 'react:reveillon:2026', now() - interval '18 hours');
  perform pg_temp.ok(pg_temp.vise('nouvel_an', f), 'le 31 au soir ne bloque pas le 1er janvier');
  perform pg_temp.ok(not pg_temp.vise('saint_valentin', f), 'le 31 au soir bloque les autres relances');
  delete from public.notif_envoyees where user_id = f;

  update auth.users set last_sign_in_at = now() where id = f;
  foreach x in array h loop insert into public.swipes (from_user, to_user, action) values (f, x, 'pass'); end loop;
  perform pg_temp.ok(not pg_temp.vise('dimanche', f), 'dimanche : plus personne de nouveau');
  perform pg_temp.ok(not has_function_privilege('authenticated', 'public.reactivation_candidats(text,integer)', 'execute'), 'RPC fermée aux membres');
end $$;
select 'tests OK' as resultat;
rollback;
