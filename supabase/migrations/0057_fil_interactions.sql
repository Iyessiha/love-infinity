-- 0057 : interactions du Fil (likes, commentaires) et modération au niveau du contenu.
--  • post_likes / post_commentaires : lecture directe (RLS), écriture uniquement par RPC (interagir_post, commenter_post,
--    supprimer_commentaire) — compte « active » requis, ni blocage ni contenu masqué, filtre anti-contact, limite de débit.
--  • stories.masque : un contenu masqué disparaît du Fil sans être supprimé (preuve conservée pour l'admin).
--  • reports.cible_type / cible_id : signalement ciblé (story, post ou commentaire) via signaler_contenu() ;
--    à partir de « signalements_avant_masque » signalements distincts ouverts, le contenu est masqué automatiquement.
--  • admin_masquer_contenu() : masque / réaffiche un contenu (administrateur uniquement).

create table if not exists public.post_likes (
  post_id uuid not null references public.stories (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
create index if not exists post_likes_user_idx on public.post_likes (user_id, created_at);
alter table public.post_likes enable row level security;
create policy "post_likes_lecture" on public.post_likes for select to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.account_status = 'active'));

create table if not exists public.post_commentaires (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.stories (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  texte text not null check (char_length(texte) between 1 and 300),
  masque boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists post_commentaires_post_idx on public.post_commentaires (post_id, created_at);
create index if not exists post_commentaires_user_idx on public.post_commentaires (user_id, created_at);
alter table public.post_commentaires enable row level security;
create policy "post_commentaires_lecture" on public.post_commentaires for select to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.account_status = 'active'));
-- Pas de policy d'insertion : les commentaires passent par commenter_post(). Un membre peut supprimer les siens.
create policy "post_commentaires_suppression_perso" on public.post_commentaires for delete to authenticated using (user_id = auth.uid());

alter table public.stories add column if not exists masque boolean not null default false;

-- Paramètres modifiables en base (lus par les fonctions SECURITY DEFINER ; aucune policy : service_role uniquement).
create table if not exists public.parametres (
  cle text primary key check (cle ~ '^[a-z0-9_]{2,40}$'),
  valeur integer not null,
  modifie_le timestamptz not null default now()
);
insert into public.parametres (cle, valeur) values ('signalements_avant_masque', 3) on conflict (cle) do nothing;

-- Signalements ciblés sur un contenu (en plus des signalements de membre existants).
alter table public.reports
  add column if not exists cible_type text check (cible_type in ('story', 'post', 'commentaire')),
  add column if not exists cible_id uuid;
create unique index if not exists reports_cible_uniq on public.reports (reporter_id, cible_type, cible_id) where cible_id is not null;

-- Le Fil n'affiche plus les contenus masqués (même type de retour qu'avant : create or replace).
create or replace function public.stories_actives()
returns table (user_id uuid, prenom text, story_id uuid, path text, created_at timestamptz, est_moi boolean, kind text, texte text, fond smallint, destination text, legende text)
language sql stable security definer set search_path = '' as $$
  select s.user_id, p.prenom, s.id, s.path, s.created_at, (s.user_id = me.id), s.kind, s.texte, s.fond, s.destination, s.legende
  from public.profiles me
  join public.stories s on s.expires_at > now() and not s.masque
  join public.profiles p on p.id = s.user_id
  where me.id = auth.uid() and me.account_status = 'active'
    and (s.user_id = me.id or (
      p.account_status = 'active' and not p.en_pause and p.genre = me.recherche and p.recherche = me.genre
      and not exists (select 1 from public.blocks b
                      where (b.blocker = me.id and b.blocked = p.id) or (b.blocker = p.id and b.blocked = me.id))))
  order by (s.user_id = me.id) desc, s.user_id, s.created_at
$$;

