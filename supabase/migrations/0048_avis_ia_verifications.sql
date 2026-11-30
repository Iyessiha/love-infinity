-- Avis de l'IA sur une demande de vérification (suggestion seulement, la décision reste humaine).
alter table public.verifications
  add column if not exists avis_ia text check (avis_ia in ('valider', 'refuser', 'verifier')),
  add column if not exists avis_ia_motif text,
  add column if not exists avis_ia_le timestamptz;
