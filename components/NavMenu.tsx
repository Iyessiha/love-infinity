'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export type NavLien = { href: string; label: string };
type Props = {
  liens: NavLien[];
  lang: 'fr' | 'en';
  hrefFr: string;
  hrefEn: string;
  connexion: string;
  cta: string;
  menu: string;
  fermer: string;
  langue: string;
};

/** Navigation publique : liens en ligne sur grand écran, menu burger sur mobile, sélecteur de langue FR | EN. */
export function NavMenu({ liens, lang, hrefFr, hrefEn, connexion, cta, menu, fermer, langue }: Props) {
  const [ouvert, setOuvert] = useState(false);
  const bouton = useRef<HTMLButtonElement>(null);
  // Le panneau est rendu dans <body> (voir plus bas) : on attend le montage côté navigateur.
  const [monte, setMonte] = useState(false);
  useEffect(() => setMonte(true), []);

  useEffect(() => {
    if (!ouvert) return;
    const avant = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const touche = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOuvert(false); bouton.current?.focus(); } };
    window.addEventListener('keydown', touche);
    return () => { document.body.style.overflow = avant; window.removeEventListener('keydown', touche); };
  }, [ouvert]);

  const choixLangue = (
    <div className="nv-langue" role="group" aria-label={langue}>
      <Link href={hrefFr} hrefLang="fr" lang="fr" aria-current={lang === 'fr' ? 'true' : undefined} className={lang === 'fr' ? 'on' : ''}>FR</Link>
      <Link href={hrefEn} hrefLang="en" lang="en" aria-current={lang === 'en' ? 'true' : undefined} className={lang === 'en' ? 'on' : ''}>EN</Link>
    </div>
  );

  return (
    <>
      <div className="nv-droite">
        <nav className="nv-liens" aria-label={menu}>
          {liens.map((l) => <Link key={l.href} href={l.href} className="nv-lien">{l.label}</Link>)}
        </nav>
        <div className="nv-bureau">{choixLangue}<Link href="/connexion" className="nv-lien">{connexion}</Link></div>
        <Link href="/inscription" className="nv-cta">{cta}</Link>
        <button ref={bouton} type="button" className="nv-burger" aria-expanded={ouvert} aria-controls="nv-panneau" aria-label={ouvert ? fermer : menu} onClick={() => setOuvert((o) => !o)}>
          <span aria-hidden="true" className={ouvert ? 'on' : ''}><i /><i /><i /></span>
        </button>
      </div>
      {/* Rendu dans <body> : hors du hero (contexte d'empilement isolé), le panneau passe au-dessus de tout le reste de la page. */}
      {ouvert && monte && createPortal(
        <div id="nv-panneau" className="nv-panneau" role="dialog" aria-modal="true" aria-label={menu}>
          <button type="button" className="nv-burger nv-fermer" aria-label={fermer} onClick={() => { setOuvert(false); bouton.current?.focus(); }}>
            <span aria-hidden="true" className="on"><i /><i /><i /></span>
          </button>
          <ul>
            {liens.map((l) => <li key={l.href}><Link href={l.href} onClick={() => setOuvert(false)}>{l.label}</Link></li>)}
          </ul>
          <div className="nv-pied">
            {choixLangue}
            <Link href="/connexion" className="nv-connexion" onClick={() => setOuvert(false)}>{connexion}</Link>
            <Link href="/inscription" className="nv-cta grand" onClick={() => setOuvert(false)}>{cta}</Link>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
