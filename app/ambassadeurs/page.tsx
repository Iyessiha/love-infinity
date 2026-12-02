import type { Metadata } from 'next';
import { Ambassadeurs } from '@/components/pages/Ambassadeurs';
import { alternates } from '@/lib/i18n';

export const metadata: Metadata = {
  title: 'Programme Ambassadeur · Love Infinity',
  description: 'Deviens Ambassadeur Love Infinity : gagne 50 FCFA par inscription vérifiée et 5 % sur le 1er abonnement.',
  alternates: alternates('fr', '/ambassadeurs'),
};

export default function AmbassadeursPublic() {
  return <Ambassadeurs lang="fr" />;
}
