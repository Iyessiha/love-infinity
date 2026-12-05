-- 0063 : Parcours de découverte + opportunités.
-- 1) `mon_parcours()` : l'état du membre (profil complet, vérifié, a liké, a publié, a écrit, a rechargé, a offert / reçu un
--    cadeau, ambassadeur, parrain, abonné…) — alimente le guide « Découvrir l'app » et les opportunités.
-- 2) `opportunites_candidates()` : pour chaque membre actif, la première action (par priorité) qu'il n'a jamais faite et
--    qui ne lui a jamais été proposée ; au plus une opportunité par membre et par 24 h. Le cron horaire la pousse
--    (téléphone + cloche). 3) `guide_termine()` : le guide d'accueil n'est plus rouvert automatiquement.

alter table public.profiles add column if not exists guide_vu boolean not null default false;

create or replace function public.mon_parcours()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  p public.profiles;
begin
  if me is null then return null; end if;
  select * into p from public.profiles where id = me;
  if p.id is null then return null; end if;
  return jsonb_build_object(
    'prenom', coalesce(p.prenom, ''),
    'actif', p.account_status = 'active',
    'tuto_vu', coalesce(p.tuto_vu, false),
    'guide_vu', coalesce(p.guide_vu, false),
    'photos', (select count(*) from public.profile_photos pp where pp.user_id = me),
    'bio', coalesce(p.bio, '') <> '',
    'profil', (select count(*) from public.profile_photos pp where pp.user_id = me) >= 3 and coalesce(p.bio, '') <> '',
    'verifie', coalesce(p.verification_level, 0) >= 2,
    'certifie', coalesce(p.verification_level, 0) >= 3,
    'like', exists (select 1 from public.swipes s where s.from_user = me and s.action = 'like'),
    'match', exists (select 1 from public.matches m where m.user_a = me or m.user_b = me),
    'message', exists (select 1 from public.messages x where x.sender_id = me),
    'story', exists (select 1 from public.stories st where st.user_id = me),
    'recharge', exists (select 1 from public.portefeuille_mouvements pm where pm.user_id = me and pm.type = 'recharge'),
    'cadeau_envoye', exists (select 1 from public.cadeaux c where c.de_id = me),
    'cadeau_recu', exists (select 1 from public.cadeaux c where c.pour_id = me),
    'ambassadeur', exists (select 1 from public.ambassadeurs a where a.user_id = me),
    'ambassadeur_actif', exists (select 1 from public.ambassadeurs a where a.user_id = me and a.statut = 'actif'),
    'parrainage', exists (select 1 from public.parrainages pa where pa.parrain_id = me),
    'abo', exists (select 1 from public.subscriptions sb where sb.user_id = me and sb.expires_at > now())
  );
end $$;
revoke execute on function public.mon_parcours() from public, anon;
grant execute on function public.mon_parcours() to authenticated;

create or replace function public.guide_termine()
returns void language sql security definer set search_path = '' as $$
  update public.profiles set guide_vu = true where id = auth.uid()
$$;
revoke execute on function public.guide_termine() from public, anon;
grant execute on function public.guide_termine() to authenticated;

-- Opportunités, par priorité : ce qui débloque le reste d'abord (profil, premier like), puis ce qui rapporte au membre
-- (Fil, portefeuille, cadeau, ambassadeur, parrainage), enfin identité certifiée et Premium. Une opportunité n'est
-- proposée qu'une fois (clé `opp:<type>:<membre>` dans notif_envoyees) et jamais deux opportunités le même jour.
create or replace function public.opportunites_candidates(p_limite integer default 200)
returns table(user_id uuid, type text)
language plpgsql security definer set search_path = '' as $$
begin
  return query
  with etat as (
    select p.id,
      ((select count(*) from public.profile_photos pp where pp.user_id = p.id) >= 3 and coalesce(p.bio, '') <> '') as profil,
      exists (select 1 from public.swipes s where s.from_user = p.id and s.action = 'like') as a_like,
      exists (select 1 from public.stories st where st.user_id = p.id) as a_story,
      exists (select 1 from public.portefeuille_mouvements pm where pm.user_id = p.id and pm.type = 'recharge') as a_recharge,
      exists (select 1 from public.cadeaux c where c.de_id = p.id) as a_cadeau,
      exists (select 1 from public.ambassadeurs a where a.user_id = p.id) as a_amb,
      exists (select 1 from public.parrainages pa where pa.parrain_id = p.id) as a_parrain,
      coalesce(p.verification_level, 0) >= 3 as certifie,
      exists (select 1 from public.subscriptions sb where sb.user_id = p.id) as a_abo
    from public.profiles p
    where p.account_status = 'active' and p.en_pause = false and p.created_at < now() - interval '1 hour'
  ),
  choix as (
    select e.id,
      case
        when not e.profil     then 'profil'
        when not e.a_like     then 'like'
        when not e.a_story    then 'story'
        when not e.a_recharge then 'recharge'
        when not e.a_cadeau   then 'cadeau'
        when not e.a_amb      then 'ambassadeur'
        when not e.a_parrain  then 'parrainage'
        when not e.certifie   then 'certifie'
        when not e.a_abo      then 'abo'
      end as type
    from etat e
  )
  select c.id, c.type
  from choix c
  where c.type is not null
    and not exists (select 1 from public.notif_envoyees n where n.user_id = c.id and n.cle = 'opp:' || c.type || ':' || c.id::text)
    and not exists (select 1 from public.notif_envoyees n where n.user_id = c.id and n.cle like 'opp:%' and n.created_at > now() - interval '24 hours')
  order by c.id
  limit least(greatest(coalesce(p_limite, 200), 1), 1000);
end $$;
revoke execute on function public.opportunites_candidates(integer) from public, anon, authenticated;
