'use client';
import { useEffect, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';
import { useT } from '@/components/I18n';

type Compteurs = { likes: number; non_lus: number };
const ecouteurs = new Set<(c: Compteurs) => void>();
let minuteur: ReturnType<typeof setInterval> | undefined;

async function rafraichir() {
  if (document.visibilityState === 'hidden') return;
  const { data } = await supabaseBrowser().rpc('compteurs_nav');
  const c = (data ?? [])[0] as Compteurs | undefined;
  if (c) ecouteurs.forEach((f) => f({ likes: c.likes ?? 0, non_lus: c.non_lus ?? 0 }));
}

/** Pastille de la barre du bas : se met à jour toute seule (toutes les 30 s et au retour sur l'application). */
export function PastilleNav({ quoi, initial }: { quoi: keyof Compteurs; initial: number }) {
  const t = useT();
  const [n, setN] = useState(initial);
  useEffect(() => setN(initial), [initial]);
  useEffect(() => {
    const f = (c: Compteurs) => setN(c[quoi]);
    ecouteurs.add(f);
    if (!minuteur) {
      minuteur = setInterval(() => void rafraichir(), 30000);
      document.addEventListener('visibilitychange', () => void rafraichir());
    }
    return () => {
      ecouteurs.delete(f);
      if (!ecouteurs.size && minuteur) { clearInterval(minuteur); minuteur = undefined; }
    };
  }, [quoi]);
  if (n <= 0) return null;
  return <span className="pt" aria-label={t('nav.badge', { n })}>{n > 9 ? '9+' : n}</span>;
}
