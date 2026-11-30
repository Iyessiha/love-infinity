-- Activation : un compte passe « actif » seulement avec un numéro, au moins une photo de profil publiée
-- ET une pièce d'identité validée.
-- Sinon il reste en attente (invisible des autres membres, sans accès aux likes ni aux matchs).
-- Une validation n'est accordée que s'il y a de quoi vérifier :
-- - photos : au moins une photo (publiée ou en attente) ;
-- - selfie : une vidéo reçue ET au moins une photo de profil à comparer ;
-- - document : la pièce reçue.
-- Un refus n'est pas concerné.
create or replace function public.decider_verification(p_id uuid, p_decision text, p_reason text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v public.verifications;
  a_fichier boolean;
  a_photo boolean;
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

  update public.verifications
    set status = p_decision, reason = p_reason, reviewed_by = auth.uid(), reviewed_at = now()
    where id = p_id;
  if p_decision = 'approved' then
    update public.profiles p
      set verification_level = greatest(p.verification_level, case v.kind when 'photos' then 1 when 'selfie' then 2 else 3 end),
          account_status = case when p.account_status = 'pending' and p.phone_e164 is not null and exists (select 1 from public.profile_photos pp where pp.user_id = v.user_id) and exists (select 1 from public.verifications d where d.user_id = v.user_id and d.kind = 'document' and d.status = 'approved') then 'active' else p.account_status end
      where p.id = v.user_id;
  end if;
end;
$$;
revoke execute on function public.decider_verification(uuid, text, text) from public, anon;
grant execute on function public.decider_verification(uuid, text, text) to authenticated;
