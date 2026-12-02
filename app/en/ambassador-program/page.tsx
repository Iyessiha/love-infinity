export const dynamic = 'force-static';
import type { Metadata } from 'next';
import { Ambassadeurs } from '@/components/pages/Ambassadeurs';
import { alternates } from '@/lib/i18n';

export const metadata: Metadata = {
  title: 'Ambassador Program · Love Infinity',
  description: 'Become a Love Infinity Ambassador: earn 50 FCFA per verified signup and 5% on the 1st subscription.',
  alternates: alternates('en', '/ambassadeurs'),
};

export default function AmbassadorProgramEn() {
  return <Ambassadeurs lang="en" />;
}
