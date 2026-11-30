'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase/client';

const MEMBRE = /^\/(decouvrir|fil|likes|matchs|moi|vip|abonnement|profil)(\/|$)/;
export const CLE_SONS = 'li-sons';

/** Sons dans l'application (quand elle est ouverte) : un nouveau message ou un nouveau match. Désactivable dans les réglages. */
export function jouer(nom: 'message' | 'match') {
  try {
    if (localStorage.getItem(CLE_SONS) === 'off') return;
    void new Audio(`/sons/${nom}.wav`).play().catch(() => undefined);
  } catch { /* son bloqué par le navigateur */ }
}

export function SonsApp() {
  const path = usePathname();

  useEffect(() => {
    if (!MEMBRE.test(path)) return;
    const sb = supabaseBrowser();
    let ch: ReturnType<typeof sb.channel> | null = null;
    let annule = false;

    (async () => {
      const { data: { user } } = await sb.auth.getUser();
      if (!user || annule) return;
      const moi = user.id;
      ch = sb.channel(`sons-${moi}`)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (p) => {
          const m = p.new as { sender_id: string; match_id: string };
          if (m.sender_id === moi) return;
          // Pas de son si la conversation est déjà ouverte à l'écran.
          if (window.location.pathname.startsWith(`/matchs/${m.match_id}`)) return;
          jouer('message');
        })
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'matches' }, () => jouer('match'))
        .subscribe();
    })();

    return () => { annule = true; if (ch) void sb.removeChannel(ch); };
  }, [path]);

  return null;
}
