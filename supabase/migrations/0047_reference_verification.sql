-- Image de référence tirée de la vidéo selfie, conservée tant que le compte existe.
-- Sert à contrôler les nouvelles photos. Supprimée avec le compte (cascade + nettoyage du stockage).
create table if not exists public.reference_verification (
  user_id uuid primary key references auth.users(id) on delete cascade,
  path text not null,
  cree_le timestamptz not null default now()
);
alter table public.reference_verification enable row level security;
create policy "reference_proprio" on public.reference_verification
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "reference_admin" on public.reference_verification
  for select to authenticated using (public.is_admin());
