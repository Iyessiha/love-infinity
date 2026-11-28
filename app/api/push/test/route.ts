import { NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';
import { pousser } from '@/lib/push';

/** Envoie une notification d'essai à tous les appareils du membre connecté. */
export async function POST() {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  const n = await pousser(user.id, 'compte', (l) => ({ titre: 'Love Infinity', corps: l === 'en' ? 'Notifications are on. You will be told about messages, likes and outings.' : 'Les notifications sont actives. Tu seras prévenu(e) des messages, likes et sorties.', url: '/moi/parametres', tag: 'test' }));
  return NextResponse.json({ ok: true, appareils: n });
}
