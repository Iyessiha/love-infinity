-- 0026 : fiche complète d'un profil de la Sélection VIP (réservée aux membres Premium).
create or replace function public.fiche_vip(p_id uuid)
returns table (id uuid, prenom text, age int, ville text, bio text, intention text, profession text,
               interets text[], langues text[], verification_level int, photo_path text,
               taille_cm int, etudes text, photos text[], membre_depuis timestamptz,
               theme text, prompts jsonb)
language sql stable security definer set search_path = '' as $$
  select p.id, p.prenom, extract(year from age(p.birth_date))::int, p.ville, p.bio, p.intention, p.profession,
         p.interets, p.langues, p.verification_level,
         (select pp.path from public.profile_photos pp where pp.user_id = p.id order by pp.position limit 1),
         p.taille_cm, p.etudes,
         coalesce((select array_agg(pp.path order by pp.position) from public.profile_photos pp where pp.user_id = p.id), '{}'),
         p.created_at,
         case when public.est_premium(p.id) then p.theme else 'classique' end,
         p.prompts
  from public.profiles me
  join public.profiles p on p.id = p_id and p.id <> me.id
  where me.id = auth.uid() and me.account_status = 'active'
    and public.est_premium(me.id)
    and p.account_status = 'active' and not p.en_pause
    and p.genre = me.recherche and p.recherche = me.genre
    and (p.verification_level >= 3 or (p.verification_level >= 2 and public.est_premium(p.id)))
    and not exists (select 1 from public.swipes s where s.from_user = me.id and s.to_user = p.id)
    and not exists (select 1 from public.blocks b where (b.blocker = me.id and b.blocked = p.id) or (b.blocker = p.id and b.blocked = me.id))
$$;
revoke execute on function public.fiche_vip(uuid) from public, anon;
grant execute on function public.fiche_vip(uuid) to authenticated;
