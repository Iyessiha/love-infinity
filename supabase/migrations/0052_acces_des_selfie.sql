-- 0052 : Accès à l'application dès la vidéo selfie validée (niveau 2).
--
-- Règle d'activation : numéro + au moins une photo publiée + vidéo selfie validée.
-- La pièce d'identité (niveau 3) devient un palier de confiance supérieur :
--   - badge « Certifié » sur le profil ;
--   - visibilité prioritaire dans Découvrir (classement) ;
--   - seul un profil certifié peut afficher son label Diaspora / prochain séjour ;
--   - 7 jours d'Essentiel offerts à la première validation de la pièce.
-- L'administrateur peut exiger la pièce d'identité sur un profil douteux (id_requis) :
--   le compte repasse alors « en attente » tant que la pièce n'est pas validée.

alter table public.profiles add column if not exists id_requis boolean not null default false;
alter table public.profiles add column if not exists certifie_le timestamptz;

-- Active le compte (pending -> active) si toutes les conditions sont réunies. Ne touche jamais un compte suspendu ou banni.
create or replace function public.activer_compte_si_possible(p_user uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  update public.profiles p
    set account_status = 'active'
    where p.id = p_user
      and p.account_status = 'pending'
      and p.phone_e164 is not null
      and exists (select 1 from public.profile_photos pp where pp.user_id = p.id)
      and exists (select 1 from public.verifications s where s.user_id = p.id and s.kind = 'selfie' and s.status = 'approved')
      and (not p.id_requis
           or exists (select 1 from public.verifications d where d.user_id = p.id and d.kind = 'document' and d.status = 'approved'));
  get diagnostics n = row_count;
  return n > 0;
end $$;
revoke execute on function public.activer_compte_si_possible(uuid) from public, anon, authenticated;

-- Décision de l'administrateur : met à jour la demande, le niveau, puis active le compte si possible.
-- Une validation n'est accordée que s'il y a de quoi vérifier :
-- - photos : au moins une photo (publiée ou en attente) ;
-- - selfie : une vidéo reçue ET au moins une photo de profil à comparer ;
-- - document : la pièce reçue.
-- Nouvelles photos : publiées si validées, retirées de la file si refusées.
-- Première validation de la pièce : date de certification + 7 jours d'Essentiel offerts (une seule fois).
create or replace function public.decider_verification(p_id uuid, p_decision text, p_reason text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v public.verifications;
  a_fichier boolean;
  a_photo boolean;
  deja_certifie boolean;
begin
  if not public.is_admin() then raise exception 'interdit'; end if;
  if p_decision not in ('approved', 'rejected') then raise exception 'decision_invalide'; end if;
  select * into v from public.verifications where id = p_id and status = 'pending' for update;
  if not found then raise exception 'introuvable'; end if;

  if p_decision = 'approved' then
    a_fichier := exists (select 1 from public.verification_files f where f.verification_id = v.id);
    a_photo := exists (select 1 from public.profile_photos pp where pp.user_id = v.user_id)
            or exists (select 1 from public.photos_en_attente pa where pa.user_id = v.user_id);
    if v.kind = 'photos' and not a_photo then raise exception 'sans_element'; end if;
    if v.kind = 'selfie' and (not a_fichier or not a_photo) then raise exception 'sans_element'; end if;
    if v.kind = 'document' and not a_fichier then raise exception 'sans_element'; end if;
  end if;

  deja_certifie := exists (select 1 from public.verifications x
    where x.user_id = v.user_id and x.kind = 'document' and x.status = 'approved' and x.id <> v.id);

  update public.verifications
    set status = p_decision, reason = p_reason, reviewed_by = auth.uid(), reviewed_at = now()
    where id = p_id;

  if v.kind = 'photos' then
    if p_decision = 'approved' then
      insert into public.profile_photos (user_id, path, position)
        select pa.user_id, pa.path,
          coalesce((select max(pp.position) from public.profile_photos pp where pp.user_id = v.user_id), -1)
            + row_number() over (order by pa.created_at)
        from public.photos_en_attente pa where pa.user_id = v.user_id
        order by pa.created_at;
    end if;
    delete from public.photos_en_attente where user_id = v.user_id;
  end if;

  if p_decision = 'approved' then
    update public.profiles p
      set verification_level = greatest(p.verification_level, case v.kind when 'photos' then 1 when 'selfie' then 2 else 3 end)
      where p.id = v.user_id;

    if v.kind = 'document' and not deja_certifie then
      update public.profiles set certifie_le = now() where id = v.user_id and certifie_le is null;
      perform public.crediter_jours_essentiel(v.user_id, 7);
    end if;

    perform public.activer_compte_si_possible(v.user_id);
  end if;
end $$;
revoke execute on function public.decider_verification(uuid, text, text) from public, anon;
grant execute on function public.decider_verification(uuid, text, text) to authenticated;

-- Quand une photo de profil est publiée, le compte passe « actif » si le numéro et la vidéo selfie validée sont déjà là.
create or replace function public.activer_apres_photo()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform public.activer_compte_si_possible(new.user_id);
  return new;
end $$;
revoke all on function public.activer_apres_photo() from public, anon, authenticated;
drop trigger if exists activer_apres_photo on public.profile_photos;
create trigger activer_apres_photo after insert on public.profile_photos
  for each row execute function public.activer_apres_photo();

-- Administrateur : exiger (ou retirer l'exigence de) la pièce d'identité sur un profil douteux.
-- Si la pièce est exigée et non validée, le compte repasse « en attente » (invisible, sans découverte ni messages).
create or replace function public.exiger_id(p_id uuid, p_exiger boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'interdit'; end if;
  if p_id = auth.uid() then raise exception 'pas_soi_meme'; end if;
  if exists (select 1 from public.admins a where a.user_id = p_id) then raise exception 'pas_un_admin'; end if;
  update public.profiles set id_requis = p_exiger where id = p_id;
  if not found then raise exception 'introuvable'; end if;
  if p_exiger then
    update public.profiles set account_status = 'pending'
    where id = p_id and account_status = 'active'
      and not exists (select 1 from public.verifications d where d.user_id = p_id and d.kind = 'document' and d.status = 'approved');
  else
    perform public.activer_compte_si_possible(p_id);
  end if;
end $$;
revoke execute on function public.exiger_id(uuid, boolean) from public, anon;
grant execute on function public.exiger_id(uuid, boolean) to authenticated;

-- Membres déjà titulaires d'une vidéo selfie validée (avec numéro et photo) : leur compte passe actif.
update public.profiles p
  set account_status = 'active'
  where p.account_status = 'pending'
    and p.phone_e164 is not null
    and exists (select 1 from public.profile_photos pp where pp.user_id = p.id)
    and exists (select 1 from public.verifications s where s.user_id = p.id and s.kind = 'selfie' and s.status = 'approved');

-- Découvrir : les profils certifiés (niveau 3) remontent ; le séjour ne compte que pour un profil certifié.
create or replace function public.decouvrir(
  p_limit integer default 10, p_age_min integer default 18, p_age_max integer default 99,
  p_ville text default null, p_intention text default null, p_taille_min integer default null, p_taille_max integer default null,
  p_etudes text default null, p_enfants text default null, p_religion text default null, p_verif_min integer default null,
  p_pays text default null)
returns table(id uuid, prenom text, age integer, ville text, bio text, intention text, profession text, interets text[], langues text[],
              verification_level integer, photo_path text, taille_cm integer, etudes text, photos text[], membre_depuis timestamptz,
              theme text, prompts jsonb, premium boolean, pays text)
language sql stable security definer set search_path to '' as $$
  with moi as (
    select me.*, public.est_abonne(me.id) as prem
    from public.profiles me
    where me.id = auth.uid() and me.account_status = 'active'
  )
  select p.id, p.prenom, extract(year from age(p.birth_date))::int, p.ville, p.bio, p.intention, p.profession,
         p.interets, p.langues, p.verification_level,
         (select pp.path from public.profile_photos pp where pp.user_id = p.id order by pp.position limit 1),
         p.taille_cm, p.etudes,
         coalesce((select array_agg(pp.path order by pp.position) from public.profile_photos pp where pp.user_id = p.id), '{}'),
         p.created_at,
         case when public.est_premium(p.id) then p.theme else 'classique' end,
         p.prompts,
         public.est_premium(p.id),
         p.pays
  from moi me
  join public.profiles p on p.id <> me.id
  where p.account_status = 'active' and not p.en_pause and p.genre = me.recherche and p.recherche = me.genre
    and extract(year from age(p.birth_date)) between greatest(p_age_min, 18) and least(p_age_max, 99)
    and (nullif(btrim(p_ville), '') is null or p.ville ilike '%' || btrim(p_ville) || '%')
    and (nullif(btrim(p_pays), '') is null or p.pays = upper(btrim(p_pays)) or (p.verification_level >= 3 and p.sejour_pays = upper(btrim(p_pays)) and p.sejour_fin >= current_date))
    and (nullif(p_intention, '') is null or p.intention = p_intention)
    and (not me.prem or (
          (p_taille_min is null or p.taille_cm >= p_taille_min)
      and (p_taille_max is null or p.taille_cm <= p_taille_max)
      and (nullif(p_etudes, '') is null or p.etudes = p_etudes)
      and (nullif(p_enfants, '') is null or p.enfants = p_enfants)
      and (nullif(p_religion, '') is null or p.religion = p_religion)
      and (p_verif_min is null or p.verification_level >= p_verif_min)))
    and not exists (select 1 from public.swipes s where s.from_user = me.id and s.to_user = p.id)
    and not exists (select 1 from public.blocks b where (b.blocker = me.id and b.blocked = p.id) or (b.blocker = p.id and b.blocked = me.id))
  order by
    exists (select 1 from public.boosts bo where bo.user_id = p.id and bo.fin > now()) desc,
    (
      (case when p.pays = me.pays or (p.verification_level >= 3 and p.sejour_pays = me.pays and p.sejour_fin >= current_date) then 25 else 0 end) +
      (case when lower(btrim(coalesce(p.ville, ''))) = lower(btrim(coalesce(me.ville, ''))) and btrim(coalesce(me.ville, '')) <> '' then 18 else 0 end) +
      (case when p.intention is not null and p.intention = me.intention then 22 else 0 end) +
      (case when p.enfants is not null and p.enfants = me.enfants then 10 else 0 end) +
      coalesce((select count(*)::int * 5 from unnest(coalesce(p.interets, '{}')) x where x = any(coalesce(me.interets, '{}'))), 0) +
      coalesce((select count(*)::int * 4 from unnest(coalesce(p.langues, '{}')) x where x = any(coalesce(me.langues, '{}'))), 0) +
      (case when public.est_premium(p.id) then 8 else 0 end) +
      (case when coalesce(p.verification_level, 0) >= 3 then 20 else coalesce(p.verification_level, 0) * 4 end)
    ) desc,
    random()
  limit least(greatest(p_limit, 1), 20)
$$;
revoke execute on function public.decouvrir(integer,integer,integer,text,text,integer,integer,text,text,text,integer,text) from public, anon;
grant execute on function public.decouvrir(integer,integer,integer,text,text,integer,integer,text,text,text,integer,text) to authenticated;
