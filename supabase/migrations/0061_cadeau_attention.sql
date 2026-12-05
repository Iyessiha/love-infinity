-- 0061 : Cadeau d'attention — un cadeau accompagne un like envoyé depuis Découvrir.
-- Il met le like en tête de la file du destinataire et le révèle même sans Premium ; il n'achète jamais
-- une réponse. « Vue garantie » : like non ouvert sous 72 h → remboursement intégral au donneur (cron quotidien).

alter table public.cadeaux drop constraint if exists cadeaux_cible_type_check;
alter table public.cadeaux add constraint cadeaux_cible_type_check check (cible_type in ('story', 'post', 'profil'));
alter table public.cadeaux add column if not exists vu_le timestamptz;
alter table public.cadeaux add column if not exists rembourse_le timestamptz;
alter table public.cadeaux add column if not exists remercie_le timestamptz;

alter table public.portefeuille_mouvements drop constraint if exists portefeuille_mouvements_type_check;
alter table public.portefeuille_mouvements add constraint portefeuille_mouvements_type_check
  check (type in ('recharge', 'cadeau_envoye', 'cadeau_recu', 'part_plateforme', 'retrait_demande', 'retrait_annule', 'cadeau_rembourse', 'cadeau_repris'));
alter table public.portefeuille_mouvements drop constraint if exists portefeuille_mouvements_cible_type_check;
alter table public.portefeuille_mouvements add constraint portefeuille_mouvements_cible_type_check
  check (cible_type is null or cible_type in ('story', 'post', 'profil'));

insert into public.parametres (cle, valeur) values ('cadeau_vue_delai_h', 72) on conflict (cle) do nothing;

create index if not exists cadeaux_profil_non_vus_idx on public.cadeaux (cree_le)
  where cible_type = 'profil' and vu_le is null and rembourse_le is null;

