/**
 * Anniversaires (heure d'Abidjan = UTC). Même logique que public.est_jour_anniversaire (migration 0054).
 * Aucune date de naissance n'est exposée au navigateur : on n'en dérive que des booléens.
 */

/** « AAAA-MM-JJ » du jour (Abidjan). */
export const aujourdHui = (d = new Date()) => d.toISOString().slice(0, 10);

/** Vrai si `naissance` (« AAAA-MM-JJ ») tombe aujourd'hui, ou dans les `margeJours` jours précédents (29 fév. → 28 fév. hors bissextile). */
export function estAnniversaire(naissance: string | null | undefined, margeJours = 0): boolean {
  if (!naissance) return false;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(naissance);
  if (!m) return false;
  const mois = Number(m[2]);
  const jour = Number(m[3]);
  const now = new Date();
  for (let k = 0; k <= Math.max(margeJours, 0); k++) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - k));
    const annee = d.getUTCFullYear();
    const bissextile = (annee % 4 === 0 && annee % 100 !== 0) || annee % 400 === 0;
    const j = jour === 29 && mois === 2 && !bissextile ? 28 : jour;
    if (d.getUTCMonth() + 1 === mois && d.getUTCDate() === j) return true;
  }
  return false;
}

/** Âge atteint aujourd'hui (pour l'admin) ; null si la date est absente. */
export function ageCeJour(naissance: string | null | undefined): number | null {
  if (!naissance) return null;
  const d = new Date(naissance);
  if (Number.isNaN(d.getTime())) return null;
  const now = new Date();
  let age = now.getUTCFullYear() - d.getUTCFullYear();
  if (now.getUTCMonth() < d.getUTCMonth() || (now.getUTCMonth() === d.getUTCMonth() && now.getUTCDate() < d.getUTCDate())) age -= 1;
  return age;
}
