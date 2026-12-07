import { getT } from '@/lib/lang';
import { NextResponse, after } from 'next/server';
import { emailMatch } from '@/lib/email';
import { pousser } from '@/lib/push';
import { imageCadeau } from '@/lib/cadeaux';
import { z } from 'zod';
import { supabaseServer } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

const Body = z.object({ to: z.string().uuid(), cadeau: z.string().uuid(), message: z.string().trim().max(120).optional() });
const rep = (status: number, body: Record<string, unknown>) => NextResponse.json(body, { status });

/**
 * Like accompagné d'un cadeau d'attention (Découvrir). Un seul appel RPC atomique : le swipe déclenche les règles
 * habituelles (compte actif, compatibilité, 5 likes/jour, match) puis le cadeau est débité ; si le cadeau est refusé,
 * le like est annulé. Réponse du même shape que `/api/swipe` (+ `cadeau`), pour que la pile avance de la même façon.
 */
export async function POST(req: Request) {
  const t = await getT();
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return rep(401, { ok: false, message: t('err.login') });

  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return rep(400, { ok: false, message: t('err.badreq') });

  const { data, error } = await supabase.rpc('aimer_avec_cadeau', { p_pour: p.data.to, p_cadeau: p.data.cadeau, p_message: p.data.message || null });
  if (error) {
    const code = error.message ?? '';
    if (code.includes('limite_likes')) return rep(429, { ok: false, code: 'limite', message: t('err.likes') });
    if (code.includes('verification_requise')) return rep(403, { ok: false, message: t('err.verifmsg') });
    if (code.includes('compte_inactif')) return rep(403, { ok: false, message: t('err.inactive') });
    if (code.includes('indisponible') || code.includes('bloque')) return rep(400, { ok: false, message: t('err.gone') });
    if (code === 'solde_insuffisant') return rep(400, { ok: false, code, message: t('fil.giftNoBalance') });
    if (code === 'limite_cadeaux' || code === 'plafond_atteint') return rep(400, { ok: false, code, message: t('fil.giftLimit') });
    if (code === 'cadeau_deja_envoye') return rep(400, { ok: false, code, message: t('pile.giftDeja') });
    if (code === 'deja_swipe') return rep(400, { ok: false, code, message: t('pile.giftDejaSwipe') });
    if (code === 'certification_requise') return rep(403, { ok: false, code, message: t('fil.giftVerif') });
    if (code === 'contact_interdit') return rep(400, { ok: false, code, message: t('e.contact') });
    return rep(400, { ok: false, code, message: t('fil.giftErr') });
  }
  const r = data as { id: string; cadeau_id: string; prix_xof: number; solde_xof: number; match: boolean; matchId: string | null };
  const cible = p.data.to; const matchId = r.matchId; const de = user.id; const cadeauId = r.id;
  const { data: cat } = await supabase.from('cadeaux_catalogue').select('nom, icone').eq('id', r.cadeau_id).maybeSingle();
  const nomCadeau = cat?.nom ?? 'Cadeau';
  const icon = imageCadeau(cat?.icone, 192);

  if (r.match) {
    const { data: moi } = await supabase.from('profiles').select('prenom').eq('id', de).maybeSingle();
    after(async () => {
      const { data: a } = await supabaseAdmin().from('profiles').select('prenom').eq('id', de).maybeSingle();
      await pousser(cible, 'likes', (l) => ({ titre: l === 'en' ? 'It’s a match!' : 'C’est un match !', corps: l === 'en' ? `You and ${a?.prenom ?? 'someone'} like each other.` : `Toi et ${a?.prenom ?? 'quelqu’un'} vous êtes plu.`, url: matchId ? `/matchs/${matchId}` : '/matchs', tag: 'match' }), `match:${matchId ?? de}`);
    });
    after(() => emailMatch(cible, moi?.prenom ?? 'Quelqu’un', matchId));
  } else {
    // Pas de match : une seule notification « likes », qui nomme le cadeau (dédupliquée par `cadeau-like:<id>`).
    after(() => pousser(cible, 'likes', (l) => ({ titre: 'loveinfinity', corps: l === 'en' ? `Someone liked your profile with a gift: ${nomCadeau} 🎁` : `Quelqu’un a aimé ton profil avec un cadeau : ${nomCadeau} 🎁`, url: '/likes', tag: 'like', ...(icon ? { icon } : {}) }), `cadeau-like:${cadeauId}`));
  }
  const { data: restants } = await supabase.rpc('likes_restants');
  return rep(200, { ok: true, match: r.match, matchId, restants, cadeau: { id: cadeauId, prix_xof: r.prix_xof, solde_xof: r.solde_xof } });
}
