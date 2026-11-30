-- Tutoriel d'accueil : affiché une seule fois aux nouveaux membres (les membres existants sont considérés comme l'ayant vu).
alter table public.profiles add column if not exists tuto_vu boolean not null default false;
update public.profiles set tuto_vu = true;

create or replace function public.tuto_termine()
returns void language sql security definer set search_path = '' as $$
  update public.profiles set tuto_vu = true where id = auth.uid()
$$;
revoke execute on function public.tuto_termine() from public, anon;
grant execute on function public.tuto_termine() to authenticated;
