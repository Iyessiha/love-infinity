'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase/client';

const MEMBRE = /^\/(decouvrir|fil|likes|matchs|moi|vip|abonnement|profil)(\/|$)/;

/** Signale ma présence (en ligne) aux autres membres, tant que l'app est ouverte et que je n'ai pas désactivé ça dans mes réglages. */
export function PresenceApp() {
  const path = usePathname();

  useEffect(() => {
    if (!MEMBRE.test(path)) return;
    const sb = supabaseBrowser();
    let ch: ReturnType<typeof sb.channel> | null = null;
    let annule = false;

    (async () => {
      const { data: { user } } = await sb.auth.getUser();
      if (!user || annule) return;
      const { data: p } = await sb.from('profiles').select('presence_visible').eq('id', user.id).maybeSingle();
      if (p?.presence_visible === false || annule) return;
      ch = sb.channel('presence-global', { config: { presence: { key: user.id } } });
      ch.subscribe((statut) => { if (statut === 'SUBSCRIBED' && ch) void ch.track({ depuis: Date.now() }); });
    })();

    return () => { annule = true; if (ch) sb.removeChannel(ch); };
  }, [path]);

  return null;
}
