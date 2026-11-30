export const dynamic = 'force-static';
import type { Metadata } from 'next';
import { ReglesCommunaute } from '@/components/pages/ReglesCommunaute';
import { alternates } from '@/lib/i18n';

export const metadata: Metadata = {
  title: 'Community guidelines – Love Infinity',
  description: 'The rules that protect Love Infinity members.',
  alternates: alternates('en', '/regles-communaute'),
};

export default function Page() {
  return <ReglesCommunaute lang="en" />;
}
