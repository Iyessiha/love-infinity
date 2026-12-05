export const dynamic = 'force-static';
import type { Metadata } from 'next';
import { MentionsLegales } from '@/components/pages/MentionsLegales';
import { alternates } from '@/lib/i18n';

export const metadata: Metadata = {
  title: 'Legal notice – loveinfinity',
  description: 'Publisher, hosting and contact details of loveinfinity.',
  alternates: alternates('en', '/mentions-legales'),
};

export default function Page() {
  return <MentionsLegales lang="en" />;
}
