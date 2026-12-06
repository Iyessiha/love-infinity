'use client';
import { supabaseBrowser } from '@/lib/supabase/client';

/**
 * Compteurs de la barre du bas (RPC `compteurs_nav`, migration 0066) : likes reçus, messages non lus,
 * notifications non lues de la cloche (hors catégorie « messages », déjà comptées une fois par les conversations).
 */
export type Compteurs = { likes: number; non_lus: number; notifications: number };
export const COMPTEURS_VIDES: Compteurs = { likes: 0, non_lus: 0, notifications: 0 };
/** Pastille de l'icône « Messages » : conversations non lues + notifications non lues — une notification reçue (like, cadeau, certification…) se voit sur l'icône, pas seulement dans la cloche. */
export const pastilleMessages = (c: Compteurs) => (c.non_lus ?? 0) + (c.notifications ?? 0);

/** Événement fenêtre : « les compteurs ont changé, rafraîchis » (cloche ouverte, conversation lue…). */
export const EVT_NOTIFS = 'li-notifs';
/** Message du service worker à ses pages quand un push arrive (public/sw.js). */
const MSG_PUSH = 'li-notif';

const ecouteurs = new Set<(c: Compteurs) => void>();
let minuteur: ReturnType<typeof setInterval> | undefined;

/** Pastille de l'icône sur l'écran d'accueil (app installée, Android/Chrome ; iOS ne la propose pas aux web apps) : le nombre de nouveautés, ou rien. */
async function majPastilleApp(c: Compteurs) {
  const nav = navigator as Navigator & { setAppBadge?: (n?: number) => Promise<void>; clearAppBadge?: () => Promise<void> };
  if (!nav.setAppBadge || !nav.clearAppBadge) return;
  const n = c.likes + pastilleMessages(c);
  try {
    if (n > 0) await nav.setAppBadge(n);
    else await nav.clearAppBadge();
  } catch { /* hors app installée : l'API refuse, on n'insiste pas */ }
}

export async function rafraichirCompteurs(): Promise<void> {
  if (document.visibilityState === 'hidden') return;
  const { data } = await supabaseBrowser().rpc('compteurs_nav');
  const c = (data ?? [])[0] as Partial<Compteurs> | undefined;
  if (!c) return;
  const n: Compteurs = { likes: c.likes ?? 0, non_lus: c.non_lus ?? 0, notifications: c.notifications ?? 0 };
  ecouteurs.forEach((f) => f(n));
  void majPastilleApp(n);
}

const surVisible = () => { if (document.visibilityState === 'visible') void rafraichirCompteurs(); };
const surPush = (e: MessageEvent) => { if (e.data?.type === MSG_PUSH) void rafraichirCompteurs(); };

/** À appeler quand on sait que les compteurs ont bougé (cloche ouverte, conversation lue) : la pastille suit tout de suite. */
export const prevenirChangement = () => window.dispatchEvent(new Event(EVT_NOTIFS));

/**
 * S'abonner aux compteurs : valeur rafraîchie toutes les 30 s, au retour sur l'application, à la réception d'un
 * push (message du service worker) et à chaque `prevenirChangement()`. Renvoie la fonction de désabonnement.
 */
export function abonnerCompteurs(f: (c: Compteurs) => void): () => void {
  ecouteurs.add(f);
  if (!minuteur) {
    minuteur = setInterval(() => void rafraichirCompteurs(), 30000);
    document.addEventListener('visibilitychange', surVisible);
    window.addEventListener(EVT_NOTIFS, surVisible);
    navigator.serviceWorker?.addEventListener('message', surPush);
  }
  return () => {
    ecouteurs.delete(f);
    if (!ecouteurs.size && minuteur) {
      clearInterval(minuteur);
      minuteur = undefined;
      document.removeEventListener('visibilitychange', surVisible);
      window.removeEventListener(EVT_NOTIFS, surVisible);
      navigator.serviceWorker?.removeEventListener('message', surPush);
    }
  };
}
