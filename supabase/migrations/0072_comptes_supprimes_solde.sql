-- 0072 : registre des soldes à la suppression d'un compte — remboursement sur demande, jamais de confiscation.
--  • La suppression d'un compte auth efface en cascade le portefeuille (crédits, gains, retrait en cours) et ses
--    mouvements. Avant de supprimer, /api/compte/supprimer inscrit ici ce qui restait au membre, avec son numéro et
--    son email : l'équipe peut alors le rembourser sur simple demande (politique de remboursement, 30 jours).
--  • Lecture et écriture par la clé service seulement (RLS active, aucune politique) ; conservé 13 mois comme les
--    autres traces de paiement, puis purgé.

create table if not exists public.comptes_supprimes (
  user_id uuid primary key,
  telephone text,
  email text,
  solde_xof integer not null default 0 check (solde_xof >= 0),
  gains_xof integer not null default 0 check (gains_xof >= 0),
  en_attente_xof integer not null default 0 check (en_attente_xof >= 0),
  rembourse_le timestamptz,
  cree_le timestamptz not null default now()
);

alter table public.comptes_supprimes enable row level security;
revoke all on public.comptes_supprimes from public, anon, authenticated;
grant select, insert, update on public.comptes_supprimes to service_role;

create index if not exists comptes_supprimes_cree on public.comptes_supprimes (cree_le desc);
