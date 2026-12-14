import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { nomPays } from '@/lib/pays';

/** Réservé aux administrateurs : toute autre personne voit une page introuvable. */
export async function requireAdmin() {
  const { supabase, user } = await requireUser();
  const { data: admin } = await supabase.rpc('is_admin');
  if (!admin) notFound();
  return { supabase, user };
}

export const nombre = (n: number | string | null | undefined) => new Intl.NumberFormat('fr-FR').format(Number(n ?? 0));
export const fcfa = (n: number | string | null | undefined) => `${nombre(n)} FCFA`;

// Frais réels d'une transaction GeniusPay (source : tarifs GeniusPay, vérifiés sur une recharge Wave de 1 000 FCFA = 125 FCFA).
// Total = frais opérateur (Wave 1,5 %) + GeniusPay (1 % + 100 FCFA par transaction). Le marchand (Love Infinity) les supporte.
// Les taux opérateur varient : Wave 1,5 % ; mobile money via PAL/PawaPay ≈ 3,5 % ; CinetPay / PaiementPro ≈ 5 %.
export const TAUX_OPERATEUR = 0.015;
export const TAUX_GENIUSPAY = 0.01;
export const FRAIS_GENIUSPAY_FIXES = 100;
export const TAUX_COMMISSION = TAUX_OPERATEUR + TAUX_GENIUSPAY;
/** Frais estimés : taux (opérateur + 1 %) appliqué au montant, plus 100 FCFA par transaction. Opérateur Wave par défaut. */
export const commissionEstimee = (brut: number | null | undefined, nombre_transactions = 1) => {
  const m = Number(brut) || 0;
  return m > 0 ? Math.round(m * TAUX_COMMISSION + FRAIS_GENIUSPAY_FIXES * Math.max(1, nombre_transactions)) : 0;
};
export const netEstime = (brut: number | null | undefined, nombre_transactions = 1) =>
  (Number(brut) || 0) - commissionEstimee(brut, nombre_transactions);
export const pays = (code: string | null | undefined) => (code ? nomPays(code, 'fr') || code : '—');
export const dateCourte = (d: string | null | undefined) => (d ? new Date(d).toLocaleDateString('fr-FR', { timeZone: 'Africa/Abidjan' }) : '—');
export const dateHeure = (d: string | null | undefined) =>
  d ? new Date(d).toLocaleString('fr-FR', { timeZone: 'Africa/Abidjan', dateStyle: 'short', timeStyle: 'short' }) : '—';
export const age = (d: string | null | undefined) => (d ? Math.floor((Date.now() - new Date(d).getTime()) / 31557600000) : null);

export const MOTIFS_SIGNALEMENT: Record<string, string> = {
  faux_profil: 'Faux profil', arnaque: 'Arnaque', harcelement: 'Harcèlement',
  contenu_inapproprie: 'Contenu inapproprié', mineur: 'Personne mineure', autre: 'Autre',
};
export const STATUT_COMPTE: Record<string, string> = { pending: 'En attente', active: 'Actif', suspended: 'Suspendu', banned: 'Banni' };
export const STATUT_PAIEMENT: Record<string, string> = {
  pending: 'En attente', paid: 'Payé', failed: 'Échoué', cancelled: 'Annulé', refunded: 'Remboursé', expired: 'Expiré',
};

export type Stats = {
  kpis: Record<'profils' | 'actifs' | 'en_attente' | 'suspendus' | 'niveau1' | 'niveau2' | 'niveau3' | 'inscrits_7j' | 'verifs' | 'signalements' | 'matchs' | 'messages' | 'abonnes' | 'revenus' | 'revenus_30j' | 'liste_attente', number>
    & Partial<Record<'paiements_nb' | 'paiements_nb_30j' | 'recharges' | 'recharges_30j' | 'retraits_en_attente' | 'solde_membres_xof' | 'cadeaux_30j' | 'parts_plateforme_xof', number>>;
  inscriptions: { jour: string; n: number }[];
  verifs: { kind: string; n: number; heures: number }[];
  signalements: { reason: string; n: number }[];
  revenus_mois: { mois: string; n: number; xof: number }[];
  pays: { country: string; n: number }[];
  attente_pays: { country: string; n: number }[];
  /** Entonnoir d'inscription (0056) : comptes créés depuis 7 j / 30 j, chaque étape cumulée. Peut être absent si la migration n'est pas appliquée. */
  entonnoir?: { j7: CohorteInscriptions; j30: CohorteInscriptions };
};
export type CohorteInscriptions = { jours: number; inscrits: number; confirmes: number; telephone: number; identite: number; photos: number; actifs: number };
