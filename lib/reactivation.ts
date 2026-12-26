import { createHmac, timingSafeEqual } from 'node:crypto';
import { emailReactivation } from '@/lib/email';
import { pousser } from '@/lib/push';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { REACTIVATIONS, VOEUX, type Campagne } from '@/lib/reactivationTextes';

type Db = ReturnType<typeof supabaseAdmin>;
export type Interrupteur = Campagne | 'voeux' | 'like' | 'emails';
export const INTERRUPTEURS: Interrupteur[] = ['reveillon', 'nouvel_an', 'voeux', 'dimanche', 'mois', 'like', 'saint_valentin', 'emails'];

/** État des interrupteurs. Réglage absent ou illisible = éteint : on n'envoie jamais par accident. */
export async function interrupteurs(db: Db): Promise<Record<Interrupteur, boolean>> {
  const { data } = await db.from('parametres').select('cle,valeur').like('cle', 'reactivation_%');
  const allumes = new Set((data ?? []).filter((p) => p.valeur === 1).map((p) => p.cle));
  return Object.fromEntries(INTERRUPTEURS.map((k) => [k, allumes.has(`reactivation_${k}`)])) as Record<Interrupteur, boolean>;
}

/**
 * Campagnes à envoyer à cet instant (heure d'Abidjan = UTC). Chaque fenêtre dure plusieurs heures : si un passage est
 * manqué ou trop court, le suivant reprend les membres restants. Les fêtes passent avant le dimanche.
 */
export function campagnesDuMoment(d: Date): Campagne[] {
  const h = d.getUTCHours(); const j = d.getUTCDate(); const m = d.getUTCMonth() + 1;
  const liste: Campagne[] = [];
  if (d.getUTCFullYear() === 2026 && m === 12 && j === 31 && h >= 18) liste.push('reveillon');
  if (m === 1 && j === 1 && h >= 12 && h < 20) liste.push('nouvel_an');
  if (m === 2 && j === 7 && h >= 12 && h < 20) liste.push('saint_valentin');
  if (h >= 17 && h < 20) {
    if (d.getUTCDay() === 0) liste.push('dimanche');
    liste.push('mois');
  }
  return liste;
}

/** Envoie les campagnes allumées du moment : push d'abord ; email seulement si aucun appareil n'est atteint, et jamais pour l'hebdo. */
export async function envoyerReactivations(db: Db, maintenant = new Date()): Promise<{ push: number; emails: number }> {
  const total = { push: 0, emails: 0 };
  const prevues = campagnesDuMoment(maintenant);
  if (!prevues.length) return total;
  const actif = await interrupteurs(db);
  const fin = Date.now() + 25_000; // le cron a 60 s pour toutes ses tâches
  for (const type of prevues) {
    if (!actif[type]) continue;
    // Les vœux 2027 remplacent la relance du Nouvel An quand ils sont allumés.
    const voeux = type === 'reveillon' || (type === 'nouvel_an' && actif.voeux && maintenant.getUTCFullYear() === 2027) ? VOEUX[type] : null;
    const contenu = (t: Campagne, l: 'fr' | 'en') => {
      if (voeux) return { titre: voeux[l].titre, corps: voeux[l].push, url: '/decouvrir' };
      const r = REACTIVATIONS[t as keyof typeof REACTIVATIONS];
      return { titre: 'loveinfinity', corps: r[l].join(' '), url: r.url };
    };
    const { data, error } = await db.rpc('reactivation_candidats', { p_type: type, p_limite: 200 });
    if (error) { console.error('[reactivation]', type, error.message); continue; }
    for (const c of (data ?? []) as { user_id: string; cle: string }[]) {
      if (Date.now() > fin) return total;
      // La clé est réservée avant l'envoi : deux passages simultanés ne peuvent pas écrire deux fois au même membre.
      const { error: deja } = await db.from('notif_envoyees').insert({ user_id: c.user_id, cle: c.cle });
      if (deja) continue;
      const atteints = await pousser(c.user_id, 'compte', (l) => ({ ...contenu(type, l), tag: `reactivation-${type}` }), undefined, { cloche: false });
      if (atteints > 0) { total.push++; continue; }
      if (!actif.emails || type === 'dimanche') continue;
      const { data: prefs, error: illisible } = await db.from('notif_prefs').select('emails_relance').eq('user_id', c.user_id).maybeSingle();
      if (illisible || prefs?.emails_relance === false) continue;
      if (await emailReactivation(c.user_id, type, lienDesinscription(c.user_id), Boolean(voeux))) total.emails++;
      await new Promise((ok) => setTimeout(ok, 600)); // limite de débit Resend
    }
  }
  return total;
}

const signer = (userId: string) => createHmac('sha256', process.env.CRON_SECRET ?? '').update(`desinscription:${userId}`).digest('hex');
/** Lien de désinscription signé, utilisable sans être connecté. */
export function lienDesinscription(userId: string): string {
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.loveinfinity.app').replace(/\/+$/, '');
  return `${site}/api/email/desinscription?u=${userId}&s=${signer(userId)}`;
}
export function signatureValide(userId: string, s: string): boolean {
  if (!process.env.CRON_SECRET) return false;
  const a = Buffer.from(signer(userId)); const b = Buffer.from(s);
  return a.length === b.length && timingSafeEqual(a, b);
}
