'use client';
import { useRouter } from 'next/navigation';
import { FicheProfil } from '@/components/FicheProfil';
import type { Carte } from '@/components/Pile';

/** Ta propre fiche, affichée comme la voient les autres membres (lecture seule). */
export function ApercuFiche({ c }: { c: Carte }) {
  const router = useRouter();
  const retour = () => router.push('/moi');
  return (
    <FicheProfil apercu voyeurPremium={Boolean(c.premium)} c={c} occupe={false} onClose={retour} onPass={() => {}} onLike={() => {}} onMessage={() => {}} onSignale={() => {}} />
  );
}
