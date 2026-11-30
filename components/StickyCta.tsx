'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';

/** Bouton d'inscription fixé en bas sur mobile, une fois le premier écran passé et tant que le dernier appel n'est pas visible. */
export function StickyCta({ label }: { label: string }) {
  const [vu, setVu] = useState(false);
  useEffect(() => {
    let passe = false; let final = false;
    const maj = () => setVu(passe && !final);
    const onScroll = () => { passe = window.scrollY > 640; maj(); };
    const cible = document.getElementById('cta-final');
    const obs = cible ? new IntersectionObserver(([e]) => { final = e.isIntersecting; maj(); }) : null;
    if (cible) obs?.observe(cible);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => { window.removeEventListener('scroll', onScroll); obs?.disconnect(); };
  }, []);
  return (
    <div className={`st-cta${vu ? ' on' : ''}`} aria-hidden={!vu}>
      <Link href="/inscription" tabIndex={vu ? 0 : -1}>{label}</Link>
    </div>
  );
}
