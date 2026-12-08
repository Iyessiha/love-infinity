import { NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

/** Le lien de confirmation a-t-il été ouvert dans ce navigateur ? Sert à l'écran « Ouvre ta boîte mail » (vérification en temps réel). */
export async function GET() {
  try {
    const supabase = await supabaseServer();
    const { data: { user } } = await supabase.auth.getUser();
    return NextResponse.json({ ok: true, confirme: Boolean(user) }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ ok: false }, { headers: { 'Cache-Control': 'no-store' } });
  }
}
