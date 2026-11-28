-- Sécurité des sorties : l'équipe voit les « j'ai besoin d'aide » et peut les classer.
alter table public.sorties add column if not exists aide_traitee boolean not null default false;
create policy sorties_admin on public.sorties for select to authenticated using (public.is_admin());

create or replace function public.classer_aide_sortie(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'interdit'; end if;
  update public.sorties set aide_traitee = true where id = p_id;
end $$;
revoke execute on function public.classer_aide_sortie(uuid) from public, anon;
grant execute on function public.classer_aide_sortie(uuid) to authenticated;
