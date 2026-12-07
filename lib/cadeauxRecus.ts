'use client';

/**
 * Cadeaux reçus en direct, hors du Fil (Découvrir, fiche membre, Messages…).
 *
 * Un seul abonnement Realtime (`components/CadeauxRecusApp.tsx`, monté avec l'app) reçoit les insertions de `cadeaux`
 * dont je suis le destinataire : son de pièce + vibration, puis :
 *  • les abonnés synchrones (le Fil, quand il est à l'écran) sont prévenus d'abord — s'ils affichent le grand effet
 *    (publication à l'écran), ils marquent le cadeau traité et le toast ne s'affiche pas ;
 *  • sinon, toast léger en bas de l'écran (sticker, « Awa t'a envoyé une Rose », gain) qui mène à la source :
 *    le Fil (et y remonte), la conversation, ou Mes likes.
 */

export type CadeauRecu = { id: string; de_id: string; cible_type: string; cible_id: string; prix_xof: number; net_destinataire_xof: number };

const abonnes = new Set<(c: CadeauRecu) => void>();
/** Abonné synchrone (le Fil) : appelé avant la décision du toast ; s'il marque le cadeau traité, pas de toast. */
export function abonnerCadeauxRecus(f: (c: CadeauRecu) => void) {
  abonnes.add(f);
  return () => { abonnes.delete(f); };
}
export function annoncerCadeauRecu(c: CadeauRecu) {
  abonnes.forEach((f) => { try { f(c); } catch { /* un abonné ne doit pas bloquer les autres */ } });
}

const traites = new Set<string>();
/** Affiché en grand ailleurs (Fil) : le toast global passe son tour. Garde les 50 derniers identifiants. */
export function marquerCadeauTraite(id: string) {
  traites.add(id);
  if (traites.size > 50) { const premier = traites.values().next().value; if (premier !== undefined) traites.delete(premier); }
}
export const cadeauTraite = (id: string) => traites.has(id);

/** Le toast a été touché alors que le Fil est déjà à l'écran : le Fil remonte à la publication (`detail` = son id). */
export const EVT_ALLER_PUBLICATION = 'li-aller-publication';
