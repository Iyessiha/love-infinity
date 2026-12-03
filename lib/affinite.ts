import type { SigneAstro } from '@/lib/astro';

export type MonProfilAffinite = {
  ville?: string | null;
  pays?: string | null;
  origine_pays?: string | null;
  intention?: string | null;
  enfants?: string | null;
  style_vie?: string | null;
  interets?: string[];
  langues?: string[];
  astro?: SigneAstro;
};

export type CibleAffinite = {
  id: string;
  ville?: string | null;
  pays?: string | null;
  origine_pays?: string | null;
  sejour_pays?: string | null;
  sejour_ville?: string | null;
  sejour_fin?: string | null;
  intention?: string | null;
  enfants?: string | null;
  style_vie?: string | null;
  interets?: string[];
  langues?: string[];
  verification_level?: number;
  booste?: boolean;
  astro?: SigneAstro;
};

export type RaisonAffinite =
  | { cle: 'intention' }
  | { cle: 'memeVille' }
  | { cle: 'sejourProche' }
  | { cle: 'racinesCommunes' }
  | { cle: 'visionFamille' }
  | { cle: 'interets'; n: number }
  | { cle: 'langues'; n: number }
  | { cle: 'styleVie' }
  | { cle: 'verifie' };

const norm = (s?: string | null) => (s ?? '').trim().toLowerCase();
const normInt = (s: string) => (norm(s) === 'voyages' ? 'voyage' : norm(s));

const ELEMENTS_ASTRO: Record<string, 'feu' | 'terre' | 'air' | 'eau'> = {
  belier: 'feu', lion: 'feu', sagittaire: 'feu',
  taureau: 'terre', vierge: 'terre', capricorne: 'terre',
  gemeaux: 'air', balance: 'air', verseau: 'air',
  cancer: 'eau', scorpion: 'eau', poissons: 'eau',
};

function harmonieAstro(a?: SigneAstro, b?: SigneAstro): number {
  if (!a || !b) return 0;
  const ea = ELEMENTS_ASTRO[a];
  const eb = ELEMENTS_ASTRO[b];
  if (!ea || !eb) return 0;
  if (ea === eb) return 5;
  if ((ea === 'feu' && eb === 'air') || (ea === 'air' && eb === 'feu')) return 5;
  if ((ea === 'terre' && eb === 'eau') || (ea === 'eau' && eb === 'terre')) return 5;
  return 2;
}

export function sejourEstActif(fin?: string | null): boolean {
  if (!fin) return false;
  const d = new Date(`${fin.slice(0, 10)}T23:59:59Z`);
  return !Number.isNaN(d.getTime()) && d.getTime() >= Date.now();
}

