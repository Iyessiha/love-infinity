-- 0058 : portefeuille (FCFA entiers), recharges GeniusPay, cadeaux virtuels, retraits.
--  • Lecture côté client par RLS (portefeuille, mouvements, recharges, cadeaux, retraits : propriétaire uniquement) ;
--    AUCUNE policy d'écriture : toutes les écritures passent par des fonctions SECURITY DEFINER.
--  • Recharge : la ligne `recharges` est créée avant le paiement ; le solde n'est crédité que par crediter_recharge(),
--    appelée depuis le webhook signé, de façon idempotente (for update + 'deja_traite' + montant contrôlé).
--  • Cadeau : envoyer_cadeau() est la seule écriture — prix relu en base (jamais fourni par le client), part plateforme
--    calculée par calculer_part_cadeau() (arrondi à l'unité, part + net = prix), débit / crédit / grand livre / ligne
--    cadeau dans la même transaction. Limites anti-fraude sur 24 h glissantes (parametres).
--  • Retrait : demander_retrait() exige le niveau de vérification, le minimum et un seul retrait en attente ;
--    decider_retrait() (admin) valide, ou refuse et recrédite.

insert into public.parametres (cle, valeur) values
  ('cadeau_part_pct', 20), ('cadeau_limite_jour', 5), ('cadeau_plafond_xof_jour', 10000),
  ('retrait_min_xof', 10000), ('retrait_delai_jours', 7), ('retrait_niveau', 3)
on conflict (cle) do nothing;

create or replace function public.parametre(p_cle text)
returns integer language sql stable security definer set search_path = '' as $$
  select valeur from public.parametres where cle = p_cle
$$;

-- Part plateforme et net destinataire : FCFA entiers, part + net = prix quel que soit le pourcentage.
create or replace function public.calculer_part_cadeau(p_prix integer, p_pct integer)
returns table(part integer, net integer)
language sql immutable set search_path = '' as $$
  select least(p_prix, round(p_prix * greatest(0, least(coalesce(p_pct, 0), 100)) / 100.0)::integer),
         p_prix - least(p_prix, round(p_prix * greatest(0, least(coalesce(p_pct, 0), 100)) / 100.0)::integer)
$$;

create table if not exists public.portefeuilles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  solde_xof integer not null default 0 check (solde_xof >= 0),
  en_attente_retrait_xof integer not null default 0 check (en_attente_retrait_xof >= 0),
  total_recharge_xof integer not null default 0,
  total_recu_xof integer not null default 0,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
alter table public.portefeuilles enable row level security;
create policy "portefeuille_lecture_perso" on public.portefeuilles for select to authenticated using (user_id = auth.uid());

create table if not exists public.cadeaux_catalogue (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z0-9_]{2,32}$'),
  nom text not null check (char_length(nom) between 1 and 40),
  prix_xof integer not null check (prix_xof >= 100 and prix_xof % 100 = 0),
  icone text not null check (icone ~ '^[a-z0-9_]{2,32}$'),
  actif boolean not null default true,
  ordre integer not null default 0
);
alter table public.cadeaux_catalogue enable row level security;
create policy "cadeaux_catalogue_lecture" on public.cadeaux_catalogue for select to authenticated using (true);
insert into public.cadeaux_catalogue (code, nom, prix_xof, icone, ordre) values
  ('rose', 'Rose', 500, 'rose', 1),
  ('coeur', 'Cœur', 1000, 'coeur', 2),
  ('bouquet', 'Bouquet', 2000, 'bouquet', 3),
  ('parfum', 'Parfum', 5000, 'parfum', 4)
on conflict (code) do nothing;

