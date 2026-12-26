export type Campagne = 'reveillon' | 'nouvel_an' | 'dimanche' | 'mois' | 'saint_valentin';

type Voeux = { titre: string; push: string; objet: string; email: string };
/** Vœux du Nouvel An 2027 : texte court pour le téléphone, vrai message pour l'email. Propres à cette année (lib/reactivation vérifie la date). */
export const VOEUX: Record<'reveillon' | 'nouvel_an', { fr: Voeux; en: Voeux }> = {
  reveillon: {
    fr: {
      titre: 'Merci d’être là',
      push: 'Tu fais partie des tout premiers membres de Love Infinity. Passe une belle soirée, auprès de ceux que tu aimes.',
      objet: 'Avant minuit, un mot pour toi',
      email: 'L’année se termine, et tu fais partie des tout premiers membres de Love Infinity. Merci pour ta confiance.\n\nNous avons créé cet endroit pour des rencontres vraies : des profils vérifiés, du respect, et le temps de se connaître.\n\nCe soir, profite de ceux que tu aimes. Nous te souhaitons une belle fin d’année, et on se retrouve en 2027.',
    },
    en: {
      titre: 'Thank you for being here',
      push: 'You are one of the very first members of Love Infinity. Have a lovely evening with the people you love.',
      objet: 'Before midnight, a word for you',
      email: 'The year is ending, and you are one of the very first members of Love Infinity. Thank you for your trust.\n\nWe created this place for genuine connections: verified profiles, respect, and time to get to know each other.\n\nTonight, enjoy the people you love. We wish you a wonderful end of the year, and we will see you in 2027.',
    },
  },
  nouvel_an: {
    fr: {
      titre: 'Bonne année 2027',
      push: 'Que cette année t’apporte la santé, la paix et une belle rencontre. Qui t’attend sur Love Infinity ?',
      objet: 'Bonne année 2027',
      email: 'Toute l’équipe de Love Infinity te souhaite une très belle année : la santé, la paix, et des personnes sincères sur ton chemin.\n\nSi tu cherches quelqu’un, commence simplement : une photo récente, quelques lignes sur toi, et un like à une personne qui te plaît.\n\nUne nouvelle année, une nouvelle chance. Qui t’attend sur Love Infinity ?',
    },
    en: {
      titre: 'Happy New Year 2027',
      push: 'May this year bring you health, peace and a beautiful encounter. Who is waiting for you on Love Infinity?',
      objet: 'Happy New Year 2027',
      email: 'The whole Love Infinity team wishes you a wonderful year: health, peace, and sincere people on your path.\n\nIf you are looking for someone, start simply: a recent photo, a few lines about you, and a like for someone you are drawn to.\n\nA new year, a new chance. Who is waiting for you on Love Infinity?',
    },
  },
};

/** Textes validés par Patron le 26 déc. 2026 : [accroche, suite]. Push = les deux phrases ; email = objet + message. */
export const REACTIVATIONS: Record<Exclude<Campagne, 'reveillon'>, { nom: string; quand: string; url: string; fr: [string, string]; en: [string, string] }> = {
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
