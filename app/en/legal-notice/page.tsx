export const dynamic = 'force-static';
import type { Metadata } from 'next';
import { MentionsLegales } from '@/components/pages/MentionsLegales';
import { alternates } from '@/lib/i18n';

export const metadata: Metadata = {
  title: 'Legal notice – Love Infinity',
  description: 'Publisher, hosting and contact details of Love Infinity.',
  alternates: alternates('en', '/mentions-legales'),
};

export default function Page() {
  return <MentionsLegales lang="en" />;
}
