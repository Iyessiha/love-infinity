import * as webpush from 'web-push';
import { supabaseAdmin } from '@/lib/supabase/admin';

/** Notifications push (navigateur / PWA). Sans clés VAPID, rien n'est envoyé et rien ne casse. */
export type Categorie = 'messages' | 'likes' | 'sorties' | 'compte';
export type Lang = 'fr' | 'en';
export type Notif = { titre: string; corps: string; url?: string; tag?: string; icon?: string };
type Contenu = Notif | ((l: Lang) => Notif);
export type { Contenu as ContenuNotif };

let pret: boolean | null = null;
function init(): boolean {
  if (pret !== null) return pret;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY; const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return (pret = false);
  webpush.setVapidDetails(process.env.VAPID_SUBJECT ?? 'mailto:contact@loveinfinity.app', pub, priv);
  return (pret = true);
}

/**
 * Envoie une notification à tous les appareils d'un membre, s'il a activé cette catégorie.
 * `cle` : dédoublonnage (la même clé n'est jamais envoyée deux fois à ce membre).
 * `cloche: false` : ne pas journaliser dans la cloche (centre de notifications in-app) — réservé aux messages marketing.
 * Chaque notification est aussi journalisée dans `notifications` (la cloche de Messages), même sans abonnement push :
 * le membre retrouve dans l'application tout ce qui lui a été annoncé.
 * Renvoie le nombre d'appareils atteints.
 */
export async function pousser(userId: string, cat: Categorie, contenu: Contenu, cle?: string, opts?: { cloche?: boolean }): Promise<number> {
  try {
    const db = supabaseAdmin();
    const [{ data: prefs }, { data: prof }] = await Promise.all([
      db.from('notif_prefs').select('messages,likes,sorties,compte').eq('user_id', userId).maybeSingle(),
      db.from('profiles').select('lang').eq('id', userId).maybeSingle(),
    ]);
    if (prefs && prefs[cat] === false) return 0;
    if (cle) {
      const { error } = await db.from('notif_envoyees').insert({ user_id: userId, cle });
      if (error) return 0; // déjà envoyée (clé unique)
    }
    const n = typeof contenu === 'function' ? contenu(prof?.lang === 'en' ? 'en' : 'fr') : contenu;
    if (opts?.cloche !== false) {
      // Silencieux : la cloche est un confort, jamais une raison de faire échouer l'envoi.
      await db.from('notifications').insert({ user_id: userId, cat, titre: (n.titre ?? '').slice(0, 200), corps: (n.corps ?? '').slice(0, 500), url: n.url ?? null, icon: n.icon ?? null, cle: cle ?? null });
    }
    if (!init()) return 0;
    const { data: subs } = await db.from('push_abonnements').select('id,endpoint,p256dh,auth').eq('user_id', userId);
    if (!subs?.length) return 0;
    const charge = JSON.stringify(n);
    let ok = 0;
    await Promise.all(subs.map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, charge, { TTL: 60 * 60 * 12 });
        ok++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await db.from('push_abonnements').delete().eq('id', s.id);
      }
    }));
    return ok;
  } catch { return 0; }
}
