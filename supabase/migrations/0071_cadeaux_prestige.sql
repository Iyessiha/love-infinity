-- 0071 : palier « Prestige » (75 000 → 500 000 FCFA).
--  • Six cadeaux : diamant 75 000, elephant 100 000, bague 150 000, voiture 200 000, jet 300 000, chateau 500 000 ;
--    `ordre` = rang par prix croissant, recalculé pour tout le catalogue (idempotent).
--  • Anti-fraude : plafond quotidien relevé de 50 000 à 1 000 000 FCFA (uniquement s'il porte encore la valeur par
--    défaut 50 000) ; la limite de 5 cadeaux/jour et la part plateforme (20 %) sont inchangées.
--  • Certification : un cadeau d'au moins `cadeau_prestige_min_xof` (75 000) exige un profil certifié
--    (`cadeau_prestige_niveau` = 3, pièce d'identité validée) ; sinon `envoyer_cadeau` lève `certification_requise`
--    avant tout débit (et `aimer_avec_cadeau` annule du même coup le like, même transaction).
--  • Visuels : public/cadeaux/{diamant,elephant,bague,voiture,jet,chateau}-{640,192}.webp.

insert into public.cadeaux_catalogue (code, nom, prix_xof, icone, ordre) values
  ('diamant', 'Diamant', 75000, 'diamant', 0),
  ('elephant', 'Éléphant d’or', 100000, 'elephant', 0),
  ('bague', 'Bague de diamants', 150000, 'bague', 0),
  ('voiture', 'Voiture de luxe', 200000, 'voiture', 0),
  ('jet', 'Jet privé', 300000, 'jet', 0),
  ('chateau', 'Château', 500000, 'chateau', 0)
on conflict (code) do nothing;

update public.cadeaux_catalogue c set ordre = v.rang
  from (select id, row_number() over (order by prix_xof, code)::integer as rang from public.cadeaux_catalogue) v
  where v.id = c.id;

insert into public.parametres (cle, valeur) values
  ('cadeau_prestige_min_xof', 75000), ('cadeau_prestige_niveau', 3)
on conflict (cle) do nothing;

update public.parametres set valeur = 1000000, modifie_le = now()
  where cle = 'cadeau_plafond_xof_jour' and valeur = 50000;

-- Même fonction qu'en 0069, avec le contrôle « Prestige réservé aux certifiés » (les droits sont conservés).
create or replace function public.envoyer_cadeau(p_cadeau uuid, p_pour uuid, p_cible_type text, p_cible_id uuid, p_message text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  me public.profiles; dest public.profiles; cat public.cadeaux_catalogue; s public.stories;
  pw_me public.portefeuilles; n int; total int; v_part int; v_net int; nouv uuid; v_msg uuid;
  solde_me int; gains_dest int; msg text := nullif(btrim(coalesce(p_message, '')), '');
begin
  select * into me from public.profiles where id = auth.uid();
  if me.id is null or me.account_status <> 'active' then raise exception 'compte_inactif'; end if;
  if p_pour = me.id then raise exception 'cadeau_soi_meme'; end if;
  select * into dest from public.profiles where id = p_pour;
  if dest.id is null or dest.account_status <> 'active' then raise exception 'destinataire_indisponible'; end if;
  if exists (select 1 from public.blocks b where (b.blocker = me.id and b.blocked = p_pour) or (b.blocker = p_pour and b.blocked = me.id)) then
    raise exception 'bloque';
  end if;
  if p_cible_type not in ('story', 'post', 'profil', 'match') then raise exception 'cible_invalide'; end if;
  if p_cible_type = 'match' then
    -- Le match doit exister et relier les deux membres.
    if not exists (select 1 from public.matches m where m.id = p_cible_id
                   and ((m.user_a = me.id and m.user_b = p_pour) or (m.user_a = p_pour and m.user_b = me.id))) then
      raise exception 'cible_invalide';
    end if;
  elsif p_cible_type = 'profil' then
    if p_cible_id is distinct from p_pour then raise exception 'cible_invalide'; end if;
    if not exists (select 1 from public.swipes w where w.from_user = me.id and w.to_user = p_pour and w.action = 'like') then
      raise exception 'like_requis';
    end if;
    if exists (select 1 from public.cadeaux c where c.de_id = me.id and c.pour_id = p_pour and c.cible_type = 'profil' and c.cree_le > now() - interval '7 days') then
      raise exception 'cadeau_deja_envoye';
    end if;
  else
    select * into s from public.stories
     where id = p_cible_id and user_id = p_pour and not masque and expires_at > now()
       and destination = (case when p_cible_type = 'post' then 'fil' else 'story' end);
    if s.id is null then raise exception 'cible_invalide'; end if;
  end if;
  select * into cat from public.cadeaux_catalogue where id = p_cadeau and actif;
  if cat.id is null then raise exception 'cadeau_inconnu'; end if;
  -- Prestige (≥ cadeau_prestige_min_xof) : profil certifié requis (pièce d'identité validée, niveau 3).
  -- Vérifié avant tout décompte ou débit ; via `aimer_avec_cadeau`, le like est annulé du même coup (même transaction).
  if cat.prix_xof >= public.parametre('cadeau_prestige_min_xof')
     and coalesce(me.verification_level, 0) < public.parametre('cadeau_prestige_niveau') then
    raise exception 'certification_requise';
  end if;
  if msg is not null then
    if char_length(msg) > 120 then raise exception 'texte_invalide'; end if;
    if msg ~* '(https?://|www[.]|[.]com|[.]net|@[a-z0-9_]{3,})' or msg ~ '([0-9][[:space:].-]*){8,}' then raise exception 'contact_interdit'; end if;
  end if;
  -- Anti-fraude : nombre et montant sur 24 h glissantes.
  select count(*), coalesce(sum(prix_xof), 0) into n, total from public.cadeaux where de_id = me.id and cree_le > now() - interval '24 hours';
  if n >= public.parametre('cadeau_limite_jour') then raise exception 'limite_cadeaux'; end if;
  if total + cat.prix_xof > public.parametre('cadeau_plafond_xof_jour') then raise exception 'plafond_atteint'; end if;
  -- Portefeuilles verrouillés dans un ordre déterministe (anti-deadlock).
  insert into public.portefeuilles (user_id) values (me.id), (p_pour) on conflict (user_id) do nothing;
  perform 1 from public.portefeuilles where user_id in (least(me.id, p_pour), greatest(me.id, p_pour)) order by user_id for update;
  select * into pw_me from public.portefeuilles where user_id = me.id;
  -- Le cadeau se paie avec les crédits (recharges), jamais avec les gains.
  if pw_me.solde_xof < cat.prix_xof then raise exception 'solde_insuffisant'; end if;
  select part, net into v_part, v_net from public.calculer_part_cadeau(cat.prix_xof, public.parametre('cadeau_part_pct'));
  update public.portefeuilles set solde_xof = solde_xof - cat.prix_xof, modifie_le = now() where user_id = me.id returning solde_xof into solde_me;
  -- Le destinataire gagne sur son portefeuille Gains (retirable), pas sur ses crédits.
  update public.portefeuilles set gains_xof = gains_xof + v_net, total_recu_xof = total_recu_xof + v_net, modifie_le = now()
   where user_id = p_pour returning gains_xof into gains_dest;
  insert into public.cadeaux (de_id, pour_id, cadeau_id, prix_xof, part_plateforme_xof, net_destinataire_xof, cible_type, cible_id, message)
    values (me.id, p_pour, cat.id, cat.prix_xof, v_part, v_net, p_cible_type, p_cible_id, msg) returning id into nouv;
  -- `solde_apres_xof` : le solde du compartiment concerné (crédits pour l'envoyeur, gains pour le destinataire).
  insert into public.portefeuille_mouvements (user_id, type, montant_xof, solde_apres_xof, part_plateforme_xof, cible_type, cible_id, cadeau_id, contrepartie_id, libelle) values
    (me.id, 'cadeau_envoye', -cat.prix_xof, solde_me, v_part, p_cible_type, p_cible_id, nouv, p_pour, cat.nom),
    (p_pour, 'cadeau_recu', v_net, gains_dest, v_part, p_cible_type, p_cible_id, NouV, me.id, cat.nom),
    (null, 'part_plateforme', v_part, null, v_part, p_cible_type, p_cible_id, NouV, null, cat.nom);
  -- En conversation, le cadeau est aussi un message (mêmes règles qu'un message écrit : participant, vérification, rythme).
  if p_cible_type = 'match' then
    insert into public.messages (match_id, sender_id, body, cadeau_id)
      values (p_cible_id, me.id, coalesce(msg, '🎁'), nouv) returning id into v_msg;
  end if;
  return jsonb_build_object('id', NouV, 'cadeau_id', cat.id, 'prix_xof', cat.prix_xof, 'part_plateforme_xof', v_part, 'net_destinataire_xof', v_net,
                            'solde_xof', solde_me, 'gains_destinataire_xof', gains_dest,
                            'restant_aujourd_hui', public.parametre('cadeau_limite_jour') - n - 1, 'message_id', v_msg);
end $$;
