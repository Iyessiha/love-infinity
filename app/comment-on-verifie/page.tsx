export const dynamic = 'force-static';
import type { Metadata } from 'next';
import { CommentVerifie } from '@/components/pages/Comment';
import { alternates } from '@/lib/i18n';

export const metadata: Metadata = {
  title: 'Comment on vérifie les profils – loveinfinity',
  description: 'Les étapes de vérification d’un profil loveinfinity, et ce qui est fait de tes données.',
  alternates: alternates('fr', '/comment-on-verifie'),
};

export default function Page() {
  return <CommentVerifie />;
}
