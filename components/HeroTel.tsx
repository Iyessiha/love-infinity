'use client';
import { useEffect, useState, type ReactNode } from 'react';

/** Maquette d'accueil : un seul téléphone qui alterne Découvrir / Fil tout seul, et que l'on peut piloter en touchant le switch. */
export function HeroTel({ labels, decouvrir, fil }: { labels: { d: string; f: string }; decouvrir: ReactNode; fil: ReactNode }) {
  const [vue, setVue] = useState<'d' | 'f'>('d');
  const [auto, setAuto] = useState(true);

  useEffect(() => {
    if (!auto) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Premier basculement vite (le visiteur voit tout de suite qu'il y a deux vues), puis toutes les 5 s.
    let id: ReturnType<typeof setInterval> | undefined;
    const debut = setTimeout(() => {
      setVue((v) => (v === 'd' ? 'f' : 'd'));
      id = setInterval(() => setVue((v) => (v === 'd' ? 'f' : 'd')), 5000);
    }, 2500);
    return () => { clearTimeout(debut); if (id) clearInterval(id); };
  }, [auto]);

  function choisir(v: 'd' | 'f') { setAuto(false); setVue(v); }

  // La pastille « Le Fil » du hero fait passer la maquette sur la vue Fil (le lien garde son défilement vers la section).
  useEffect(() => {
    function surClic(e: MouseEvent) {
      const lien = (e.target as Element | null)?.closest?.('a[href="#fil"]');
      if (lien && lien.closest('.lp2-hero')) choisir('f');
    }
    document.addEventListener('click', surClic);
    return () => document.removeEventListener('click', surClic);
  }, []);

  return (
    <div className={`lp2-tel hero-tel vue-${vue}`}>
      <i className="ht-b ht-b1" aria-hidden="true" /><i className="ht-b ht-b2" aria-hidden="true" /><i className="ht-b ht-b3" aria-hidden="true" /><i className="ht-b ht-b4" aria-hidden="true" />
      <div className="ht-scene">
        <div className="ht-couche ht-d" aria-hidden={vue !== 'd'}>{decouvrir}</div>
        <div className="ht-couche ht-f" aria-hidden={vue !== 'f'}>{fil}</div>
        <div className="ht-ile" aria-hidden="true"><span /></div>
        <div className="ht-statut" aria-hidden="true">
          <b>9:41</b>
          <span>
            <svg width="17" height="11" viewBox="0 0 17 11" fill="currentColor"><rect x="0" y="7" width="3" height="4" rx="1" /><rect x="4.5" y="5" width="3" height="6" rx="1" /><rect x="9" y="2.5" width="3" height="8.5" rx="1" /><rect x="13.5" y="0" width="3" height="11" rx="1" /></svg>
            <svg width="16" height="11" viewBox="0 0 16 11" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M1.5 4a9 9 0 0 1 13 0" /><path d="M4 6.6a5.4 5.4 0 0 1 8 0" /><circle cx="8" cy="9.2" r="1" fill="currentColor" stroke="none" /></svg>
            <svg width="26" height="12" viewBox="0 0 26 12" fill="none"><rect x="0.6" y="0.6" width="22" height="10.8" rx="3.4" stroke="currentColor" opacity=".5" strokeWidth="1.2" /><rect x="2" y="2" width="17" height="8" rx="2.2" fill="currentColor" /><rect x="24" y="4" width="1.6" height="4" rx=".8" fill="currentColor" opacity=".5" /></svg>
          </span>
        </div>
        <div className="ht-accueil" aria-hidden="true" />
        <div className="ht-switch" role="tablist" aria-label="Découvrir / Fil">
          <button type="button" role="tab" aria-selected={vue === 'd'} className={vue === 'd' ? 'on' : ''} onClick={() => choisir('d')}>{labels.d}</button>
          <button type="button" role="tab" aria-selected={vue === 'f'} className={vue === 'f' ? 'on' : ''} onClick={() => choisir('f')}>{labels.f}</button>
        </div>
      </div>
    </div>
  );
}
