import { requireComplet } from '@/lib/auth';
import IntlLayout from '@/components/IntlLayout';

export const dynamic = 'force-dynamic';

export default async function Layout({ children }: { children: React.ReactNode }) {
  await requireComplet();
  return <IntlLayout>{children}</IntlLayout>;
}
