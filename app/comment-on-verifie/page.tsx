export const dynamic = 'force-static';
import type { Metadata } from 'next';
import { CommentVerifie } from '@/components/pages/Comment';

export const metadata: Metadata = {
  title: 'Comment on vérifie les profils – Love Infinity',
  description: 'Les étapes de vérification d’un profil Love Infinity, et ce qui est fait de tes données.',
};

export default function Page() {
  return <CommentVerifie />;
}
