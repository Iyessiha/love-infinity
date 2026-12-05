import { getT } from '@/lib/lang';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { creerPaiement } from '@/lib/geniuspay';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { supabaseServer } from '@/lib/supabase/server';
import { MONTANTS_RECHARGE } from '@/lib/cadeaux';

const Body = z.object({
  type: z.enum(['abonnement', 'recharge']).default('abonnement'),
  plan: z.enum(['essentiel', 'premium']).optional(),
  mois: z.union([z.literal(1), z.literal(3), z.literal(6), z.literal(12)]).default(1),
  code: z.string().max(24).optional(),
  montant: z.number().int().optional(),
  // Page membre d'où part la recharge (feuille « Recharger » de Découvrir, du Fil, d'une conversation) : on y revient après paiement.
  retour: z.string().regex(/^\/(decouvrir|fil|likes|matchs|vip)(\/[A-Za-z0-9-]+)?$/).optional(),
}).superRefine((v, c) => {
  if (v.type === 'abonnement' && !v.plan) c.addIssue({ code: 'custom', path: ['plan'], message: 'plan requis' });
  if (v.type === 'recharge' && v.montant === undefined) c.addIssue({ code: 'custom', path: ['montant'], message: 'montant requis' });
});
const rep = (status: number, body: Record<string, unknown>) => NextResponse.json(body, { status });

/** Le prix vient toujours de la base (abonnement) ou de la liste serveur (recharge), jamais du navigateur. */
export async function POST(req: Request) {
  const t = await getT();
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return rep(401, { ok: false, message: t('err.login') });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return rep(400, { ok: false, message: t('err.badreq') });

  const admin = supabaseAdmin();
  // Payer nécessite un compte actif (même verrou que publier, offrir et recevoir un cadeau).
  const { data: profil } = await admin.from('profiles').select('account_status,pays').eq('id', user.id).maybeSingle();
  if (!profil || profil.account_status !== 'active') return rep(403, { ok: false, code: 'compte_inactif', message: t('err.notActive') });

  const site = process.env.NEXT_PUBLIC_SITE_URL!;

  if (p.data.type === 'recharge') {
    const montant = p.data.montant ?? 0;
    if (!(MONTANTS_RECHARGE as readonly number[]).includes(montant)) return rep(400, { ok: false, message: t('err.badreq') });
    const { data: ligne, error } = await admin.from('recharges')
      .insert({ user_id: user.id, montant_xof: montant, statut: 'pending' })
      .select('id').single();
    if (error || !ligne) return rep(500, { ok: false, message: t('err.pay') });
    try {
      const retour = p.data.retour ?? '/moi/portefeuille';
      const g = await creerPaiement({
        amount: montant, description: 'Love Infinity – Recharge portefeuille', email: user.email, pays: profil.pays,
        successUrl: `${site}${retour}?paiement=ok`, errorUrl: `${site}${retour}?paiement=echec`,
        metadata: { type: 'recharge', recharge_id: ligne.id, user_id: user.id },
      });
      await admin.from('recharges').update({ genius_id: String(g.id), genius_reference: g.reference }).eq('id', ligne.id);
      const url = g.checkout_url ?? g.payment_url;
      if (!url) throw new Error('pas_de_lien');
      return rep(200, { ok: true, url });
    } catch {
      await admin.from('recharges').update({ statut: 'failed' }).eq('id', ligne.id);
      return rep(502, { ok: false, message: t('err.payDown') });
    }
  }

  const codePlan = p.data.plan ?? '';
  const { data: plan } = await supabase.from('plans').select('code,nom,duree_jours').eq('code', codePlan).single();
  if (!plan) return rep(404, { ok: false, message: t('err.plan') });
  const { data: calc } = await supabase.rpc('calculer_prix', { p_plan: plan.code, p_mois: p.data.mois, p_code: p.data.code ?? null }).single<{ total: number; code_ok: boolean }>();
  if (!calc) return rep(404, { ok: false, message: t('err.plan') });
  const montant = calc.total;
  const jours = plan.duree_jours * p.data.mois;
  const codeUtilise = calc.code_ok && p.data.code ? p.data.code.trim().toUpperCase() : null;

  const { data: ligne, error } = await admin.from('paiements')
    .insert({ user_id: user.id, plan: plan.code, montant_xof: montant, duree_jours: jours, mois: p.data.mois, code_promo: codeUtilise })
    .select('id').single();
  if (error || !ligne) return rep(500, { ok: false, message: t('err.pay') });

  try {
    const g = await creerPaiement({
      amount: montant, description: `Love Infinity – ${plan.nom} (${p.data.mois} mois)`, email: user.email, pays: profil.pays,
      successUrl: `${site}/moi?paiement=ok`, errorUrl: `${site}/abonnement?paiement=echec`,
      metadata: { type: 'abonnement', paiement_id: ligne.id, user_id: user.id, plan: plan.code },
    });
    await admin.from('paiements').update({ genius_id: String(g.id), genius_reference: g.reference }).eq('id', ligne.id);
    const url = g.checkout_url ?? g.payment_url;
    if (!url) throw new Error('pas_de_lien');
    return rep(200, { ok: true, url });
  } catch {
    await admin.from('paiements').update({ statut: 'failed' }).eq('id', ligne.id);
    return rep(502, { ok: false, message: t('err.payDown') });
  }
}
