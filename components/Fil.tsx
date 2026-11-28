'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { supabaseBrowser } from '@/lib/supabase/client';
import { useT } from '@/components/I18n';
import { SwitchFil } from '@/components/SwitchFil';
import { PublierFil } from '@/components/PublierFil';
import { HeartIcon, ShieldIcon } from '@/components/Icons';
import type { StoryItem } from '@/components/Stories';

export type ItemFil = StoryItem & { user_id: string; prenom: string; est_moi: boolean; niveau: number };
export type Annonce = { id: string; annonceur: string; titre: string; texte: string | null; media_url: string; media_kind: 'photo' | 'video'; lien: string; cta: string };
type Entree = { type: 'story'; it: ItemFil } | { type: 'pub'; a: Annonce };

const MOTIFS = ['contenu_inapproprie', 'harcelement', 'faux_profil', 'arnaque', 'mineur'] as const;
const CLE: Record<string, string> = { contenu_inapproprie: 'fil.r.contenu', harcelement: 'fil.r.harc', faux_profil: 'fil.r.faux', arnaque: 'fil.r.arnaque', mineur: 'fil.r.mineur' };
const PAS_PUB = 5;

function depuis(d: string, t: ReturnType<typeof useT>) {
  const h = Math.max(0, Math.floor((Date.now() - new Date(d).getTime()) / 3600000));
  return h < 1 ? t('fil.now') : t('fil.ago', { h });
}

