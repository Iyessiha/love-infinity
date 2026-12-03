-- 0051 : Programme Ambassadeurs Rémunérés (50 FCFA / inscription vérifiée + 5 % sur le 1er abonnement)

create table if not exists public.ambassadeurs (
  user_id uuid primary key references auth.users (id) on delete cascade,
  statut text not null default 'en_attente' check (statut in ('en_attente', 'actif', 'refuse', 'suspendu')),
  pays text not null default 'CI',
  plateforme text not null default '',
  reseau_social text not null default '',
  audience text not null default '',
  moyen_paiement text not null default 'mobile_money',
  telephone_momo text not null default '',
  motivation text not null default '',
  prime_inscription_xof integer not null default 50,
  taux_abo_pct numeric(5,2) not null default 5.00,
  created_at timestamptz not null default now(),
  valide_le timestamptz
);
alter table public.ambassadeurs enable row level security;

drop policy if exists "ambassadeurs_lecture_perso" on public.ambassadeurs;
create policy "ambassadeurs_lecture_perso" on public.ambassadeurs
  for select to authenticated
  using (auth.uid() = user_id or public.is_admin());

create table if not exists public.ambassadeur_gains (
  id uuid primary key default gen_random_uuid(),
  ambassadeur_id uuid not null references public.ambassadeurs (user_id) on delete cascade,
  filleul_id uuid not null references auth.users (id) on delete cascade,
  type text not null check (type in ('inscription', 'abonnement')),
  montant_xof integer not null check (montant_xof > 0),
  created_at timestamptz not null default now(),
  unique (ambassadeur_id, filleul_id, type)
);
alter table public.ambassadeur_gains enable row level security;

drop policy if exists "ambassadeur_gains_lecture_perso" on public.ambassadeur_gains;
create policy "ambassadeur_gains_lecture_perso" on public.ambassadeur_gains
  for select to authenticated
  using (auth.uid() = ambassadeur_id or public.is_admin());

create table if not exists public.ambassadeur_retraits (
  id uuid primary key default gen_random_uuid(),
  ambassadeur_id uuid not null references public.ambassadeurs (user_id) on delete cascade,
  montant_xof integer not null check (montant_xof >= 2500),
  telephone_momo text not null,
  statut text not null default 'en_attente' check (statut in ('en_attente', 'paye', 'refuse')),
  created_at timestamptz not null default now(),
  paye_le timestamptz
);
alter table public.ambassadeur_retraits enable row level security;

drop policy if exists "ambassadeur_retraits_lecture_perso" on public.ambassadeur_retraits;
create policy "ambassadeur_retraits_lecture_perso" on public.ambassadeur_retraits
  for select to authenticated
  using (auth.uid() = ambassadeur_id or public.is_admin());

-- Trigger 1 : +50 FCFA quand un filleul atteint verification_level >= 2
create or replace function public.crediter_ambassadeur_inscription()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  pr public.parrainages;
  amb public.ambassadeurs;
begin
  if coalesce(new.verification_level, 0) >= 2 and coalesce(old.verification_level, 0) < 2 then
    select * into pr from public.parrainages where filleul_id = new.id;
    if pr.id is not null then
      select * into amb from public.ambassadeurs where user_id = pr.parrain_id and statut = 'actif';
      if amb.user_id is not null then
        insert into public.ambassadeur_gains (ambassadeur_id, filleul_id, type, montant_xof)
        values (amb.user_id, new.id, 'inscription', amb.prime_inscription_xof)
        on conflict (ambassadeur_id, filleul_id, type) do nothing;
      end if;
    end if;
  end if;
  return new;
end $$;

drop trigger if exists ambassadeur_inscription_trg on public.profiles;
create trigger ambassadeur_inscription_trg
  after update of verification_level on public.profiles
  for each row execute function public.crediter_ambassadeur_inscription();

-- Trigger 2 : +5 % sur le 1er abonnement payé par le filleul (statut « paid » de la table paiements)
create or replace function public.crediter_ambassadeur_abonnement()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  pr public.parrainages;
  amb public.ambassadeurs;
  gain integer;
begin
  if new.statut = 'paid' and coalesce(old.statut, '') <> 'paid' then
    select * into pr from public.parrainages where filleul_id = new.user_id;
    if pr.id is not null then
      select * into amb from public.ambassadeurs where user_id = pr.parrain_id and statut = 'actif';
      if amb.user_id is not null then
        gain := round((new.montant_xof * amb.taux_abo_pct) / 100.0);
        if gain > 0 then
          insert into public.ambassadeur_gains (ambassadeur_id, filleul_id, type, montant_xof)
          values (amb.user_id, new.user_id, 'abonnement', gain)
          on conflict (ambassadeur_id, filleul_id, type) do nothing;
        end if;
      end if;
    end if;
  end if;
  return new;
end $$;

drop trigger if exists ambassadeur_abonnement_trg on public.paiements;
create trigger ambassadeur_abonnement_trg
  after insert or update of statut on public.paiements
  for each row execute function public.crediter_ambassadeur_abonnement();
