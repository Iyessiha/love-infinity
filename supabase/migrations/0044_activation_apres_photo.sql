-- Quand une photo de profil est publiée, le compte passe « actif » si le numéro,
-- la vidéo selfie validée et la pièce validée sont déjà là.
create or replace function public.activer_apres_photo()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles p
    set account_status = 'active'
    where p.id = new.user_id
      and p.account_status = 'pending'
      and p.phone_e164 is not null
      and exists (select 1 from public.verifications d where d.user_id = new.user_id and d.kind = 'document' and d.status = 'approved')
      and exists (select 1 from public.verifications s where s.user_id = new.user_id and s.kind = 'selfie' and s.status = 'approved');
  return new;
end;
$$;
revoke all on function public.activer_apres_photo() from public, anon, authenticated;
drop trigger if exists activer_apres_photo on public.profile_photos;
create trigger activer_apres_photo after insert on public.profile_photos
  for each row execute function public.activer_apres_photo();
