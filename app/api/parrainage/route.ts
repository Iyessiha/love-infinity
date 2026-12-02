import { NextResponse } from 'next/server';
import { codeParrainDe } from '@/lib/parrainage';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { supabaseServer } from '@/lib/supabase/server';

const rep = (status: number, body: Record<string, unknown>) => NextResponse.json(body, { status });

/** Lie le compte connecté à un code d'invitation « Cercle de Confiance » s'il n'a pas encore de parrain. */
export async function POST(req: Request) {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return rep(401, { ok: false });

  const body = await req.json().catch(() => null);
  const code = String(body?.code ?? '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
  if (code.length < 6) return rep(400, { ok: false });

  const monCode = codeParrainDe(user.id);
  if (code === monCode) return rep(200, { ok: false, self: true });

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return rep(200, { ok: true });
  const admin = supabaseAdmin();

  try {
    // Cherche d'abord par colonne code_parrain si la migration 0050 est active
    let parrainId: string | null = null;
    const { data: direct, error: errCol } = await admin
      .from('profiles')
      .select('id')
      .eq('code_parrain', code)
      .maybeSingle();

    if (!errCol && direct?.id) {
      parrainId = direct.id;
    } else {
      // Sinon parcourt les profils actifs pour retrouver l'identifiant correspondant au code déterministe
      const { data: actifs } = await admin
        .from('profiles')
        .select('id')
        .eq('account_status', 'active')
        .limit(2000);
      const trouve = (actifs ?? []).find((p: { id: string }) => codeParrainDe(p.id) === code);
      if (trouve) {
        parrainId = trouve.id;
        // Enregistre opportunément son code_parrain si la colonne existe
        await admin.from('profiles').update({ code_parrain: code }).eq('id', parrainId);
      }
    }

    if (!parrainId || parrainId === user.id) return rep(200, { ok: false });

    await admin
      .from('parrainages')
      .insert({ parrain_id: parrainId, filleul_id: user.id });
  } catch {
    // Table optionnelle tant que 0050 n'est pas jouée : ne bloque jamais l'inscription
  }

  return rep(200, { ok: true });
}
