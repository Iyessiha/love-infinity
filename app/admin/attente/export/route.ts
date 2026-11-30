import { supabaseAdmin } from '@/lib/supabase/admin';
import { requireAdmin } from '@/lib/admin';

export const dynamic = 'force-dynamic';

export async function GET() {
  await requireAdmin();
  const { data } = await supabaseAdmin().from('waitlist').select('email_canonical,country,created_at').order('created_at');
  const csv = ['email,pays,date', ...(data ?? []).map((w) => `${w.email_canonical},${w.country},${w.created_at}`)].join('\n');
  return new Response(csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="liste-attente.csv"' } });
}
