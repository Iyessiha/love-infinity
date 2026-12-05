-- 0062 : Cloche de notifications, alerte « ton match est en ligne », cadeau offert dans une conversation.
-- 1) `notifications` : journal de tout ce qui est poussé (lib/push.ts) — alimente la cloche de /matchs, même sans
--    abonnement push. 2) À la connexion, un membre annonce sa présence à ses matchs (≤ 1 fois / 24 h) qui n'ont pas
--    écrit depuis 24 h. 3) `envoyer_cadeau(…, 'match', <match_id>)` débite et écrit le message-cadeau dans la conversation.

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  cat text not null check (cat in ('messages', 'likes', 'sorties', 'compte')),
  titre text not null,
  corps text not null,
  url text,
  icon text,
  cle text,
  cree_le timestamptz not null default now(),
  lue_le timestamptz
);
create index if not exists notifications_user_idx on public.notifications (user_id, cree_le desc);
create index if not exists notifications_non_lues_idx on public.notifications (user_id) where lue_le is null;
alter table public.notifications enable row level security;
create policy "notifications_lecture_perso" on public.notifications for select to authenticated using (user_id = auth.uid());

create or replace function public.notifications_liste(p_limit integer default 30)
returns table(id uuid, cat text, titre text, corps text, url text, icon text, cree_le timestamptz, lue_le timestamptz)
language sql stable security definer set search_path = '' as $$
  select n.id, n.cat, n.titre, n.corps, n.url, n.icon, n.cree_le, n.lue_le
  from public.notifications n
  where n.user_id = auth.uid()
  order by n.cree_le desc
  limit least(greatest(coalesce(p_limit, 30), 1), 50)
$$;
revoke execute on function public.notifications_liste(integer) from public, anon;
grant execute on function public.notifications_liste(integer) to authenticated;

create or replace function public.notifications_non_lues()
returns integer language sql stable security definer set search_path = '' as $$
  select count(*)::integer from public.notifications where user_id = auth.uid() and lue_le is null
$$;
revoke execute on function public.notifications_non_lues() from public, anon;
grant execute on function public.notifications_non_lues() to authenticated;

-- Marque comme lues une notification (p_id) ou toutes (p_id nul) ; renvoie le nombre concerné.
create or replace function public.notifications_marquer_lues(p_id uuid default null)
returns integer language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  update public.notifications set lue_le = now()
   where user_id = auth.uid() and lue_le is null and (p_id is null or id = p_id);
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.notifications_marquer_lues(uuid) from public, anon;
grant execute on function public.notifications_marquer_lues(uuid) to authenticated;

-- Purge (cron horaire) : plus de 30 jours.
create or replace function public.purger_notifications()
returns integer language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  delete from public.notifications where cree_le < now() - interval '30 days';
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.purger_notifications() from public, anon, authenticated;

-- 2) « Ton match est en ligne » : à la connexion (POST /api/presence/en-ligne), le membre annonce sa présence à ses
--    matchs qui n'ont pas écrit depuis 24 h. Au plus une annonce par membre et par 24 h, 20 matchs au plus (les plus récents),
--    jamais si le membre masque sa présence ou si l'autre l'a bloqué / est inactif.
alter table public.profiles add column if not exists annonce_en_ligne_le timestamptz;

create or replace function public.matchs_a_prevenir_en_ligne()
returns table(match_id uuid, autre_id uuid)
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid(); dernier timestamptz; visible boolean;
begin
  if me is null then return; end if;
  select annonce_en_ligne_le, presence_visible into dernier, visible from public.profiles where id = me;
  if visible is false then return; end if;
  if dernier is not null and dernier > now() - interval '24 hours' then return; end if;
  update public.profiles set annonce_en_ligne_le = now() where id = me;
  return query
    select m.id, case when m.user_a = me then m.user_b else m.user_a end
    from public.matches m
    join public.profiles p on p.id = case when m.user_a = me then m.user_b else m.user_a end
    where (m.user_a = me or m.user_b = me)
      and p.account_status = 'active'
      and not public.bloque_entre(me, p.id)
      and not exists (select 1 from public.messages x
                       where x.match_id = m.id and x.sender_id = p.id and x.created_at > now() - interval '24 hours')
    order by m.created_at desc
    limit 20;
end $$;
revoke execute on function public.matchs_a_prevenir_en_ligne() from public, anon;
grant execute on function public.matchs_a_prevenir_en_ligne() to authenticated;

-- 3) Cadeau dans une conversation : cible « match » = l'identifiant du match ; le cadeau devient un message.
alter table public.cadeaux drop constraint if exists cadeaux_cible_type_check;
alter table public.cadeaux add constraint cadeaux_cible_type_check check (cible_type in ('story', 'post', 'profil', 'match'));
alter table public.portefeuille_mouvements drop constraint if exists portefeuille_mouvements_cible_type_check;
alter table public.portefeuille_mouvements add constraint portefeuille_mouvements_cible_type_check
  check (cible_type is null or cible_type in ('story', 'post', 'profil', 'match'));
alter table public.messages add column if not exists cadeau_id uuid references public.cadeaux (id) on delete set null;

create or replace function public.envoyer_cadeau(p_cadeau uuid, p_pour uuid, p_cible_type text, p_cible_id uuid, p_message text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  me public.profiles; dest public.profiles; cat public.cadeaux_catalogue; s public.stories;
  pw_me public.portefeuilles; n int; total int; v_part int; v_net int; nouv uuid; v_msg uuid;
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
  -- En conversation, le cadeau est aussi un message (mêmes règles qu'un message écrit : participant, vérification, rythme).
  if p_cible_type = 'match' then
    insert into public.messages (match_id, sender_id, body, cadeau_id)
      values (p_cible_id, me.id, coalesce(msg, '🎁'), nouv) returning id into v_msg;
  end if;
  return jsonb_build_object('id', NouV, 'cadeau_id', cat.id, 'prix_xof', cat.prix_xof, 'part_plateforme_xof', v_part, 'net_destinataire_xof', v_net,
                            'solde_xof', solde_me, 'restant_aujourd_hui', public.parametre('cadeau_limite_jour') - n - 1, 'message_id', v_msg);
end $$;
