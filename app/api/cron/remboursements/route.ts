import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

/** Appelé chaque jour par Vercel Cron : « vue garantie » — rembourse les cadeaux d'attention non ouverts sous 72 h. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return NextResponse.json({ ok: false }, { status: 401 });
  const { data, error } = await supabaseAdmin().rpc('rembourser_cadeaux_profil_non_vus');
  if (error) return NextResponse.json({ ok: false }, { status: 500 });
  return NextResponse.json({ ok: true, rembourses: data ?? 0 });
}
