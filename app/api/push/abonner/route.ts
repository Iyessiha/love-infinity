import { NextResponse } from 'next/server';
import { z } from 'zod';
import { supabaseServer } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

const Abo = z.object({ endpoint: z.string().url().max(1000), keys: z.object({ p256dh: z.string().max(200), auth: z.string().max(100) }) });

/** Enregistre (ou met à jour) l'appareil du membre connecté pour les notifications push. */
export async function POST(req: Request) {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  const p = Abo.safeParse(await req.json().catch(() => null));
  if (!p.success || !p.data.endpoint.startsWith('https://')) return NextResponse.json({ ok: false }, { status: 400 });
  const { error } = await supabaseAdmin().from('push_abonnements').upsert(
    { user_id: user.id, endpoint: p.data.endpoint, p256dh: p.data.keys.p256dh, auth: p.data.keys.auth, ua: (req.headers.get('user-agent') ?? '').slice(0, 200) },
    { onConflict: 'endpoint' },
  );
  return NextResponse.json({ ok: !error }, { status: error ? 500 : 200 });
}

/** Retire l'appareil. */
export async function DELETE(req: Request) {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  const p = z.object({ endpoint: z.string().max(1000) }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ ok: false }, { status: 400 });
  await supabaseAdmin().from('push_abonnements').delete().eq('user_id', user.id).eq('endpoint', p.data.endpoint);
  return NextResponse.json({ ok: true });
}
