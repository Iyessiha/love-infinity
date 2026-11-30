-- Membre déjà vérifié (selfie et pièce validées) : la nouvelle photo est publiée tout de suite.
-- Elle est ensuite contrôlée par l'IA (route /api/photos/controle) ; en cas de doute elle repasse en attente.
create or replace function public.ajouter_photo(p_path text)
returns text
language plpgsql
security definer
set search_path to ''
as $function$
declare me public.profiles; total int; deja_verifie boolean;
begin
  select * into me from public.profiles where id = auth.uid();
  if me.id is null then raise exception 'non_connecte'; end if;
  if p_path is null or p_path not like auth.uid()::text || '/%' then raise exception 'chemin_invalide'; end if;
  select (select count(*) from public.profile_photos where user_id = me.id) + (select count(*) from public.photos_en_attente where user_id = me.id) into total;
  if total >= 6 then raise exception 'limite_photos'; end if;
  deja_verifie := exists (select 1 from public.verifications s where s.user_id = me.id and s.kind = 'selfie' and s.status = 'approved')
              and exists (select 1 from public.verifications d where d.user_id = me.id and d.kind = 'document' and d.status = 'approved');
  if me.account_status <> 'active' or deja_verifie then
    insert into public.profile_photos (user_id, path, position) values (me.id, p_path, total);
    return 'publiee';
  end if;
  insert into public.photos_en_attente (user_id, path) values (me.id, p_path);
  if not exists (select 1 from public.verifications v where v.user_id = me.id and v.kind = 'photos' and v.status = 'pending') then
    insert into public.verifications (user_id, kind) values (me.id, 'photos');
  end if;
  return 'en_attente';
end $function$;
