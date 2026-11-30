-- Annule une demande de vérification encore en attente, sans fichier, appartenant à la personne connectée.
-- Sert quand l'envoi de la vidéo échoue : on ne laisse pas de dossier vide dans la file admin.
create or replace function public.annuler_verification_vide(p_id uuid)
returns boolean
language plpgsql
security definer
set search_path to ''
as $$
begin
  delete from public.verifications v
  where v.id = p_id
    and v.user_id = auth.uid()
    and v.status = 'pending'
    and not exists (select 1 from public.verification_files f where f.verification_id = v.id);
  return found;
end;
$$;

revoke all on function public.annuler_verification_vide(uuid) from public;
grant execute on function public.annuler_verification_vide(uuid) to authenticated;