export function calculerAffinite(moi: MonProfilAffinite | undefined, c: CibleAffinite): { score: number; raisons: RaisonAffinite[] } {
  const raisons: RaisonAffinite[] = [];
  if (!moi) return { score: 75, raisons };

  let pts = 56;

  // 1. Alignement de l'intention amoureuse
  if (moi.intention && c.intention) {
    if (moi.intention === c.intention) {
      pts += 16;
      raisons.push({ cle: 'intention' });
    } else if (
      (moi.intention === 'mariage' && c.intention === 'relation_serieuse') ||
      (moi.intention === 'relation_serieuse' && c.intention === 'mariage')
    ) {
      pts += 11;
      raisons.push({ cle: 'intention' });
    }
  }

  // 2. Proximité géographique ou séjour prévu (le séjour n'est affiché que par un profil certifié, niveau 3)
  const memePays = Boolean(moi.pays && c.pays && moi.pays.toUpperCase() === c.pays.toUpperCase());
  const memeVille = Boolean(memePays && norm(moi.ville) && norm(moi.ville) === norm(c.ville));
  const certifie = (c.verification_level ?? 0) >= 3;
  const enSejourChezMoi = Boolean(
    certifie && moi.pays && c.sejour_pays && sejourEstActif(c.sejour_fin) && moi.pays.toUpperCase() === c.sejour_pays.toUpperCase(),
  );

  if (memeVille) {
    pts += 10;
    raisons.push({ cle: 'memeVille' });
  } else if (enSejourChezMoi) {
    pts += 9;
    raisons.push({ cle: 'sejourProche' });
  } else if (memePays) {
    pts += 5;
  }

  // 3. Racines / Diaspora en commun (profil certifié uniquement)
  const mesPays = new Set([moi.pays, moi.origine_pays].filter(Boolean).map((x) => x!.toUpperCase()));
  if (certifie && c.origine_pays && mesPays.has(c.origine_pays.toUpperCase()) && !memePays) {
    pts += 6;
    raisons.push({ cle: 'racinesCommunes' });
  }

  // 4. Vision famille / enfants
  if (moi.enfants && c.enfants) {
    if (moi.enfants === c.enfants) {
      pts += 7;
      raisons.push({ cle: 'visionFamille' });
    } else if (
      (moi.enfants === 'aucun' && c.enfants === 'jen_veux') ||
      (moi.enfants === 'jen_veux' && c.enfants === 'aucun') ||
      (moi.enfants === 'jai' && c.enfants === 'jen_veux') ||
      (moi.enfants === 'jen_veux' && c.enfants === 'jai')
    ) {
      pts += 4;
    }
  }

  // 5. Centres d'intérêt partagés
  const setInt = new Set((moi.interets ?? []).map(normInt).filter(Boolean));
  const nbInt = (c.interets ?? []).filter((x) => setInt.has(normInt(x))).length;
  if (nbInt > 0) {
    pts += Math.min(12, nbInt * 4);
    raisons.push({ cle: 'interets', n: nbInt });
  }

  // 6. Langues partagées
  const setLang = new Set((moi.langues ?? []).map(norm).filter(Boolean));
  const nbLang = (c.langues ?? []).filter((x) => setLang.has(norm(x))).length;
  if (nbLang > 0) {
    pts += Math.min(6, nbLang * 3);
    raisons.push({ cle: 'langues', n: nbLang });
  }

  // 7. Style de vie & harmonie astro & niveau de vérification (les profils certifiés niveau 3 pèsent davantage)
  if (moi.style_vie && c.style_vie && moi.style_vie === c.style_vie) {
    pts += 4;
    raisons.push({ cle: 'styleVie' });
  }
  pts += harmonieAstro(moi.astro, c.astro);
  if ((c.verification_level ?? 0) >= 2) {
    pts += (c.verification_level ?? 0) >= 3 ? 7 : 3;
    if (raisons.length < 3) raisons.push({ cle: 'verifie' });
  }

  const score = Math.max(60, Math.min(99, Math.round(pts)));
  return { score, raisons: raisons.slice(0, 4) };
}

/** Trie les cartes en gardant les profils boostés en tête, puis les profils certifiés (niveau 3) avant les autres à affinité proche, enfin par affinité décroissante. */
export function trierParAffinite<T extends CibleAffinite>(moi: MonProfilAffinite | undefined, cartes: T[]): T[] {
  if (!moi || cartes.length <= 1) return cartes;
  const scores = new Map<string, number>();
  for (const c of cartes) {
    const certifie = (c.verification_level ?? 0) >= 3 ? 6 : 0;
    scores.set(c.id, calculerAffinite(moi, c).score + certifie);
  }
  return [...cartes].sort((a, b) => {
    const ba = a.booste ? 1 : 0;
    const bb = b.booste ? 1 : 0;
    if (bb !== ba) return bb - ba;
    return (scores.get(b.id) ?? 0) - (scores.get(a.id) ?? 0);
  });
}

function hashChaine(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Sélectionne de façon stable pour la journée le « Coup de cœur du jour » parmi les profils les plus compatibles. */
export function choisirCoupDeCoeurId<T extends CibleAffinite>(
  userId: string,
  moi: MonProfilAffinite | undefined,
  cartes: T[],
): string | null {
  if (!cartes.length) return null;
  const verifies = cartes.filter((c) => (c.verification_level ?? 0) >= 2);
  const poolBase = verifies.length > 0 ? verifies : cartes;
  const tries = trierParAffinite(moi, poolBase).slice(0, Math.min(3, poolBase.length));
  const jour = new Date().toISOString().slice(0, 10);
  const idx = hashChaine(`${jour}:${userId}`) % tries.length;
  return tries[idx]?.id ?? null;
}
