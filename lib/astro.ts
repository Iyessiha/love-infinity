import type { Lang } from '@/lib/i18n';

export type SigneAstro =
  | 'belier'
  | 'taureau'
  | 'gemeaux'
  | 'cancer'
  | 'lion'
  | 'vierge'
  | 'balance'
  | 'scorpion'
  | 'sagittaire'
  | 'capricorne'
  | 'verseau'
  | 'poissons';

type MetaAstro = {
  emoji: string;
  fr: string;
  avecFr: string;
  compFr: string;
  en: string;
  compEn: string;
};

// \uFE0E force le rendu typographique monochrome (évite le carré violet emoji sur Windows/Chrome/Android).
const SIGNES: Record<SigneAstro, MetaAstro> = {
  belier: { emoji: '♈\uFE0E', fr: 'Bélier', avecFr: 'le Bélier', compFr: 'Lion, Sagittaire', en: 'Aries', compEn: 'Leo, Sagittarius' },
  taureau: { emoji: '♉\uFE0E', fr: 'Taureau', avecFr: 'le Taureau', compFr: 'Vierge, Capricorne', en: 'Taurus', compEn: 'Virgo, Capricorn' },
  gemeaux: { emoji: '♊\uFE0E', fr: 'Gémeaux', avecFr: 'les Gémeaux', compFr: 'Balance, Verseau', en: 'Gemini', compEn: 'Libra, Aquarius' },
  cancer: { emoji: '♋\uFE0E', fr: 'Cancer', avecFr: 'le Cancer', compFr: 'Scorpion, Poissons', en: 'Cancer', compEn: 'Scorpio, Pisces' },
  lion: { emoji: '♌\uFE0E', fr: 'Lion', avecFr: 'le Lion', compFr: 'Bélier, Sagittaire', en: 'Leo', compEn: 'Aries, Sagittarius' },
  vierge: { emoji: '♍\uFE0E', fr: 'Vierge', avecFr: 'la Vierge', compFr: 'Taureau, Capricorne', en: 'Virgo', compEn: 'Taurus, Capricorn' },
  balance: { emoji: '♎\uFE0E', fr: 'Balance', avecFr: 'la Balance', compFr: 'Gémeaux, Verseau', en: 'Libra', compEn: 'Gemini, Aquarius' },
  scorpion: { emoji: '♏\uFE0E', fr: 'Scorpion', avecFr: 'le Scorpion', compFr: 'Cancer, Poissons', en: 'Scorpio', compEn: 'Cancer, Pisces' },
  sagittaire: { emoji: '♐\uFE0E', fr: 'Sagittaire', avecFr: 'le Sagittaire', compFr: 'Bélier, Lion', en: 'Sagittarius', compEn: 'Aries, Leo' },
  capricorne: { emoji: '♑\uFE0E', fr: 'Capricorne', avecFr: 'le Capricorne', compFr: 'Taureau, Vierge', en: 'Capricorn', compEn: 'Taurus, Virgo' },
  verseau: { emoji: '♒\uFE0E', fr: 'Verseau', avecFr: 'le Verseau', compFr: 'Gémeaux, Balance', en: 'Aquarius', compEn: 'Gemini, Libra' },
  poissons: { emoji: '♓\uFE0E', fr: 'Poissons', avecFr: 'les Poissons', compFr: 'Cancer, Scorpion', en: 'Pisces', compEn: 'Cancer, Scorpio' },
};

/** Calcule le signe astrologique à partir d'une date AAAA-MM-JJ sans exposer la date de naissance. */
export function signeAstro(birthDate: string | null | undefined): SigneAstro | undefined {
  if (!birthDate) return undefined;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(birthDate.trim());
  let mois: number;
  let jour: number;
  if (m) {
    mois = Number(m[2]);
    jour = Number(m[3]);
  } else {
    const d = new Date(birthDate);
    if (Number.isNaN(d.getTime())) return undefined;
    mois = d.getUTCMonth() + 1;
    jour = d.getUTCDate();
  }
  const md = mois * 100 + jour;
  if (md >= 120 && md <= 218) return 'verseau';
  if (md >= 219 && md <= 320) return 'poissons';
  if (md >= 321 && md <= 419) return 'belier';
  if (md >= 420 && md <= 520) return 'taureau';
  if (md >= 521 && md <= 620) return 'gemeaux';
  if (md >= 621 && md <= 722) return 'cancer';
  if (md >= 723 && md <= 822) return 'lion';
  if (md >= 823 && md <= 922) return 'vierge';
  if (md >= 923 && md <= 1022) return 'balance';
  if (md >= 1023 && md <= 1121) return 'scorpion';
  if (md >= 1122 && md <= 1221) return 'sagittaire';
  return 'capricorne';
}

export function infoAstro(signe: SigneAstro, lang: Lang = 'fr') {
  const s = SIGNES[signe];
  if (lang === 'en') {
    return {
      emoji: s.emoji,
      nom: s.en,
      titre: `Sign: ${s.en}`,
      texte: `Signs that often click well with ${s.en}: ${s.compEn}. Just for fun, not to decide.`,
    };
  }
  return {
    emoji: s.emoji,
    nom: s.fr,
    titre: `Signe : ${s.fr}`,
    texte: `Signes qui s’entendent souvent bien avec ${s.avecFr} : ${s.compFr}. Pour rire, pas pour décider.`,
  };
}
