export const dynamic = 'force-static';
import type { Metadata } from 'next';
import { Remboursement } from '@/components/pages/Remboursement';
import { alternates } from '@/lib/i18n';

export const metadata: Metadata = {
  title: 'Politique de remboursement – loveinfinity',
  description: 'Quand et comment nous remboursons un abonnement loveinfinity.',
  alternates: alternates('fr', '/remboursement'),
};

export default function Page() {
  return <Remboursement lang="fr" />;
}
