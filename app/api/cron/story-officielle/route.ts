import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

const NB_VIDEOS_STORY = 7; // story_00.mp4 .. story_06.mp4
const NB_VIDEOS_FIL = 5; // fil_00.mp4 .. fil_04.mp4
const MAX_FIL_ACTIFS = 2; // pas plus de 2 posts fil officiels actifs en même temps (évite de saturer le fil)

function jourDeLAnnee(d: Date) {
  const debut = Date.UTC(d.getUTCFullYear(), 0, 0);
  const diff = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - debut;
  return Math.floor(diff / 86400000);
}

/**
 * Appelé une fois par jour par Vercel Cron : publie une story (24h) et, si besoin,
 * un post fil (7 jours) pour le compte officiel loveinfinity, afin de préchauffer
 * les deux fonctionnalités dès le lancement.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return NextResponse.json({ ok: false }, { status: 401 });

  const admin = supabaseAdmin();
  const { data: officiel } = await admin.from('profiles').select('id, en_pause').eq('is_official', true).limit(1).maybeSingle();
  if (!officiel) return NextResponse.json({ ok: true, info: 'aucun_compte_officiel' });
  if (officiel.en_pause) return NextResponse.json({ ok: true, info: 'publication_en_pause' });
  const userId = officiel.id as string;

  const aujourdhui = new Date();
  const jour = jourDeLAnnee(aujourdhui);
  const resultats: Record<string, unknown> = {};

  // --- Story (24h) : une par jour, si aucune story officielle active en ce moment ---
  const { count: storiesActives } = await admin
    .from('stories')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('destination', 'story')
    .gt('expires_at', aujourdhui.toISOString());

  if (!storiesActives) {
    const idx = jour % NB_VIDEOS_STORY;
    const path = `${userId}/story/story_${String(idx).padStart(2, '0')}.mp4`;
    const { error } = await admin.from('stories').insert({
      user_id: userId,
      path,
      kind: 'video',
      destination: 'story',
      legende: null,
    });
    resultats.story = error ? { erreur: error.message } : { publiee: path };
  } else {
    resultats.story = { ignore: 'deja_active' };
  }

  // --- Fil (7 jours) : complète jusqu'à MAX_FIL_ACTIFS posts actifs ---
  const { count: filActifs } = await admin
    .from('stories')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('destination', 'fil')
    .gt('expires_at', aujourdhui.toISOString());

  if ((filActifs ?? 0) < MAX_FIL_ACTIFS) {
    const idx = jour % NB_VIDEOS_FIL;
    const path = `${userId}/fil/fil_${String(idx).padStart(2, '0')}.mp4`;
    const { error } = await admin.from('stories').insert({
      user_id: userId,
      path,
      kind: 'video',
      destination: 'fil',
      expires_at: new Date(aujourdhui.getTime() + 7 * 86400000).toISOString(),
      legende: null,
    });
    resultats.fil = error ? { erreur: error.message } : { publiee: path };
  } else {
    resultats.fil = { ignore: 'quota_atteint' };
  }

  return NextResponse.json({ ok: true, ...resultats });
}
