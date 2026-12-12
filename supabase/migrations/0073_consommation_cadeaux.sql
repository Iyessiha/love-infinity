-- 0073 : consommation de cadeaux du membre sur la fenêtre glissante de 24 h (même règle que `envoyer_cadeau`),
-- avec les limites du catalogue : affichée dans la feuille cadeau (« encore X cadeaux · Y FCFA sur 24 h »).
--  • `security definer` : lit la table `parametres` (non exposée aux membres) ; le filtre `de_id = auth.uid()` limite
--    les lignes à celles du membre connecté — il ne voit que ses propres chiffres.
--  • Exécution : membres connectés seulement.

create or replace function public.ma_consommation_cadeaux() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'nb',     (select count(*) from public.cadeaux where de_id = auth.uid() and cree_le > now() - interval '24 hours'),
    'xof',    (select coalesce(sum(prix_xof), 0) from public.cadeaux where de_id = auth.uid() and cree_le > now() - interval '24 hours'),
    'limite', coalesce(public.parametre('cadeau_limite_jour'), 5),
    'plafond', coalesce(public.parametre('cadeau_plafond_xof_jour'), 1000000)
  );
$$;

revoke all on function public.ma_consommation_cadeaux() from public, anon;
grant execute on function public.ma_consommation_cadeaux() to authenticated;
