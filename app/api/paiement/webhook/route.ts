import { NextResponse, after } from 'next/server';
import { emailPaiement } from '@/lib/email';
import { signatureValide } from '@/lib/geniuspay';
import { supabaseAdmin } from '@/lib/supabase/admin';

const STATUTS: Record<string, string> = {
  'payment.failed': 'failed', 'payment.cancelled': 'cancelled', 'payment.expired': 'expired', 'payment.refunded': 'refunded',
};

/** Reçoit les notifications GeniusPay. Signature vérifiée sur le corps brut avant tout traitement. */
export async function POST(req: Request) {
  const corps = await req.text();
  if (!signatureValide(corps, req.headers.get('x-webhook-timestamp'), req.headers.get('x-webhook-signature'))) {
    return NextResponse.json({ detail: 'Signature invalide' }, { status: 401 });
  }
  let evt: { data?: { id?: string | number; reference?: string; amount?: number; currency?: string; metadata?: { paiement_id?: string; type?: string; recharge_id?: string } } };
  try { evt = JSON.parse(corps); } catch { return NextResponse.json({ detail: 'Corps invalide' }, { status: 400 }); }

  const type = req.headers.get('x-webhook-event') ?? '';
  const d = evt.data ?? (evt as never);
  const meta = (d as { metadata?: { paiement_id?: string; type?: string; recharge_id?: string } }).metadata ?? {};
  const estRecharge = meta.type === 'recharge';
  const rechargeId = meta.recharge_id;
  const paiementId = meta.paiement_id;
  if (estRecharge ? !rechargeId : !paiementId) return NextResponse.json({ ok: true });

  const admin = supabaseAdmin();

  // Recharge de portefeuille : le solde n'est crédité qu'ici, de façon idempotente (RPC service_role).
  if (estRecharge) {
    if (type === 'payment.success') {
      const montant = Number((d as { amount?: number }).amount);
      const { data, error } = await admin.rpc('crediter_recharge', { p_recharge: rechargeId, p_montant: montant });
      if (error) return NextResponse.json({ detail: 'Erreur' }, { status: 500 });
      return NextResponse.json({ ok: true, resultat: data });
    }
    const statutRecharge = STATUTS[type];
    if (statutRecharge) await admin.from('recharges').update({ statut: statutRecharge }).eq('id', rechargeId).eq('statut', 'pending');
    return NextResponse.json({ ok: true });
  }

  if (type === 'payment.success') {
    const montant = Number((d as { amount?: number }).amount);
    const { data, error } = await admin.rpc('activer_paiement', { p_paiement: paiementId, p_montant: montant });
    if (error) return NextResponse.json({ detail: 'Erreur' }, { status: 500 });
    if (data === 'ok') {
      after(async () => {
        const { data: p } = await admin.from('paiements').select('user_id,plan').eq('id', paiementId).maybeSingle();
        const { data: a } = p ? await admin.from('subscriptions').select('expires_at').eq('user_id', p.user_id).maybeSingle() : { data: null };
        if (p && a) await emailPaiement(p.user_id, p.plan === 'premium' ? 'premium' : 'essentiel', a.expires_at);
      });
    }
    return NextResponse.json({ ok: true, resultat: data });
  }
  const statut = STATUTS[type];
  if (statut) await admin.from('paiements').update({ statut }).eq('id', paiementId).neq('statut', 'paid');
  return NextResponse.json({ ok: true });
}
