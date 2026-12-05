import { NextResponse, after } from 'next/server';
import { z } from 'zod';
import { supabaseServer } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { pousser } from '@/lib/push';

const Body = z.object({ matchId: z.string().uuid(), kind: z.enum(['message', 'sortie', 'cadeau']), cadeauId: z.string().uuid().optional() });

/**
 * Appelée par le navigateur après l'envoi d'un message, d'une proposition de sortie ou d'un cadeau en conversation :
 * prévient l'autre membre (sans jamais envoyer le contenu du message).
 */
export async function POST(req: Request) {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ ok: false }, { status: 400 });
  const { data: m } = await supabase.from('matches').select('user_a,user_b').eq('id', p.data.matchId).maybeSingle(); // RLS : seulement mes matchs
  if (!m) return NextResponse.json({ ok: false }, { status: 403 });
  const autre = m.user_a === user.id ? m.user_b : m.user_a;
  const { data: moi } = await supabase.from('profiles').select('prenom').eq('id', user.id).maybeSingle();
  const nom = moi?.prenom ?? '';
  const url = `/matchs/${p.data.matchId}`;
  const seau = Math.floor(Date.now() / (10 * 60 * 1000)); // au plus une alerte « message » par conversation toutes les 10 min
  after(async () => {
    const { data: bloc } = await supabaseAdmin().from('blocks').select('blocker').or(`and(blocker.eq.${user.id},blocked.eq.${autre}),and(blocker.eq.${autre},blocked.eq.${user.id})`).limit(1);
    if (bloc?.length) return;
    if (p.data.kind === 'message') {
      await pousser(autre, 'messages', (l) => ({ titre: nom || 'Love Infinity', corps: l === 'en' ? 'Sent you a new message' : 'Tu as reçu un nouveau message', url, tag: `msg-${p.data.matchId}` }), `msg:${p.data.matchId}:${seau}`);
    } else if (p.data.kind === 'cadeau' && p.data.cadeauId) {
      // Cadeau offert dans la conversation : une alerte par cadeau, jamais le contenu du mot d'accompagnement.
      await pousser(autre, 'messages', (l) => ({ titre: nom || 'Love Infinity', corps: l === 'en' ? 'Sent you a gift in your conversation 🎁' : 'T’a offert un cadeau dans votre conversation 🎁', url, tag: `msg-${p.data.matchId}` }), `cadeaumsg:${p.data.cadeauId}`);
    } else {
      await pousser(autre, 'sorties', (l) => ({ titre: nom || 'Love Infinity', corps: l === 'en' ? 'Suggested an outing. Open the chat to answer.' : 'Te propose une sortie. Ouvre la discussion pour répondre.', url, tag: `sortie-${p.data.matchId}` }), `sortie:${p.data.matchId}:${seau}`);
    }
  });
  return NextResponse.json({ ok: true });
}
