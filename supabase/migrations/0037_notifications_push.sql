-- 0037 : notifications push (navigateur / PWA). Tout passe par le serveur (service role) : aucune policy, aucun accès direct.
create table public.push_abonnements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  ua text,
  created_at timestamptz not null default now()
);
create index push_abonnements_user_idx on public.push_abonnements (user_id);
alter table public.push_abonnements enable row level security;
revoke all on public.push_abonnements from anon, authenticated;

create table public.notif_prefs (
  user_id uuid primary key references auth.users (id) on delete cascade,
  messages boolean not null default true,
  likes boolean not null default true,
  sorties boolean not null default true,
  compte boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.notif_prefs enable row level security;
revoke all on public.notif_prefs from anon, authenticated;

-- Dédoublonnage : une notification d'une même clé n'est envoyée qu'une fois (rappels, regroupement des messages).
create table public.notif_envoyees (
  user_id uuid not null references auth.users (id) on delete cascade,
  cle text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, cle)
);
create index notif_envoyees_date_idx on public.notif_envoyees (created_at);
alter table public.notif_envoyees enable row level security;
revoke all on public.notif_envoyees from anon, authenticated;
