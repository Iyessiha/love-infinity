export const dynamic = 'force-static';
import type { Metadata } from 'next';
import { MentionsLegales } from '@/components/pages/MentionsLegales';
import { alternates } from '@/lib/i18n';

export const metadata: Metadata = {
  title: 'Mentions légales – Love Infinity',
  description: 'Éditeur, hébergement et contact de Love Infinity.',
  alternates: alternates('fr', '/mentions-legales'),
};

export default function Page() {
  return <MentionsLegales lang="fr" />;
}
