-- Tests de la devise d'affichage du profil (migration 0064) : `profiles.devise` et RPC `definir_devise`.
-- Tout s'exécute dans UNE transaction puis est annulé (rollback) : aucun effet sur les données réelles.
-- Exécution : éditeur SQL Supabase, MCP, ou psql — le script entier en une seule fois.
-- Succès = dernière ligne « tests OK » ; échec = exception « FAIL : … » (tout est annulé).

begin;

create function pg_temp.ok(c boolean, m text) returns void language plpgsql as $h$
begin
  if c is null or not c then raise exception 'FAIL : %', m; end if;
end $h$;
create function pg_temp.echoue(attendu text, sql text) returns void language plpgsql as $h$
begin
  begin
    execute sql;
  exception when others then
    -- Les exceptions nommées sont comparées exactement ; une violation de contrainte est reconnue par son nom (inclus dans le message).
    if sqlerrm = attendu or position(attendu in sqlerrm) > 0 then return; end if;
    raise exception 'FAIL : exception « % » au lieu de « % »', sqlerrm, attendu;
  end;
  raise exception 'FAIL : « % » aurait dû être refusé', sql;
end $h$;
create function pg_temp.en_tant_que(u uuid, role text) returns void language plpgsql as $h$
begin
  perform set_config('request.jwt.claims', json_build_object('role', role, 'sub', u)::text, true);
end $h$;

do $$
declare
  a uuid := '00000000-0000-4000-8000-0000000000d1'; b uuid := '00000000-0000-4000-8000-0000000000d2';
  v text;
begin
  insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data) values
    (a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-d1@invalid', 'x', now(), now(), now(), '{"provider":"email","providers":["email"]}', '{}'),
    (b, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-d2@invalid', 'x', now(), now(), now(), '{"provider":"email","providers":["email"]}', '{}');
  update public.profiles set account_status = 'active', prenom = 'Test D1' where id = a;
  update public.profiles set account_status = 'active', prenom = 'Test D2' where id = b;

  -- Défaut : FCFA.
  select devise into v from public.profiles where id = a;
  perform pg_temp.ok(v = 'XOF', 'devise par défaut = XOF');

  -- Privilèges : anon n'a pas le droit d'exécution, authenticated oui (vérifié par has_function_privilege : la connexion
  -- de test est postgres, un changement de rôle ne peut pas être simulé ici).
  perform pg_temp.ok(not has_function_privilege('anon', 'public.definir_devise(text)', 'EXECUTE'), 'anon : pas d’exécution');
  perform pg_temp.ok(has_function_privilege('authenticated', 'public.definir_devise(text)', 'EXECUTE'), 'authenticated : exécution');
  -- Valeur hors liste : refusée ; la contrainte de table refuse aussi une valeur hors liste.
  perform pg_temp.en_tant_que(a, 'authenticated');
  perform pg_temp.echoue('donnees_invalides', 'select public.definir_devise(''GBP'')');
  perform pg_temp.echoue('donnees_invalides', 'select public.definir_devise(null)');
  perform pg_temp.echoue('profiles_devise_valide', format('update public.profiles set devise = ''CHF'' where id = %L', a));

  -- Membre connecté : enregistre sa devise, seulement la sienne.
  perform public.definir_devise('EUR');
  select devise into v from public.profiles where id = a;
  perform pg_temp.ok(v = 'EUR', 'a passe en EUR');
  select devise into v from public.profiles where id = b;
  perform pg_temp.ok(v = 'XOF', 'b reste en XOF');

  perform public.definir_devise('USD');
  select devise into v from public.profiles where id = a;
  perform pg_temp.ok(v = 'USD', 'a passe en USD');
  perform public.definir_devise('XOF');
  select devise into v from public.profiles where id = a;
  perform pg_temp.ok(v = 'XOF', 'a revient en XOF');

  -- Sans session : refusé.
  perform set_config('request.jwt.claims', '{}', true);
  perform pg_temp.echoue('non_authentifie', 'select public.definir_devise(''EUR'')');
  raise notice 'tests OK';
end $$;

rollback;
select 'tests OK (transaction annulée)' as resultat;
