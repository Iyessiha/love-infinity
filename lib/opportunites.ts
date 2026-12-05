import { pousser } from '@/lib/push';
import { supabaseAdmin } from '@/lib/supabase/admin';

/** Opportunités proposées aux membres (cron quotidien et déclenchement admin) : [FR, EN], par type renvoyé par `opportunites_candidates`. */
export const OPPORTUNITES: Record<string, { url: string; corps: [string, string] }> = {
  profil: { url: '/moi/modifier', corps: ['Ton profil mérite mieux : ajoute 3 photos et une bio. Les profils complets sont les plus vus — et reçoivent les cadeaux.', 'Your profile deserves better: add 3 photos and a bio. Complete profiles get seen most — and receive the gifts.'] },
  like: { url: '/decouvrir', corps: ['5 likes offerts chaque jour : like ton premier profil. Si c’est réciproque, la conversation s’ouvre.', '5 free likes every day: like your first profile. If it’s mutual, the conversation opens.'] },
  story: { url: '/fil', corps: ['Montre ton quotidien : une story de 24 h ou un post sur le Fil, et les membres te découvrent.', 'Show your day: a 24 h story or a post on the feed, and members discover you.'] },
  recharge: { url: '/moi/portefeuille', corps: ['Offre un cadeau, dès 50 FCFA : recharge ton portefeuille par Mobile Money. Un cadeau met en avant, et 80 % revient à la personne qui le reçoit.', 'Send a gift from 50 FCFA: top up your wallet via Mobile Money. A gift puts you first, and 80 % goes to the person who receives it.'] },
  cadeau: { url: '/decouvrir', corps: ['Ton solde t’attend : offre ton premier cadeau à un profil, une publication ou dans une conversation.', 'Your balance is waiting: send your first gift to a profile, a post or in a conversation.'] },
  ambassadeur: { url: '/moi/ambassadeur', corps: ['Deviens ambassadeur : 50 FCFA par inscription vérifiée et 5 % sur le premier abonnement de tes filleuls, retirés par Mobile Money.', 'Become an ambassador: 50 FCFA per verified signup and 5 % on your referrals’ first subscription, withdrawn via Mobile Money.'] },
  parrainage: { url: '/moi', corps: ['Invite tes amis avec ton code : 7 jours d’Essentiel offerts pour chaque filleul qui fait vérifier son selfie.', 'Invite your friends with your code: 7 days of Essential for every referral who verifies their selfie.'] },
  certifie: { url: '/verification/document', corps: ['Certifie ton identité : badge « Certifié », visibilité prioritaire et 7 jours d’Essentiel offerts. C’est aussi requis pour retirer tes gains.', 'Certify your identity: « Certified » badge, priority visibility and 7 free days of Essential. It’s also required to withdraw your earnings.'] },
  abo: { url: '/abonnement', corps: ['Passe Essentiel ou Premium : likes illimités, profil mis en avant et vois qui t’a liké. Sans prélèvement automatique.', 'Go Essential or Premium: unlimited likes, a boosted profile and see who liked you. No automatic withdrawal.'] },
};

export type TypeOpportunite = keyof typeof OPPORTUNITES;

/**
 * Envoie à chaque candidat son opportunité : push `compte` + entrée dans la cloche + journal (`notif_envoyees`,
 * clé `opp:<type>:<membre>`). La RPC `opportunites_candidates` garantit qu'un membre n'a jamais déjà reçu cette
 * opportunité et n'en a reçu aucune depuis 24 h. Envois par lots de 8 en parallèle ; renvoie le nombre d'envois.
 * Utilisée par le cron quotidien (10 h UTC) et par le bouton « Envoyer maintenant » de /admin/notifications.
 */
export async function envoyerOpportunites(db: ReturnType<typeof supabaseAdmin>, limite = 500): Promise<{ total: number; parType: Record<string, number> }> {
  const { data: cands } = await db.rpc('opportunites_candidates', { p_limite: limite });
  const liste = ((cands ?? []) as { user_id: string; type: string }[]).filter((c) => OPPORTUNITES[c.type]);
  const parType: Record<string, number> = {};
  for (let i = 0; i < liste.length; i += 8) {
    const lot = liste.slice(i, i + 8);
    const envoyes = await Promise.all(lot.map((c) => pousser(c.user_id, 'compte', (l) => ({ titre: 'Love Infinity', corps: OPPORTUNITES[c.type].corps[l === 'en' ? 1 : 0], url: OPPORTUNITES[c.type].url, tag: 'opportunite' }), `opp:${c.type}:${c.user_id}`)));
    envoyes.forEach((n, j) => { parType[lot[j].type] = (parType[lot[j].type] ?? 0) + n; });
  }
  return { total: Object.values(parType).reduce((a, b) => a + b, 0), parType };
}
