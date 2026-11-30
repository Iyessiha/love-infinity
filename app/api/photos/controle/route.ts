import { NextResponse } from 'next/server';
import { z } from 'zod';
import { supabaseServer } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { avisIA } from '@/lib/verification-ai';

export const dynamic = 'force-dynamic';
const Body = z.object({ path: z.string().min(3).max(300) });
const rep = (status: number, body: Record<string, unknown>) => NextResponse.json(body, { status });

/**
 * Contrôle d'une photo publiée directement (membre déjà vérifié) : l'IA la compare aux autres photos du profil.
 * Si elle n'est pas sûre, la photo repasse en attente et part dans la file « photos » de l'admin.
 */
export async function POST(req: Request) {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return rep(401, { ok: false });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success || !p.data.path.startsWith(`${user.id}/`)) return rep(400, { ok: false });

  const admin = supabaseAdmin();
  const { data: ligne } = await admin.from('profile_photos').select('path').eq('user_id', user.id).eq('path', p.data.path).maybeSingle();
  if (!ligne) return rep(200, { ok: true, controle: 'absente' });

  const { data: autres } = await admin.from('profile_photos').select('path').eq('user_id', user.id).neq('path', p.data.path);
  const { data: ref } = await admin.from('reference_verification').select('path').eq('user_id', user.id).maybeSingle();
  if ((!autres || autres.length === 0) && !ref) return rep(200, { ok: true, controle: 'premiere' });

  // Références : l'image tirée de la vérification d'identité (si elle existe) et les autres photos du profil.
  const signer = (bucket: 'photos' | 'verifications', path: string) => admin.storage.from(bucket).createSignedUrl(path, 600).then((r) => r.data?.signedUrl);
  const urlNouvelle = await signer('photos', p.data.path);
  const urlsRef = [
    ...(ref ? [await signer('verifications', ref.path)] : []),
    ...(await Promise.all((autres ?? []).map((x) => signer('photos', x.path)))),
  ].filter(Boolean) as string[];
  if (!urlNouvelle || urlsRef.length === 0) return rep(200, { ok: true, controle: 'indisponible' });

  const avis = await avisIA({ prenom: '', nom: '', age: null }, { kind: 'photos', urls: [urlNouvelle] }, urlsRef);
  if (avis?.suggestion === 'valider') return rep(200, { ok: true, controle: 'valide' });

  // Doute ou refus de l'IA : la photo repasse en attente et part dans la file de l'admin.
  await admin.from('profile_photos').delete().eq('user_id', user.id).eq('path', p.data.path);
  await admin.from('photos_en_attente').insert({ user_id: user.id, path: p.data.path });
  const { data: dejaEnFile } = await admin.from('verifications').select('id').eq('user_id', user.id).eq('kind', 'photos').eq('status', 'pending').maybeSingle();
  if (!dejaEnFile) await admin.from('verifications').insert({ user_id: user.id, kind: 'photos' });
  return rep(200, { ok: true, controle: 'en_attente', motif: avis?.motif ?? null });
}