create table if not exists public.cadeaux (
  id uuid primary key default gen_random_uuid(),
  de_id uuid not null references auth.users (id) on delete cascade,
  pour_id uuid not null references auth.users (id) on delete cascade,
  cadeau_id uuid not null references public.cadeaux_catalogue (id),
  prix_xof integer not null check (prix_xof > 0),
  part_plateforme_xof integer not null check (part_plateforme_xof >= 0),
  net_destinataire_xof integer not null check (net_destinataire_xof >= 0),
  cible_type text not null check (cible_type in ('story', 'post')),
  cible_id uuid not null,
  message text check (message is null or char_length(message) <= 120),
  cree_le timestamptz not null default now(),
  check (de_id <> pour_id),
  check (part_plateforme_xof + net_destinataire_xof = prix_xof)
);
create index if not exists cadeaux_de_idx on public.cadeaux (de_id, cree_le desc);
create index if not exists cadeaux_pour_idx on public.cadeaux (pour_id, cree_le desc);
create index if not exists cadeaux_cible_idx on public.cadeaux (cible_type, cible_id);
alter table public.cadeaux enable row level security;
create policy "cadeaux_lecture_participants" on public.cadeaux for select to authenticated using (de_id = auth.uid() or pour_id = auth.uid());

create table if not exists public.portefeuille_mouvements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  type text not null check (type in ('recharge', 'cadeau_envoye', 'cadeau_recu', 'part_plateforme', 'retrait_demande', 'retrait_annule')),
  montant_xof integer not null,
  solde_apres_xof integer,
  part_plateforme_xof integer,
  cible_type text check (cible_type is null or cible_type in ('story', 'post')),
  cible_id uuid,
  cadeau_id uuid references public.cadeaux (id) on delete set null,
  contrepartie_id uuid references auth.users (id) on delete set null,
  libelle text,
  cree_le timestamptz not null default now()
);
create index if not exists mouvements_user_idx on public.portefeuille_mouvements (user_id, cree_le desc);
alter table public.portefeuille_mouvements enable row level security;
create policy "mouvements_lecture_perso" on public.portefeuille_mouvements for select to authenticated using (user_id = auth.uid());

create table if not exists public.recharges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  montant_xof integer not null check (montant_xof > 0),
  statut text not null default 'pending' check (statut in ('pending', 'paid', 'failed', 'cancelled', 'expired')),
  genius_id text,
  genius_reference text,
  cree_le timestamptz not null default now(),
  paye_le timestamptz
);
create index if not exists recharges_user_idx on public.recharges (user_id, cree_le desc);
alter table public.recharges enable row level security;
create policy "recharges_lecture_perso" on public.recharges for select to authenticated using (user_id = auth.uid());

create table if not exists public.retraits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  montant_xof integer not null check (montant_xof > 0),
  methode text not null check (methode in ('wave', 'orange_money', 'momo', 'moov', 'usdt_trc20', 'usdt_bep20')),
  coordonnees text not null check (char_length(coordonnees) between 5 and 120),
  statut text not null default 'en_attente' check (statut in ('en_attente', 'valide', 'refuse')),
  motif_refus text check (motif_refus is null or char_length(motif_refus) <= 200),
  echeance_le timestamptz not null,
  cree_le timestamptz not null default now(),
  traite_le timestamptz,
  traite_par uuid references auth.users (id) on delete set null
);
create index if not exists retraits_user_idx on public.retraits (user_id, cree_le desc);
create index if not exists retraits_statut_idx on public.retraits (statut, cree_le);
alter table public.retraits enable row level security;
create policy "retraits_lecture_perso" on public.retraits for select to authenticated using (user_id = auth.uid());

-- Recharge : appelée uniquement par le webhook (service_role). Idempotente.
create or replace function public.crediter_recharge(p_recharge uuid, p_montant integer)
returns text language plpgsql security definer set search_path = '' as $$
declare r public.recharges; solde integer;
begin
  select * into r from public.recharges where id = p_recharge for update;
  if r.id is null then return 'inconnu'; end if;
  if r.statut = 'paid' then return 'deja_traite'; end if;
  if p_montant <> r.montant_xof then return 'montant_different'; end if;
  update public.recharges set statut = 'paid', paye_le = now() where id = r.id;
  insert into public.portefeuilles (user_id) values (r.user_id) on conflict (user_id) do nothing;
  update public.portefeuilles
     set solde_xof = solde_xof + r.montant_xof, total_recharge_xof = total_recharge_xof + r.montant_xof, modifie_le = now()
   where user_id = r.user_id returning solde_xof into solde;
  insert into public.portefeuille_mouvements (user_id, type, montant_xof, solde_apres_xof, libelle)
    values (r.user_id, 'recharge', r.montant_xof, solde, 'Recharge GeniusPay');
  return 'ok';
