'use client';
import { useEffect, useState } from 'react';
import { useT } from '@/components/I18n';
import { abonnerCompteurs, pastilleMessages, type Compteurs } from '@/lib/compteursNav';

/**
 * Pastille de la barre du bas : likes reçus, ou « Messages » (conversations non lues + notifications non lues de la
 * cloche). Se met à jour toute seule : toutes les 30 s, au retour sur l'application, dès qu'un push arrive et dès
 * que la cloche ou une conversation est ouverte (lib/compteursNav.ts).
 */
export function PastilleNav({ quoi, initial }: { quoi: 'likes' | 'messages'; initial: number }) {
  const t = useT();
  const [n, setN] = useState(initial);
  useEffect(() => setN(initial), [initial]);
  useEffect(() => abonnerCompteurs((c: Compteurs) => setN(quoi === 'likes' ? c.likes : pastilleMessages(c))), [quoi]);
  if (n <= 0) return null;
  return <span className="pt" aria-label={t('nav.badge', { n })}>{n > 9 ? '9+' : n}</span>;
}
