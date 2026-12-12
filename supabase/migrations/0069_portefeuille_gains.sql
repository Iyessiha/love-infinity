-- 0069 : deux portefeuilles distincts dans `portefeuilles`.
--  • solde_xof = CRÉDITS : l'argent rechargé (GeniusPay), utilisé pour offrir des cadeaux. Non retirable.
--  • gains_xof = GAINS : 80 % des cadeaux reçus, retirable par Mobile Money (demander_retrait). Non dépensable.
--  Avant, un seul solde mêlait les deux : on pouvait retirer une recharge, ou offrir un cadeau avec un gain.
--  Reprise : la part « gains » du solde existant (total reçu − retraits validés − en attente), bornée au solde,
--  passe dans gains_xof ; le reste reste en crédits. Les écritures (envoyer_cadeau, remboursement d'un cadeau
--  d'attention non vu, demander_retrait, decider_retrait) sont redéfinies sur la bonne colonne ; admin_stats
--  additionne les trois montants (dettes envers les membres). crediter_recharge ne change pas (crédits).

alter table public.portefeuilles
  add column if not exists gains_xof integer not null default 0 check (gains_xof >= 0);

with valides as (
  select user_id, sum(montant_xof) as v from public.retraits where statut = 'valide' group by user_id
), part as (
  select p.user_id,
         least(p.solde_xof, greatest(0, p.total_recu_xof - coalesce(v.v, 0) - p.en_attente_retrait_xof)) as g
  from public.portefeuilles p
  left join valides v on v.user_id = p.user_id
)
update public.portefeuilles p
   set gains_xof = part.g, solde_xof = p.solde_xof - part.g, modifie_le = now()
  from part
 where part.user_id = p.user_id and part.g > 0;

-- Envoyer un cadeau : le destinataire est crédité sur ses GAINS (retirables), plus sur le solde dépensable.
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

-- Vue garantie (cron quotidien) : cadeau d'attention non vu sous `cadeau_vue_delai_h` heures → écritures inversées
-- (donneur +prix en crédits, destinataire −net sur ses gains, plateforme −part). Si le destinataire a déjà retiré
-- le montant, on ne rembourse pas.
create or replace function public.rembourser_cadeaux_profil_non_vus()
returns integer language plpgsql security definer set search_path = '' as $$
declare
  c record; v_nom text; pw_dest public.portefeuilles; solde_me int; gains_dest int; n int := 0;
begin
  for c in
    select g.* from public.cadeaux g
     where g.cible_type = 'profil' and g.vu_le is null and g.rembourse_le is null
       and g.cree_le < now() - make_interval(hours => public.parametre('cadeau_vue_delai_h'))
     order by g.cree_le
  loop
    select cat.nom into v_nom from public.cadeaux_catalogue cat where cat.id = c.cadeau_id;
    perform 1 from public.portefeuilles where user_id in (least(c.de_id, c.pour_id), greatest(c.de_id, c.pour_id)) order by user_id for update;
    select * into pw_dest from public.portefeuilles where user_id = c.pour_id;
    if pw_dest.user_id is null or pw_dest.gains_xof < c.net_destinataire_xof then continue; end if;
    update public.portefeuilles set solde_xof = solde_xof + c.prix_xof, modifie_le = now() where user_id = c.de_id returning solde_xof into solde_me;
    update public.portefeuilles set gains_xof = gains_xof - c.net_destinataire_xof, total_recu_xof = greatest(0, total_recu_xof - c.net_destinataire_xof), modifie_le = now()
     where user_id = c.pour_id returning gains_xof into gains_dest;
    insert into public.portefeuille_mouvements (user_id, type, montant_xof, solde_apres_xof, part_plateforme_xof, cible_type, cible_id, cadeau_id, contrepartie_id, libelle) values
      (c.de_id, 'cadeau_rembourse', c.prix_xof, solde_me, -c.part_plateforme_xof, 'profil', c.cible_id, c.id, c.pour_id, v_nom),
      (c.pour_id, 'cadeau_repris', -c.net_destinataire_xof, gains_dest, -c.part_plateforme_xof, 'profil', c.cible_id, c.id, c.de_id, v_nom),
      (null, 'part_plateforme', -c.part_plateforme_xof, null, -c.part_plateforme_xof, 'profil', c.cible_id, c.id, null, v_nom);
    update public.cadeaux set rembourse_le = now() where id = c.id;
    n := n + 1;
  end loop;
  return n;
end $$;

-- Demander un retrait : niveau de vérification, minimum, un seul retrait en attente ; débit atomique des GAINS.
create or replace function public.demander_retrait(p_montant integer, p_methode text, p_coordonnees text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare me public.profiles; pw public.portefeuilles; r public.retraits; gains int; coord text := btrim(coalesce(p_coordonnees, ''));
begin
  select * into me from public.profiles where id = auth.uid();
  if me.id is null or me.account_status <> 'active' then raise exception 'compte_inactif'; end if;
  if coalesce(me.verification_level, 0) < public.parametre('retrait_niveau') then raise exception 'verification_insuffisante'; end if;
  if p_methode not in ('wave', 'orange_money', 'momo', 'moov', 'usdt_trc20', 'usdt_bep20') then raise exception 'methode_invalide'; end if;
  if char_length(coord) < 5 or char_length(coord) > 120 then raise exception 'coordonnees_invalides'; end if;
  if p_montant is null or p_montant < public.parametre('retrait_min_xof') then raise exception 'montant_minimum'; end if;
  insert into public.portefeuilles (user_id) values (me.id) on conflict (user_id) do nothing;
  select * into pw from public.portefeuilles where user_id = me.id for update;
  if exists (select 1 from public.retraits where user_id = me.id and statut = 'en_attente') then raise exception 'retrait_en_cours'; end if;
  -- Seuls les gains (cadeaux reçus) se retirent ; les crédits rechargés restent sur l'application.
  if pw.gains_xof < p_montant then raise exception 'solde_insuffisant'; end if;
  update public.portefeuilles
     set gains_xof = gains_xof - p_montant, en_attente_retrait_xof = en_attente_retrait_xof + p_montant, modifie_le = now()
   where user_id = me.id returning gains_xof into gains;
  insert into public.retraits (user_id, montant_xof, methode, coordonnees, echeance_le)
    values (me.id, p_montant, p_methode, coord, now() + make_interval(days => public.parametre('retrait_delai_jours')))
    returning * into r;
  insert into public.portefeuille_mouvements (user_id, type, montant_xof, solde_apres_xof, libelle)
    values (me.id, 'retrait_demande', -p_montant, gains, p_methode);
  return jsonb_build_object('id', r.id, 'montant_xof', r.montant_xof, 'echeance_le', r.echeance_le, 'solde_xof', pw.solde_xof, 'gains_xof', gains);
end $$;

-- Administrateur : valider (fonds déjà débités) ou refuser (recrédite les GAINS) un retrait en attente.
create or replace function public.decider_retrait(p_id uuid, p_valide boolean, p_motif text default null)
returns text language plpgsql security definer set search_path = '' as $$
declare r public.retraits; gains int; motif text := nullif(btrim(coalesce(p_motif, '')), '');
begin
  if not public.is_admin() then raise exception 'interdit'; end if;
  select * into r from public.retraits where id = p_id for update;
  if r.id is null then return 'inconnu'; end if;
  if r.statut <> 'en_attente' then return 'deja_traite'; end if;
  if p_valide then
    -- Fonds déjà débités à la demande : la validation solde l'attente (l'argent sort du système).
    update public.retraits set statut = 'valide', traite_le = now(), traite_par = auth.uid() where id = r.id;
    insert into public.portefeuilles (user_id) values (r.user_id) on conflict (user_id) do nothing;
    update public.portefeuilles set en_attente_retrait_xof = greatest(0, en_attente_retrait_xof - r.montant_xof), modifie_le = now() where user_id = r.user_id;
    return 'ok';
  end if;
  if motif is null or char_length(motif) > 200 then raise exception 'motif_requis'; end if;
  update public.retraits set statut = 'refuse', motif_refus = motif, traite_le = now(), traite_par = auth.uid() where id = r.id;
  insert into public.portefeuilles (user_id) values (r.user_id) on conflict (user_id) do nothing;
  update public.portefeuilles
     set gains_xof = gains_xof + r.montant_xof, en_attente_retrait_xof = greatest(0, en_attente_retrait_xof - r.montant_xof), modifie_le = now()
   where user_id = r.user_id returning gains_xof into gains;
  insert into public.portefeuille_mouvements (user_id, type, montant_xof, solde_apres_xof, libelle)
    values (r.user_id, 'retrait_annule', r.montant_xof, gains, motif);
  return 'ok';
end $$;

-- Tableau de bord admin : dettes envers les membres = crédits + gains + retraits en attente.
create or replace function public.admin_stats()
returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare r jsonb;
begin
  if not public.is_admin() then raise exception 'interdit'; end if;
  select jsonb_build_object(
    'kpis', jsonb_build_object(
      'profils',      (select count(*) from public.profiles),
      'actifs',       (select count(*) from public.profiles where account_status = 'active'),
      'en_attente',   (select count(*) from public.profiles where account_status = 'pending'),
      'suspendus',    (select count(*) from public.profiles where account_status in ('suspended', 'banned')),
      'niveau1',      (select count(*) from public.profiles where verification_level >= 1),
      'niveau2',      (select count(*) from public.profiles where verification_level >= 2),
      'niveau3',      (select count(*) from public.profiles where verification_level >= 3),
      'inscrits_7j',  (select count(*) from public.profiles where created_at > now() - interval '7 days'),
      'verifs',       (select count(*) from public.verifications where status = 'pending'),
      'signalements', (select count(*) from public.reports where status = 'open'),
      'matchs',       (select count(*) from public.matches),
      'messages',     (select count(*) from public.messages),
      'abonnes',      (select count(*) from public.subscriptions where expires_at > now()),
      'revenus',      (select coalesce(sum(montant_xof), 0) from public.paiements where statut = 'paid'),
      'revenus_30j',  (select coalesce(sum(montant_xof), 0) from public.paiements where statut = 'paid' and paye_le > now() - interval '30 days'),
      'liste_attente',(select count(*) from public.waitlist),
      'retraits_en_attente', (select count(*) from public.retraits where statut = 'en_attente'),
      'solde_membres_xof',   (select coalesce(sum(solde_xof + gains_xof + en_attente_retrait_xof), 0) from public.portefeuilles),
      'cadeaux_30j',         (select count(*) from public.cadeaux where cree_le > now() - interval '30 days'),
      'parts_plateforme_xof',(select coalesce(sum(part_plateforme_xof), 0) from public.cadeaux)
    ),
    'inscriptions', coalesce((select jsonb_agg(jsonb_build_object('jour', to_char(j, 'YYYY-MM-DD'), 'n', coalesce(c.n, 0)) order by j)
      from generate_series((now() - interval '29 days')::date, now()::date, interval '1 day') j
      left join (select created_at::date d, count(*) n from public.profiles group by 1) c on c.d = j::date), '[]'),
    'verifs', coalesce((select jsonb_agg(jsonb_build_object('kind', kind, 'n', n, 'heures', h) order by kind)
      from (select kind, count(*) n, round(extract(epoch from (now() - min(created_at))) / 3600) h
            from public.verifications where status = 'pending' group by kind) x), '[]'),
    'signalements', coalesce((select jsonb_agg(jsonb_build_object('reason', reason, 'n', n) order by n desc)
      from (select reason, count(*) n from public.reports where status = 'open' group by reason) x), '[]'),
    'revenus_mois', coalesce((select jsonb_agg(jsonb_build_object('mois', mois, 'n', n, 'xof', xof) order by mois desc)
      from (select to_char(paye_le, 'YYYY-MM') mois, count(*) n, sum(montant_xof) xof
            from public.paiements where statut = 'paid' group by 1 order by 1 desc limit 12) x), '[]'),
    'pays', coalesce((select jsonb_agg(jsonb_build_object('country', phone_country, 'n', n) order by n desc)
      from (select phone_country, count(*) n from public.profiles where phone_country is not null group by 1 order by 2 desc limit 10) x), '[]'),
    'attente_pays', coalesce((select jsonb_agg(jsonb_build_object('country', country, 'n', n) order by n desc)
      from (select country, count(*) n from public.waitlist group by 1 order by 2 desc limit 10) x), '[]'),
    'entonnoir', jsonb_build_object('j7', public.admin_entonnoir(7), 'j30', public.admin_entonnoir(30))
  ) into r;
  return r;
end $$;

revoke execute on function public.envoyer_cadeau(uuid, uuid, text, uuid, text), public.demander_retrait(integer, text, text),
  public.decider_retrait(uuid, boolean, text) from public, anon;
-- decider_retrait vérifie is_admin() en base (admin : retraits) ; les autres fonctions sont réservées au cron / au service_role.
grant execute on function public.envoyer_cadeau(uuid, uuid, text, uuid, text), public.demander_retrait(integer, text, text),
  public.decider_retrait(uuid, boolean, text) to authenticated;
revoke execute on function public.rembourser_cadeaux_profil_non_vus() from public, anon, authenticated;
