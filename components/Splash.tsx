'use client';
import { useEffect, useLayoutEffect, useState } from 'react';
import { LogoAnime } from '@/components/LogoAnime';

const useTot = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** Écran d'ouverture : le logo bat une fois par session (~1,3 s), puis s'efface. */
export function Splash() {
  const [etat, setEtat] = useState<'on' | 'out' | 'off'>('on');
  useTot(() => {
    let vu = false;
    try { vu = sessionStorage.getItem('li_splash') === '1'; } catch { /* stockage indisponible */ }
    if (vu) { setEtat('off'); return; }
    try { sessionStorage.setItem('li_splash', '1'); } catch { /* ignore */ }
    const court = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const a = setTimeout(() => setEtat('out'), court ? 500 : 1300);
    const b = setTimeout(() => setEtat('off'), court ? 800 : 1750);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  if (etat === 'off') return null;
  return (
    <div className={`li-splash${etat === 'out' ? ' out' : ''}`} aria-hidden="true">
      <LogoAnime width={118} blanc />
      <span className="li-splash-t">Love Infinity</span>
    </div>
  );
}
