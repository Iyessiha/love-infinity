import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin';
import { supabaseAdmin } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

type Paiement = { id: string; prenom: string | null; plan: string; montant_xof: number; statut: string; cree_le: string; paye_le: string | null };
type Recharge = { id: string; user_id: string; montant_xof: number; statut: string; cree_le: string; paye_le: string | null };
/** Une ligne du CSV : un abonnement (`paiements`) ou une recharge du portefeuille (`recharges`). */
type Ligne = { type: string; id: string; prenom: string | null; plan: string; montant_xof: number; statut: string; cree_le: string; paye_le: string | null };

function csvCell(v: unknown): string {
  const s = String(v ?? '').replace(/"/g, '""');
  return `"${s}"`;
}

export async function GET() {
  const { supabase } = await requireAdmin();
  const [{ data }, { data: rechargesBrut }] = await Promise.all([
    supabase.rpc('admin_paiements', { p_limite: 500 }),
    supabaseAdmin().from('recharges').select('id,user_id,montant_xof,statut,cree_le,paye_le').order('cree_le', { ascending: false }).limit(500),
  ]);
  const recharges = (rechargesBrut ?? []) as Recharge[];
  const { data: profils } = recharges.length
    ? await supabaseAdmin().from('profiles').select('id,prenom').in('id', recharges.map((r) => r.user_id))
    : { data: [] };
  const prenom = new Map(((profils ?? []) as { id: string; prenom: string | null }[]).map((p) => [p.id, p.prenom]));
  const lignes: Ligne[] = [
    ...((data ?? []) as Paiement[]).map((r): Ligne => ({ type: 'abonnement', id: r.id, prenom: r.prenom, plan: r.plan, montant_xof: r.montant_xof, statut: r.statut, cree_le: r.cree_le, paye_le: r.paye_le })),
    ...recharges.map((r): Ligne => ({ type: 'recharge', id: r.id, prenom: prenom.get(r.user_id) ?? null, plan: 'portefeuille', montant_xof: r.montant_xof, statut: r.statut, cree_le: r.cree_le, paye_le: r.paye_le })),
  ].sort((a, b) => (a.cree_le < b.cree_le ? 1 : -1));
  const header = ['type', 'id', 'prenom', 'plan', 'montant_xof', 'statut', 'cree_le', 'paye_le'].join(',');
  const body = lignes
    .map((r) => [r.type, r.id, r.prenom ?? '', r.plan, r.montant_xof, r.statut, r.cree_le, r.paye_le ?? ''].map(csvCell).join(','))
    .join('\n');
  const csv = `${header}\n${body}`;
  return new NextResponse(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="paiements-love-infinity-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
