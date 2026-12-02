import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { pousser } from '@/lib/push';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;
const H = 3600 * 1000;

/** Tâche horaire : rappels de sorties, vérification de sécurité après la sortie, abonnement bientôt expiré, vues de stories. */
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) return NextResponse.json({ ok: false }, { status: 401 });
  const db = supabaseAdmin();
  const now = Date.now();
  const iso = (ms: number) => new Date(ms).toISOString();
  const stats = { rappels: 0, securite: 0, abo: 0, vues: 0, relances: 0 };

  // 1) Sorties acceptées : rappel 24 h avant et 2 h avant ; vérification de sécurité 2 à 14 h après le début.
  const { data: sorties } = await db.from('sorties').select('id,match_id,lieu,quand').eq('statut', 'accepte').gte('quand', iso(now - 14 * H)).lte('quand', iso(now + 25 * H));
  if (sorties?.length) {
    const { data: ms } = await db.from('matches').select('id,user_a,user_b').in('id', [...new Set(sorties.map((s) => s.match_id))]);
    const par = new Map((ms ?? []).map((m) => [m.id, m]));
    for (const s of sorties) {
      const m = par.get(s.match_id); if (!m) continue;
      const dans = (new Date(s.quand).getTime() - now) / H;
      for (const uid of [m.user_a, m.user_b]) {
        const url = `/matchs/${s.match_id}`;
        if (dans <= 24 && dans > 23) stats.rappels += await pousser(uid, 'sorties', (l) => ({ titre: l === 'en' ? 'Outing tomorrow' : 'Sortie demain', corps: l === 'en' ? 'You have an outing planned tomorrow. Share the plan with a friend.' : 'Tu as une sortie prévue demain. Pense à prévenir un proche.', url, tag: `rappel-${s.id}` }), `rappel24:${s.id}`);
        else if (dans <= 2 && dans > 0) stats.rappels += await pousser(uid, 'sorties', (l) => ({ titre: l === 'en' ? 'Outing in 2 hours' : 'Sortie dans 2 h', corps: l === 'en' ? 'Your outing starts soon. Meet in a public place.' : 'Ta sortie approche. Retrouvez-vous dans un lieu public.', url, tag: `rappel-${s.id}` }), `rappel2:${s.id}`);
        else if (dans <= -2 && dans > -14) stats.securite += await pousser(uid, 'sorties', (l) => ({ titre: l === 'en' ? 'How did it go?' : 'Tout s’est bien passé ?', corps: l === 'en' ? 'Confirm that you are fine, or ask for help.' : 'Confirme que tout va bien, ou demande de l’aide.', url, tag: `bilan-${s.id}` }), `bilan:${s.id}`);
      }
    }
  }

  // 2) Abonnement qui expire dans moins de 3 jours (une seule alerte par échéance).
  const { data: abos } = await db.from('subscriptions').select('user_id,plan,expires_at').gt('expires_at', iso(now)).lte('expires_at', iso(now + 3 * 24 * H));
  for (const a of abos ?? []) {
    stats.abo += await pousser(a.user_id, 'compte', (l) => ({ titre: 'Love Infinity', corps: l === 'en' ? 'Your subscription ends soon. Renew to keep your benefits.' : 'Ton abonnement se termine bientôt. Renouvelle pour garder tes avantages.', url: '/abonnement', tag: 'abo' }), `abo:${a.expires_at}`);
  }

  // 3) Vues de stories : au plus un récapitulatif par jour et par membre.
  const { data: vues } = await db.from('story_vues').select('viewer_id,story_id,vu_le').gte('vu_le', iso(now - 1 * H));
  if (vues?.length) {
    const { data: st } = await db.from('stories').select('id,user_id').in('id', [...new Set(vues.map((v) => v.story_id))]);
    const proprio = new Map((st ?? []).map((s) => [s.id, s.user_id]));
    const nb = new Map<string, number>();
    for (const v of vues) { const u = proprio.get(v.story_id); if (u) nb.set(u, (nb.get(u) ?? 0) + 1); }
    const jour = new Date(now).toISOString().slice(0, 10);
    for (const [uid, n] of nb) {
      stats.vues += await pousser(uid, 'compte', (l) => ({ titre: 'Love Infinity', corps: l === 'en' ? `${n} ${n > 1 ? 'people' : 'person'} viewed your story.` : `${n} ${n > 1 ? 'personnes ont vu' : 'personne a vu'} ta story.`, url: '/moi', tag: 'vues' }), `vues:${jour}`);
    }
  }

  // 4) Relance douce des matchs silencieux (24 à 48 h sans aucun message).
  try {
    const { data: silencieux } = await db
      .from('matches')
      .select('id,user_a,user_b,created_at')
      .is('unmatched_at', null)
      .gte('created_at', iso(now - 48 * H))
      .lte('created_at', iso(now - 24 * H))
      .limit(50);
    if (silencieux?.length) {
      const ids = silencieux.map((m) => m.id);
      const { data: msgs } = await db.from('messages').select('match_id').in('match_id', ids);
      const avecMsg = new Set((msgs ?? []).map((x) => x.match_id));
      for (const m of silencieux) {
        if (avecMsg.has(m.id)) continue;
        for (const uid of [m.user_a, m.user_b]) {
          stats.relances += await pousser(
            uid,
            'messages',
            (l) => ({
              titre: l === 'en' ? 'Your match is waiting ✨' : 'Ton match attend ton premier mot ✨',
              corps: l === 'en' ? 'Break the ice with a quick message or the 2-player game!' : 'Brise la glace avec un petit mot ou le jeu à 2 !',
              url: `/matchs/${m.id}`,
              tag: `relance-${m.id}`,
            }),
            `relance:${m.id}`,
          );
        }
      }
    }
  } catch { /* relance non critique */ }

  // 5) Ménage des clés de dédoublonnage de plus de 10 jours.
  await db.from('notif_envoyees').delete().lt('created_at', iso(now - 10 * 24 * H));
  return NextResponse.json({ ok: true, ...stats });
}
