-- Langue de chaque membre (interface et e-mails). Mise à jour automatiquement selon la langue qu'il utilise.
alter table public.profiles add column if not exists lang text not null default 'fr' check (lang in ('fr','en'));

create or replace function public.definir_langue(p_lang text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_lang not in ('fr','en') then raise exception 'donnees_invalides'; end if;
  update public.profiles set lang = p_lang where id = auth.uid() and lang is distinct from p_lang;
end $$;
revoke execute on function public.definir_langue(text) from public, anon;
grant execute on function public.definir_langue(text) to authenticated;
