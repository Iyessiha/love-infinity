'use client';
import { useEffect, useState } from 'react';
import { CLE_SONS } from '@/components/SonsApp';

/** Interrupteur des sons dans les réglages (activés par défaut). */
export function SonsReglage() {
  const [on, setOn] = useState(true);
  useEffect(() => {
    try { setOn(localStorage.getItem(CLE_SONS) !== 'off'); } catch { /* stockage bloqué */ }
  }, []);
  const basculer = () => {
    const suivant = !on;
    setOn(suivant);
    try { localStorage.setItem(CLE_SONS, suivant ? 'on' : 'off'); } catch { /* stockage bloqué */ }
  };
  return (
    <div className="row" style={{ gap: 12, alignItems: 'center' }}>
      <div className="col" style={{ flex: 1, gap: 2 }}>
        <b>Sons</b>
        <span className="small">Un son pour un nouveau message ou un nouveau match, quand l’application est ouverte.</span>
      </div>
      <button className={`btn ${on ? 'gold' : 'ghost'}`} style={{ flex: 'none', minWidth: 96 }} onClick={basculer} aria-pressed={on}>{on ? 'Activés' : 'Coupés'}</button>
    </div>
  );
}
