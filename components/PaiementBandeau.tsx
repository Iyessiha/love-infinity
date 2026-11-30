'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useT } from '@/components/I18n';

/** Retour de GeniusPay sur le profil : message de confirmation, et rafraîchissement tant que le webhook n'a pas activé l'abonnement. */
export function PaiementBandeau({ actif, plan }: { actif: boolean; plan: string }) {
  const t = useT();
  const router = useRouter();
  useEffect(() => {
    if (actif) return;
    let n = 0;
    const id = setInterval(() => { n++; router.refresh(); if (n >= 12) clearInterval(id); }, 3000);
    return () => clearInterval(id);
  }, [actif, router]);
  return <div className="alert" role="status" style={{ margin: '0 0 14px' }}>{actif ? t('ab.done', { plan }) : t('ab.ok')}</div>;
}
