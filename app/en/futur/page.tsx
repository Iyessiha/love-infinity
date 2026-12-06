export const dynamic = 'force-static';
export const revalidate = 300;
import type { Metadata } from 'next';
import { Futur } from '@/components/pages/Futur';

/** Proposition de landing « futuriste » : page de démonstration, non indexée (la landing officielle reste `/en`). */
export const metadata: Metadata = {
  title: 'loveinfinity – Real people. And it pays.',
  description: 'Serious dating with verified profiles. Free to sign up.',
  robots: { index: false, follow: false },
};

export default function Page() {
  return <Futur lang="en" />;
}
