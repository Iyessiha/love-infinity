import { z } from 'zod';
import { estPays } from '@/lib/pays';

const ageMin = (d: string) => {
  const n = new Date(d);
  const limite = new Date();
  limite.setFullYear(limite.getFullYear() - 18);
  return !Number.isNaN(n.getTime()) && n <= limite && n.getFullYear() > 1930;
};

export const INTENTIONS = [
  ['relation_serieuse', 'Relation sérieuse'],
  ['mariage', 'Mariage'],
  ['amitie', 'Amitié'],
  ['decouverte', 'Découverte'],
] as const;
const CLE_INTENTIONS = INTENTIONS.map((i) => i[0]) as [string, ...string[]];

export const Etape1 = z.object({
  prenom: z.string().trim().min(2).max(40),
  nom: z.string().trim().min(2).max(60),
  birth_date: z.string().refine(ageMin, '18 ans minimum'),
  ville: z.string().trim().min(2).max(60),
  pays: z.string().toUpperCase().refine((c) => estPays(c), 'Pays invalide'),
  genre: z.enum(['homme', 'femme']),
  recherche: z.enum(['homme', 'femme']),
  // Parcours raccourci : « ce que je cherche » est demandé dès l'étape identité (facultatif côté schéma, requis dans le formulaire).
  intention: z.enum(CLE_INTENTIONS).optional(),
});

export const LANGUES = ['Français', 'Anglais', 'Dioula', 'Baoulé', 'Bété', 'Mooré', 'Autre'] as const;
export const ETUDES = ['Bac', 'Licence', 'Master', 'Doctorat', 'Autre'] as const;
/** Situation professionnelle actuelle (distincte du métier) : salarié, indépendant, étudiant… */
export const SITUATIONS_PRO = [
  'Salarié(e)', 'Fonctionnaire', 'Indépendant(e) / Freelance', 'Entrepreneur(e)',
  'Étudiant(e)', 'Sans emploi', 'Retraité(e)', 'Je préfère ne pas dire',
] as const;
export const PROFESSIONS = [
  'Étudiant(e)', 'Sans emploi', 'Entrepreneur(e)', 'Commerçant(e)', 'Fonctionnaire',
  'Enseignant(e)', 'Ingénieur(e)', 'Médecin', 'Infirmier(e)', 'Pharmacien(ne)', 'Avocat(e)',
  'Comptable', 'Informaticien(ne)', 'Commercial(e) / Marketing', 'Communication / Événementiel',
  'Créateur(rice) de contenu / Influenceur(e)', 'Banque / Finance', 'Ressources humaines / Administration',
  'Agent immobilier(ère)', 'Artiste', 'Mannequin', 'Photographe / Vidéaste', 'Graphiste / Designer',
  'Journaliste', 'Maquilleur(e)', 'Coiffeur(e)', 'Esthéticien(ne)',
  'Chauffeur(e)', 'Agriculteur(rice)', 'Artisan(e)', 'Militaire / Police',
  'Ouvrier(ère)', 'Hôtellerie / Restauration', 'Transport / Logistique', 'Retraité(e)', 'Autre',
] as const;

export const Etape2 = z.object({
  bio: z.string().trim().max(300).optional().default(''),
  profession: z.string().trim().max(80).optional().default(''),
  taille_cm: z.number().int().min(120).max(230).optional(),
  // null = le membre retire la valeur ; absent (undefined) = on ne touche pas à la colonne.
  etudes: z.enum(ETUDES).nullable().optional(),
  situation_pro: z.enum(SITUATIONS_PRO).nullable().optional(),
  langues: z.array(z.enum(LANGUES)).max(7),
});

export const ENFANTS = [
  ['aucun', 'Aucun'],
  ['jai', 'J’en ai'],
  ['jen_veux', 'J’en veux'],
  ['jen_veux_pas', 'Je n’en veux pas'],
] as const;
/** Combien d'enfants (demandé seulement quand « J'en ai ») : 1 à 3, puis « 4 et plus » (valeur 4). */
export const ENFANTS_NB = [
  ['1', '1'],
  ['2', '2'],
  ['3', '3'],
  ['4', '4+'],
] as const;
export const INTERETS = ['Cuisine', 'Voyages', 'Musique', 'Sport', 'Cinéma', 'Lecture', 'Foi', 'Mode', 'Entrepreneuriat'] as const;
export const RELIGIONS = ['Chrétienne', 'Musulmane', 'Autre', 'Je préfère ne pas dire'] as const;
export const FREQ = ['Non', 'Parfois', 'Souvent'] as const;

export const Etape3 = z.object({
  intention: z.enum(CLE_INTENTIONS),
  enfants: z.enum(ENFANTS.map((i) => i[0]) as [string, ...string[]]),
  enfants_nb: z.number().int().min(1).max(4).nullable().optional(),
  tabac: z.enum(FREQ),
  alcool: z.enum(FREQ),
  religion: z.enum(RELIGIONS).optional(),
  interets: z.array(z.enum(INTERETS)).max(5),
});

export const STYLES_VIE = ['Sortir souvent', 'Équilibré', 'Casanier(ère)', 'Sport & plein air', 'Créatif & culturel'] as const;
export const PREMIERS_RDV = ['Restaurant', 'Café', 'Verre en terrasse', 'Balade', 'Activité originale'] as const;
export const TYPES_LIEU = ['Café', 'Restaurant', 'Plage', 'Rooftop', 'Parc', 'Culture', 'Quartier', 'Autre'] as const;
export const QUESTIONS_VOCALES = ['sourire', 'dimanche', 'recherche', 'voix'] as const;
export type QuestionVocale = (typeof QUESTIONS_VOCALES)[number];

export type LieuFavori = { nom: string; type: string };

const sansContact = (s: string) =>
  !/(https?:\/\/|www\.|@|\.(com|net|org|co|ci)\b)/i.test(s) && !/(\d[\s.\-]*){7,}/.test(s);

const codePaysOpt = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v.toUpperCase() : null))
  .refine((v) => !v || estPays(v), 'Pays invalide');

const dateIsoOpt = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null));

export const Etape4 = z.object({
  style_vie: z.string().trim().max(60).optional().transform((v) => v || null),
  premier_rdv: z.string().trim().max(60).optional().transform((v) => v || null),
  musique: z.string().trim().max(80).refine(sansContact, 'Contact externe interdit').optional().transform((v) => v || null),
  lieux_favoris: z.array(
    z.object({
      nom: z.string().trim().min(2).max(50).refine(sansContact, 'Contact externe interdit'),
      type: z.string().trim().min(2).max(30).refine(sansContact, 'Contact externe interdit'),
    }),
  ).max(4).optional().default([]),
  origine_pays: codePaysOpt,
  sejour_pays: codePaysOpt,
  sejour_ville: z.string().trim().max(60).refine(sansContact, 'Contact externe interdit').optional().transform((v) => v || null),
  sejour_fin: dateIsoOpt,
});

export const SCHEMAS = { 1: Etape1, 2: Etape2, 3: Etape3, 4: Etape4 } as const;
