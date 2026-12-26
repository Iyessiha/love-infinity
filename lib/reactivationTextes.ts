export type Campagne = 'nouvel_an' | 'dimanche' | 'mois' | 'saint_valentin';

/** Textes validés par Patron le 26 déc. 2026 : [accroche, suite]. Push = les deux phrases ; email = objet + message. */
export const REACTIVATIONS: Record<Campagne, { nom: string; quand: string; url: string; fr: [string, string]; en: [string, string] }> = {
  nouvel_an: {
    nom: 'Nouvel An', quand: '1er janvier, 12 h', url: '/decouvrir',
    fr: ['Une nouvelle année, une nouvelle chance.', 'Qui t’attend sur Love Infinity ?'],
    en: ['A new year, a new chance.', 'Who is waiting for you on Love Infinity?'],
  },
  dimanche: {
    nom: 'Dimanche', quand: 'chaque dimanche, 17 h', url: '/decouvrir',
    fr: ['Ton profil te remercie d’être passé.', 'Découvre les nouvelles personnes près de toi.'],
    en: ['Your profile thanks you for stopping by.', 'Discover the new people near you.'],
  },
  mois: {
    nom: 'Un mois sans connexion', quand: 'après 30 jours d’absence, 17 h', url: '/decouvrir',
    fr: ['Tu nous manques.', 'Trois profils correspondent à ce que tu cherches.'],
    en: ['We miss you.', 'Three profiles match what you are looking for.'],
  },
  saint_valentin: {
    nom: 'Saint-Valentin', quand: '7 février, 12 h', url: '/decouvrir',
    fr: ['Le 14 février approche.', 'Et si cette année était la bonne ?'],
    en: ['February 14 is coming.', 'What if this year was the one?'],
  },
};
export const LIKE_RECU = { fr: 'Quelqu’un a aimé ton profil. Viens voir qui c’est.', en: 'Someone liked your profile. Come and see who.' };
