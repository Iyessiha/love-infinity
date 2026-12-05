'use client';
import { useRouter } from 'next/navigation';
import { FicheProfil } from '@/components/FicheProfil';
import type { Carte } from '@/components/Pile';
import type { MonProfilAffinite } from '@/lib/affinite';

/**
 * Fiche d'un membre ouverte depuis le Fil ou les stories (/profil/<id>) : lecture seule (pas de like/pass/message),
 * signalement possible. « Retour » revient à l'écran d'origine, ou au Fil si la page a été ouverte directement
 * (lien partagé, notification).
 */
export function FicheMembre({ c, premium, commun }: { c: Carte; premium: boolean; commun?: MonProfilAffinite }) {
  const router = useRouter();
  const fermer = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) router.back();
    else router.push('/fil');
  };
  return (
    <main className="mb">
      <FicheProfil sansActions voyeurPremium={premium} c={c} commun={commun} enLigne={Boolean(c.en_ligne)} onClose={fermer} onSignale={fermer} />
    </main>
  );
}
