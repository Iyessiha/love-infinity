import { NextResponse, after } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';
import { pousser } from '@/lib/push';

export const dynamic = 'force-dynamic';

type Cible = { match_id: string; autre_id: string };

/**
 * Appelée par le navigateur quand un membre ouvre une session : annonce « je suis en ligne » à mes matchs.
 * La RPC `matchs_a_prevenir_en_ligne` décide seule qui prévenir (au plus une annonce par membre et par 24 h, matchs
 * actifs qui ne m'ont pas écrit depuis 24 h, jamais si je masque ma présence) ; chaque destinataire reçoit une seule
 * push par jour et par conversation (clé `enligne:<match>:<jour>`), avec un lien direct vers la conversation.
 */
export async function POST() {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  const { data: moi } = await supabase.from('profiles').select('prenom').eq('id', user.id).maybeSingle();
  const nom = moi?.prenom ?? '';
  const { data } = await supabase.rpc('matchs_a_prevenir_en_ligne');
  const cibles = (data ?? []) as Cible[];
  if (cibles.length) {
    const jour = new Date().toISOString().slice(0, 10);
    after(async () => {
      await Promise.all(cibles.map(({ match_id, autre_id }) => pousser(autre_id, 'messages', (l) => ({
        titre: nom || 'Love Infinity',
        corps: l === 'en' ? `${nom || 'Your match'} is online — go say hi 💬` : `${nom || 'Ton match'} est en ligne, va lui écrire 💬`,
        url: `/matchs/${match_id}`,
        tag: `msg-${match_id}`,
      }), `enligne:${match_id}:${jour}`)));
    });
  }
  return NextResponse.json({ ok: true, prevus: cibles.length });
}
