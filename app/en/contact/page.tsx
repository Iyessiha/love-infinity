export const dynamic = 'force-static';
import type { Metadata } from 'next';
import { Contact } from '@/components/pages/Contact';
import { alternates } from '@/lib/i18n';

export const metadata: Metadata = {
  title: 'Contact us – Love Infinity',
  description: 'Write to the Love Infinity team: question, payment, report, personal data.',
  alternates: alternates('en', '/contact'),
};

export default function Page() {
  return <Contact lang="en" />;
}
