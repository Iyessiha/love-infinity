import Link from 'next/link';
import { supabaseServer } from '@/lib/supabase/server';
import { getT } from '@/lib/lang';
import { PastilleNav } from '@/components/PastilleNav';
import { CrownIcon, CompassIcon, MsgIcon, UserIcon } from '@/components/Icons';

export type Onglet = 'decouvrir' | 'likes' | 'vip' | 'matchs' | 'moi';

/** Barre de navigation du membre : Découvrir, Likes reçus, Messages, Mon profil. Pastilles : likes reçus ; « Messages » = conversations non lues + notifications non lues de la cloche (une notification reçue se voit sur l'icône). */
export async function MemberNav({ actif }: { actif: Onglet }) {
  const supabase = await supabaseServer();
  const t = await getT();
  const { data } = await supabase.rpc('compteurs_nav');
  const c = (data ?? [])[0] as { likes: number; non_lus: number; notifications: number } | undefined;
  const nbLikes = c?.likes ?? 0;
  const nbMsgs = (c?.non_lus ?? 0) + (c?.notifications ?? 0);
  const items: { id: Onglet; href: string; label: string; icone: React.ReactNode; n: number; quoi?: 'likes' | 'messages' }[] = [
    { id: 'decouvrir', href: '/decouvrir', label: t('nav.discover'), icone: <CompassIcon />, n: 0 },
    { id: 'likes', href: '/likes', label: t('nav.likes'), icone: <img className="nav-mark" src="/brand/mark-blanc.png" alt="" width={36} height={36} />, n: nbLikes, quoi: 'likes' },
    { id: 'vip', href: '/vip', label: t('nav.vip'), icone: <CrownIcon size={24} />, n: 0 },
    { id: 'matchs', href: '/matchs', label: t('nav.messages'), icone: <MsgIcon />, n: nbMsgs, quoi: 'messages' },
    { id: 'moi', href: '/moi', label: t('nav.me'), icone: <UserIcon />, n: 0 },
  ];
  return (
    <nav className="nav" aria-label={t('nav.menu')}>
      <div className="nav-in">
        {items.map((it) => (
          <Link key={it.id} href={it.href} className={it.id === actif ? 'on' : ''} aria-current={it.id === actif ? 'page' : undefined}>
            {it.icone}
            {it.label}
            {it.quoi && <PastilleNav quoi={it.quoi} initial={it.n} />}
          </Link>
        ))}
      </div>
    </nav>
  );
}
