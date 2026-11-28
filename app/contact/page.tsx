export const dynamic = 'force-static';
import type { Metadata } from 'next';
import { Contact } from '@/components/pages/Contact';
import { alternates } from '@/lib/i18n';

export const metadata: Metadata = {
  title: 'Nous contacter – Love Infinity',
  description: 'Écris à l’équipe Love Infinity : question, paiement, signalement, données personnelles.',
  alternates: alternates('fr', '/contact'),
};

export default function Page() {
  return <Contact lang="fr" />;
}
