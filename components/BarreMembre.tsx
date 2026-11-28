'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';
import { CompassIcon, CrownIcon, HeartIcon, MsgIcon, UserIcon } from '@/components/Icons';
import '@/app/membre.css';

/**
 * Menu du bas pour les pages publiques (FAQ, conditions, tarifs…) et les pages de vérification :
 * un membre connecté ne doit jamais sortir de l'application. Visiteur non connecté : rien n'est affiché.
 * Les pages publiques restent statiques : la session est lue côté navigateur.
 */
export function BarreMembre({ lang = 'fr' }: { lang?: 'fr' | 'en' }) {
  const [connecte, setConnecte] = useState(false);
  useEffect(() => {
    let vivant = true;
    supabaseBrowser().auth.getSession().then(({ data }) => { if (vivant) setConnecte(Boolean(data.session)); }).catch(() => {});
    return () => { vivant = false; };
  }, []);
  useEffect(() => {
    if (!connecte) return;
    const avant = document.body.style.paddingBottom;
    document.body.style.paddingBottom = 'calc(84px + env(safe-area-inset-bottom))';
    return () => { document.body.style.paddingBottom = avant; };
  }, [connecte]);
  if (!connecte) return null;
  const fr = lang === 'fr';
  const items = [
    { href: '/decouvrir', label: fr ? 'Découvrir' : 'Discover', icone: <CompassIcon /> },
    { href: '/likes', label: 'Likes', icone: <HeartIcon filled={false} /> },
    { href: '/vip', label: 'VIP', icone: <CrownIcon size={24} /> },
    { href: '/matchs', label: 'Messages', icone: <MsgIcon /> },
    { href: '/moi', label: fr ? 'Moi' : 'Me', icone: <UserIcon /> },
  ];
  return (
    <nav className="nav mb-barre" aria-label={fr ? 'Menu principal' : 'Main menu'}>
      <div className="nav-in">
        {items.map((it) => <Link key={it.href} href={it.href}>{it.icone}{it.label}</Link>)}
      </div>
    </nav>
  );
}