end $$;
revoke execute on function public.crediter_recharge(uuid, integer) from public, anon, authenticated;
grant execute on function public.crediter_recharge(uuid, integer) to service_role;

-- Envoyer un cadeau à une story ou une publication d'un autre membre. Une seule transaction, un seul point d'écriture.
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
  if p_cible_type not in ('story', 'post') then raise exception 'cible_invalide'; end if;
  select * into s from public.stories
   where id = p_cible_id and user_id = p_pour and not masque and expires_at > now()
     and destination = (case when p_cible_type = 'post' then 'fil' else 'story' end);
  if s.id is null then raise exception 'cible_invalide'; end if;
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

-- Cadeaux reçus par un contenu (sans montants) : affichés sur la publication.
create or replace function public.cadeaux_cible(p_cible_type text, p_cible_id uuid)
returns table(cadeau_id uuid, de_id uuid, de_prenom text, icone text, nom text, cree_le timestamptz, est_moi boolean)
language sql stable security definer set search_path = '' as $$
  select c.id, c.de_id, coalesce(pr.prenom, ''), cat.icone, cat.nom, c.cree_le, (c.de_id = auth.uid())
  from public.cadeaux c
  join public.cadeaux_catalogue cat on cat.id = c.cadeau_id
  left join public.profiles pr on pr.id = c.de_id
  where c.cible_type = p_cible_type and c.cible_id = p_cible_id
    and exists (select 1 from public.profiles me where me.id = auth.uid() and me.account_status = 'active')
  order by c.cree_le desc limit 50
$$;

-- Demander un retrait : niveau de vérification, minimum, un seul retrait en attente ; débit atomique.
create or replace function public.demander_retrait(p_montant integer, p_methode text, p_coordonnees text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare me public.profiles; pw public.portefeuilles; r public.retraits; solde int; coord text := btrim(coalesce(p_coordonnees, ''));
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
  if pw.solde_xof < p_montant then raise exception 'solde_insuffisant'; end if;
  update public.portefeuilles
     set solde_xof = solde_xof - p_montant, en_attente_retrait_xof = en_attente_retrait_xof + p_montant, modifie_le = now()
   where user_id = me.id returning solde_xof into solde;
  insert into public.retraits (user_id, montant_xof, methode, coordonnees, echeance_le)
    values (me.id, p_montant, p_methode, coord, now() + make_interval(days => public.parametre('retrait_delai_jours')))
    returning * into r;
  insert into public.portefeuille_mouvements (user_id, type, montant_xof, solde_apres_xof, libelle)
    values (me.id, 'retrait_demande', -p_montant, solde, p_methode);
  return jsonb_build_object('id', r.id, 'montant_xof', r.montant_xof, 'echeance_le', r.echeance_le, 'solde_xof', solde);
end $$;

-- Cadeaux affichés sur plusieurs publications du Fil en un seul appel (sans montants ni messages).
create or replace function public.cadeaux_publications(p_posts uuid[] default null)
returns table(cible_id uuid, cadeau_id uuid, de_id uuid, de_prenom text, icone text, nom text, cree_le timestamptz, est_moi boolean)
language sql stable security definer set search_path = '' as $$
  select c.cible_id, c.id, c.de_id, coalesce(pr.prenom, ''), cat.icone, cat.nom, c.cree_le, (c.de_id = auth.uid())
  from public.cadeaux c
  join public.cadeaux_catalogue cat on cat.id = c.cadeau_id
  left join public.profiles pr on pr.id = c.de_id
  where c.cible_type = 'post' and (p_posts is null or c.cible_id = any (p_posts))
    and c.cree_le > now() - interval '30 days'
    and exists (select 1 from public.profiles me where me.id = auth.uid() and me.account_status = 'active')
  order by c.cree_le desc
  limit 200
$$;

-- Paramètres visibles par les membres (montant minimum de retrait, délai, niveau, limites de cadeaux).
create or replace function public.parametres_membres()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'retrait_min_xof', public.parametre('retrait_min_xof'),
    'retrait_delai_jours', public.parametre('retrait_delai_jours'),
    'retrait_niveau', public.parametre('retrait_niveau'),
    'cadeau_limite_jour', public.parametre('cadeau_limite_jour'),
    'cadeau_plafond_xof_jour', public.parametre('cadeau_plafond_xof_jour'))
