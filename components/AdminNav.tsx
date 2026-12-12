'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ThemeSwitch } from '@/components/ThemeSwitch';

type Item = { href: string; label: string; icon: string; badge?: number };
type Groupe = { titre?: string; items: Item[] };

/** Icônes (style trait, 24×24). */
const ICONES: Record<string, string> = {
  accueil: 'M3 11.5 12 4l9 7.5M5 10v10h5v-6h4v6h5V10',
  verif: 'M12 3 4 6v6c0 4.5 3.2 8 8 9 4.8-1 8-4.5 8-9V6l-8-3Zm-3 9 2.2 2.2L15.5 10',
  alerte: 'M5 21V4m0 0h11l-2 4 2 4H5',
  bouclier: 'M12 3 4 6v6c0 4.5 3.2 8 8 9 4.8-1 8-4.5 8-9V6l-8-3Zm0 5v5m0 3v.01',
  membres: 'M16 20v-1.5a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V20M9.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm11.5 9v-1.5a4 4 0 0 0-3-3.9M15 4.2a3.5 3.5 0 0 1 0 6.6',
  stories: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-5a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z',
  retraits: 'M12 3v12m0 0-4-4m4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2',
  cadeaux: 'M20 12v9H4v-9M2 7h20v5H2zM12 21V7M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z',
  attente: 'M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z',
  annonces: 'M3 11v2a1 1 0 0 0 1 1h3l6 4V6L7 10H4a1 1 0 0 0-1 1Zm15-2a4 4 0 0 1 0 6',
  email: 'M3 6h18v12H3V6Zm0 1 9 7 9-7',
  paiements: 'M3 7h18v10H3V7Zm0 3.5h18M7 14.5h3',
  offres: 'M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8ZM7.5 7.5v.01',
  menu: 'M4 7h16M4 12h16M4 17h16',
  fermer: 'M6 6l12 12M18 6 6 18',
  sortie: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m7 14 5-5-5-5m5 5H9',
  site: 'M14 4h6v6m0-6-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',
  pixels: 'M12 3v2m0 14v2M5 5l1.4 1.4M17.6 17.6 19 19M3 12h2m14 0h2M5 19l1.4-1.4M17.6 6.4 19 5M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z',
};

function Icone({ nom }: { nom: string }) {
  return (
    <svg className="adm-ico" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONES[nom] ?? ICONES.accueil} />
    </svg>
  );
}

export default function AdminNav({ groupes, email }: { groupes: Groupe[]; email?: string | null }) {
  const path = usePathname();
  const [ouvert, setOuvert] = useState(false);

  // Referme le menu mobile à chaque changement de page ou avec Échap.
  useEffect(() => setOuvert(false), [path]);
  useEffect(() => {
    if (!ouvert) return;
    const fermer = (e: KeyboardEvent) => e.key === 'Escape' && setOuvert(false);
    window.addEventListener('keydown', fermer);
    return () => window.removeEventListener('keydown', fermer);
  }, [ouvert]);

  const tous = groupes.flatMap((g) => g.items);
  const courant = tous.find((i) => (i.href === '/admin' ? path === '/admin' : path.startsWith(i.href)));
  const aTraiter = tous.reduce((s, i) => s + (i.badge ?? 0), 0);

  return (
    <>
      <div className="adm-bar-mob">
        <button type="button" className="adm-burger" aria-expanded={ouvert} aria-controls="adm-side" onClick={() => setOuvert(true)}>
          <Icone nom="menu" />
          <span className="sr">Ouvrir le menu</span>
          {aTraiter ? <span className="adm-dot" aria-hidden="true" /> : null}
        </button>
        <strong>{courant?.label ?? 'Administration'}</strong>
        <span className="adm-sp" />
        <ThemeSwitch compact />
        <Link href="/admin" className="adm-brand-mini">loveinfinity</Link>
      </div>

      {ouvert ? <button type="button" className="adm-veil" aria-label="Fermer le menu" onClick={() => setOuvert(false)} /> : null}

      <aside id="adm-side" className={`adm-side${ouvert ? ' open' : ''}`}>
        <div className="adm-side-head">
          <Link href="/admin" className="adm-brand">loveinfinity<small>ADMIN</small></Link>
          <button type="button" className="adm-close" onClick={() => setOuvert(false)}>
            <Icone nom="fermer" />
            <span className="sr">Fermer le menu</span>
          </button>
        </div>

        <nav className="adm-nav" aria-label="Administration">
          {groupes.map((g, k) => (
            <div className="adm-grp" key={k}>
              {g.titre ? <p className="adm-grp-t" id={`adm-g${k}`}>{g.titre}</p> : null}
              <div role="group" aria-labelledby={g.titre ? `adm-g${k}` : undefined}>
                {g.items.map((i) => {
                  const actif = i.href === '/admin' ? path === '/admin' : path.startsWith(i.href);
                  return (
                    <Link key={i.href} href={i.href} aria-current={actif ? 'page' : undefined}>
                      <Icone nom={i.icon} />
                      <span className="adm-lbl">{i.label}</span>
                      {i.badge ? <span className="adm-badge" aria-label={`${i.badge} à traiter`}>{i.badge}</span> : null}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="adm-side-foot">
          <Link href="/decouvrir" className="adm-foot-link"><Icone nom="site" />Voir l’application</Link>
          {email ? <p className="adm-who" title={email}>{email}</p> : null}
          <form action="/auth/signout" method="post">
            <button className="adm-out" type="submit"><Icone nom="sortie" />Me déconnecter</button>
          </form>
        </div>
      </aside>
    </>
  );
}
