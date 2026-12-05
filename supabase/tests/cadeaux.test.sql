-- Tests unitaires des RPC portefeuille / cadeaux / retraits / cloche (migrations 0057–0062).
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
  c uuid := '00000000-0000-4000-8000-0000000000c3';
  d uuid := '00000000-0000-4000-8000-0000000000d4';
  rose uuid; parfum uuid; etoile uuid; ourson uuid; rec uuid; post uuid; post_a uuid; r jsonb; r2 jsonb; r3 jsonb; v_part int; v_net int; n int; solde_a int; solde_b int; att_b int; txt text; v_plafond int; v_limite int;
  l1 record; l2 record; l3 record; v_vu boolean; v_rem timestamptz;
  r4 jsonb; v_match uuid; v_notif uuid; solde_av_a int; solde_av_b int;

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

  -- 8) Cadeau d'attention (0061) : like + cadeau depuis Découvrir, priorité d'affichage, vue garantie, atomicité, merci.
  --     A a déjà 5 cadeaux aujourd'hui : la limite du jour est relevée le temps de cette section.
  perform pg_temp.en_tant_que(a);
  update public.parametres set valeur = 20 where cle = 'cadeau_limite_jour';
  perform pg_temp.echoue('like_requis', format('select public.envoyer_cadeau(%L, %L, %L, %L)', rose, b, 'profil', b));
  insert into public.swipes (from_user, to_user, action) values (a, b, 'like');
  r := public.envoyer_cadeau(rose, b, 'profil', b, 'Pour toi');
  perform pg_temp.ok((r->>'prix_xof')::int = 500 and (r->>'net_destinataire_xof')::int = 400, 'cadeau d’attention : 500, net 400');
  perform pg_temp.ok((r->>'restant_aujourd_hui')::int = 14, 'limite du jour décomptée (20 − 5 − 1)');
  select count(*) into n from public.portefeuille_mouvements where cadeau_id = (r->>'id')::uuid and cible_type = 'profil'; perform pg_temp.ok(n = 3, 'trois écritures de gravité « profil »');
  select solde_xof into solde_a from public.portefeuilles where user_id = a; perform pg_temp.ok(solde_a = 4200, 'solde A = 4200 (4700 − 500)');
  select solde_xof into solde_b from public.portefeuilles where user_id = b; perform pg_temp.ok(solde_b = 3040, 'solde B = 3040 (2640 + 400)');
  -- 8b) Un seul cadeau d'attention par profil et par 7 jours glissants ; la cible est le profil lui-même.
  perform pg_temp.echoue('cadeau_deja_envoye', format('select public.envoyer_cadeau(%L, %L, %L, %L)', etoile, b, 'profil', b));
  perform pg_temp.echoue('cible_invalide', format('select public.envoyer_cadeau(%L, %L, %L, %L)', etoile, b, 'profil', a));
  -- 8c) File du destinataire : like avec cadeau en tête (même plus ancien), puis like avec mot, puis like simple.
  insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data) values
    (c, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-c@invalid', 'x', now(), now(), now(), '{"provider":"email","providers":["email"]}', '{}'),
    (d, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-d@invalid', 'x', now(), now(), now(), '{"provider":"email","providers":["email"]}', '{}');
  update public.profiles set account_status = 'active', verification_level = 3, prenom = 'Test C', genre = 'femme', recherche = 'homme', birth_date = '1996-01-01', ville = 'Abidjan' where id = c;
  update public.profiles set account_status = 'active', verification_level = 3, prenom = 'Test D', genre = 'femme', recherche = 'homme', birth_date = '1997-01-01', ville = 'Abidjan' where id = d;
  update public.swipes set created_at = now() - interval '3 hours' where from_user = a and to_user = b;
  update public.cadeaux set cree_le = now() - interval '3 hours' where id = (r->>'id')::uuid;
  insert into public.swipes (from_user, to_user, action, note, created_at) values (c, b, 'like', 'Coucou', now() - interval '2 hours');
  insert into public.swipes (from_user, to_user, action, created_at) values (d, b, 'like', now() - interval '1 hour');
  perform pg_temp.en_tant_que(b);
  select * into l1 from public.likes_recus() limit 1;
  select * into l2 from public.likes_recus() offset 1 limit 1;
  select * into l3 from public.likes_recus() offset 2 limit 1;
  perform pg_temp.ok(l1.id = a and l1.cadeau_prix_xof = 500 and l1.cadeau_net_xof = 400 and l1.cadeau_nom is not null and not l1.cadeau_remercie, 'like avec cadeau en tête, champs du cadeau présents');
  perform pg_temp.ok(l2.id = c and l2.note = 'Coucou' and l2.cadeau_id is null, 'like avec mot ensuite');
  perform pg_temp.ok(l3.id = d and l3.note is null and l3.cadeau_id is null, 'like simple ensuite');
  -- 8d) Ouvrir sa file = cadeaux vus (une seule fois, seulement pour le destinataire) ; « Merci » sans match.
  perform pg_temp.ok(public.marquer_cadeaux_profil_vus() = 1, 'première ouverture : 1 cadeau vu');
  perform pg_temp.ok(public.marquer_cadeaux_profil_vus() = 0, 'seconde ouverture : rien de nouveau');
  select vu_le is not null into v_vu from public.cadeaux where id = (r->>'id')::uuid; perform pg_temp.ok(v_vu, 'vu_le renseigné');
  perform pg_temp.ok(public.remercier_cadeau((r->>'id')::uuid), 'merci enregistré');
  perform pg_temp.ok(not public.remercier_cadeau((r->>'id')::uuid), 'merci idempotent (false la seconde fois)');
  select count(*) into n from public.matches where user_a = least(a, b) and user_b = greatest(a, b); perform pg_temp.ok(n = 0, 'merci ne crée pas de match');
  perform pg_temp.en_tant_que(a);
  perform pg_temp.ok(not public.remercier_cadeau((r->>'id')::uuid), 'l’expéditeur ne peut pas remercier à la place du destinataire');
  -- 8e) Vue garantie : cadeau non vu depuis plus de 72 h → remboursement intégral ; cadeau vu → jamais remboursé.
  perform pg_temp.en_tant_que(c);
  insert into public.recharges (user_id, montant_xof) values (c, 1000) returning id into rec;
  perform public.crediter_recharge(rec, 1000);
  r2 := public.envoyer_cadeau(rose, b, 'profil', b);
  update public.cadeaux set cree_le = now() - interval '4 days' where id in ((r->>'id')::uuid, (r2->>'id')::uuid);
  perform pg_temp.ok(public.rembourser_cadeaux_profil_non_vus() = 1, 'un seul cadeau remboursé (celui de C, non vu)');
  select rembourse_le into v_rem from public.cadeaux where id = (r->>'id')::uuid; perform pg_temp.ok(v_rem is null, 'cadeau vu par B : non remboursé');
  select solde_xof into solde_a from public.portefeuilles where user_id = c; perform pg_temp.ok(solde_a = 1000, 'solde C recrédité à 1000');
  select solde_xof into solde_b from public.portefeuilles where user_id = b; perform pg_temp.ok(solde_b = 3040, 'solde B = 3040 (400 repris)');
  select count(*) into n from public.portefeuille_mouvements where cadeau_id = (r2->>'id')::uuid; perform pg_temp.ok(n = 6, 'trois écritures de remboursement (6 au total avec l’envoi)');
  perform pg_temp.ok(public.rembourser_cadeaux_profil_non_vus() = 0, 'rien à rembourser au second passage');
  perform pg_temp.en_tant_que(b);
  select * into l2 from public.likes_recus() offset 1 limit 1;
  perform pg_temp.ok(l2.id = c and l2.cadeau_id is null, 'le like de C n’affiche plus de cadeau après remboursement');
  -- 8f) Like + cadeau atomiques : refus du cadeau => aucun like enregistré ; succès => match si réciproque.
  perform pg_temp.en_tant_que(c);
  perform pg_temp.echoue('deja_swipe', format('select public.aimer_avec_cadeau(%L, %L)', b, rose));
  perform pg_temp.en_tant_que(b);
  perform pg_temp.echoue('solde_insuffisant', format('select public.aimer_avec_cadeau(%L, %L, %L)', c, parfum, 'Bonjour'));
  select count(*) into n from public.swipes where from_user = b and to_user = c; perform pg_temp.ok(n = 0, 'aucun like B → C après refus du cadeau');
  select solde_xof into solde_b from public.portefeuilles where user_id = b; perform pg_temp.ok(solde_b = 3040, 'solde B inchangé après refus');
  r3 := public.aimer_avec_cadeau(a, rose, 'Bonjour A');
  perform pg_temp.ok((r3->>'match')::boolean and (r3->>'matchId') is not null and (r3->>'id') is not null, 'B like A avec cadeau : match');
  select count(*) into n from public.swipes where from_user = b and to_user = a and action = 'like' and note = 'Bonjour A'; perform pg_temp.ok(n = 1, 'like B → A enregistré avec le mot');
  select message into txt from public.cadeaux where id = (r3->>'id')::uuid and cible_type = 'profil'; perform pg_temp.ok(txt = 'Bonjour A', 'message du cadeau enregistré');
  select solde_xof into solde_b from public.portefeuilles where user_id = b; perform pg_temp.ok(solde_b = 2540, 'solde B = 2540 (3040 − 500)');
  update public.parametres set valeur = v_limite where cle = 'cadeau_limite_jour';

  -- 9) Cloche + cadeau en conversation + « ton match est en ligne » (0062).
  -- 9a) Cadeau dans le match A ↔ B : débit + message-cadeau dans la conversation, en une seule écriture atomique.
  select id into v_match from public.matches where user_a = least(a, b) and user_b = greatest(a, b);
  update public.parametres set valeur = 20 where cle = 'cadeau_limite_jour';
  perform pg_temp.en_tant_que(b);
  select solde_xof into solde_av_b from public.portefeuilles where user_id = b;
  select solde_xof into solde_av_a from public.portefeuilles where user_id = a;
  r4 := public.envoyer_cadeau(rose, a, 'match', v_match, 'Pour toi 🌹');
  perform pg_temp.ok((r4->>'message_id') is not null, 'cadeau en conversation : message créé');
  select body into txt from public.messages where id = (r4->>'message_id')::uuid and cadeau_id = (r4->>'id')::uuid; perform pg_temp.ok(txt = 'Pour toi 🌹', 'message lié au cadeau, texte conservé');
  select solde_xof into solde_b from public.portefeuilles where user_id = b; perform pg_temp.ok(solde_b = solde_av_b - 500, 'solde B débité de 500');
  select solde_xof into solde_a from public.portefeuilles where user_id = a; perform pg_temp.ok(solde_a = solde_av_a + 400, 'solde A crédité du net (400)');
  -- Tout se joue dans la même transaction (même now()) et le match vient avec un message d'intro daté now() + 1 s : on ordonne explicitement.
  update public.messages set created_at = now() + interval '2 seconds' where id = (r4->>'message_id')::uuid;
  r4 := public.envoyer_cadeau(etoile, a, 'match', v_match);
  update public.messages set created_at = now() + interval '3 seconds' where id = (r4->>'message_id')::uuid;
  select body into txt from public.messages where id = (r4->>'message_id')::uuid; perform pg_temp.ok(txt = '🎁', 'cadeau sans mot : corps 🎁');
  select count(*) into n from public.messages where match_id = v_match and cadeau_id is not null; perform pg_temp.ok(n = 2, 'deux messages-cadeaux dans la conversation');
  select count(*) into n from public.portefeuille_mouvements where cible_type = 'match'; perform pg_temp.ok(n = 6, '6 mouvements (envoyé / reçu / part plateforme par cadeau)');
  perform pg_temp.en_tant_que(c);
  perform pg_temp.echoue('cible_invalide', format('select public.envoyer_cadeau(%L, %L, %L, %L)', rose, b, 'match', v_match));
  perform pg_temp.en_tant_que(b);
  perform pg_temp.echoue('cible_invalide', format('select public.envoyer_cadeau(%L, %L, %L, %L)', rose, c, 'match', v_match));
  perform pg_temp.echoue('solde_insuffisant', format('select public.envoyer_cadeau(%L, %L, %L, %L)', parfum, a, 'match', v_match));
  perform pg_temp.echoue('plafond_atteint', format('select public.envoyer_cadeau(%L, %L, %L, %L)', (select id from public.cadeaux_catalogue where code = 'licorne'), a, 'match', v_match));
  select count(*) into n from public.messages where match_id = v_match and cadeau_id is not null; perform pg_temp.ok(n = 2, 'échecs : aucun message parasite');
  select solde_xof into solde_b from public.portefeuilles where user_id = b; perform pg_temp.ok(solde_b = solde_av_b - 550, 'échecs : solde B inchangé');
  update public.parametres set valeur = v_limite where cle = 'cadeau_limite_jour';
  -- 9b) mes_matchs : le cadeau est le dernier message de la conversation, et il est non lu pour A.
  perform pg_temp.en_tant_que(a);
  select dernier_message, non_lus into txt, n from public.mes_matchs() limit 1;
  perform pg_temp.ok(txt = '🎁' and n >= 2, 'mes_matchs (A) : dernier message = 🎁, non lus ≥ 2');
  -- 9c) Cloche : journal consultable par son propriétaire seulement, compteur, lecture, purge.
  insert into public.notifications (user_id, cat, titre, corps, url, cree_le) values
    (a, 'messages', 'Awa', 'Nouveau message', '/matchs', now() - interval '2 hours'),
    (a, 'likes', 'Love Infinity', 'C’est un match !', '/likes', now()),
    (a, 'compte', 'Ancien', 'À purger', null, now() - interval '40 days'),
    (c, 'compte', 'Pour C', 'Invisible pour A', null, now());
  perform pg_temp.ok(public.notifications_non_lues() = 3, 'A : 3 notifications non lues');
  select count(*) into n from public.notifications_liste(); perform pg_temp.ok(n = 3, 'liste de A : 3 lignes');
  select corps into txt from public.notifications_liste() limit 1; perform pg_temp.ok(txt = 'C’est un match !', 'la plus récente d’abord');
  select id into v_notif from public.notifications where user_id = a and corps = 'Nouveau message';
  perform pg_temp.ok(public.notifications_marquer_lues(v_notif) = 1, 'une notification marquée lue');
  perform pg_temp.ok(public.notifications_non_lues() = 2, 'A : 2 non lues');
  perform pg_temp.ok(public.notifications_marquer_lues(null) = 2, 'toutes les autres marquées lues');
  perform pg_temp.ok(public.notifications_non_lues() = 0, 'A : plus aucune non lue');
  perform pg_temp.en_tant_que(c);
  select count(*) into n from public.notifications_liste(); perform pg_temp.ok(n = 1, 'C ne voit que sa notification');
  perform pg_temp.ok(public.notifications_marquer_lues(v_notif) = 0, 'C ne peut pas marquer la notification de A');
  perform pg_temp.ok(public.purger_notifications() = 1, 'purge : 1 notification de plus de 30 jours');
  -- 9d) Annonce « en ligne » : une fois par 24 h, seulement aux matchs qui n’ont pas écrit depuis 24 h, jamais si présence masquée.
  perform pg_temp.en_tant_que(b);
  update public.profiles set presence_visible = true, annonce_en_ligne_le = null where id = b;
  select count(*) into n from public.matchs_a_prevenir_en_ligne(); perform pg_temp.ok(n = 1, 'B en ligne : A est prévenu (1 match)');
  select count(*) into n from public.matchs_a_prevenir_en_ligne(); perform pg_temp.ok(n = 0, 'second appel sous 24 h : personne');
  update public.profiles set annonce_en_ligne_le = null where id = b;
  perform pg_temp.en_tant_que(a);
  insert into public.messages (match_id, sender_id, body) values (v_match, a, 'Coucou B');
  perform pg_temp.en_tant_que(b);
  select count(*) into n from public.matchs_a_prevenir_en_ligne(); perform pg_temp.ok(n = 0, 'A a écrit il y a moins de 24 h : pas de relance');
  update public.profiles set annonce_en_ligne_le = null, presence_visible = false where id = b;
  select count(*) into n from public.matchs_a_prevenir_en_ligne(); perform pg_temp.ok(n = 0, 'présence masquée : pas d’annonce');
  update public.profiles set presence_visible = true where id = b;

  raise notice 'tests OK';
end $$;

rollback;
select 'tests OK (transaction annulée)' as resultat;
