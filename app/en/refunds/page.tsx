export const dynamic = 'force-static';
import type { Metadata } from 'next';
import { Remboursement } from '@/components/pages/Remboursement';
import { alternates } from '@/lib/i18n';

export const metadata: Metadata = {
  title: 'Refund policy – loveinfinity',
  description: 'When and how we refund a loveinfinity subscription.',
  alternates: alternates('en', '/remboursement'),
};

export default function Page() {
  return <Remboursement lang="en" />;
}