-- Like / unlike d'une publication ou d'une story (distinct du like de rencontre).
create or replace function public.interagir_post(p_post uuid, p_action text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare me public.profiles; s public.stories;
begin
  select * into me from public.profiles where id = auth.uid();
  if me.id is null or me.account_status <> 'active' then raise exception 'compte_inactif'; end if;
  if p_action not in ('like', 'unlike') then raise exception 'action_invalide'; end if;
  select * into s from public.stories where id = p_post and not masque and expires_at > now();
  if s.id is null then raise exception 'publication_introuvable'; end if;
  if s.user_id <> me.id and exists (select 1 from public.blocks b where (b.blocker = me.id and b.blocked = s.user_id) or (b.blocker = s.user_id and b.blocked = me.id)) then
    raise exception 'bloque';
  end if;
  if p_action = 'like' then
    insert into public.post_likes (post_id, user_id) values (p_post, me.id) on conflict do nothing;
  else
    delete from public.post_likes where post_id = p_post and user_id = me.id;
  end if;
  return jsonb_build_object('jai_like', exists (select 1 from public.post_likes where post_id = p_post and user_id = me.id),
                            'likes', (select count(*) from public.post_likes where post_id = p_post));
end $$;

create or replace function public.commenter_post(p_post uuid, p_texte text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare me public.profiles; s public.stories; txt text := btrim(coalesce(p_texte, '')); c public.post_commentaires;
begin
  select * into me from public.profiles where id = auth.uid();
  if me.id is null or me.account_status <> 'active' then raise exception 'compte_inactif'; end if;
  select * into s from public.stories where id = p_post and not masque and expires_at > now();
  if s.id is null then raise exception 'publication_introuvable'; end if;
  if s.user_id <> me.id and exists (select 1 from public.blocks b where (b.blocker = me.id and b.blocked = s.user_id) or (b.blocker = s.user_id and b.blocked = me.id)) then
    raise exception 'bloque';
  end if;
  if char_length(txt) < 1 or char_length(txt) > 300 then raise exception 'texte_invalide'; end if;
  -- Regex sans antislash ([.] au lieu de \.) : insensible à la couche d'échappement des outils d'application des migrations.
  if txt ~* '(https?://|www[.]|[.]com|[.]net|@[a-z0-9_]{3,})' or txt ~ '([0-9][[:space:].-]*){8,}' then raise exception 'contact_interdit'; end if;
  if (select count(*) from public.post_commentaires where user_id = me.id and created_at > now() - interval '10 minutes') >= 10 then
    raise exception 'trop_rapide';
  end if;
  insert into public.post_commentaires (post_id, user_id, texte) values (p_post, me.id, txt) returning * into c;
  return jsonb_build_object('id', c.id, 'user_id', c.user_id, 'prenom', me.prenom, 'texte', c.texte, 'created_at', c.created_at, 'est_moi', true,
                            'commentaires', (select count(*) from public.post_commentaires where post_id = p_post and not masque));
end $$;

create or replace function public.supprimer_commentaire(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from public.post_commentaires where id = p_id and user_id = auth.uid();
end $$;

-- Compteurs et état « j'aime » pour une liste de publications (page Fil).
create or replace function public.post_interactions(p_posts uuid[] default null)
returns table(post_id uuid, likes integer, commentaires integer, jai_like boolean)
language sql stable security definer set search_path = '' as $$
  select s.id,
         (select count(*)::int from public.post_likes l where l.post_id = s.id),
         (select count(*)::int from public.post_commentaires c where c.post_id = s.id and not c.masque),
         exists (select 1 from public.post_likes l where l.post_id = s.id and l.user_id = auth.uid())
  from public.stories s
  where s.expires_at > now() and not s.masque
    and (p_posts is null or s.id = any (p_posts))
    and (s.user_id = auth.uid() or exists (
      select 1 from public.profiles p where p.id = s.user_id and p.account_status = 'active' and not p.en_pause))
$$;

create or replace function public.post_commentaires_liste(p_post uuid, p_limite integer default 50)
returns table(id uuid, user_id uuid, prenom text, texte text, created_at timestamptz, est_moi boolean)
language sql stable security definer set search_path = '' as $$
  select c.id, c.user_id, coalesce(pr.prenom, ''), c.texte, c.created_at, (c.user_id = auth.uid())
  from public.post_commentaires c
  join public.stories s on s.id = c.post_id and not s.masque and s.expires_at > now()
  left join public.profiles pr on pr.id = c.user_id
  where c.post_id = p_post and not c.masque
  order by c.created_at desc
  limit least(greatest(coalesce(p_limite, 50), 1), 100)
$$;

-- Signaler un contenu précis (story, publication du Fil ou commentaire). Dédupliqué par (membre, contenu).
create or replace function public.signaler_contenu(p_cible_type text, p_cible_id uuid, p_reason text, p_details text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare me public.profiles; auteur uuid; s public.stories; n int; seuil int;
begin
  select * into me from public.profiles where id = auth.uid();
  if me.id is null or me.account_status <> 'active' then raise exception 'compte_inactif'; end if;
  if p_cible_type in ('story', 'post') then
    select * into s from public.stories where id = p_cible_id;
    if s.id is null then raise exception 'contenu_introuvable'; end if;
    auteur := s.user_id;
  elsif p_cible_type = 'commentaire' then
    select * into s from public.stories where id = (select c.post_id from public.post_commentaires c where c.id = p_cible_id);
    if s.id is null then raise exception 'contenu_introuvable'; end if;
    auteur := (select c.user_id from public.post_commentaires c where c.id = p_cible_id);
  else
    raise exception 'cible_invalide';
  end if;
  if auteur = me.id then raise exception 'signalement_impossible'; end if;
  if char_length(coalesce(p_details, '')) > 500 then raise exception 'texte_invalide'; end if;

  insert into public.reports (reporter_id, reported_id, reason, details, cible_type, cible_id)
  values (me.id, auteur, p_reason, nullif(btrim(coalesce(p_details, '')), ''), p_cible_type, p_cible_id)
  on conflict (reporter_id, cible_type, cible_id) where cible_id is not null do nothing;

  -- Masquage automatique à partir de N signalements distincts ouverts sur le même contenu.
  select valeur into seuil from public.parametres where cle = 'signalements_avant_masque';
  seuil := coalesce(seuil, 3);
  select count(*) into n from public.reports where status = 'open' and cible_type = p_cible_type and cible_id = p_cible_id;
  if n >= seuil then
    if p_cible_type = 'commentaire' then update public.post_commentaires set masque = true where id = p_cible_id;
    else update public.stories set masque = true where id = p_cible_id; end if;
  end if;
  return jsonb_build_object('ok', true, 'masque', n >= seuil, 'signalements', n);
end $$;

-- Administrateur : masque ou réaffiche un contenu, et classe les signalements ouverts le concernant.
create or replace function public.admin_masquer_contenu(p_cible_type text, p_id uuid, p_masque boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'interdit'; end if;
  if p_cible_type = 'commentaire' then
    update public.post_commentaires set masque = p_masque where id = p_id;
  elsif p_cible_type in ('story', 'post') then
    update public.stories set masque = p_masque where id = p_id;
  else
    raise exception 'cible_invalide';
  end if;
  if p_masque then update public.reports set status = 'handled' where cible_type = p_cible_type and cible_id = p_id and status = 'open'; end if;
end $$;

revoke execute on function public.interagir_post(uuid, text), public.commenter_post(uuid, text), public.supprimer_commentaire(uuid),
  public.post_interactions(uuid[]), public.post_commentaires_liste(uuid, integer), public.signaler_contenu(text, uuid, text, text),
  public.admin_masquer_contenu(text, uuid, boolean), public.stories_actives() from public, anon;
grant execute on function public.interagir_post(uuid, text), public.commenter_post(uuid, text), public.supprimer_commentaire(uuid),
  public.post_interactions(uuid[]), public.post_commentaires_liste(uuid, integer), public.signaler_contenu(text, uuid, text, text),
  public.admin_masquer_contenu(text, uuid, boolean), public.stories_actives() to authenticated;
