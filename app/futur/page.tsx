export const dynamic = 'force-static';
export const revalidate = 300;
import type { Metadata } from 'next';
import { Futur } from '@/components/pages/Futur';

/** Proposition de landing « futuriste » : page de démonstration, non indexée (la landing officielle reste `/`). */
export const metadata: Metadata = {
  title: 'loveinfinity – Du vrai. Et ça rapporte.',
  description: 'Rencontres sérieuses avec des profils vérifiés. Inscription gratuite.',
  robots: { index: false, follow: false },
};

export default function Page() {
  return <Futur lang="fr" />;
}
