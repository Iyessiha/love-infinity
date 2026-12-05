'use client';
import { useEffect, useSyncExternalStore } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';
import type { CadeauCatalogue } from '@/lib/cadeaux';

/**
 * Catalogue des cadeaux et solde du portefeuille, partagés entre Découvrir, le Fil et les conversations.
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

let solde: number | null = null;
let soldeEnCours: Promise<number | null> | null = null;
const ecouteurs = new Set<() => void>();
const abonner = (f: () => void) => { ecouteurs.add(f); return () => { ecouteurs.delete(f); }; };
export const soldeEnMemoire = () => solde;

/** Nouveau solde connu (retour d'un cadeau, d'un retrait, d'une recharge) : tous les écrans suivent. */
export function fixerSolde(n: number | null) {
  solde = n;
  ecouteurs.forEach((f) => f());
}

/** Relit le solde en base (RLS : la ligne du membre connecté). Silencieux en cas d'échec. */
export function rafraichirSolde(): Promise<number | null> {
  if (soldeEnCours) return soldeEnCours;
  const promesse = Promise.resolve(supabaseBrowser().from('portefeuilles').select('solde_xof').limit(1).maybeSingle())
    .then(({ data, error }) => {
      const n = error ? null : (data?.solde_xof ?? 0);
      if (n !== null && n !== solde) fixerSolde(n);
      return n ?? solde;
    }, () => solde);
  soldeEnCours = promesse;
  void promesse.then(() => undefined, () => undefined).then(() => { soldeEnCours = null; });
  return promesse;
}

/** Solde du membre : valeur connue tout de suite (null avant la première lecture), rafraîchie à l'ouverture. */
export function useSolde(): number | null {
  const s = useSyncExternalStore(abonner, soldeEnMemoire, () => null);
  useEffect(() => { void rafraichirSolde(); }, []);
  return s;
}
