import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin';

export const dynamic = 'force-dynamic';

type Paiement = { id: string; prenom: string | null; plan: string; montant_xof: number; statut: string; cree_le: string; paye_le: string | null };

function csvCell(v: unknown): string {
  const s = String(v ?? '').replace(/"/g, '""');
  return `"${s}"`;
}

export async function GET() {
  const { supabase } = await requireAdmin();
  const { data } = await supabase.rpc('admin_paiements', { p_limite: 500 });
  const rows = (data ?? []) as Paiement[];
  const header = ['id', 'prenom', 'plan', 'montant_xof', 'statut', 'cree_le', 'paye_le'].join(',');
  const body = rows
    .map((r) => [r.id, r.prenom ?? '', r.plan, r.montant_xof, r.statut, r.cree_le, r.paye_le ?? ''].map(csvCell).join(','))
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
