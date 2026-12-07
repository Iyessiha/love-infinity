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
    <section className="card col" style={{ gap: 10 }}>
      <h2 style={{ fontSize: 18 }}>Sons et vibrations</h2>
      <p className="small" style={{ margin: 0 }}>Un son pour un nouveau message ou un nouveau match, et sur le Fil quand tu poses une fleur, tu envoies un cadeau ou tu en reçois. Avec une courte vibration sur les téléphones qui le permettent.</p>
      <button className={`cta ${on ? 'or' : 'ghost'}`} style={{ height: 50 }} onClick={basculer} aria-pressed={on}>{on ? 'Activés' : 'Coupés'}</button>
    </section>
  );
}
