'use client';
import { useEffect, useState, type ReactNode } from 'react';

/** Maquette d'accueil : un seul téléphone qui alterne Découvrir / Fil tout seul, et que l'on peut piloter en touchant le switch. */
export function HeroTel({ labels, decouvrir, fil }: { labels: { d: string; f: string }; decouvrir: ReactNode; fil: ReactNode }) {
  const [vue, setVue] = useState<'d' | 'f'>('d');
  const [auto, setAuto] = useState(true);

  useEffect(() => {
    if (!auto) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(() => setVue((v) => (v === 'd' ? 'f' : 'd')), 5200);
    return () => clearInterval(id);
  }, [auto]);

  function choisir(v: 'd' | 'f') { setAuto(false); setVue(v); }

  return (
    <div className={`lp2-tel hero-tel vue-${vue}`}>
      <div className="ht-scene">
        <div className="ht-couche ht-d" aria-hidden={vue !== 'd'}>{decouvrir}</div>
        <div className="ht-couche ht-f" aria-hidden={vue !== 'f'}>{fil}</div>
        <div className="ht-switch" role="tablist" aria-label="Découvrir / Fil">
          <button type="button" role="tab" aria-selected={vue === 'd'} className={vue === 'd' ? 'on' : ''} onClick={() => choisir('d')}>{labels.d}</button>
          <button type="button" role="tab" aria-selected={vue === 'f'} className={vue === 'f' ? 'on' : ''} onClick={() => choisir('f')}>{labels.f}</button>
        </div>
      </div>
    </div>
  );
}
