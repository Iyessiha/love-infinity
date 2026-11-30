export const dynamic = 'force-static';
import type { Metadata } from 'next';
import { Remboursement } from '@/components/pages/Remboursement';
import { alternates } from '@/lib/i18n';

export const metadata: Metadata = {
  title: 'Politique de remboursement – Love Infinity',
  description: 'Quand et comment nous remboursons un abonnement Love Infinity.',
  alternates: alternates('fr', '/remboursement'),
};

export default function Page() {
  return <Remboursement lang="fr" />;
}
