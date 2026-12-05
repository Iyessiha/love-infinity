import { getT } from '@/lib/lang';
import { NextResponse, after } from 'next/server';
import { z } from 'zod';
import { pousser } from '@/lib/push';
import { imageCadeau } from '@/lib/cadeaux';
import { supabaseServer } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

const Body = z.object({ id: z.string().uuid() });

/**
 * « Merci 🌸 » : le destinataire d'un cadeau d'attention remercie l'envoyeur sans liker en retour (aucun match créé).
 * Un seul push par cadeau (dédupliqué par `merci:<id>` et par `cadeaux.remercie_le`).
 */
export async function POST(req: Request) {
  const t = await getT();
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false, message: t('err.login') }, { status: 401 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ ok: false, message: t('err.badreq') }, { status: 400 });

  // La RPC n'accepte que les cadeaux « profil » reçus par l'appelant ; false = introuvable ou déjà remercié.
  const { data: nouveau, error } = await supabase.rpc('remercier_cadeau', { p_cadeau: p.data.id });
  if (error) return NextResponse.json({ ok: false, message: t('c.actionErr') }, { status: 400 });

  const admin = supabaseAdmin();
  const { data: c } = await admin.from('cadeaux').select('de_id, cadeau_id, remercie_le').eq('id', p.data.id).eq('pour_id', user.id).maybeSingle();
  if (!c) return NextResponse.json({ ok: false, message: t('err.gone') }, { status: 404 });

  if (nouveau && c.remercie_le) {
    const [{ data: cat }, { data: moi }] = await Promise.all([
      admin.from('cadeaux_catalogue').select('nom,icone').eq('id', c.cadeau_id).maybeSingle(),
      admin.from('profiles').select('prenom').eq('id', user.id).maybeSingle(),
    ]);
    const prenom = moi?.prenom || t('likes.someone');
    const nomCadeau = cat?.nom ?? 'Cadeau';
    const icon = imageCadeau(cat?.icone, 192);
    const pour = user.id;
    after(() => pousser(c.de_id, 'likes', (l) => ({
      titre: 'Love Infinity',
      corps: l === 'en' ? `${prenom} says thanks for your gift: ${nomCadeau} 🌸` : `${prenom} te dit merci pour ton cadeau : ${nomCadeau} 🌸`,
      url: `/profil/${pour}`,
      tag: 'merci',
      ...(icon ? { icon } : {}),
    }), `merci:${p.data.id}`));
  }
  return NextResponse.json({ ok: true, deja: !nouveau });
}
