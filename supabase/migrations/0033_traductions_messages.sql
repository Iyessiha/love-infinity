-- Traduction des messages : résultat mis en cache (un appel au fournisseur par message et par langue). Écriture réservée au serveur.
create table public.message_traductions (
  message_id uuid not null references public.messages (id) on delete cascade,
  lang text not null check (lang in ('fr','en')),
  texte text not null,
  identique boolean not null default false,
  par uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (message_id, lang)
);
create index message_traductions_par_idx on public.message_traductions (par, created_at);
alter table public.message_traductions enable row level security;
create policy traductions_lecture on public.message_traductions for select to authenticated
  using (exists (select 1 from public.messages m where m.id = message_id and public.est_participant(m.match_id)));
