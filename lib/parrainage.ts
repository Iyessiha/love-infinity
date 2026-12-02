import { createHash } from 'crypto';

/** Code d'invitation personnel stable (8 caractères alphanumériques majuscules) dérivé de l'identifiant membre. */
export function codeParrainDe(userId: string): string {
  return createHash('sha256')
    .update(`love-infinity-cercle:${userId}`)
    .digest('hex')
    .slice(0, 8)
    .toUpperCase();
}
