// Cadeaux virtuels : petits helpers partagés (Fil, portefeuille, admin).
// Les montants sont toujours des entiers FCFA, calculés côté serveur (RPC) — jamais ici.

/** Emoji de repli pour chaque code d'icône du catalogue (`cadeaux_catalogue.icone`). */
export const ICONE_CADEAU: Record<string, string> = {
  etoile: '⭐', cerises: '🍒', ourson: '🧸',
  rose: '🌹', coeur: '❤️', papillon: '🦋', bouquet: '💐', renard: '🦊', parfum: '🌸',
  couronne: '👑', baleine: '🐳', dragon: '🐉', phenix: '🔥', licorne: '🦄',
  diamant: '💎', elephant: '🐘', bague: '💍', voiture: '🚗', jet: '✈️', chateau: '🏰',
};

export const iconeCadeau = (code: string | null | undefined) => (code && ICONE_CADEAU[code]) || '🎁';

/**
 * Cadeaux disposant d'une illustration sticker 3D (WebP dans public/cadeaux/, produite par scripts/cadeaux-images.mjs).
 * Un cadeau ajouté par l'admin sans illustration retombe sur l'emoji.
 */
export const CODES_ILLUSTRES = new Set(['etoile', 'cerises', 'ourson', 'rose', 'coeur', 'papillon', 'bouquet', 'renard', 'parfum', 'couronne', 'baleine', 'dragon', 'phenix', 'licorne',
  'diamant', 'elephant', 'bague', 'voiture', 'jet', 'chateau']);
export type TailleImage = 192 | 640;

/** Chemin de l'illustration d'un cadeau, ou `undefined` si le code n'a pas de visuel. */
export const imageCadeau = (code: string | null | undefined, taille: TailleImage = 192): string | undefined =>
  code && CODES_ILLUSTRES.has(code) ? `/cadeaux/${code}-${taille}.webp` : undefined;

/**
 * Palier d'un cadeau selon son prix : pilote le classement du sélecteur, l'animation des tuiles et l'ampleur de l'effet d'envoi.
 * « prestige » (≥ 75 000 FCFA) est réservé aux profils certifiés : la base le vérifie (`envoyer_cadeau` → `certification_requise`),
 * `PRESTIGE_MIN` ne sert qu'à verrouiller la tuile en amont (miroir du paramètre `cadeau_prestige_min_xof`).
 */
export type Palier = 'petit' | 'moyen' | 'grand' | 'xl' | 'prestige';
export const PALIERS: readonly Palier[] = ['petit', 'moyen', 'grand', 'xl', 'prestige'];
export const PRESTIGE_MIN = 75000;
export const palierCadeau = (prix: number): Palier =>
  prix >= PRESTIGE_MIN ? 'prestige' : prix >= 20000 ? 'xl' : prix >= 5000 ? 'grand' : prix >= 1000 ? 'moyen' : 'petit';
/** Durée (ms) de l'effet d'envoi par palier. */
export const DUREE_EFFET: Record<Palier, number> = { petit: 1200, moyen: 1600, grand: 2200, xl: 2900, prestige: 3600 };
/** Les tuiles de ces paliers sont animées dans le sélecteur (flottement + halo doré). */
export const PALIERS_ANIMES: readonly Palier[] = ['grand', 'xl', 'prestige'];

/** Ligne du catalogue telle que lue par les clients (Fil, Découvrir) : `select('id,code,nom,icone,prix_xof')`. */
export type CadeauCatalogue = { id: string; code: string; nom: string; icone: string; prix_xof: number };

/**
 * Durée (ms) pendant laquelle un cadeau d'attention reste mis en avant (anneau doré) dans la file du destinataire :
 * petit 24 h, moyen 72 h, grand et exceptionnel 7 jours, prestige 14 jours. Au-delà, le like reste en tête mais sans mise en avant.
 */
export const DUREE_MISE_EN_AVANT: Record<Palier, number> = { petit: 24 * 3600e3, moyen: 72 * 3600e3, grand: 7 * 24 * 3600e3, xl: 7 * 24 * 3600e3, prestige: 14 * 24 * 3600e3 };
export const estMisEnAvant = (prix: number, creeLe: string | null | undefined, maintenant = Date.now()): boolean =>
  Boolean(creeLe) && maintenant - new Date(creeLe as string).getTime() < DUREE_MISE_EN_AVANT[palierCadeau(prix)];

/** Méthodes de retrait proposées selon la zone (CEDEAO → Mobile Money, sinon USDT). */
export const PAYS_CEDEAO = new Set(['CI', 'SN', 'ML', 'BF', 'BJ', 'TG', 'NE', 'GN', 'GW', 'CV', 'GM', 'GH', 'LR', 'NG', 'SL']);

export const METHODES_CEDEAO = ['wave', 'orange_money', 'momo', 'moov'] as const;
export const METHODES_AUTRE = ['usdt_trc20', 'usdt_bep20'] as const;
export type MethodeRetrait = (typeof METHODES_CEDEAO)[number] | (typeof METHODES_AUTRE)[number];
export const TOUTES_METHODES: readonly MethodeRetrait[] = [...METHODES_CEDEAO, ...METHODES_AUTRE];

export const methodesPour = (pays: string | null | undefined): MethodeRetrait[] =>
  pays && PAYS_CEDEAO.has(pays.toUpperCase()) ? [...METHODES_CEDEAO] : [...METHODES_AUTRE];

/** Libellé affiché d'une méthode (FR), utilisé par le membre et l'admin. */
export const NOM_METHODE: Record<string, string> = {
  wave: 'Wave', orange_money: 'Orange Money', momo: 'MTN MoMo', moov: 'Moov Money',
  usdt_trc20: 'USDT (TRC20)', usdt_bep20: 'USDT (BEP20)', usdt: 'USDT',
};
export const nomMethode = (m: string) => NOM_METHODE[m] ?? m;

/** Indice placé devant le numéro/adresse selon la méthode (aide la saisie). */
export const AIDE_METHODE: Record<string, string> = {
  wave: '+225 07 00 00 00 00', orange_money: '+225 07 00 00 00 00', momo: '+225 05 00 00 00 00', moov: '+225 01 00 00 00 00',
  usdt_trc20: 'T… (adresse TRON, 34 caractères)', usdt_bep20: '0x… (adresse BSC, 42 caractères)',
};

/**
 * Plafond GeniusPay par transaction (FCFA), vérifié auprès du prestataire le 7 décembre 2026. Tout montant de recharge
 * ajouté à `MONTANTS_RECHARGE` doit rester strictement inférieur (marge pour d'éventuels frais) ; le plus gros cadeau
 * du catalogue (500 000) et le plafond journalier de cadeaux (1 000 000) tiennent donc en une ou deux recharges.
 */
export const PLAFOND_TRANSACTION_XOF = 1000000;

/** Montants de recharge acceptés (FCFA entiers, tous ≤ PLAFOND_TRANSACTION_XOF). Référence unique, partagée avec /api/paiement/creer qui les impose. */
export const MONTANTS_RECHARGE = [1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000, 500000] as const;

/** 12000 → « 12 000 » (espace fine insécable), pour les montants FCFA. */
export const formatXof = (n: number) => n.toLocaleString('fr-FR').replace(/\u202f|\u00a0/g, '\u2009');
