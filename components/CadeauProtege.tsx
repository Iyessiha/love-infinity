'use client';
import { iconeCadeau, imageCadeau, type TailleImage } from '@/lib/cadeaux';

/**
 * Vignette d'un cadeau, protégée de la copie : ni clic droit (« Enregistrer l'image »), ni glisser-déposer,
 * ni bulle d'appui long sur iPhone. L'image elle-même ne reçoit aucun événement de pointeur (pointer-events :
 * none) : c'est la vignette qui les reçoit, et elle les refuse. Un membre déterminé passera par l'onglet
 * réseau — l'objectif est de décourager la copie des visuels, pas de la rendre impossible.
 */
export function VignetteCadeau({
  code, taille = 192, px = 56, className = '',
}: { code: string | null | undefined; taille?: TailleImage; px?: number; className?: string }) {
  const src = imageCadeau(code, taille);
  return (
    <span
      className={`pw-cadeau-visuel${className ? ` ${className}` : ''}`}
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      aria-hidden="true"
    >
      {src
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={src} alt="" width={px} height={px} draggable={false} loading="lazy" decoding="async" />
        : <i>{iconeCadeau(code)}</i>}
    </span>
  );
}

/** À poser sur un conteneur de vignettes : bloque le clic droit sur toute la rangée d'un coup. */
export const bloquerClicDroit = (e: React.MouseEvent) => e.preventDefault();