-- envoyer_cadeau : nouveau type de cible « profil » (le cadeau accompagne un like déjà envoyé,
-- un seul par profil et par 7 jours glissants). Le reste (plafonds, portefeuilles, écritures) est inchangé.
create or replace function public.envoyer_cadeau(p_cadeau uuid, p_pour uuid, p_cible_type text, p_cible_id uuid, p_message text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  me public.profiles; dest public.profiles; cat public.cadeaux_catalogue; s public.stories;
  pw_me public.portefeuilles; n int; total int; v_part int; v_net int; nouv uuid;
  solde_me int; solde_dest int; msg text := nullif(btrim(coalesce(p_message, '')), '');
begin
  select * into me from public.profiles where id = auth.uid();
  if me.id is null or me.account_status <> 'active' then raise exception 'compte_inactif'; end if;
  if p_pour = me.id then raise exception 'cadeau_soi_meme'; end if;
  select * into dest from public.profiles where id = p_pour;
  if dest.id is null or dest.account_status <> 'active' then raise exception 'destinataire_indisponible'; end if;
  if exists (select 1 from public.blocks b where (b.blocker = me.id and b.blocked = p_pour) or (b.blocker = p_pour and b.blocked = me.id)) then
    raise exception 'bloque';
  end if;
  if p_cible_type not in ('story', 'post', 'profil') then raise exception 'cible_invalide'; end if;
  if p_cible_type = 'profil' then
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
  if pw_me.solde_xof < cat.prix_xof then raise exception 'solde_insuffisant'; end if;
  select part, net into v_part, v_net from public.calculer_part_cadeau(cat.prix_xof, public.parametre('cadeau_part_pct'));
  update public.portefeuilles set solde_xof = solde_xof - cat.prix_xof, modifie_le = now() where user_id = me.id returning solde_xof into solde_me;
  update public.portefeuilles set solde_xof = solde_xof + v_net, total_recu_xof = total_recu_xof + v_net, modifie_le = now() where user_id = p_pour returning solde_xof into solde_dest;
  insert into public.cadeaux (de_id, pour_id, cadeau_id, prix_xof, part_plateforme_xof, net_destinataire_xof, cible_type, cible_id, message)
    values (me.id, p_pour, cat.id, cat.prix_xof, v_part, v_net, p_cible_type, p_cible_id, msg) returning id into nouv;
  insert into public.portefeuille_mouvements (user_id, type, montant_xof, solde_apres_xof, part_plateforme_xof, cible_type, cible_id, cadeau_id, contrepartie_id, libelle) values
    (me.id, 'cadeau_envoye', -cat.prix_xof, solde_me, v_part, p_cible_type, p_cible_id, nouv, p_pour, cat.nom),
    (p_pour, 'cadeau_recu', v_net, solde_dest, v_part, p_cible_type, p_cible_id, NouV, me.id, cat.nom),
    (null, 'part_plateforme', v_part, null, v_part, p_cible_type, p_cible_id, NouV, null, cat.nom);
  return jsonb_build_object('id', NouV, 'cadeau_id', cat.id, 'prix_xof', cat.prix_xof, 'part_plateforme_xof', v_part, 'net_destinataire_xof', v_net,
                            'solde_xof', solde_me, 'restant_aujourd_hui', public.parametre('cadeau_limite_jour') - n - 1);
end $$;

-- Le destinataire a ouvert sa file de likes : ses cadeaux d'attention sont « vus » (plus de remboursement possible).
create or replace function public.marquer_cadeaux_profil_vus()
returns integer language sql security definer set search_path = '' as $$
  select count(*) from (update public.cadeaux set vu_le = now()
                         where pour_id = auth.uid() and cible_type = 'profil' and vu_le is null and rembourse_le is null
                         returning 1) m
$$;
revoke execute on function public.marquer_cadeaux_profil_vus() from public, anon;
grant execute on function public.marquer_cadeaux_profil_vus() to authenticated;

-- Like + cadeau d'attention en UNE transaction (depuis Découvrir) : le swipe déclenche les triggers 0003
-- (compte actif, compatibilité, blocage, 5 likes/j, match) puis `envoyer_cadeau` débite et écrit.
-- Si le cadeau est refusé (solde, plafond, déjà envoyé…), le like est annulé : rien n'est consommé.
create or replace function public.aimer_avec_cadeau(p_pour uuid, p_cadeau uuid, p_message text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid(); msg text := nullif(btrim(coalesce(p_message, '')), ''); v_match uuid; v_cadeau jsonb; deja text;
begin
  if me is null then raise exception 'compte_inactif'; end if;
  if p_pour = me then raise exception 'cadeau_soi_meme'; end if;
  select action into deja from public.swipes where from_user = me and to_user = p_pour;
  if deja is not null then raise exception 'deja_swipe'; end if;
  insert into public.swipes (from_user, to_user, action, note) values (me, p_pour, 'like', msg);
  select id into v_match from public.matches where user_a = least(me, p_pour) and user_b = greatest(me, p_pour);
  v_cadeau := public.envoyer_cadeau(p_cadeau, p_pour, 'profil', p_pour, msg);
  return v_cadeau || jsonb_build_object('match', v_match is not null, 'matchId', v_match);
end $$;
revoke execute on function public.aimer_avec_cadeau(uuid, uuid, text) from public, anon;
grant execute on function public.aimer_avec_cadeau(uuid, uuid, text) to authenticated;

-- « Merci 🌸 » : le destinataire remercie sans matcher (pas de match, pas de like en retour).
create or replace function public.remercier_cadeau(p_cadeau uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  update public.cadeaux set remercie_le = now()
   where id = p_cadeau and pour_id = auth.uid() and cible_type = 'profil' and remercie_le is null;
  get diagnostics n = row_count;
  return n > 0;
end $$;
revoke execute on function public.remercier_cadeau(uuid) from public, anon;
grant execute on function public.remercier_cadeau(uuid) to authenticated;

-- Vue garantie (cron quotidien) : cadeau d'attention non vu sous `cadeau_vue_delai_h` heures → écritures inversées
-- (donneur +prix, destinataire −net, plateforme −part). Si le destinataire a déjà retiré le montant, on ne rembourse pas.
create or replace function public.rembourser_cadeaux_profil_non_vus()
returns integer language plpgsql security definer set search_path = '' as $$
declare
  c record; v_nom text; pw_dest public.portefeuilles; solde_me int; solde_dest int; n int := 0;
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
    if pw_dest.user_id is null or pw_dest.solde_xof < c.net_destinataire_xof then continue; end if;
    update public.portefeuilles set solde_xof = solde_xof + c.prix_xof, modifie_le = now() where user_id = c.de_id returning solde_xof into solde_me;
    update public.portefeuilles set solde_xof = solde_xof - c.net_destinataire_xof, total_recu_xof = greatest(0, total_recu_xof - c.net_destinataire_xof), modifie_le = now()
     where user_id = c.pour_id returning solde_xof into solde_dest;
    insert into public.portefeuille_mouvements (user_id, type, montant_xof, solde_apres_xof, part_plateforme_xof, cible_type, cible_id, cadeau_id, contrepartie_id, libelle) values
      (c.de_id, 'cadeau_rembourse', c.prix_xof, solde_me, -c.part_plateforme_xof, 'profil', c.cible_id, c.id, c.pour_id, v_nom),
      (c.pour_id, 'cadeau_repris', -c.net_destinataire_xof, solde_dest, -c.part_plateforme_xof, 'profil', c.cible_id, c.id, c.de_id, v_nom),
      (null, 'part_plateforme', -c.part_plateforme_xof, null, -c.part_plateforme_xof, 'profil', c.cible_id, c.id, null, v_nom);
    update public.cadeaux set rembourse_le = now() where id = c.id;
    n := n + 1;
  end loop;
  return n;
end $$;
revoke execute on function public.rembourser_cadeaux_profil_non_vus() from public, anon, authenticated;

-- Likes reçus : le cadeau d'attention (le plus récent, non remboursé) accompagne le like ; les likes avec cadeau
-- passent en tête (prix décroissant), puis ceux avec un mot, puis les autres. Changement du type de retour => drop + create.
drop function if exists public.likes_recus();
create function public.likes_recus()
returns table(id uuid, prenom text, age integer, ville text, verification_level integer, photo_path text, note text, cree_le timestamptz, pays text,
              cadeau_id uuid, cadeau_nom text, cadeau_icone text, cadeau_prix_xof integer, cadeau_net_xof integer, cadeau_cree_le timestamptz, cadeau_remercie boolean)
language sql stable security definer set search_path to '' as $$
  select p.id, p.prenom, extract(year from age(p.birth_date))::int, p.ville, p.verification_level,
         (select pp.path from public.profile_photos pp where pp.user_id = p.id order by pp.position limit 1),
         s.note, s.created_at, p.pays,
         cd.id, cat.nom, cat.icone, cd.prix_xof, cd.net_destinataire_xof, cd.cree_le, cd.remercie_le is not null
  from public.swipes s
  join public.profiles p on p.id = s.from_user
  join public.profiles me on me.id = s.to_user
  left join lateral (
    select c.id, c.cadeau_id, c.prix_xof, c.net_destinataire_xof, c.cree_le, c.remercie_le from public.cadeaux c
     where c.de_id = s.from_user and c.pour_id = s.to_user and c.cible_type = 'profil' and c.rembourse_le is null
     order by c.cree_le desc limit 1) cd on true
  left join public.cadeaux_catalogue cat on cat.id = cd.cadeau_id
  where s.to_user = auth.uid() and s.action = 'like' and me.account_status = 'active'
    and p.account_status = 'active' and not p.en_pause and p.genre = me.recherche and p.recherche = me.genre
    and not exists (select 1 from public.swipes m where m.from_user = me.id and m.to_user = p.id)
    and not exists (select 1 from public.blocks b where (b.blocker = me.id and b.blocked = p.id) or (b.blocker = p.id and b.blocked = me.id))
  order by (cd.id is null), cd.prix_xof desc nulls last, (s.note is null), s.created_at desc
$$;
revoke execute on function public.likes_recus() from public, anon;
grant execute on function public.likes_recus() to authenticated;
