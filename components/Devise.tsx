'use client';
import { useSyncExternalStore } from 'react';
import { EUR_FCFA, USD_FCFA } from '@/lib/devises';

export type Dev = 'XOF' | 'EUR' | 'USD';
const CLE = 'li-devise';
const ecouteurs = new Set<() => void>();
let courante: Dev | null = null;

function lire(): Dev {
  if (courante) return courante;
  try { const v = localStorage.getItem(CLE); if (v === 'EUR' || v === 'USD' || v === 'XOF') courante = v; } catch { /* stockage indisponible */ }
  return (courante ??= 'XOF');
}
function choisir(d: Dev) {
  courante = d;
  try { localStorage.setItem(CLE, d); } catch { /* facultatif */ }
  ecouteurs.forEach((f) => f());
}
const abonner = (f: () => void) => { ecouteurs.add(f); return () => { ecouteurs.delete(f); }; };

/** Devise choisie par le visiteur (mémorisée sur son appareil). Le FCFA reste la référence et la monnaie de paiement. */
export function useDevise(): Dev {
  return useSyncExternalStore(abonner, lire, () => 'XOF');
}

/** Montant FCFA converti : nombre formaté + unité. */
export function convertir(xof: number, dev: Dev, loc: string): { nombre: string; unite: string } {
  if (dev === 'EUR') return { nombre: (xof / EUR_FCFA).toLocaleString(loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 }), unite: '€' };
  if (dev === 'USD') return { nombre: (xof / USD_FCFA).toLocaleString(loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 }), unite: '$' };
  return { nombre: Math.round(xof).toLocaleString(loc), unite: 'FCFA' };
}

/** Gros prix d'une carte : <b>nombre</b><span>unité / mois</span>. */
export function Prix({ xof, loc, suffixe }: { xof: number; loc: string; suffixe?: string }) {
  const { nombre, unite } = convertir(xof, useDevise(), loc);
  return <><b>{nombre}</b><span>{unite}{suffixe ? ` / ${suffixe}` : ''}</span></>;
}

/** Montant en ligne : « 1 234 FCFA », « 1,88 € » ou « 2,09 $ ». */
export function Montant({ xof, loc }: { xof: number; loc: string }) {
  const { nombre, unite } = convertir(xof, useDevise(), loc);
  return <>{nombre} {unite}</>;
}

/** Boutons FCFA / € / $ : le choix s'applique à tous les prix de la page. */
export function SelecteurDevise({ lang }: { lang: 'fr' | 'en' }) {
  const dev = useDevise();
  const opts: { d: Dev; l: string }[] = [{ d: 'XOF', l: 'FCFA' }, { d: 'EUR', l: '€ EUR' }, { d: 'USD', l: '$ USD' }];
  return (
    <div className="dev-bloc">
      <div className="dev-sel" role="group" aria-label={lang === 'en' ? 'Currency' : 'Devise'}>
        {opts.map((o) => <button key={o.d} type="button" aria-pressed={dev === o.d} className={dev === o.d ? 'on' : ''} onClick={() => choisir(o.d)}>{o.l}</button>)}
      </div>
      {dev !== 'XOF' && <p>{lang === 'en' ? 'Indicative price. The reference price and the payment are in FCFA.' : 'Prix indicatif. Le prix de référence et le paiement sont en FCFA.'}</p>}
    </div>
  );
}
