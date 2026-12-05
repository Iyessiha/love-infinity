export const dynamic = 'force-static';
import type { Metadata } from 'next';
import { Conditions } from '@/components/pages/Conditions';
import { alternates } from '@/lib/i18n';

export const metadata: Metadata = {
  title: 'Terms of use – loveinfinity',
  description: 'The rules of using loveinfinity: account, behaviour, verification, subscription.',
  alternates: alternates('en', '/conditions'),
};

export default function Page() {
  return <Conditions lang="en" />;
}
