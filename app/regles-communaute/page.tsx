export const dynamic = 'force-static';
import type { Metadata } from 'next';
import { ReglesCommunaute } from '@/components/pages/ReglesCommunaute';
import { alternates } from '@/lib/i18n';

export const metadata: Metadata = {
  title: 'Règles de la communauté – Love Infinity',
  description: 'Les règles qui protègent les membres de Love Infinity.',
  alternates: alternates('fr', '/regles-communaute'),
};

export default function Page() {
  return <ReglesCommunaute lang="fr" />;
}
