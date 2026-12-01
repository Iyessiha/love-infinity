'use client';
import { useEffect, useRef, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';
import { BriefcaseIcon, CapIcon, CrownIcon, FlagIcon, GlobeIcon, HeartIcon, MoonIcon, MsgIcon, PinIcon, RulerIcon, ShieldIcon, SunIcon, TargetIcon, XIcon } from '@/components/Icons';
import { useT } from '@/components/I18n';
import type { Carte } from '@/components/Pile';
import { useDefilement } from '@/components/useDefilement';
import { lieu } from '@/lib/pays';
import { signeZodiaque } from '@/lib/zodiac';
import { themeEffectif } from '@/lib/themes';

const RAISONS = ['faux_profil', 'arnaque', 'harcelement', 'contenu_inapproprie', 'mineur', 'autre'];

/** Fiche complète : toutes les photos, infos détaillées, actions. Défile de haut en bas. */
export function FicheProfil({ voyeurPremium = true, apercu = false, c, communs, enLigne = false, occupe, onClose, onPass, onLike, onMessage, onSignale }: {
  voyeurPremium?: boolean; apercu?: boolean; c: Carte; communs?: { interets: string[]; langues: string[] }; enLigne?: boolean; occupe: boolean; onClose: () => void; onPass: () => void; onLike: () => void; onMessage: () => void; onSignale: () => void;
}) {
  const t = useT();
  const [menu, setMenu] = useState(false);
  const [raison, setRaison] = useState('');
  const [msg, setMsg] = useState<string>();
  const [copie, setCopie] = useState(false);
  const sb = useRef(supabaseBrowser()).current;
  const [vue, setVue] = useState(0);
  useDefilement(c.photos.length, vue, setVue, true);
  const [mode, setMode] = useState<'classique' | 'clair'>('classique');
  const inRef = useRef<HTMLDivElement>(null);
  const [glisse, setGlisse] = useState(0);
  const [enGlissade, setEnGlissade] = useState(false);
  const toucheDepart = useRef(0);
  const depuisHaut = useRef(true);

  function toucheDebut(e: React.TouchEvent) {
    depuisHaut.current = (inRef.current?.scrollTop ?? 0) <= 2;
    if (!depuisHaut.current) return;
    toucheDepart.current = e.touches[0].clientY;
    setEnGlissade(true);
  }
  function toucheBouge(e: React.TouchEvent) {
    if (!depuisHaut.current) return;
    const dy = e.touches[0].clientY - toucheDepart.current;
    if (dy > 0) setGlisse(Math.min(dy, 260));
  }
  function toucheFin() {
    if (glisse > 110) { onClose(); } else { setGlisse(0); }
    setEnGlissade(false);
  }

  useEffect(() => {
    const v = typeof window !== 'undefined' ? localStorage.getItem('fiche-mode') : null;
    if (v === 'clair') setMode('clair');
  }, []);
  function basculerMode() {
    const suivant = mode === 'clair' ? 'classique' : 'clair';
    setMode(suivant);
    try { localStorage.setItem('fiche-mode', suivant); } catch { /* stockage indisponible */ }
  }

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', k); };
  }, [onClose]);

  async function signaler() {
    if (!raison) return;
    const { error } = await sb.rpc('signaler', { p_user: c.id, p_reason: raison });
    if (error) return setMsg(error.message.includes('trop_de') ? t('c.reportLimit') : t('c.actionErr'));
    onSignale();
  }

  function lienPartage() {
    return typeof window !== 'undefined' ? window.location.origin : '';
  }

  async function partager() {
    const url = lienPartage();
    const data = { title: 'Love Infinity', text: t('fiche.shareText'), url };
    if (typeof navigator !== 'undefined' && navigator.share) {
      try { await navigator.share(data); } catch { /* annulé par l'utilisateur */ }
      return;
    }
    copierLien();
  }

  async function copierLien() {
    try {
      await navigator.clipboard.writeText(lienPartage());
      setCopie(true);
      setTimeout(() => setCopie(false), 2000);
    } catch { /* presse-papiers indisponible */ }
  }

  const depuis = t.date(c.membre_depuis, { month: 'long', year: 'numeric' });
  const th = themeEffectif(c);
  const astro = c.birth_date ? signeZodiaque(c.birth_date) : null;
  const communsInt = (communs?.interets ?? []).filter((x) => c.interets.includes(x));
  const communsLang = (communs?.langues ?? []).filter((x) => c.langues.includes(x));
  const infos: { icone: React.ReactNode; label: string; val: string; large?: boolean }[] = [
    { icone: <PinIcon />, label: t('fiche.city'), val: lieu(c.ville, c.pays, t.lang) },
    c.profession ? { icone: <BriefcaseIcon />, label: t('fiche.job'), val: c.profession } : null,
    c.etudes ? { icone: <CapIcon />, label: t('fiche.studies'), val: t.v(c.etudes) } : null,
    c.taille_cm ? { icone: <RulerIcon />, label: t('fiche.height'), val: `${c.taille_cm} cm` } : null,
    c.langues?.length ? { icone: <GlobeIcon />, label: t('fiche.langs'), val: c.langues.map(t.v).join(', '), large: true } : null,
    c.intention ? { icone: <TargetIcon />, label: t('fiche.looking'), val: t.v(c.intention), large: true } : null,
  ].filter(Boolean) as { icone: React.ReactNode; label: string; val: string; large?: boolean }[];

  return (
    <div
      className="fiche"
      data-theme={mode}
      role="dialog"
      aria-modal="true"
      aria-label={t('pile.profileOf', { name: c.prenom, age: c.age })}
      style={glisse ? { transform: `translateY(${glisse}px)`, transition: enGlissade ? 'none' : 'transform .25s ease', opacity: Math.max(1 - glisse / 400, 0.55) } : undefined}
      onTouchStart={toucheDebut}
      onTouchMove={toucheBouge}
      onTouchEnd={toucheFin}
    >
      <div className="fiche-glisse" aria-hidden="true" title={t('fiche.swipeClose')} />
      {c.premium && <span className="fiche-close fiche-close-prem"><CrownIcon size={18} />{t('badge.premium')}</span>}
      <button className="fiche-mode" onClick={basculerMode} aria-label={t(mode === 'clair' ? 'fiche.modeSombre' : 'fiche.modeClair')}>{mode === 'clair' ? <MoonIcon size={19} /> : <SunIcon size={19} />}</button>
      {apercu && <div role="status" style={{ position: 'absolute', top: 14, left: 14, right: 64, zIndex: 5, background: 'rgba(0,0,0,.65)', color: '#fff', padding: '8px 12px', borderRadius: 12, fontSize: 13 }}>{t('fiche.previewNote')}</div>}
      <div className="fiche-in" ref={inRef}>
        <div className="fiche-carrousel">
          <div className={`fiche-cadre${th ? ` cadre-${th}` : ''}`}>
            <div className="fiche-ph">
              {c.photos.map((src, n) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={src} className={n === vue ? 'on' : ''} src={src} alt={n === vue ? t('pile.photoN', { n: n + 1, name: c.prenom }) : ''} aria-hidden={n === vue ? undefined : true} decoding="async" />
              ))}
              {c.photos.length > 1 && <>
                <button type="button" className="fiche-zone g" aria-label={t('pile.prevPhoto')} onClick={() => setVue((vue - 1 + c.photos.length) % c.photos.length)} />
                <button type="button" className="fiche-zone d" aria-label={t('pile.nextPhoto')} onClick={() => setVue((vue + 1) % c.photos.length)} />
              </>}
            </div>
          </div>
          {c.photos.length > 1 && <div className="fiche-dots" aria-hidden="true">{c.photos.map((_, n) => <i key={n} className={n === vue ? 'on' : ''} />)}</div>}
        </div>
        <div className="fiche-corps">
          <div>
            <div className="fiche-nom">{c.prenom}<span>{c.age}</span>{enLigne && <i className="fiche-point" title={t('chat.online')} aria-label={t('chat.online')} />}{c.verification_level > 0 && <span className="badge-verif"><ShieldIcon size={12} />{t(c.verification_level === 2 ? 'badge.verif2' : `lvl.${c.verification_level}`)}</span>}</div>
            <div className="fiche-sous"><PinIcon />{lieu(c.ville, c.pays, t.lang)}{c.profession ? ` · ${c.profession}` : ''}{astro ? ` · ${astro.emoji} ${t(`signe.${astro.cle}`)}` : ''}</div>
          </div>

          {communsInt.length + communsLang.length > 0 && <section><h3>{t('fiche.communs')}</h3><div className="col" style={{ gap: 10 }}>{communsInt.length > 0 && <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{communsInt.map((x) => <span key={x} className="chip-commun">{t.v(x)}</span>)}</div>}{communsLang.length > 0 && <p className="small" style={{ margin: 0 }}>{t('fiche.communsLang', { x: communsLang.map(t.v).join(', ') })}</p>}</div></section>}

          {c.bio && <section><h3>{t('fiche.about')}</h3><p className="fiche-bio">{c.bio}</p></section>}

          <section><h3>{t('fiche.info')}</h3>
            <div className="fiche-grille">
              {infos.map((i) => (
                <div key={i.label} className={`fiche-item${i.large ? ' large' : ''}`}><small>{i.icone}{i.label}</small><b>{i.val}</b></div>
              ))}
            </div>
          </section>

          {astro && <section><h3>{t('fiche.astro')}</h3>
            <div className="qa-bloc"><p style={{ fontSize: 15 }}>{astro.emoji} {t('fiche.astroSigne', { s: t(`signe.${astro.cle}`) })}</p>
              <small style={{ display: 'block', marginTop: 4 }}>{t('fiche.astroCompat', { a: t(`signe.${astro.cle}`), b: astro.compat.map((s) => t(`signe.${s}`)).join(', ') })}</small>
            </div>
          </section>}

          {(c.prompts ?? []).length > 0 && <section><h3>{t('fiche.prompts')}</h3><div className="col" style={{ gap: 10 }}>{(c.prompts ?? []).map((p) => <div key={p.q} className="qa-bloc"><small>{t(`q.${p.q}`)}</small><p>{p.a}</p></div>)}</div></section>}

          {c.interets.length > 0 && <section><h3>{t('fiche.interests')}</h3><div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{c.interets.map((x) => <span key={x} className="chip-interet">{t.v(x)}</span>)}</div></section>}

          <section><h3>{t('fiche.shareT')}</h3>
            <p className="small" style={{ color: '#5E4A53', fontSize: 13, margin: '0 0 10px' }}>{t('fiche.shareP')}</p>
            <div className="col" style={{ gap: 10 }}>
              <button className="cta" style={{ height: 50 }} onClick={partager}>{t('fiche.recommend')}</button>
              <button className="cta ghost" style={{ height: 46 }} onClick={copierLien}>{copie ? t('fiche.copied') : t('fiche.copyLink')}</button>
              <p className="small" style={{ color: '#5E4A53', fontSize: 13, margin: 0 }}>{t('fiche.since', { date: depuis })}</p>
            </div>
          </section>

          {!apercu && <section>
            <button className="lien-doux" onClick={() => setMenu((v) => !v)} aria-expanded={menu}><FlagIcon size={16} /> {t('fiche.report', { name: c.prenom })}</button>
            {menu && (
              <div className="col" style={{ gap: 10, marginTop: 6 }}>
                <select className="zone" style={{ minHeight: 50, height: 50 }} value={raison} onChange={(e) => setRaison(e.target.value)} aria-label={t('fiche.reason')}>
                  <option value="">{t('fiche.pick')}</option>
                  {RAISONS.map((k) => <option key={k} value={k}>{t(`rs.${k}`)}</option>)}
                </select>
                {msg && <div className="erreur" role="alert">{msg}</div>}
                <button className="cta ghost" disabled={!raison} onClick={signaler}>{t('fiche.reportBtn')}</button>
              </div>
            )}
          </section>}
        </div>
      </div>
      {!apercu && <div className="fiche-barre">
        <div>
          <button className="rond pass" disabled={occupe} onClick={onPass} aria-label={t('pile.passAria', { name: c.prenom })}><XIcon size={28} /></button>
          <button className="rond msg" disabled={occupe} onClick={onMessage} aria-label={t('pile.writeAria', { name: c.prenom })}><MsgIcon size={24} /></button>
          <button className="rond like" disabled={occupe} onClick={onLike} aria-label={t('pile.likeAria', { name: c.prenom })}><HeartIcon size={32} /></button>
        </div>
      </div>}
    </div>
  );
}
