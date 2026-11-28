import Link from 'next/link';
import { CrownIcon } from '@/components/Icons';
import type { T } from '@/lib/dict';

/** Carte d'invitation à s'abonner (Moi). Le texte dépend de l'offre actuelle du membre. */
export function UpsellCarte({ plan, prix, t }: { plan: 'gratuit' | 'essentiel'; prix: number; t: T }) {
  const gratuit = plan === 'gratuit';
  return (
    <section className="up-carte" aria-label={t(gratuit ? 'up.cardT' : 'up.essT')}>
      <h2><CrownIcon size={20} />{t(gratuit ? 'up.cardT' : 'up.essT')}</h2>
      <p>{t(gratuit ? 'up.freeA' : 'up.essA')}</p>
      <p>{t(gratuit ? 'up.freeB' : 'up.essB')}</p>
      <p className="up-prix">{t('up.from', { prix: prix.toLocaleString(t.lang === 'en' ? 'en-GB' : 'fr-FR') })}</p>
      <Link className="cta" href="/abonnement?plan=essentiel#choix">{t('up.cta')}</Link>
    </section>
  );
}
