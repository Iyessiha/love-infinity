'use client';
import { useEffect } from 'react';

/** Fait avancer `index` toutes les `delai` ms (en boucle) quand il y a plusieurs photos.
 *  S'arrête si `actif` est faux, si l'onglet est caché ou si l'utilisateur préfère moins d'animations.
 *  Chaque changement d'index (tap manuel compris) relance le délai. */
export function useDefilement(n: number, index: number, setIndex: (i: number) => void, actif: boolean, delai = 3400) {
  useEffect(() => {
    if (n < 2 || !actif) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const id = setTimeout(() => { if (!document.hidden) setIndex((index + 1) % n); }, delai);
    return () => clearTimeout(id);
  }, [n, index, setIndex, actif, delai]);
}