$$;
revoke execute on function public.cadeaux_publications(uuid[]), public.parametres_membres() from public, anon;
grant execute on function public.cadeaux_publications(uuid[]), public.parametres_membres() to authenticated;

-- Administrateur : valider (fonds déjà débités) ou refuser (recrédite le solde) un retrait en attente.
create or replace function public.decider_retrait(p_id uuid, p_valide boolean, p_motif text default null)
returns text language plpgsql security definer set search_path = '' as $$
declare r public.retraits; solde int; motif text := nullif(btrim(coalesce(p_motif, '')), '');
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
     set solde_xof = solde_xof + r.montant_xof, en_attente_retrait_xof = greatest(0, en_attente_retrait_xof - r.montant_xof), modifie_le = now()
   where user_id = r.user_id returning solde_xof into solde;
  insert into public.portefeuille_mouvements (user_id, type, montant_xof, solde_apres_xof, libelle)
    values (r.user_id, 'retrait_annule', r.montant_xof, solde, motif);
  return 'ok';
end $$;

-- Administrateur : créer ou modifier une entrée du catalogue (désactiver plutôt que supprimer : les cadeaux envoyés y font référence).
create or replace function public.admin_cadeau_sauver(p_id uuid default null, p_code text default null, p_nom text default null, p_prix integer default null, p_icone text default null, p_actif boolean default true, p_ordre integer default 0)
returns uuid language plpgsql security definer set search_path = '' as $$
declare code text := lower(btrim(coalesce(p_code, ''))); nom text := btrim(coalesce(p_nom, '')); icone text := lower(btrim(coalesce(p_icone, ''))); v_id uuid;
begin
  if not public.is_admin() then raise exception 'interdit'; end if;
  if code !~ '^[a-z0-9_]{2,32}$' then raise exception 'code_invalide'; end if;
  if char_length(nom) < 1 or char_length(nom) > 40 then raise exception 'nom_invalide'; end if;
  if p_prix is null or p_prix < 100 or p_prix % 100 <> 0 then raise exception 'prix_invalide'; end if;
  if icone !~ '^[a-z0-9_]{2,32}$' then raise exception 'icone_invalide'; end if;
  if p_id is null then
    insert into public.cadeaux_catalogue (code, nom, prix_xof, icone, actif, ordre) values (code, nom, p_prix, icone, p_actif, p_ordre) returning id into v_id;
    return v_id;
  end if;
  update public.cadeaux_catalogue set code = code, nom = nom, prix_xof = p_prix, icone = icone, actif = p_actif, ordre = p_ordre where id = p_id returning id into v_id;
  if v_id is null then raise exception 'inconnu'; end if;
  return v_id;
end $$;

revoke execute on function public.envoyer_cadeau(uuid, uuid, text, uuid, text), public.cadeaux_cible(text, uuid),
  public.demander_retrait(integer, text, text), public.decider_retrait(uuid, boolean, text), public.admin_cadeau_sauver(uuid, text, text, integer, text, boolean, integer),
  public.calculer_part_cadeau(integer, integer), public.parametre(text) from public, anon;
grant execute on function public.envoyer_cadeau(uuid, uuid, text, uuid, text), public.cadeaux_cible(text, uuid),
  public.demander_retrait(integer, text, text), public.decider_retrait(uuid, boolean, text), public.admin_cadeau_sauver(uuid, text, text, integer, text, boolean, integer),
  public.calculer_part_cadeau(integer, integer) to authenticated;
revoke execute on function public.parametre(text) from authenticated;

-- Tableau de bord admin : dettes envers les membres (soldes + retraits en attente), activité cadeaux.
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
      'solde_membres_xof',   (select coalesce(sum(solde_xof + en_attente_retrait_xof), 0) from public.portefeuilles),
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
revoke execute on function public.admin_stats() from public, anon;
grant execute on function public.admin_stats() to authenticated;
