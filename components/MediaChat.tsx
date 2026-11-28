'use client';
import { useEffect, useRef, useState } from 'react';
import { PauseIcon, PlayIcon, XIcon } from '@/components/Icons';
import { supabaseBrowser } from '@/lib/supabase/client';
import { useT } from '@/components/I18n';

const sb = () => supabaseBrowser();
const fmt = (ms: number) => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

async function signer(path: string) {
  const { data } = await sb().storage.from('chat').createSignedUrl(path, 3600);
  return data?.signedUrl ?? null;
}

/** Note vocale : lecture/pause, barre de progression, durée. L'URL signée n'est demandée qu'au premier appui. */
export function Vocal({ path, ms }: { path: string; ms: number }) {
  const t = useT();
  const audio = useRef<HTMLAudioElement | null>(null);
  const [lit, setLit] = useState(false);
  const [pos, setPos] = useState(0);
  const [err, setErr] = useState(false);
  useEffect(() => () => { audio.current?.pause(); }, []);
  async function basculer(e: React.MouseEvent) {
    e.stopPropagation();
    if (!audio.current) {
      const url = await signer(path);
      if (!url) return setErr(true);
      const a = new Audio(url);
      a.ontimeupdate = () => setPos(a.currentTime * 1000);
      a.onended = () => { setLit(false); setPos(0); };
      a.onerror = () => { setErr(true); setLit(false); };
      audio.current = a;
    }
    if (audio.current.paused) { try { await audio.current.play(); setLit(true); } catch { setErr(true); } } else { audio.current.pause(); setLit(false); }
  }
  const pct = Math.min(100, (pos / Math.max(ms, 1)) * 100);
  return (
    <div className="vocal">
      <button type="button" onClick={basculer} aria-label={t(lit ? 'chat.pause' : 'chat.play')}>{lit ? <PauseIcon /> : <PlayIcon />}</button>
      <div className="vocal-barre" aria-hidden="true"><i style={{ width: `${pct}%` }} /></div>
      <span>{err ? t('chat.audioErr') : fmt(lit || pos ? pos : ms)}</span>
    </div>
  );
}

/** Photo : miniature ; un appui l'ouvre en grand. */
export function PhotoChat({ path }: { path: string }) {
  const t = useT();
  const [url, setUrl] = useState<string | null>(null);
  const [grand, setGrand] = useState(false);
  useEffect(() => { let ok = true; signer(path).then((u) => { if (ok) setUrl(u); }); return () => { ok = false; }; }, [path]);
  useEffect(() => {
    if (!grand) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setGrand(false); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [grand]);
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url ? <img className="photo-chat" src={url} alt={t('chat.photo')} onClick={(e) => { e.stopPropagation(); setGrand(true); }} /> : <div className="photo-chat vide-ph" />}
      {grand && url && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label={t('chat.photo')} onClick={(e) => { e.stopPropagation(); setGrand(false); }}>
          <button type="button" aria-label={t('fiche.close')} onClick={() => setGrand(false)}><XIcon size={22} /></button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt={t('chat.photo')} />
        </div>
      )}
    </>
  );
}

/** Réduit une photo à 1280 px max en JPEG avant l'envoi. */
export async function reduirePhoto(f: File): Promise<Blob> {
  const bmp = await createImageBitmap(f);
  const k = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((ok, ko) => c.toBlob((b) => (b ? ok(b) : ko(new Error('canvas'))), 'image/jpeg', 0.82));
}

/** Choisit un format d'enregistrement pris en charge (webm/opus sur Chrome, mp4 sur Safari). */
export function formatAudio(): { mime: string; ext: string } | null {
  if (typeof MediaRecorder === 'undefined') return null;
  for (const [mime, ext] of [['audio/webm;codecs=opus', 'webm'], ['audio/webm', 'webm'], ['audio/mp4', 'm4a'], ['audio/ogg;codecs=opus', 'ogg']] as const) {
    if (MediaRecorder.isTypeSupported(mime)) return { mime, ext };
  }
  return null;
}
