import { NextResponse } from 'next/server';
import { z } from 'zod';
import { hmac } from '@/lib/hash';
import { supabaseAdmin } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

const Body = z.object({
  session: z.string().uuid(),
  etape: z.number().int().min(1).max(9),
  pays: z.string().trim().regex(/^[A-Za-z]{2}$/).nullable().optional(),
});

/** Garde-fou mémoire (par instance) : 120 étapes par minute et par adresse, de quoi couvrir un parcours normal. */
const MAX_PAR_MINUTE = 120;
const vus = new Map<string, number[]>();

export async function POST(req: Request) {
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success || !process.env.SUPABASE_SERVICE_ROLE_KEY) return NextResponse.json({ ok: true });

  const ip = hmac((req.headers.get('x-forwarded-for') ?? 'inconnu').split(',')[0].trim());
  const maintenant = Date.now();
  const recents = (vus.get(ip) ?? []).filter((x) => maintenant - x < 60_000);
  if (recents.length >= MAX_PAR_MINUTE) {
    vus.set(ip, recents);
    return NextResponse.json({ ok: true });
  }
  recents.push(maintenant);
  if (vus.size > 5_000) vus.clear();
  vus.set(ip, recents);

  // Mesure facultative : une table absente ou une erreur ne doit jamais gêner l'inscription.
  await supabaseAdmin()
    .from('inscription_etapes')
    .insert({ session: p.data.session, etape: p.data.etape, pays: p.data.pays?.toUpperCase() ?? null });
  return NextResponse.json({ ok: true });
}
