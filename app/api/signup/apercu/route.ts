import { NextResponse } from 'next/server';
import { estPays } from '@/lib/pays';
import { supabaseAdmin } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

/** En dessous de ce nombre, on ne dit rien : une phrase « des membres près de chez toi » ne doit jamais désigner quelqu'un. */
const SEUIL = 3;

const vide = () => NextResponse.json({ ok: true, ville: false, pays: false }, { headers: { 'Cache-Control': 'no-store' } });

/**
 * L'écran 7 de l'inscription affiche « Des membres de ta ville partagent ton intention » seulement si c'est vrai :
 * au moins SEUIL membres actifs (vérifiés) dans cette ville, ou à défaut dans ce pays, avec la même intention.
 * Réponse volontairement limitée à deux booléens : aucun nom, aucun nombre.
 */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const pays = (u.searchParams.get('pays') ?? '').trim().toUpperCase();
  const ville = (u.searchParams.get('ville') ?? '').trim().replace(/[%_\\]/g, '').slice(0, 60);
  const intention = (u.searchParams.get('intention') ?? '').trim().slice(0, 30);
  if (!estPays(pays) || !intention || !process.env.SUPABASE_SERVICE_ROLE_KEY) return vide();

  const admin = supabaseAdmin();
  const base = () => admin.from('profiles').select('id', { count: 'exact', head: true }).eq('account_status', 'active').eq('intention', intention);
  const [dansVille, dansPays] = await Promise.all([
    ville.length >= 2 ? base().eq('pays', pays).ilike('ville', ville) : Promise.resolve({ count: null, error: null }),
    base().eq('pays', pays),
  ]);
  return NextResponse.json(
    { ok: true, ville: (dansVille.count ?? 0) >= SEUIL, pays: (dansPays.count ?? 0) >= SEUIL },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
