import Link from 'next/link';
import { useT } from '@/components/I18n';

/** Bascule en haut de page : Découvrir (cartes) ou Fil (stories en plein écran). */
export function SwitchFil({ actif, surFonce = false }: { actif: 'decouvrir' | 'fil'; surFonce?: boolean }) {
  const t = useT();
  return (
    <nav className={`sw-fil${surFonce ? ' fonce' : ''}`} aria-label={t('nav.discover')}>
      <Link href="/decouvrir" className={actif === 'decouvrir' ? 'on' : ''} aria-current={actif === 'decouvrir' ? 'page' : undefined}>{t('nav.discover')}</Link>
      <Link href="/fil" className={actif === 'fil' ? 'on' : ''} aria-current={actif === 'fil' ? 'page' : undefined}>{t('nav.feed')}</Link>
    </nav>
  );
}
