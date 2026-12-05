-- Devise d'affichage choisie par le membre (Parametres → « Devise d'affichage ») : XOF, EUR ou USD.
-- Le FCFA reste la référence et la monnaie de paiement ; la devise ne sert qu'à l'affichage des montants
-- (€ = parité fixe du franc CFA, $ = taux interne — voir lib/devises.ts). Le choix est lu par `DeviseApp`
-- à l'ouverture de session et s'applique à tous les montants de l'app sur cet appareil.
alter table public.profiles add column if not exists devise text not null default 'XOF'
  constraint profiles_devise_valide check (devise in ('XOF', 'EUR', 'USD'));

-- Le membre connecté enregistre sa devise (et seulement la sienne). Même modèle que `definir_langue`.
create or replace function public.definir_devise(p_devise text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_devise is null or p_devise not in ('XOF', 'EUR', 'USD') then raise exception 'donnees_invalides'; end if;
  if auth.uid() is null then raise exception 'non_authentifie'; end if;
  update public.profiles set devise = p_devise where id = auth.uid() and devise is distinct from p_devise;
end $$;
revoke execute on function public.definir_devise(text) from public, anon;
grant execute on function public.definir_devise(text) to authenticated;
