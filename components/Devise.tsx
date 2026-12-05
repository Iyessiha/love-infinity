'use client';
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { EUR_FCFA, USD_FCFA } from '@/lib/devises';
import { useT } from '@/components/I18n';
import { supabaseBrowser } from '@/lib/supabase/client';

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

/** Devise d'affichage : celle du membre (réglages, synchronisée par `DeviseApp`) ou, pour un visiteur, celle de son appareil. Le FCFA reste la référence et la monnaie de paiement. */
export function useDevise(): Dev {
  return useSyncExternalStore(abonner, lire, () => 'XOF');
}

/** Montant FCFA converti : nombre formaté + unité. */
export function convertir(xof: number, dev: Dev, loc: string): { nombre: string; unite: string } {
  if (dev === 'EUR') return { nombre: (xof / EUR_FCFA).toLocaleString(loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 }), unite: '€' };
  if (dev === 'USD') return { nombre: (xof / USD_FCFA).toLocaleString(loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 }), unite: '$' };
  return { nombre: Math.round(xof).toLocaleString(loc), unite: 'FCFA' };
}

/** Formate un montant FCFA dans la devise choisie, unité comprise : « 1 234 FCFA », « 1,88 € », « 2,09 $ ». */
export function useMontant() {
  const dev = useDevise();
  const { lang } = useT();
  return useCallback((xof: number) => {
    const { nombre, unite } = convertir(xof, dev, lang);
    return `${nombre} ${unite}`;
  }, [dev, lang]);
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

const OPTIONS: { d: Dev; l: string }[] = [{ d: 'XOF', l: 'FCFA' }, { d: 'EUR', l: '€ EUR' }, { d: 'USD', l: '$ USD' }];

/** Boutons FCFA / € / $ : le choix s'applique à tous les prix de la page. */
export function SelecteurDevise({ lang }: { lang: 'fr' | 'en' }) {
  const dev = useDevise();
  return (
    <div className="dev-bloc">
      <div className="dev-sel" role="group" aria-label={lang === 'en' ? 'Currency' : 'Devise'}>
        {OPTIONS.map((o) => <button key={o.d} type="button" aria-pressed={dev === o.d} className={dev === o.d ? 'on' : ''} onClick={() => choisir(o.d)}>{o.l}</button>)}
      </div>
      {dev !== 'XOF' && <p>{lang === 'en' ? 'Indicative price. The reference price and the payment are in FCFA.' : 'Prix indicatif. Le prix de référence et le paiement sont en FCFA.'}</p>}
    </div>
  );
}

/**
 * Monté à la racine : un membre connecté retrouve la devise de ses réglages sur cet appareil
 * (le choix du visiteur, mémorisé localement, ne s'applique qu'aux pages publiques).
 */
export function DeviseApp() {
  useEffect(() => {
    const sb = supabaseBrowser();
    let vivant = true;
    async function synchroniser() {
      const { data: { session } } = await sb.auth.getSession();
      if (!vivant || !session?.user) return;
      const { data } = await sb.from('profiles').select('devise').eq('id', session.user.id).maybeSingle();
      const d = (data as { devise?: string } | null)?.devise;
      if (vivant && (d === 'XOF' || d === 'EUR' || d === 'USD')) choisir(d);
    }
    void synchroniser();
    const { data: sub } = sb.auth.onAuthStateChange((ev) => { if (ev === 'SIGNED_IN') void synchroniser(); });
    return () => { vivant = false; sub.subscription.unsubscribe(); };
  }, []);
  return null;
}

/** Réglage « Devise d'affichage » (Parametres) : FCFA / € / $, enregistré sur le profil et appliqué à tous les montants. */
export function ReglageDevise() {
  const t = useT();
  const dev = useDevise();
  const [occupe, setOccupe] = useState(false);
  const [err, setErr] = useState(false);
  async function enregistrer(d: Dev) {
    if (occupe) return;
    setErr(false);
    choisir(d);
    setOccupe(true);
    const { error } = await supabaseBrowser().rpc('definir_devise', { p_devise: d });
    if (error) setErr(true);
    setOccupe(false);
  }
  return (
    <>
      <div className="dev-sel" role="group" aria-label={t('set.devise')}>
        {OPTIONS.map((o) => <button key={o.d} type="button" aria-pressed={dev === o.d} className={dev === o.d ? 'on' : ''} onClick={() => void enregistrer(o.d)}>{o.l}</button>)}
      </div>
      {dev !== 'XOF' && <p className="small">{t('set.deviseNote')}</p>}
      {err && <div className="erreur" role="alert">{t('set.deviseErr')}</div>}
    </>
  );
}
