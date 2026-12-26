import { getT } from '@/lib/lang';
import { NextResponse, after } from 'next/server';
import { emailMatch } from '@/lib/email';
import { pousser } from '@/lib/push';
import { interrupteurs } from '@/lib/reactivation';
import { LIKE_RECU } from '@/lib/reactivationTextes';
import { z } from 'zod';
import { supabaseServer } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

const Body = z.object({ to: z.string().uuid(), action: z.enum(['like', 'pass']), note: z.string().trim().max(280).optional() });
const rep = (status: number, body: Record<string, unknown>) => NextResponse.json(body, { status });

/** Like ou passe. Les règles (compte actif, compatibilité, blocage, limite de 5 likes) sont appliquées par la base. */
export async function POST(req: Request) {
  const t = await getT();
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return rep(401, { ok: false, message: t('err.login') });

  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return rep(400, { ok: false, message: t('err.badreq') });

  const { error } = await supabase.from('swipes').insert({ from_user: user.id, to_user: p.data.to, action: p.data.action, note: p.data.action === 'like' && p.data.note ? p.data.note : null });
  if (error) {
    if (error.message.includes('limite_likes')) return rep(429, { ok: false, code: 'limite', message: t('err.likes') });
    if (error.message.includes('verification_requise')) return rep(403, { ok: false, message: t('err.verifmsg') });
    if (error.message.includes('compte_inactif')) return rep(403, { ok: false, message: t('err.inactive') });
    if (error.code === '23505') return rep(200, { ok: true, match: false });
    return rep(400, { ok: false, message: t('err.gone') });
  }

  let match = false;
  let matchId: string | null = null;
  if (p.data.action === 'like') {
    const [a, b] = [user.id, p.data.to].sort();
    const { data } = await supabase.from('matches').select('id').eq('user_a', a).eq('user_b', b).maybeSingle();
    match = Boolean(data);
    matchId = data?.id ?? null;
    const cible0 = p.data.to; const mid0 = matchId; const de = user.id;
    if (!match) {
      after(async () => {
        const { like } = await interrupteurs(supabaseAdmin());
        await pousser(cible0, 'likes', (l) => ({ titre: 'loveinfinity', corps: like ? LIKE_RECU[l] : l === 'en' ? 'Someone liked your profile.' : 'Quelqu’un a aimé ton profil.', url: '/likes', tag: 'like' }), `like:${de}`);
      });
    }
    if (match) {
      after(async () => {
        const { data: a } = await supabaseAdmin().from('profiles').select('prenom').eq('id', de).maybeSingle();
        await pousser(cible0, 'likes', (l) => ({ titre: l === 'en' ? 'It’s a match!' : 'C’est un match !', corps: l === 'en' ? `You and ${a?.prenom ?? 'someone'} like each other.` : `Toi et ${a?.prenom ?? 'quelqu’un'} vous êtes plu.`, url: mid0 ? `/matchs/${mid0}` : '/matchs', tag: 'match' }), `match:${mid0 ?? de}`);
      });
      const { data: moi } = await supabase.from('profiles').select('prenom').eq('id', user.id).maybeSingle();
      const cible = p.data.to; const mid = matchId;
      after(() => emailMatch(cible, moi?.prenom ?? 'Quelqu’un', mid));
    }
  }
  const { data: restants } = await supabase.rpc('likes_restants');
  return rep(200, { ok: true, match, matchId, restants });
}