export function Fil({ items, annonces, debut }: { items: ItemFil[]; annonces: Annonce[]; debut?: string }) {
  const t = useT();
  const entrees: Entree[] = [];
  items.forEach((it, i) => {
    entrees.push({ type: 'story', it });
    if (annonces.length && (i + 1) % PAS_PUB === 0) entrees.push({ type: 'pub', a: annonces[Math.floor(i / PAS_PUB) % annonces.length] });
  });
  const conteneur = useRef<HTMLDivElement>(null);
  const [actif, setActif] = useState(0);
  const [muet, setMuet] = useState(true);
  const [likes, setLikes] = useState<Set<string>>(new Set());
  const [info, setInfo] = useState<{ msg: string; lien?: string }>();
  const [signal, setSignal] = useState<ItemFil | null>(null);
  const [cache, setCache] = useState<Set<string>>(new Set());
  const visibles = entrees.filter((e) => e.type === 'pub' || !cache.has(e.it.user_id));
  const router = useRouter();
  const [suppr, setSuppr] = useState<string | null>(null);
  const vus = useRef<Set<string>>(new Set());

  useEffect(() => {
    const el = conteneur.current;
    if (!el) return;
    const obs = new IntersectionObserver((ls) => {
      for (const l of ls) if (l.isIntersecting && l.intersectionRatio >= 0.65) setActif(Number((l.target as HTMLElement).dataset.i));
    }, { root: el, threshold: [0.65] });
    el.querySelectorAll('[data-i]').forEach((n) => obs.observe(n));
    return () => obs.disconnect();
  }, [visibles.length]);

  // Arrivée depuis un anneau de story : on ouvre le Fil sur la première publication de cet auteur.
  useEffect(() => {
    const el = conteneur.current;
    if (!el || !debut) return;
    const idx = visibles.findIndex((e) => e.type === 'story' && e.it.user_id === debut);
    if (idx > 0) { el.scrollTop = idx * el.clientHeight; setActif(idx); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    conteneur.current?.querySelectorAll('video').forEach((v) => {
      const i = Number((v.closest('[data-i]') as HTMLElement | null)?.dataset.i);
      v.muted = muet;
      if (i === actif) void v.play().catch(() => undefined); else { v.pause(); }
    });
    const e = visibles[actif];
    if (!e || vus.current.has(e.type === 'story' ? e.it.id : e.a.id)) return;
    const sb = supabaseBrowser();
    if (e.type === 'story') { vus.current.add(e.it.id); if (!e.it.est_moi) void sb.rpc('marquer_story_vue', { p_story: e.it.id }).then(() => undefined); }
    else { vus.current.add(e.a.id); void sb.rpc('compter_annonce', { p_id: e.a.id, p_type: 'vue' }).then(() => undefined); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actif, muet]);

  async function supprimer(it: ItemFil) {
    if (suppr !== it.id) { setSuppr(it.id); return; }
    const sb = supabaseBrowser();
    await sb.from('stories').delete().eq('id', it.id);
    if (it.path) await sb.storage.from(it.kind === 'video' ? 'clips' : 'photos').remove([it.path]);
    setSuppr(null); router.refresh();
  }

  async function aimer(it: ItemFil) {
    setInfo(undefined);
    try {
      const r = await fetch('/api/swipe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ to: it.user_id, action: 'like' }) });
      const j = await r.json();
      if (!j.ok) return setInfo({ msg: j.message ?? t('c.actionErr'), lien: j.code === 'limite' ? '/abonnement' : undefined });
      setLikes((x) => new Set(x).add(it.user_id));
      setInfo(j.match ? { msg: t('st.match', { name: it.prenom }), lien: j.matchId ? `/matchs/${j.matchId}` : '/matchs' } : { msg: t('fil.liked', { name: it.prenom }) });
    } catch { setInfo({ msg: t('c.netErr') }); }
  }

  async function envoyerSignal(motif: string) {
    if (!signal) return;
    const { error } = await supabaseBrowser().rpc('signaler', { p_user: signal.user_id, p_reason: motif });
    const id = signal.user_id;
    setSignal(null);
    if (error) return setInfo({ msg: t('fil.reportErr') });
    setCache((c) => new Set(c).add(id));
    setInfo({ msg: t('fil.reported') });
  }

  if (!visibles.length) {
    return (
      <div className="fil-vide">
        <div className="fil-haut"><SwitchFil actif="fil" surFonce /><PublierFil /></div>
        <h1>{t('fil.emptyTitle')}</h1>
        <p>{t('fil.emptyText')}</p>
        <Link className="cta" href="/decouvrir">{t('fil.emptyCta')}</Link>
      </div>
    );
  }

  return (
    <>
      <div className="fil-haut"><SwitchFil actif="fil" surFonce /><PublierFil /></div>
      <div className="fil" ref={conteneur}>
        {visibles.map((e, i) => (
          <section key={e.type === 'story' ? e.it.id : `${e.a.id}-${i}`} className="fil-item" data-i={i}>
            {e.type === 'story' ? (
              <>
                {e.it.kind === 'texte' ? <div className={`fil-texte st-fond f${e.it.fond ?? 0}`}><p>{e.it.texte}</p></div>
                  : e.it.kind === 'video' ? <video src={e.it.url} loop muted={muet} playsInline preload={Math.abs(i - actif) <= 1 ? 'auto' : 'none'} />
                  : /* eslint-disable-next-line @next/next/no-img-element */ <img src={e.it.url} alt="" loading={Math.abs(i - actif) <= 1 ? 'eager' : 'lazy'} />}
                <div className="fil-degrade" />
                <div className="fil-bas">
                  <b>{e.it.prenom}{e.it.niveau >= 2 && <span className="fil-badge"><ShieldIcon size={12} /> {e.it.niveau >= 3 ? t('fil.id') : t('fil.selfie')}</span>}</b>
                  {e.it.legende && <p className="fil-legende">{e.it.legende}</p>}
                  <small>{depuis(e.it.created_at, t)}</small>
                </div>
                {e.it.est_moi && (
                  <div className="fil-rail">
                    <button type="button" className={suppr === e.it.id ? 'on' : ''} aria-label={t('fil.del')} onClick={() => void supprimer(e.it)}>{suppr === e.it.id ? '✓' : '🗑'}</button>
                  </div>
                )}
                {!e.it.est_moi && (
                  <div className="fil-rail">
                    <button type="button" className={likes.has(e.it.user_id) ? 'on' : ''} aria-label={t('fil.like')} aria-pressed={likes.has(e.it.user_id)} onClick={() => aimer(e.it)}><HeartIcon filled={likes.has(e.it.user_id)} size={28} /></button>
                    <button type="button" aria-label={t('fil.write')} onClick={() => aimer(e.it)}><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" /></svg></button>
                    {e.it.kind === 'video' && <button type="button" aria-label={muet ? t('fil.unmute') : t('fil.mute')} onClick={() => setMuet((m) => !m)}>{muet ? '🔇' : '🔊'}</button>}
                    <button type="button" aria-label={t('fil.report')} onClick={() => setSignal(e.it)}>⚑</button>
                  </div>
                )}
              </>
            ) : (
              <>
                {e.a.media_kind === 'video' ? <video src={e.a.media_url} loop muted={muet} playsInline preload="metadata" />
                  : /* eslint-disable-next-line @next/next/no-img-element */ <img src={e.a.media_url} alt="" loading="lazy" />}
                <div className="fil-degrade" />
                <span className="fil-sponsor">{t('fil.sponsored')}</span>
                <div className="fil-bas">
                  <b>{e.a.annonceur}</b>
                  <p>{e.a.titre}</p>
                  {e.a.texte && <small>{e.a.texte}</small>}
                  <a className="fil-ecrire pub" href={e.a.lien} target="_blank" rel="sponsored noopener noreferrer" onClick={() => void supabaseBrowser().rpc('compter_annonce', { p_id: e.a.id, p_type: 'clic' }).then(() => undefined)}>{e.a.cta}</a>
                </div>
              </>
            )}
          </section>
        ))}
      </div>
      {typeof document !== 'undefined' && createPortal(<>
      {info && <div className="fil-info" role="status">{info.msg}{info.lien && <> <Link href={info.lien}>{t('fil.open')}</Link></>}<button type="button" aria-label={t('st.close')} onClick={() => setInfo(undefined)}>×</button></div>}
      {signal && (
        <div className="fil-feuille" role="dialog" aria-modal="true" aria-label={t('fil.report')}>
          <div className="fil-feuille-in">
            <h2>{t('fil.reportTitle', { name: signal.prenom })}</h2>
            {MOTIFS.map((m) => <button key={m} type="button" onClick={() => envoyerSignal(m)}>{t(CLE[m])}</button>)}
            <p>{t('fil.reportNote')}</p>
            <button type="button" className="annule" onClick={() => setSignal(null)}>{t('fil.cancel')}</button>
          </div>
        </div>
      )}
      </>, document.body)}
    </>
  );
}
