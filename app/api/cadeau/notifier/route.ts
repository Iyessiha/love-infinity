import { NextResponse } from 'next/server';
import { z } from 'zod';
import { pousser } from '@/lib/push';
import { supabaseServer } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { imageCadeau } from '@/lib/cadeaux';

const Body = z.object({ id: z.string().uuid() });

/**
 * Notifie le destinataire d'un cadeau vient d'être offert (push « compte », dédupliqué par `cadeau:<id>`).
 * Appelée par l'expéditeur après `envoyer_cadeau` ; on vérifie que le cadeau existe bien et vient de lui.
 */
export async function POST(req: Request) {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ ok: false }, { status: 400 });

  const admin = supabaseAdmin();
  const { data: c } = await admin.from('cadeaux').select('pour_id, cadeau_id').eq('id', p.data.id).eq('de_id', user.id).maybeSingle();
  if (!c) return NextResponse.json({ ok: false }, { status: 404 });
  const [{ data: cat }, { data: de }] = await Promise.all([
    admin.from('cadeaux_catalogue').select('nom,icone').eq('id', c.cadeau_id).maybeSingle(),
    admin.from('profiles').select('prenom').eq('id', user.id).maybeSingle(),
  ]);
  const nomCadeau = cat?.nom ?? 'Cadeau';
  const icon = imageCadeau(cat?.icone, 192);
  const prenom = de?.prenom ?? '';

  const n = await pousser(c.pour_id, 'compte', (l) => ({
    titre: 'Love Infinity',
    corps: l === 'en' ? `${prenom || 'Someone'} sent you a gift: ${nomCadeau} 🎁` : `${prenom || 'Quelqu’un'} t’a offert un cadeau : ${nomCadeau} 🎁`,
    url: '/moi/portefeuille',
    ...(icon ? { icon } : {}),
  }), `cadeau:${p.data.id}`);
  return NextResponse.json({ ok: true, appareils: n });
}
