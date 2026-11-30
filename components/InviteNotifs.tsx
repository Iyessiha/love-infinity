'use client';
import { useEffect, useState } from 'react';

const CLE = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? '';
const MASQUE = 'li-notif-invite-masque';
const langue = () => (typeof document !== 'undefined' && document.documentElement.lang?.startsWith('en') ? 'en' : 'fr') as 'fr' | 'en';
const TXT = {
  fr: { titre: 'Ne rate aucun match', sous: 'Active les alertes : tu verras une pastille sur l’application quand il se passe quelque chose sur ton compte.', activer: 'Activer les alertes', plus: 'Plus tard' },
  en: { titre: 'Don’t miss a match', sous: 'Turn on alerts: you’ll see a badge on the app when something happens on your account.', activer: 'Turn on alerts', plus: 'Later' },
};

function cleBinaire(b64: string) {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

/** Demande les notifications au bon moment (ici, sur la page des matchs), pas à l'installation. */
export function InviteNotifs() {
  const [visible, setVisible] = useState(false);
  const [occupe, setOccupe] = useState(false);
  const [l, setL] = useState<'fr' | 'en'>('fr');

  useEffect(() => {
    setL(langue());
    try {
      const masque = Number(localStorage.getItem(MASQUE) ?? 0);
      const pas = Date.now() - masque < 14 * 86400000;
      setVisible(!pas && 'Notification' in window && Notification.permission === 'default' && Boolean(CLE) && 'serviceWorker' in navigator);
    } catch { setVisible(false); }
  }, []);

  const fermer = () => { setVisible(false); try { localStorage.setItem(MASQUE, String(Date.now())); } catch { /* stockage bloqué */ } };

  async function activer() {
    setOccupe(true);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') return fermer();
      const reg = await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: cleBinaire(CLE) }));
      await fetch('/api/push/abonner', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(sub.toJSON()) });
      setVisible(false);
    } catch {
      fermer();
    } finally {
      setOccupe(false);
    }
  }

  if (!visible) return null;
  const T = TXT[l];
  return (
    <section className="card col" style={{ gap: 10, margin: '0 16px 12px' }} aria-labelledby="h-notif">
      <h2 id="h-notif" style={{ margin: 0, fontSize: 17 }}>{T.titre}</h2>
      <p className="small" style={{ margin: 0 }}>{T.sous}</p>
      <div className="row" style={{ gap: 10 }}>
        <button className="btn gold" style={{ flex: 1 }} onClick={activer} disabled={occupe}>{T.activer}</button>
        <button className="btn ghost" style={{ flex: 1 }} onClick={fermer}>{T.plus}</button>
      </div>
    </section>
  );
}
