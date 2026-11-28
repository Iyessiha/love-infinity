import Link from 'next/link';
import { supabaseServer } from '@/lib/supabase/server';
import { getT } from '@/lib/lang';
import { PastilleNav } from '@/components/PastilleNav';
import { CrownIcon, CompassIcon, HeartIcon, MsgIcon, UserIcon } from '@/components/Icons';

export type Onglet = 'decouvrir' | 'fil' | 'likes' | 'vip' | 'matchs' | 'moi';

/** Barre de navigation du membre : Découvrir, Likes reçus, Messages, Mon profil. Les pastilles comptent likes et messages non lus. */
export async function MemberNav({ actif }: { actif: Onglet }) {
  const supabase = await supabaseServer();
  const t = await getT();
  const { data } = await supabase.rpc('compteurs_nav');
  const c = (data ?? [])[0] as { likes: number; non_lus: number } | undefined;
  const nbLikes = c?.likes ?? 0;
  const nbMsgs = c?.non_lus ?? 0;
  const items: { id: Onglet; href: string; label: string; icone: React.ReactNode; n: number; quoi?: 'likes' | 'non_lus' }[] = [
    { id: 'decouvrir', href: '/decouvrir', label: t('nav.discover'), icone: <CompassIcon />, n: 0 },
    { id: 'fil', href: '/fil', label: t('nav.feed'), icone: <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><rect x="6" y="2.500" width="12" height="19" rx="3" /><path d="M10.500 9l4 3-4 3z" fill="currentColor" /></svg>, n: 0 },
    { id: 'likes', href: '/likes', label: t('nav.likes'), icone: <HeartIcon filled={false} />, n: nbLikes, quoi: 'likes' },
    { id: 'vip', href: '/vip', label: t('nav.vip'), icone: <CrownIcon size={24} />, n: 0 },
    { id: 'matchs', href: '/matchs', label: t('nav.messages'), icone: <MsgIcon />, n: nbMsgs, quoi: 'non_lus' },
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
