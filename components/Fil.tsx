'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { supabaseBrowser } from '@/lib/supabase/client';
import { useT } from '@/components/I18n';
import { SwitchFil } from '@/components/SwitchFil';
import { PublierFil } from '@/components/PublierFil';
import { usePresenceEnLigne } from '@/components/PresenceApp';
import {
  Check, CompassIcon, FlagIcon, HeartIcon, MsgIcon, PinIcon,
  PlayIcon, SendIcon, ShieldIcon, SparklesIcon, TrashIcon,
  VolumeIcon, VolumeOffIcon, XIcon,
} from '@/components/Icons';
import { lieu } from '@/lib/pays';
import type { StoryItem } from '@/components/Stories';

export type ItemFil = StoryItem & {
  user_id: string;
  prenom: string;
  est_moi: boolean;
  niveau: number;
  ville?: string | null;
  pays?: string | null;
  age?: number | null;
  avatar?: string | null;
};
export type Annonce = { id: string; annonceur: string; titre: string; texte: string | null; media_url: string; media_kind: 'photo' | 'video'; lien: string; cta: string };
type Entree = { type: 'story'; it: ItemFil } | { type: 'pub'; a: Annonce };

const MOTIFS = ['contenu_inapproprie', 'harcelement', 'faux_profil', 'arnaque', 'mineur'] as const;
const CLE: Record<string, string> = { contenu_inapproprie: 'fil.r.contenu', harcelement: 'fil.r.harc', faux_profil: 'fil.r.faux', arnaque: 'fil.r.arnaque', mineur: 'fil.r.mineur' };
const PAS_PUB = 5;

function depuis(d: string, t: ReturnType<typeof useT>) {
  const h = Math.max(0, Math.floor((Date.now() - new Date(d).getTime()) / 3600000));
  return h < 1 ? t('fil.now') : t('fil.ago', { h });
}

