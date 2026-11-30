import { NextResponse } from 'next/server';
import { z } from 'zod';
import { supabaseServer } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

const DEFAUT = { messages: true, likes: true, sorties: true, compte: true };

export async function GET() {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  const { data } = await supabaseAdmin().from('notif_prefs').select('messages,likes,sorties,compte').eq('user_id', user.id).maybeSingle();
  return NextResponse.json({ ok: true, prefs: data ?? DEFAUT });
}

export async function POST(req: Request) {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  const p = z.object({ messages: z.boolean().optional(), likes: z.boolean().optional(), sorties: z.boolean().optional(), compte: z.boolean().optional() }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ ok: false }, { status: 400 });
  const { error } = await supabaseAdmin().from('notif_prefs').upsert({ user_id: user.id, ...p.data, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
  return NextResponse.json({ ok: !error });
}
