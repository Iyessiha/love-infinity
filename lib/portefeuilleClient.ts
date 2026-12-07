'use client';
import { useEffect, useSyncExternalStore } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';
import type { CadeauCatalogue } from '@/lib/cadeaux';

/**
 * Catalogue des cadeaux et soldes du portefeuille (crédits, gains), partagés entre Découvrir, le Fil et les conversations.
 * Une seule lecture par onglet : ensuite la feuille cadeau s'ouvre instantanément (catalogue et solde déjà connus),
 * le solde est ajusté localement après chaque cadeau et après chaque recharge.
 */
let catalogue: CadeauCatalogue[] | null = null;
let catalogueLe = 0;
let catalogueEnCours: Promise<CadeauCatalogue[]> | null = null;
const DUREE_CACHE = 10 * 60e3;

/** Catalogue actif (mémoire 10 min, requêtes concurrentes fusionnées). */
export function chargerCatalogue(force = false): Promise<CadeauCatalogue[]> {
  if (!force && catalogue && Date.now() - catalogueLe < DUREE_CACHE) return Promise.resolve(catalogue);
  if (!force && catalogueEnCours) return catalogueEnCours;
  const promesse = Promise.resolve(supabaseBrowser().from('cadeaux_catalogue').select('id,code,nom,icone,prix_xof').eq('actif', true).order('ordre'))
    .then(({ data, error }) => {
      if (error) throw error;
      catalogue = (data ?? []) as CadeauCatalogue[];
      catalogueLe = Date.now();
      return catalogue;
    });
  catalogueEnCours = promesse;
  void promesse.then(() => undefined, () => undefined).then(() => { catalogueEnCours = null; });
  return promesse;
}
export const catalogueEnMemoire = () => catalogue;

/**
 * Un montant du portefeuille, partagé entre écrans : valeur connue tout de suite (null avant la première lecture),
 * écouteurs prévenus à chaque changement, relecture en base fusionnée quand plusieurs écrans la demandent à la fois.
 *  • `solde_xof` = crédits (recharges) : ce que le membre peut dépenser en cadeaux — c'est le montant affiché partout.
 *  • `gains_xof` = gains (80 % des cadeaux reçus) : retirable, jamais dépensable — sert au Fil quand un cadeau arrive.
 */
function compartiment(colonne: 'solde_xof' | 'gains_xof') {
  let valeur: number | null = null;
  let enCours: Promise<number | null> | null = null;
  const ecouteurs = new Set<() => void>();
  const abonner = (f: () => void) => { ecouteurs.add(f); return () => { ecouteurs.delete(f); }; };
  const fixer = (n: number | null) => { valeur = n; ecouteurs.forEach((f) => f()); };
  // Relit la ligne en base (RLS : celle du membre connecté). Silencieux en cas d'échec.
  const relire = (): Promise<number | null> => {
    if (enCours) return enCours;
    const promesse = Promise.resolve(supabaseBrowser().from('portefeuilles').select('solde_xof,gains_xof').limit(1).maybeSingle())
      .then(({ data, error }) => {
        const n = error || !data ? null : (data[colonne] ?? 0);
        if (n !== null && n !== valeur) fixer(n);
        return n ?? valeur;
      }, () => valeur);
    enCours = promesse;
    void promesse.then(() => undefined, () => undefined).then(() => { enCours = null; });
    return promesse;
  };
  return { lire: () => valeur, abonner, fixer, relire };
}
const credits = compartiment('solde_xof');
const gains = compartiment('gains_xof');

/** Crédites (solde dépensable). */
export const soldeEnMemoire = credits.lire;
/** Nouveau solde connu (retour d'un cadeau, d'une recharge) : tous les écrans suivent. */
export const fixerSolde = credits.fixer;
export const rafraichirSolde = credits.relire;
export function useSolde(): number | null {
  const s = useSyncExternalStore(credits.abonner, credits.lire, () => null);
  useEffect(() => { void credits.relire(); }, []);
  return s;
}

/** Gains (cadeaux reçus, retirables). */
export const gainsEnMemoire = gains.lire;
export const fixerGains = gains.fixer;
export const rafraichirGains = gains.relire;
export function useGains(): number | null {
  const g = useSyncExternalStore(gains.abonner, gains.lire, () => null);
  useEffect(() => { void gains.relire(); }, []);
  return g;
}
