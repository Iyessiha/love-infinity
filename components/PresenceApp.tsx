'use client';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase/client';

const MEMBRE = /^\/(decouvrir|fil|likes|matchs|moi|vip|abonnement|profil)(\/|$)/;
export const EVT_PRESENCE = 'li-presence';

let enLigneGlobal = new Set<string>();
const ecouteurs = new Set<(ids: Set<string>) => void>();

function publierEnLigne(prochain: Set<string>) {
  enLigneGlobal = prochain;
  ecouteurs.forEach((fn) => fn(prochain));
}

/** Renvoie l'ensemble des identifiants membres actuellement présents en ligne (canal unique partagé). */
export function usePresenceEnLigne(): Set<string> {
  const [ids, setIds] = useState<Set<string>>(() => enLigneGlobal);
  useEffect(() => {
    setIds(enLigneGlobal);
    ecouteurs.add(setIds);
    return () => { ecouteurs.delete(setIds); };
  }, []);
  return ids;
}

/** Signale ma présence aux autres membres et maintient la liste des membres en ligne sur un canal unique. */
export function PresenceApp() {
  const path = usePathname();
  const estMembre = MEMBRE.test(path);

  useEffect(() => {
    if (!estMembre) {
      publierEnLigne(new Set());
      return;
    }
    const sb = supabaseBrowser();
    let ch: ReturnType<typeof sb.channel> | null = null;
    let annule = false;
    let souscrit = false;

    const surReglage = (e: Event) => {
      const visible = Boolean((e as CustomEvent<boolean>).detail);
      if (!ch || !souscrit) return;
      if (visible) void ch.track({ depuis: Date.now() });
      else void ch.untrack();
    };
    window.addEventListener(EVT_PRESENCE, surReglage);

    (async () => {
      const { data: { user } } = await sb.auth.getUser();
      if (!user || annule) return;
      const { data: p } = await sb.from('profiles').select('presence_visible').eq('id', user.id).maybeSingle();
      if (annule) return;
      const visible = p?.presence_visible !== false;

      // Nettoie tout canal résiduel du même nom avant d'attacher les écouteurs (évite l'erreur Realtime après navigation rapide).
      const existants = sb.getChannels().filter((x) => x.topic === 'realtime:presence-global');
      if (existants.length) await Promise.all(existants.map((x) => sb.removeChannel(x)));
      if (annule) return;

      const canal = sb.channel('presence-global', { config: { presence: { key: user.id } } });
      ch = canal;
      const synchroniser = () => {
        if (!annule) publierEnLigne(new Set(Object.keys(canal.presenceState())));
      };
      canal
        .on('presence', { event: 'sync' }, synchroniser)
        .subscribe((statut) => {
          if (annule) return;
          if (statut === 'SUBSCRIBED') {
            souscrit = true;
            synchroniser();
            if (visible) void canal.track({ depuis: Date.now() });
          }
        });
    })();

    return () => {
      annule = true;
      window.removeEventListener(EVT_PRESENCE, surReglage);
      if (ch) void sb.removeChannel(ch);
    };
  }, [estMembre]);

  return null;
}