export function Fil({
  items,
  annonces,
  debut,
  peutEcrire = true,
}: {
  items: ItemFil[];
  annonces: Annonce[];
  debut?: string;
  peutEcrire?: boolean;
}) {
  const t = useT();
  const enLigne = usePresenceEnLigne();
  const entrees: Entree[] = [];
  items.forEach((it, i) => {
    entrees.push({ type: 'story', it });
    if (annonces.length && (i + 1) % PAS_PUB === 0) entrees.push({ type: 'pub', a: annonces[Math.floor(i / PAS_PUB) % annonces.length] });
  });

  const conteneur = useRef<HTMLDivElement>(null);
  const [actif, setActif] = useState(0);
  const [muet, setMuet] = useState(true);
  const [enPause, setEnPause] = useState(false);
  const [publierOuvert, setPublierOuvert] = useState(false);
  const [likes, setLikes] = useState<Set<string>>(new Set());
  const [coeurPulse, setCoeurPulse] = useState<string | null>(null);
  const [info, setInfo] = useState<{ msg: string; lien?: string }>();
  const [signal, setSignal] = useState<ItemFil | null>(null);
  const [ecrireCible, setEcrireCible] = useState<ItemFil | null>(null);
  const [noteTexte, setNoteTexte] = useState('');
  const [noteEnvoi, setNoteEnvoi] = useState(false);
  const [noteErr, setNoteErr] = useState<string>();
  const [cache, setCache] = useState<Set<string>>(new Set());
  const visibles = entrees.filter((e) => e.type === 'pub' || !cache.has(e.it.user_id));
  const router = useRouter();
  const [suppr, setSuppr] = useState<string | null>(null);
  const vus = useRef<Set<string>>(new Set());
  const dernierTap = useRef<{ id: string; ts: number }>({ id: '', ts: 0 });

  useEffect(() => {
    const el = conteneur.current;
    if (!el) return;
    const obs = new IntersectionObserver((ls) => {
      for (const l of ls) {
        if (l.isIntersecting && l.intersectionRatio >= 0.65) {
          setActif(Number((l.target as HTMLElement).dataset.i));
          setEnPause(false);
        }
      }
    }, { root: el, threshold: [0.65] });
    el.querySelectorAll('[data-i]').forEach((n) => obs.observe(n));
    return () => obs.disconnect();
  }, [visibles.length]);

  // Arrivée depuis un anneau de story : ouvre le Fil sur la première publication de cet auteur.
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
      if (i === actif && !enPause) void v.play().catch(() => undefined);
      else v.pause();
    });
    const e = visibles[actif];
    if (!e || vus.current.has(e.type === 'story' ? e.it.id : e.a.id)) return;
    const sb = supabaseBrowser();
    if (e.type === 'story') {
      vus.current.add(e.it.id);
      if (!e.it.est_moi) void sb.rpc('marquer_story_vue', { p_story: e.it.id }).then(() => undefined);
    } else {
      vus.current.add(e.a.id);
      void sb.rpc('compter_annonce', { p_id: e.a.id, p_type: 'vue' }).then(() => undefined);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actif, muet, enPause]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const el = conteneur.current;
      if (!el || visibles.length <= 1) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        const suiv = Math.min(visibles.length - 1, actif + 1);
        el.scrollTo({ top: suiv * el.clientHeight, behavior: 'smooth' });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        const prec = Math.max(0, actif - 1);
        el.scrollTo({ top: prec * el.clientHeight, behavior: 'smooth' });
      }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [actif, visibles.length]);

  async function supprimer(it: ItemFil) {
    if (suppr !== it.id) { setSuppr(it.id); return; }
    const sb = supabaseBrowser();
    await sb.from('stories').delete().eq('id', it.id);
    if (it.path) await sb.storage.from(it.kind === 'video' ? 'clips' : 'photos').remove([it.path]);
    setSuppr(null);
    router.refresh();
  }

  async function aimer(it: ItemFil, note?: string): Promise<boolean> {
    setInfo(undefined);
    try {
      const r = await fetch('/api/swipe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: it.user_id, action: 'like', note }),
      });
      const j = await r.json();
      if (!j.ok) {
        if (note) setNoteErr(j.message ?? t('c.actionErr'));
        else setInfo({ msg: j.message ?? t('c.actionErr'), lien: j.code === 'limite' ? '/abonnement' : undefined });
        return false;
      }
      setLikes((x) => new Set(x).add(it.user_id));
      if (j.match) {
        setInfo({ msg: t('st.match', { name: it.prenom }), lien: j.matchId ? `/matchs/${j.matchId}` : '/matchs' });
      } else {
        setInfo({ msg: t(note ? 'fil.noteSent' : 'fil.liked', { name: it.prenom }) });
      }
      return true;
    } catch {
      if (note) setNoteErr(t('c.netErr'));
      else setInfo({ msg: t('c.netErr') });
      return false;
    }
  }

  async function envoyerNote() {
    if (!ecrireCible || !noteTexte.trim() || noteEnvoi) return;
    setNoteEnvoi(true);
    setNoteErr(undefined);
    const ok = await aimer(ecrireCible, noteTexte.trim());
    setNoteEnvoi(false);
    if (ok) {
      setEcrireCible(null);
      setNoteTexte('');
    }
  }

  function toucherScene(it: ItemFil, e: React.MouseEvent<HTMLElement>) {
    if ((e.target as HTMLElement).closest('button,a')) return;
    const maintenant = Date.now();
    if (!it.est_moi && dernierTap.current.id === it.id && maintenant - dernierTap.current.ts < 320) {
      dernierTap.current = { id: '', ts: 0 };
      setCoeurPulse(it.id);
      setTimeout(() => setCoeurPulse((cur) => (cur === it.id ? null : cur)), 700);
      if (!likes.has(it.user_id)) void aimer(it);
      return;
    }
    dernierTap.current = { id: it.id, ts: maintenant };
    if (it.kind === 'video') setEnPause((p) => !p);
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
      <div className="fil-cadre">
        <div className="fil-haut">
          <SwitchFil actif="fil" surFonce />
          <PublierFil ouvertExterne={publierOuvert} onFermerExterne={() => setPublierOuvert(false)} />
        </div>
        <div className="fil-vide">
          <div className="fil-vide-carte">
            <span className="fil-vide-ico" aria-hidden="true"><SparklesIcon size={28} /></span>
            <h1>{t('fil.emptyTitle')}</h1>
            <p>{t('fil.emptyText')}</p>
            <div className="fil-vide-tags" aria-hidden="true">
              <span><ShieldIcon size={13} /> {t('fil.tagVerif')}</span>
              <span>{t('fil.tagMedia')}</span>
              <span>{t('fil.tagTexte')}</span>
            </div>
            <div className="fil-vide-actions">
              <button type="button" className="fil-cta-or" onClick={() => setPublierOuvert(true)}>
                {t('fil.emptyCta')}
              </button>
              <Link className="fil-cta-ghost" href="/decouvrir">
                <CompassIcon size={18} /> {t('fil.emptyExplore')}
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fil-cadre">
      <div className="fil-haut">
        {visibles.length > 1 && <span className="fil-compteur">{actif + 1} / {visibles.length}</span>}
        <SwitchFil actif="fil" surFonce />
        <PublierFil ouvertExterne={publierOuvert} onFermerExterne={() => setPublierOuvert(false)} />
      </div>

      <div className="fil" ref={conteneur}>
        {visibles.map((e, i) => (
          <section
            key={e.type === 'story' ? e.it.id : `${e.a.id}-${i}`}
            className="fil-item"
            data-i={i}
            onClick={e.type === 'story' ? (ev) => toucherScene(e.it, ev) : undefined}
          >
            {e.type === 'story' ? (
              <>
                {e.it.kind === 'texte' ? (
                  <div className={`fil-texte st-fond f${e.it.fond ?? 0}`}><p>{e.it.texte}</p></div>
                ) : e.it.kind === 'video' ? (
                  <video src={e.it.url} loop muted={muet} playsInline preload={Math.abs(i - actif) <= 1 ? 'auto' : 'none'} />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={e.it.url} alt="" loading={Math.abs(i - actif) <= 1 ? 'eager' : 'lazy'} />
                )}

                <div className="fil-degrade-haut" />
                <div className="fil-degrade" />

                {e.it.kind === 'video' && i === actif && enPause && (
                  <span className="fil-pause-badge" aria-hidden="true"><PlayIcon size={28} /></span>
                )}
                {coeurPulse === e.it.id && (
                  <span className="fil-coeur-pop" aria-hidden="true"><HeartIcon size={76} filled /></span>
                )}

                <div className="fil-bas">
                  <div className="fil-auteur">
                    <span className="fil-av" aria-hidden="true">
                      {e.it.avatar ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={e.it.avatar} alt="" />
                      ) : (
                        e.it.prenom.trim().charAt(0).toUpperCase() || '♥'
                      )}
                      {enLigne.has(e.it.user_id) && <i className="fil-av-online" />}
                    </span>
                    <div className="fil-auteur-txt">
                      <b>
                        <span>{e.it.prenom}{e.it.age ? `, ${e.it.age}` : ''}</span>
                        {e.it.niveau >= 2 && (
                          <span className="fil-badge">
                            <ShieldIcon size={12} /> {e.it.niveau >= 3 ? t('fil.id') : t('badge.verif2')}
                          </span>
                        )}
                      </b>
                      <small className="fil-meta">
                        {lieu(e.it.ville ?? '', e.it.pays ?? undefined, t.lang) && (
                          <span className="fil-meta-lieu"><PinIcon size={12} />{lieu(e.it.ville ?? '', e.it.pays ?? undefined, t.lang)} · </span>
                        )}
                        {depuis(e.it.created_at, t)}
                      </small>
                    </div>
                  </div>
                  {e.it.legende && <p className="fil-legende">{e.it.legende}</p>}
                </div>

                {e.it.est_moi ? (
                  <div className="fil-rail">
                    {e.it.kind === 'video' && (
                      <button type="button" aria-label={muet ? t('fil.unmute') : t('fil.mute')} onClick={() => setMuet((m) => !m)}>
                        {muet ? <VolumeOffIcon size={22} /> : <VolumeIcon size={22} />}
                      </button>
                    )}
                    <button
                      type="button"
                      className={suppr === e.it.id ? 'danger on' : ''}
                      aria-label={t('fil.del')}
                      title={suppr === e.it.id ? t('fil.confirmDel') : t('fil.del')}
                      onClick={() => void supprimer(e.it)}
                    >
                      {suppr === e.it.id ? <Check size={20} /> : <TrashIcon size={21} />}
                    </button>
                  </div>
                ) : (
                  <div className="fil-rail">
                    <button
                      type="button"
                      className={likes.has(e.it.user_id) ? 'on' : ''}
                      aria-label={t('fil.like')}
                      aria-pressed={likes.has(e.it.user_id)}
                      onClick={() => void aimer(e.it)}
                    >
                      <HeartIcon filled={likes.has(e.it.user_id)} size={26} />
                    </button>
                    <button
                      type="button"
                      aria-label={t('fil.write')}
                      onClick={() => { setEcrireCible(e.it); setNoteTexte(''); setNoteErr(undefined); }}
                    >
                      <MsgIcon size={24} />
                    </button>
                    {e.it.kind === 'video' && (
                      <button type="button" aria-label={muet ? t('fil.unmute') : t('fil.mute')} onClick={() => setMuet((m) => !m)}>
                        {muet ? <VolumeOffIcon size={22} /> : <VolumeIcon size={22} />}
                      </button>
                    )}
                    <button type="button" aria-label={t('fil.report')} onClick={() => setSignal(e.it)}>
                      <FlagIcon size={20} />
                    </button>
                  </div>
                )}
              </>
            ) : (
              <>
                {e.a.media_kind === 'video' ? (
                  <video src={e.a.media_url} loop muted={muet} playsInline preload="metadata" />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={e.a.media_url} alt="" loading="lazy" />
                )}
                <div className="fil-degrade-haut" />
                <div className="fil-degrade" />
                <span className="fil-sponsor">{t('fil.sponsored')}</span>
                <div className="fil-bas">
                  <b>{e.a.annonceur}</b>
                  <p>{e.a.titre}</p>
                  {e.a.texte && <small>{e.a.texte}</small>}
                  <a
                    className="fil-ecrire pub"
                    href={e.a.lien}
                    target="_blank"
                    rel="sponsored noopener noreferrer"
                    onClick={() => void supabaseBrowser().rpc('compter_annonce', { p_id: e.a.id, p_type: 'clic' }).then(() => undefined)}
                  >
                    {e.a.cta}
                  </a>
                </div>
              </>
            )}
          </section>
        ))}
      </div>

      {typeof document !== 'undefined' && createPortal(
        <>
          {info && (
            <div className="fil-info" role="status">
              {info.msg}
              {info.lien && <> <Link href={info.lien}>{t('fil.open')}</Link></>}
              <button type="button" aria-label={t('st.close')} onClick={() => setInfo(undefined)}>×</button>
            </div>
          )}

          {ecrireCible && (
            <div className="fil-feuille" role="dialog" aria-modal="true" aria-label={t('msg.dialog', { name: ecrireCible.prenom })} onClick={() => setEcrireCible(null)}>
              <div className="fil-feuille-in fil-composer" onClick={(ev) => ev.stopPropagation()}>
                <div className="fil-comp-tete">
                  <h2>{t('msg.title', { name: ecrireCible.prenom })}</h2>
                  <button type="button" className="fil-comp-x" aria-label={t('fil.cancel')} onClick={() => setEcrireCible(null)}><XIcon size={18} /></button>
                </div>
                <p className="fil-comp-hint">{t('msg.explain', { name: ecrireCible.prenom })}</p>
                {!peutEcrire ? (
                  <>
                    <div className="alert" role="alert">{t('msg.needVerif')}</div>
                    <Link className="cta" href="/verification">{t('msg.verifyCta')}</Link>
                  </>
                ) : (
                  <>
                    <div className="fil-champ-wrap">
                      <textarea
                        value={noteTexte}
                        maxLength={280}
                        rows={3}
                        placeholder={t('msg.ph', { name: ecrireCible.prenom })}
                        aria-label={t('msg.yours')}
                        autoFocus
                        onChange={(ev) => setNoteTexte(ev.target.value)}
                      />
                      <small>{noteTexte.length}/280</small>
                    </div>
                    <div className="pastilles" aria-label={t('msg.ideas')}>
                      {[
                        t('msg.i1', { name: ecrireCible.prenom }),
                        t('msg.i2b', { name: ecrireCible.prenom }),
                        ecrireCible.ville ? t('msg.i3', { city: ecrireCible.ville.split(',')[0] }) : t('msg.i3b'),
                      ].map((idee) => (
                        <button key={idee} type="button" className="pastille" onClick={() => setNoteTexte(idee)}>{idee}</button>
                      ))}
                    </div>
                    {noteErr && <div className="alert" role="alert">{noteErr}</div>}
                    <div className="fil-comp-actions">
                      <button type="button" className="annule" onClick={() => setEcrireCible(null)}>{t('fil.cancel')}</button>
                      <button type="button" className="fil-publier" disabled={noteEnvoi || !noteTexte.trim()} onClick={() => void envoyerNote()}>
                        <SendIcon size={17} /> {noteEnvoi ? t('msg.sending') : t('msg.send')}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {signal && (
            <div className="fil-feuille" role="dialog" aria-modal="true" aria-label={t('fil.report')} onClick={() => setSignal(null)}>
              <div className="fil-feuille-in" onClick={(ev) => ev.stopPropagation()}>
                <h2>{t('fil.reportTitle', { name: signal.prenom })}</h2>
                {MOTIFS.map((m) => <button key={m} type="button" onClick={() => void envoyerSignal(m)}>{t(CLE[m])}</button>)}
                <p>{t('fil.reportNote')}</p>
                <button type="button" className="annule" onClick={() => setSignal(null)}>{t('fil.cancel')}</button>
              </div>
            </div>
          )}
        </>,
        document.body,
      )}
    </div>
  );
}
