-- Tests unitaires des RPC portefeuille / cadeaux / retraits (migrations 0057–0060).
-- Tout s'exécute dans UNE transaction puis est annulé (rollback) : aucun effet sur les données réelles.
-- Exécution : éditeur SQL Supabase, MCP, ou psql — le script entier en une seule fois.
--   psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/cadeaux.test.sql
-- Succès = dernière ligne « tests OK » ; échec = exception « FAIL : … » (tout est annulé).

begin;

-- Fonctions d'aide temporaires (pg_temp) : créées dans la transaction, donc annulées avec elle.
create function pg_temp.ok(c boolean, m text) returns void language plpgsql as $h$
begin
  if c is null or not c then raise exception 'FAIL : %', m; end if;
end $h$;
create function pg_temp.en_tant_que(u uuid) returns void language plpgsql as $h$
begin
  perform set_config('request.jwt.claims', json_build_object('role', 'authenticated', 'sub', u)::text, true);
end $h$;
-- Exécute f et vérifie que l'erreur PG levée est bien `attendu`.
create function pg_temp.echoue(attendu text, f text) returns void language plpgsql as $h$
begin
  begin
    execute f;
    raise exception 'FAIL : attendu %, aucune erreur pour %', attendu, f;
  exception when others then
    if sqlerrm <> attendu then raise exception 'FAIL : attendu %, obtenu % (%)', attendu, sqlerrm, f; end if;
  end;
end $h$;

do $$
declare
  a uuid := '00000000-0000-4000-8000-0000000000a1';
  b uuid := '00000000-0000-4000-8000-0000000000b2';
  rose uuid; parfum uuid; etoile uuid; ourson uuid; rec uuid; post uuid; post_a uuid; r jsonb; v_part int; v_net int; n int; solde_a int; solde_b int; att_b int; txt text; v_plafond int; v_limite int;

