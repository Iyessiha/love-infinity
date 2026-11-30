'use client';
import { useEffect, useState } from 'react';
import { useT } from '@/components/I18n';

type Prefs = { messages: boolean; likes: boolean; sorties: boolean; compte: boolean };
const CATS: { k: keyof Prefs; l: string }[] = [
  { k: 'messages', l: 'nt.messages' }, { k: 'likes', l: 'nt.likes' }, { k: 'sorties', l: 'nt.sorties' }, { k: 'compte', l: 'nt.compte' },
];
const CLE = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? '';

function cleBinaire(b64: string) {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

/** Réglages des notifications push : activer sur cet appareil + choisir les familles. */
export function NotifReglages() {
  const t = useT();
  const [etat, setEtat] = useState<'chargement' | 'indispo' | 'refuse' | 'off' | 'on'>('chargement');
  const [prefs, setPrefs] = useState<Prefs>({ messages: true, likes: true, sorties: true, compte: true });
  const [occupe, setOccupe] = useState(false);
  const [msg, setMsg] = useState<string>();

  useEffect(() => {
    (async () => {
      if (!CLE || !('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return setEtat('indispo');
      if (Notification.permission === 'denied') return setEtat('refuse');
      try {
        const reg = await navigator.serviceWorker.register('/sw.js');
        const sub = await reg.pushManager.getSubscription();
        setEtat(sub && Notification.permission === 'granted' ? 'on' : 'off');
        const r = await fetch('/api/push/prefs'); const j = await r.json().catch(() => null);
        if (j?.prefs) setPrefs(j.prefs);
      } catch { setEtat('indispo'); }
    })();
  }, []);

  async function activer() {
    setOccupe(true); setMsg(undefined);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') { setEtat(perm === 'denied' ? 'refuse' : 'off'); return; }
      const reg = await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: cleBinaire(CLE) }));
      const r = await fetch('/api/push/abonner', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(sub.toJSON()) });
      if (!r.ok) throw new Error();
      setEtat('on');
      void fetch('/api/push/test', { method: 'POST' }).catch(() => undefined);
    } catch { setMsg(t('nt.err')); } finally { setOccupe(false); }
  }

  async function desactiver() {
    setOccupe(true); setMsg(undefined);
    try {
      const reg = await navigator.serviceWorker.getRegistration('/sw.js');
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await fetch('/api/push/abonner', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint }) });
        await sub.unsubscribe();
      }
      setEtat('off');
    } catch { setMsg(t('nt.err')); } finally { setOccupe(false); }
  }

  async function regler(k: keyof Prefs) {
    const nv = { ...prefs, [k]: !prefs[k] };
    setPrefs(nv);
    const r = await fetch('/api/push/prefs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ [k]: nv[k] }) });
    if (!r.ok) setPrefs(prefs);
  }

  return (
    <section className="reglage">
      <h2>{t('nt.title')} <span className="small">· {etat === 'on' ? t('nt.on') : t('nt.off')}</span></h2>
      <p>{t('nt.p')}</p>
      {etat === 'indispo' && <p className="small">{t('nt.indispo')}</p>}
      {etat === 'refuse' && <p className="small">{t('nt.refuse')}</p>}
      {(etat === 'off') && <button type="button" className="cta ghost" disabled={occupe} onClick={() => void activer()}>{t('nt.enable')}</button>}
      {etat === 'on' && (
        <>
          <div className="col" style={{ gap: 8, margin: '10px 0' }}>
            {CATS.map((c) => (
              <label key={c.k} style={{ display: 'flex', gap: 10, alignItems: 'center', fontWeight: 700 }}>
                <input type="checkbox" checked={prefs[c.k]} onChange={() => void regler(c.k)} style={{ width: 20, height: 20 }} />
                {t(c.l)}
              </label>
            ))}
          </div>
          <button type="button" className="cta ghost" disabled={occupe} onClick={() => void desactiver()}>{t('nt.disable')}</button>
        </>
      )}
      {msg && <div className="erreur" role="alert">{msg}</div>}
    </section>
  );
}
