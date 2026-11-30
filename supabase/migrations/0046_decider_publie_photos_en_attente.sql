-- Rétablit la publication des nouvelles photos à la validation (oubliée dans les migrations 0040-0043).
-- Validation « photos » : les photos en attente sont publiées ; refus : elles sont retirées de la file.
-- Activation : un compte passe « actif » seulement avec un numéro, au moins une photo de profil publiée,
-- une vidéo selfie validée ET une pièce d'identité validée.
-- Une validation n'est accordée que s'il y a de quoi vérifier. Un refus n'est pas concerné.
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
  -- Nouvelles photos : publiées si validées, supprimées de la file si refusées.
  if v.kind = 'photos' and p_decision = 'approved' then
    insert into public.profile_photos (user_id, path, position)
      select pa.user_id, pa.path,
        coalesce((select max(pp.position) from public.profile_photos pp where pp.user_id = v.user_id), -1)
          + row_number() over (order by pa.created_at)
      from public.photos_en_attente pa where pa.user_id = v.user_id
      order by pa.created_at;
  end if;
  if v.kind = 'photos' then
    delete from public.photos_en_attente where user_id = v.user_id;
  end if;

  if p_decision = 'approved' then
    update public.profiles p
      set verification_level = greatest(p.verification_level, case v.kind when 'photos' then 1 when 'selfie' then 2 else 3 end),
          account_status = case when p.account_status = 'pending' and p.phone_e164 is not null
            and exists (select 1 from public.profile_photos pp where pp.user_id = v.user_id)
            and exists (select 1 from public.verifications d where d.user_id = v.user_id and d.kind = 'document' and d.status = 'approved')
            and exists (select 1 from public.verifications s where s.user_id = v.user_id and s.kind = 'selfie' and s.status = 'approved')
          then 'active' else p.account_status end
      where p.id = v.user_id;
  end if;
end;
$$;
revoke execute on function public.decider_verification(uuid, text, text) from public, anon;
grant execute on function public.decider_verification(uuid, text, text) to authenticated;