begin
  -- 1) Part plateforme : FCFA entiers, part + net = prix, arrondi à l'unité la plus proche.
  select part, net into v_part, v_net from public.calculer_part_cadeau(500, 20);   perform pg_temp.ok(v_part = 100 and v_net = 400, 'part 500 à 20 %');
  select part, net into v_part, v_net from public.calculer_part_cadeau(1000, 20);  perform pg_temp.ok(v_part = 200 and v_net = 800, 'part 1000 à 20 %');
  select part, net into v_part, v_net from public.calculer_part_cadeau(2000, 20);  perform pg_temp.ok(v_part = 400 and v_net = 1600, 'part 2000 à 20 %');
  select part, net into v_part, v_net from public.calculer_part_cadeau(5000, 20);  perform pg_temp.ok(v_part = 1000 and v_net = 4000, 'part 5000 à 20 %');
  select part, net into v_part, v_net from public.calculer_part_cadeau(333, 20);   perform pg_temp.ok(v_part = 67 and v_net = 266 and v_part + v_net = 333, 'arrondi 333 à 20 %');
  select part, net into v_part, v_net from public.calculer_part_cadeau(1050, 15);  perform pg_temp.ok(v_part = 158 and v_net = 892 and v_part + v_net = 1050, 'arrondi 1050 à 15 %');
  select part, net into v_part, v_net from public.calculer_part_cadeau(1000, 0);   perform pg_temp.ok(v_part = 0 and v_net = 1000, '0 %');
  select part, net into v_part, v_net from public.calculer_part_cadeau(1000, 100); perform pg_temp.ok(v_part = 1000 and v_net = 0, '100 %');
  select part, net into v_part, v_net from public.calculer_part_cadeau(1000, null); perform pg_temp.ok(v_part = 0 and v_net = 1000, 'pourcentage nul = 0');

  -- 2) Deux membres de test (annulés par le rollback) : comptes actifs, niveau 3.
  insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data) values
    (a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-a@invalid', 'x', now(), now(), now(), '{"provider":"email","providers":["email"]}', '{}'),
    (b, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-b@invalid', 'x', now(), now(), now(), '{"provider":"email","providers":["email"]}', '{}');
  update public.profiles set account_status = 'active', verification_level = 3, prenom = 'Test A', genre = 'femme', recherche = 'homme', birth_date = '1995-01-01', ville = 'Abidjan' where id = a;
  update public.profiles set account_status = 'active', verification_level = 3, prenom = 'Test B', genre = 'homme', recherche = 'femme', birth_date = '1994-01-01', ville = 'Abidjan' where id = b;
  insert into public.admins (user_id) values (a);

  -- Paramètres mémorisés puis restaurés (le rollback les annulerait de toute façon).
  select valeur into v_plafond from public.parametres where cle = 'cadeau_plafond_xof_jour';
  select valeur into v_limite from public.parametres where cle = 'cadeau_limite_jour';
  select id into rose from public.cadeaux_catalogue where code = 'rose';
  select id into parfum from public.cadeaux_catalogue where code = 'parfum';

  -- 3) Recharge : crédit unique, idempotence, montant contrôlé.
  insert into public.recharges (user_id, montant_xof) values (a, 1000) returning id into rec;
  perform pg_temp.ok(public.crediter_recharge(rec, 1000) = 'ok', 'recharge crédite');
  select solde_xof into solde_a from public.portefeuilles where user_id = a; perform pg_temp.ok(solde_a = 1000, 'solde A = 1000 après recharge');
  perform pg_temp.ok(public.crediter_recharge(rec, 1000) = 'deja_traite', 'recharge rejouée = deja_traite');
  select solde_xof into solde_a from public.portefeuilles where user_id = a; perform pg_temp.ok(solde_a = 1000, 'solde inchangé après doublon');
  insert into public.recharges (user_id, montant_xof) values (a, 2000) returning id into rec;
  perform pg_temp.ok(public.crediter_recharge(rec, 1500) = 'montant_different', 'montant différent refusé');
  select solde_xof into solde_a from public.portefeuilles where user_id = a; perform pg_temp.ok(solde_a = 1000, 'solde inchangé après montant différent');
  select count(*) into n from public.portefeuille_mouvements where user_id = a and type = 'recharge'; perform pg_temp.ok(n = 1, 'un seul mouvement recharge');
  perform pg_temp.ok(public.crediter_recharge('00000000-0000-4000-8000-00000000dead', 1000) = 'inconnu', 'recharge inconnue');

  -- 4) Cadeau : une seule écriture atomique — débit A, crédit B, part plateforme, trois lignes de grand livre.
  insert into public.stories (user_id, kind, texte, destination, fond) values (b, 'texte', 'Bonjour tout le monde', 'fil', 0) returning id into post;
  perform pg_temp.en_tant_que(a);
  r := public.envoyer_cadeau(rose, b, 'post', post, 'Avec plaisir');
  perform pg_temp.ok((r->>'prix_xof')::int = 500 and (r->>'part_plateforme_xof')::int = 100 and (r->>'net_destinataire_xof')::int = 400, 'prix / part / net du cadeau');
  perform pg_temp.ok((r->>'restant_aujourd_hui')::int = 4, 'limite du jour décomptée');
  select solde_xof into solde_a from public.portefeuilles where user_id = a; perform pg_temp.ok(solde_a = 500, 'solde A = 500 après cadeau');
  select solde_xof, total_recu_xof into solde_b, n from public.portefeuilles where user_id = b; perform pg_temp.ok(solde_b = 400 and n = 400, 'solde B = 400 (net), total reçu 400');
  select count(*) into n from public.portefeuille_mouvements where cadeau_id = (r->>'id')::uuid; perform pg_temp.ok(n = 3, 'trois écritures de grand livre');
  select count(*) into n from public.portefeuille_mouvements where cadeau_id = (r->>'id')::uuid and type = 'part_plateforme' and user_id is null and montant_xof = 100; perform pg_temp.ok(n = 1, 'part plateforme enregistrée (100)');
  select count(*) into n from public.portefeuille_mouvements where cadeau_id = (r->>'id')::uuid and type = 'cadeau_envoye' and montant_xof = -500 and solde_apres_xof = 500; perform pg_temp.ok(n = 1, 'débit émetteur -500, solde après 500');
  select count(*) into n from public.portefeuille_mouvements where cadeau_id = (r->>'id')::uuid and type = 'cadeau_recu' and montant_xof = 400 and solde_apres_xof = 400; perform pg_temp.ok(n = 1, 'crédit destinataire +400, solde après 400');
  select message into txt from public.cadeaux where id = (r->>'id')::uuid; perform pg_temp.ok(txt = 'Avec plaisir', 'message enregistré');

  -- 4b) Refus : soi-même, solde insuffisant, cadeau inactif, cible masquée, cible d'un autre, contact dans le message, hors catalogue.
  perform pg_temp.echoue('cadeau_soi_meme', format('select public.envoyer_cadeau(%L, %L, %L, %L)', rose, a, 'post', post));
  perform pg_temp.echoue('solde_insuffisant', format('select public.envoyer_cadeau(%L, %L, %L, %L)', parfum, b, 'post', post));
  update public.cadeaux_catalogue set actif = false where id = rose;
  perform pg_temp.echoue('cadeau_inconnu', format('select public.envoyer_cadeau(%L, %L, %L, %L)', rose, b, 'post', post));
  update public.cadeaux_catalogue set actif = true where id = rose;
  update public.stories set masque = true where id = post;
  perform pg_temp.echoue('cible_invalide', format('select public.envoyer_cadeau(%L, %L, %L, %L)', rose, b, 'post', post));
  update public.stories set masque = false where id = post;
  insert into public.stories (user_id, kind, texte, destination, fond) values (a, 'texte', 'Post de A', 'fil', 0) returning id into post_a;
  perform pg_temp.echoue('cible_invalide', format('select public.envoyer_cadeau(%L, %L, %L, %L)', rose, b, 'post', post_a));
  perform pg_temp.echoue('cible_invalide', format('select public.envoyer_cadeau(%L, %L, %L, %L)', rose, b, 'story', post));
  perform pg_temp.echoue('contact_interdit', format('select public.envoyer_cadeau(%L, %L, %L, %L, %L)', rose, b, 'post', post, 'Appelle-moi au 07 08 09 10 11'));
  perform pg_temp.echoue('cadeau_inconnu', format('select public.envoyer_cadeau(%L, %L, %L, %L)', '00000000-0000-4000-8000-00000000dead', b, 'post', post));
  update public.profiles set account_status = 'suspended' where id = b;
  perform pg_temp.echoue('destinataire_indisponible', format('select public.envoyer_cadeau(%L, %L, %L, %L)', rose, b, 'post', post));
  update public.profiles set account_status = 'active' where id = b;
  perform pg_temp.en_tant_que(b);
  update public.profiles set account_status = 'pending' where id = b;
  perform pg_temp.echoue('compte_inactif', format('select public.envoyer_cadeau(%L, %L, %L, %L)', rose, a, 'post', post_a));
  update public.profiles set account_status = 'active' where id = b;
  perform pg_temp.en_tant_que(a);
  select solde_xof into solde_a from public.portefeuilles where user_id = a; perform pg_temp.ok(solde_a = 500, 'solde A inchangé après tous les refus');

  -- 4c) Anti-fraude : limite de nombre et plafond de montant par 24 h.
  insert into public.recharges (user_id, montant_xof) values (a, 5000) returning id into rec;
  perform public.crediter_recharge(rec, 5000);
  update public.parametres set valeur = 2 where cle = 'cadeau_limite_jour';  -- 2 cadeaux déjà envoyés aujourd'hui
  r := public.envoyer_cadeau(rose, b, 'post', post);
  perform pg_temp.echoue('limite_cadeaux', format('select public.envoyer_cadeau(%L, %L, %L, %L)', rose, b, 'post', post));
  update public.parametres set valeur = v_limite where cle = 'cadeau_limite_jour';
  update public.parametres set valeur = 1000 where cle = 'cadeau_plafond_xof_jour';
  perform pg_temp.echoue('plafond_atteint', format('select public.envoyer_cadeau(%L, %L, %L, %L)', rose, b, 'post', post));
  update public.parametres set valeur = v_plafond where cle = 'cadeau_plafond_xof_jour';
  select solde_xof into solde_a from public.portefeuilles where user_id = a; perform pg_temp.ok(solde_a = 5000, 'solde A = 5000 (1000 + 5000 − 2 × 500)');

  -- 4d) Lectures : cadeaux_cible ne montre ni montants ni message.
  select count(*) into n from public.cadeaux_cible('post', post); perform pg_temp.ok(n = 2, 'deux cadeaux affichés sur la publication');

  -- 5) Interactions du Fil (0057) : like, commentaire, filtre anti-contact.
  r := public.interagir_post(post, 'like'); perform pg_temp.ok((r->>'likes')::int = 1 and (r->>'jai_like')::boolean, 'like compté');
  r := public.interagir_post(post, 'like'); perform pg_temp.ok((r->>'likes')::int = 1, 'like idempotent');
  r := public.commenter_post(post, 'Très joli !'); perform pg_temp.ok((r->>'commentaires')::int = 1, 'commentaire compté');
  perform pg_temp.echoue('contact_interdit', format('select public.commenter_post(%L, %L)', post, 'www.exemple.com'));
  perform pg_temp.echoue('contact_interdit', format('select public.commenter_post(%L, %L)', post, 'mon numéro : 07 08 09 10 11'));
  r := public.interagir_post(post, 'unlike'); perform pg_temp.ok((r->>'likes')::int = 0 and not (r->>'jai_like')::boolean, 'unlike');

  -- 6) Retrait : minimum, niveau, unicité, débit atomique, décision admin (refus = recrédit, validation = définitif).
  perform pg_temp.en_tant_que(b);
  insert into public.recharges (user_id, montant_xof) values (b, 11600) returning id into rec;
  perform public.crediter_recharge(rec, 11600);
  select solde_xof into solde_b from public.portefeuilles where user_id = b; perform pg_temp.ok(solde_b = 12400, 'solde B = 12400 (400 + 400 reçus + 11 600 rechargés)');
  perform pg_temp.echoue('montant_minimum', 'select public.demander_retrait(9900, ''wave'', ''+2250700000000'')');
  perform pg_temp.echoue('methode_invalide', 'select public.demander_retrait(10000, ''paypal'', ''+2250700000000'')');
  perform pg_temp.echoue('coordonnees_invalides', 'select public.demander_retrait(10000, ''wave'', ''123'')');
  update public.profiles set verification_level = 2 where id = b;
  perform pg_temp.echoue('verification_insuffisante', 'select public.demander_retrait(10000, ''wave'', ''+2250700000000'')');
  update public.profiles set verification_level = 3 where id = b;
  r := public.demander_retrait(12000, 'wave', '+2250700000000');
  perform pg_temp.ok((r->>'montant_xof')::int = 12000, 'retrait créé (12000)');
  select solde_xof, en_attente_retrait_xof into solde_b, att_b from public.portefeuilles where user_id = b; perform pg_temp.ok(solde_b = 400 and att_b = 12000, 'solde B = 400, en attente 12000');
  perform pg_temp.echoue('retrait_en_cours', 'select public.demander_retrait(10000, ''wave'', ''+2250700000000'')');
  perform pg_temp.echoue('interdit', format('select public.decider_retrait(%L, true)', (r->>'id')::uuid));
  perform pg_temp.en_tant_que(a);
  perform pg_temp.echoue('motif_requis', format('select public.decider_retrait(%L, false, '''')', (r->>'id')::uuid));
  perform pg_temp.ok(public.decider_retrait((r->>'id')::uuid, false, 'Numéro Wave invalide') = 'ok', 'refus admin');
  select solde_xof, en_attente_retrait_xof into solde_b, att_b from public.portefeuilles where user_id = b; perform pg_temp.ok(solde_b = 12400 and att_b = 0, 'refus : solde recrédité 12 400, attente 0');
  select statut into txt from public.retraits where id = (r->>'id')::uuid; perform pg_temp.ok(txt = 'refuse', 'statut refuse');
  perform pg_temp.ok(public.decider_retrait((r->>'id')::uuid, false, 'encore') = 'deja_traite', 'retrait déjà traité');
  perform pg_temp.en_tant_que(b);
  r := public.demander_retrait(10000, 'orange_money', '+2250700000001');
  perform pg_temp.en_tant_que(a);
  perform pg_temp.ok(public.decider_retrait((r->>'id')::uuid, true) = 'ok', 'validation admin');
  select solde_xof, en_attente_retrait_xof into solde_b, att_b from public.portefeuilles where user_id = b; perform pg_temp.ok(solde_b = 2400 and att_b = 0, 'validation : solde B = 2 400, attente 0');
  select statut into txt from public.retraits where id = (r->>'id')::uuid; perform pg_temp.ok(txt = 'valide', 'statut valide');
  select count(*) into n from public.portefeuille_mouvements where user_id = b and type in ('retrait_demande', 'retrait_annule'); perform pg_temp.ok(n = 3, 'mouvements de retrait (2 demandes + 1 annulation)');
  perform pg_temp.ok(public.decider_retrait('00000000-0000-4000-8000-00000000dead', true) = 'inconnu', 'retrait inconnu');

  -- 7) Petits cadeaux (0060) : 50 et 250 FCFA autorisés, part 20 % entière, prix hors pas de 50 refusé par la RPC admin.
  select part, net into v_part, v_net from public.calculer_part_cadeau(50, 20);   perform pg_temp.ok(v_part = 10 and v_net = 40, 'part 50 à 20 %');
  select part, net into v_part, v_net from public.calculer_part_cadeau(250, 20);  perform pg_temp.ok(v_part = 50 and v_net = 200, 'part 250 à 20 %');
  select id into etoile from public.cadeaux_catalogue where code = 'etoile';
  select id into ourson from public.cadeaux_catalogue where code = 'ourson';
  perform pg_temp.en_tant_que(a);
  r := public.envoyer_cadeau(etoile, b, 'post', post);
  perform pg_temp.ok((r->>'prix_xof')::int = 50 and (r->>'part_plateforme_xof')::int = 10 and (r->>'net_destinataire_xof')::int = 40, 'étoile 50 : part 10, net 40');
  r := public.envoyer_cadeau(ourson, b, 'post', post);
  perform pg_temp.ok((r->>'prix_xof')::int = 250 and (r->>'part_plateforme_xof')::int = 50 and (r->>'net_destinataire_xof')::int = 200, 'ourson 250 : part 50, net 200');
  select solde_xof into solde_a from public.portefeuilles where user_id = a; perform pg_temp.ok(solde_a = 4700, 'solde A = 4700 (5000 − 50 − 250)');
  select solde_xof into solde_b from public.portefeuilles where user_id = b; perform pg_temp.ok(solde_b = 2640, 'solde B = 2640 (2400 + 40 + 200)');
  perform pg_temp.echoue('prix_invalide', 'select public.admin_cadeau_sauver(null, ''test'', ''Test'', 75, ''rose'', false, 99)');
  perform pg_temp.ok(public.admin_cadeau_sauver(null, 'test', 'Test', 150, 'rose', false, 99) is not null, 'prix 150 accepté par la RPC admin');

  raise notice 'tests OK';
end $$;

rollback;
select 'tests OK (transaction annulée)' as resultat;
