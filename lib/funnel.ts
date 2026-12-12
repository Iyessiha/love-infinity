/**
 * Parcours d'inscription (une question à la fois) : brouillon conservé dans le navigateur, mesure étape par étape.
 * Rien n'est envoyé au serveur avant la dernière étape ; le compte est créé par `/api/signup`, inchangé.
 */

export const CLE_BROUILLON = 'li_inscription_v1';
export const NB_ETAPES = 9;
export const AGE_MIN = 18;
export const AGE_MAX = 80;
/** Ce que quelqu'un recherche chez l'autre (colonne `qualites`, 3 maximum). Distinct des centres d'intérêt. */
export const QUALITES = ['serieux', 'humour', 'famille', 'foi', 'voyages', 'ambition', 'douceur', 'independance'] as const;
export type Qualite = (typeof QUALITES)[number];

export type Brouillon = {
  v: 1;
  /** Identifiant aléatoire d'un parcours : sert uniquement à mesurer l'entonnoir (aucune donnée personnelle). */
  session: string;
  /** Dernière étape atteinte (1–9). */
  etape: number;
  /** Le compte a été créé (étape 9 validée) : il reste à reporter les réponses dans le profil après confirmation. */
  compte: boolean;
  intention?: string;
  qualites?: Qualite[];
  pays?: string;
  ville?: string;
  age?: number;
  genre?: 'homme' | 'femme';
  recherche?: 'homme' | 'femme';
  ageMin?: number;
  rire?: string;
  prenom?: string;
  email?: string;
  maj: number;
};

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function nouvelId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  } catch { /* contexte non sécurisé */ }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export function brouillonVide(): Brouillon {
  return { v: 1, session: nouvelId(), etape: 1, compte: false, maj: Date.now() };
}

const borne = (n: unknown, min: number, max: number, defaut: number) =>
  typeof n === 'number' && Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : defaut;

/** Relit le brouillon (ou repart de zéro). Les valeurs suspectes sont ignorées : jamais confiance dans le stockage local. */
export function chargeBrouillon(): Brouillon {
  const vide = brouillonVide();
  try {
    const brut = localStorage.getItem(CLE_BROUILLON);
    if (!brut) return vide;
    const j = JSON.parse(brut) as Partial<Brouillon> | null;
    if (!j || j.v !== 1 || typeof j.session !== 'string' || !UUID_V4.test(j.session)) return vide;
    const texte = (v: unknown, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined);
    return {
      v: 1,
      session: j.session,
      etape: borne(j.etape, 1, NB_ETAPES, 1),
      compte: j.compte === true,
      intention: texte(j.intention, 30),
      qualites: Array.isArray(j.qualites) ? j.qualites.filter((q): q is Qualite => (QUALITES as readonly string[]).includes(q)).slice(0, 3) : undefined,
      pays: typeof j.pays === 'string' && /^[A-Za-z]{2}$/.test(j.pays) ? j.pays.toUpperCase() : undefined,
      ville: texte(j.ville, 60),
      age: typeof j.age === 'number' ? borne(j.age, AGE_MIN, AGE_MAX, 30) : undefined,
      genre: j.genre === 'homme' || j.genre === 'femme' ? j.genre : undefined,
      recherche: j.recherche === 'homme' || j.recherche === 'femme' ? j.recherche : undefined,
      ageMin: typeof j.ageMin === 'number' ? borne(j.ageMin, AGE_MIN, AGE_MAX, AGE_MIN) : undefined,
      rire: texte(j.rire, 160),
      prenom: texte(j.prenom, 40),
      email: texte(j.email, 254),
      maj: typeof j.maj === 'number' ? j.maj : 0,
    };
  } catch {
    return vide;
  }
}

export function sauveBrouillon(b: Brouillon): void {
  try {
    localStorage.setItem(CLE_BROUILLON, JSON.stringify({ ...b, maj: Date.now() }));
  } catch { /* stockage indisponible (navigation privée) : le parcours fonctionne quand même */ }
}

export function effaceBrouillon(): void {
  try {
    localStorage.removeItem(CLE_BROUILLON);
  } catch { /* idem */ }
}

/**
 * Date de naissance correspondant à un âge choisi : aujourd'hui moins l'âge en années, moins un jour pour que
 * le calcul serveur (qui peut être en retard d'un fuseau) trouve toujours au moins 18 ans. Seul l'âge est affiché.
 */
export function datePourAge(age: number): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  d.setFullYear(d.getFullYear() - age);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const j = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${j}`;
}

/** Pays déduit de la langue du navigateur (« fr-CI » → « CI »), sinon aucun. */
export function paysDuNavigateur(): string {
  try {
    const region = new Intl.Locale(navigator.language).region ?? new Intl.Locale(navigator.language).maximize().region;
    return region && /^[A-Za-z]{2}$/.test(region) ? region.toUpperCase() : '';
  } catch {
    return '';
  }
}

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    ttq?: { track: (event: string, params?: Record<string, unknown>) => void };
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

/** Événement de parcours vers les pixels configurés dans l'admin (Meta, TikTok, GA4). Jamais bloquant. */
export function track(evenement: string, params: Record<string, string | number> = {}): void {
  try {
    if (typeof window === 'undefined') return;
    window.fbq?.('trackCustom', evenement, params);
    window.ttq?.track(evenement, params);
    if (typeof window.gtag === 'function') window.gtag('event', evenement, params);
    else if (Array.isArray(window.dataLayer)) window.dataLayer.push({ event: evenement, ...params });
  } catch { /* pixels absents : on continue */ }
}

/** Mesure interne, étape par étape : une ligne par étape atteinte, rattachée au parcours par un identifiant aléatoire. */
export function noteEtape(session: string, etape: number, pays?: string): void {
  try {
    if (typeof navigator === 'undefined') return;
    const corps = JSON.stringify({ session, etape, pays: pays ?? null });
    if (typeof navigator.sendBeacon === 'function') {
      navigator.sendBeacon('/api/signup/etape', new Blob([corps], { type: 'application/json' }));
      return;
    }
    void fetch('/api/signup/etape', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: corps, keepalive: true });
  } catch { /* mesure facultative */ }
}
