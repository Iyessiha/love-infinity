'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';
import { CompassIcon, CrownIcon, MsgIcon, UserIcon } from '@/components/Icons';
import '@/app/membre.css';

/**
 * Menu du bas pour les pages publiques (FAQ, conditions, tarifs…) et les pages de vérification :
 * un membre connecté ne doit jamais sortir de l'application. Visiteur non connecté : rien n'est affiché.
 * Les pages publiques restent statiques : la session est lue côté navigateur.
 */
export function BarreMembre({ lang = 'fr' }: { lang?: 'fr' | 'en' }) {
  const [connecte, setConnecte] = useState(false);
  const [nb, setNb] = useState({ likes: 0, non_lus: 0, notifications: 0 });
  useEffect(() => {
    let vivant = true;
    const sb = supabaseBrowser();
    sb.auth.getSession().then(async ({ data }) => {
      if (!vivant) return;
      setConnecte(Boolean(data.session));
      if (!data.session) return;
      const { data: c } = await sb.rpc('compteurs_nav');
      const l = (c ?? [])[0] as { likes: number; non_lus: number; notifications: number } | undefined;
      if (vivant && l) setNb({ likes: l.likes ?? 0, non_lus: l.non_lus ?? 0, notifications: l.notifications ?? 0 });
    }).catch(() => {});
    return () => { vivant = false; };
  }, []);
  useEffect(() => {
    if (!connecte) return;
    const avant = document.body.style.paddingBottom;
    document.body.style.paddingBottom = 'calc(72px + env(safe-area-inset-bottom))';
    return () => { document.body.style.paddingBottom = avant; };
  }, [connecte]);
  if (!connecte) return null;
  const fr = lang === 'fr';
  const items = [
    { href: '/decouvrir', label: fr ? 'Découvrir' : 'Discover', icone: <CompassIcon />, n: 0 },
    { href: '/likes', label: 'Likes', icone: <img className="nav-mark" src="/brand/mark-blanc.png" alt="" width={36} height={36} />, n: nb.likes },
    { href: '/vip', label: 'VIP', icone: <CrownIcon size={24} />, n: 0 },
    // Messages : conversations non lues + notifications non lues de la cloche (une notification reçue se voit sur l'icône).
    { href: '/matchs', label: 'Messages', icone: <MsgIcon />, n: nb.non_lus + nb.notifications },
    { href: '/moi', label: fr ? 'Moi' : 'Me', icone: <UserIcon />, n: 0 },
  ];
  return (
    <nav className="nav mb-barre" aria-label={fr ? 'Menu principal' : 'Main menu'}>
      <div className="nav-in">
        {items.map((it) => <Link key={it.href} href={it.href}>{it.icone}{it.label}{it.n > 0 && <span className="pt" aria-label={`${it.n}`}>{it.n > 9 ? '9+' : it.n}</span>}</Link>)}
      </div>
    </nav>
  );
}
