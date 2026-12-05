-- 0053 : Reprise d'une demande de vérification « vide » (selfie / pièce déclarés mais aucun fichier reçu).
--
-- Problème : la demande (ligne pending) est créée avant l'enregistrement ; si la vidéo n'arrive pas
-- (upload interrompu, onglet fermé…), la ligne reste pending sans fichier. Le membre ne peut plus
-- recommencer (index unique « une seule demande en cours par type ») et l'admin ne voit rien à valider.
--
-- Correctifs :
--   1. reprendre_selfie() : renvoie à son propriétaire sa demande selfie pending SANS fichier,
--      pour qu'il reprenne sur la même demande (même geste) au lieu d'être bloqué ;
--   2. annuler_demandes_vides() : l'administrateur annule les demandes vides d'un membre (selfie / pièce),
--      le membre peut recommencer immédiatement ;
--   3. mon_dossier() : signale les demandes en cours sans fichier (sans_fichier) pour l'affichage membre.

create or replace function public.reprendre_selfie()
returns table(id uuid, gesture text, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  return query
    select v.id, v.gesture, v.created_at
    from public.verifications v
    where v.user_id = auth.uid() and v.kind = 'selfie' and v.status = 'pending'
      and not exists (select 1 from public.verification_files f where f.verification_id = v.id)
    order by v.created_at
    limit 1;
end $$;
revoke execute on function public.reprendre_selfie() from public, anon;
grant execute on function public.reprendre_selfie() to authenticated;

create or replace function public.annuler_demandes_vides(p_user uuid, p_kind text)
returns integer language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if not public.is_admin() then raise exception 'interdit'; end if;
  if p_kind not in ('selfie', 'document') then raise exception 'type_invalide'; end if;
  delete from public.verifications v
  where v.user_id = p_user and v.kind = p_kind and v.status = 'pending'
    and not exists (select 1 from public.verification_files f where f.verification_id = v.id);
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.annuler_demandes_vides(uuid, text) from public, anon;
grant execute on function public.annuler_demandes_vides(uuid, text) to authenticated;

-- Suivi du dossier du membre connecté : demandes en cours, place dans la file, délai habituel,
-- et demandes en cours SANS fichier reçu (vidéo / pièce à renvoyer).
create or replace function public.mon_dossier()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare moi uuid := auth.uid(); mon_debut timestamptz; r jsonb;
begin
  if moi is null then return null; end if;
  select min(created_at) into mon_debut from public.verifications where user_id = moi and status = 'pending';
  select jsonb_build_object(
    'demandes', coalesce((select jsonb_agg(jsonb_build_object('kind', kind, 'depuis', created_at) order by created_at)
                          from public.verifications where user_id = moi and status = 'pending'), '[]'),
    'sans_fichier', coalesce((select jsonb_agg(distinct v.kind)
                          from public.verifications v
                          where v.user_id = moi and v.status = 'pending' and v.kind in ('selfie', 'document')
                            and not exists (select 1 from public.verification_files f where f.verification_id = v.id)), '[]'),
    'position', case when mon_debut is null then null else 1 + (
        select count(*) from (select user_id from public.verifications where status = 'pending' and user_id <> moi
                              group by user_id having min(created_at) < mon_debut) x) end,
    'total', (select count(distinct user_id) from public.verifications where status = 'pending'),
    'delai_h', (select case when count(*) >= 5
                  then round((percentile_cont(0.5) within group (order by extract(epoch from (reviewed_at - created_at)) / 3600))::numeric, 0) end
                from (select reviewed_at, created_at from public.verifications
                      where status in ('approved', 'rejected') and reviewed_at > now() - interval '30 days'
                      order by reviewed_at desc limit 50) d)
  ) into r;
  return r;
end;
$$;
revoke execute on function public.mon_dossier() from public, anon;
grant execute on function public.mon_dossier() to authenticated;
