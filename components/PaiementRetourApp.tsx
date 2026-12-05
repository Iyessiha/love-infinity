'use client';
import { useEffect, useState } from 'react';
import { useT } from '@/components/I18n';
import { rafraichirSolde } from '@/lib/portefeuilleClient';

/**
 * Retour de GeniusPay sur une page membre (recharge faite depuis une feuille cadeau de Découvrir, du Fil ou d'une
 * conversation) : un bandeau confirme le paiement — ou son échec — puis disparaît ; le solde connu est rafraîchi.
 * La page portefeuille a son propre bandeau : on s'efface là-bas.
 */
export function PaiementRetourApp() {
  const t = useT();
  const [etat, setEtat] = useState<'ok' | 'echec' | null>(null);
  useEffect(() => {
    const lire = () => {
      if (window.location.pathname === '/moi/portefeuille') return setEtat(null);
      const p = new URLSearchParams(window.location.search).get('paiement');
      setEtat(p === 'ok' || p === 'echec' ? p : null);
      if (p === 'ok') void rafraichirSolde();
    };
    lire();
    window.addEventListener('popstate', lire);
    return () => window.removeEventListener('popstate', lire);
  }, []);
  useEffect(() => {
    if (!etat) return;
    const h = setTimeout(() => setEtat(null), 7000);
    return () => clearTimeout(h);
  }, [etat]);
  if (!etat) return null;
  return (
    <div className={`pay-toast ${etat === 'ok' ? 'ok' : 'ko'}`} role="status">{etat === 'ok' ? t('pay.backOk') : t('pay.backKo')}</div>
  );
}
