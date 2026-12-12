'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase/client';

const MEMBRE = /^\/(decouvrir|fil|likes|matchs|moi|vip|abonnement|profil)(\/|$)/;
export const CLE_SONS = 'li-sons';

export type NomSon = 'message' | 'match' | 'fleur' | 'react' | 'cadeau' | 'gain';
const audios = new Map<NomSon, HTMLAudioElement>();

/**
 * Sons dans l'application (quand elle est ouverte) : un nouveau message, un nouveau match, et sur le Fil
 * (fleur posée, réaction, cadeau envoyé ou reçu). Désactivables dans les réglages (avec les vibrations).
 */
export function jouer(nom: NomSon) {
  try {
    if (localStorage.getItem(CLE_SONS) === 'off') return;
    let a = audios.get(nom);
    if (!a) { a = new Audio(`/sons/${nom}.wav`); a.preload = 'auto'; audios.set(nom, a); }
    a.currentTime = 0;
    void a.play().catch(() => undefined);
  } catch { /* son bloqué par le navigateur */ }
}

/** Vibration courte (Android / Chrome) ; suit le même réglage que les sons. Inexistante ailleurs : sans effet. */
export function vibrer(pattern: number | number[]) {
  try {
    if (localStorage.getItem(CLE_SONS) === 'off') return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(pattern);
  } catch { /* API absente ou bloquée */ }
}

export function SonsApp() {
  const path = usePathname();
  const estMembre = MEMBRE.test(path);

  useEffect(() => {
    if (!estMembre) return;
    const sb = supabaseBrowser();
    let ch: ReturnType<typeof sb.channel> | null = null;
    let annule = false;

    (async () => {
      const { data: { user } } = await sb.auth.getUser();
      if (!user || annule) return;
      const moi = user.id;
      const nom = `sons-${moi}`;
      const existants = sb.getChannels().filter((x) => x.topic === `realtime:${nom}`);
      if (existants.length) await Promise.all(existants.map((x) => sb.removeChannel(x)));
      if (annule) return;

      ch = sb.channel(nom)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (p) => {
          const m = p.new as { sender_id: string; match_id: string; cadeau_id?: string | null };
          if (m.sender_id === moi) return;
          // Un message-cadeau a son propre son (pièce, joué par CadeauxRecusApp) : pas de « message » par-dessus.
          if (m.cadeau_id) return;
          // Pas de son si la conversation est déjà ouverte à l'écran.
          if (window.location.pathname.startsWith(`/matchs/${m.match_id}`)) return;
          jouer('message');
        })
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'matches' }, () => jouer('match'))
        .subscribe();
    })();

    return () => { annule = true; if (ch) void sb.removeChannel(ch); };
  }, [estMembre]);

  return null;
}
