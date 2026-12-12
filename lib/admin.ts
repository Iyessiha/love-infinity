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

// Frais GeniusPay : 1 % du montant, prélevé sur le marchand (loveinfinity).
// Les 100 FCFA fixes par transaction sont payés par le client, pas déduits du net.
export const TAUX_COMMISSION = 0.01;
export const commissionEstimee = (brut: number | null | undefined) => Math.round((Number(brut) || 0) * TAUX_COMMISSION);
export const netEstime = (brut: number | null | undefined) => (Number(brut) || 0) - commissionEstimee(brut);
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
    & Partial<Record<'recharges' | 'recharges_30j' | 'retraits_en_attente' | 'solde_membres_xof' | 'cadeaux_30j' | 'parts_plateforme_xof', number>>;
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
