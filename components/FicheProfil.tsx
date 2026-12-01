'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { supabaseBrowser } from '@/lib/supabase/client';
import { CrownIcon, FlagIcon, HeartIcon, MsgIcon, XIcon } from '@/components/Icons';
import { useT } from '@/components/I18n';
import type { Carte } from '@/components/Pile';
import { useDefilement } from '@/components/useDefilement';
import { themeEffectif } from '@/lib/themes';
import { nomPays } from '@/lib/pays';
import { infoAstro } from '@/lib/astro';

const RAISONS = ['faux_profil', 'arnaque', 'harcelement', 'contenu_inapproprie', 'mineur', 'autre'];

const normInteret = (s: string) => (s.trim().toLowerCase() === 'voyages' ? 'voyage' : s.trim().toLowerCase());

/** Fiche profil signature (Crème & Prune) : photo encadrée, points communs, en bref, astro, intérêts, langues, lieux favoris, mon idéal et partage. */
export function FicheProfil({
  voyeurPremium = true,
  apercu = false,
  c,
  commun,
  occupe,
  onClose,
  onPass,
  onLike,
  onMessage,
  onSignale,
}: {
  voyeurPremium?: boolean;
  apercu?: boolean;
  c: Carte;
  commun?: { interets?: string[]; langues?: string[] };
  occupe: boolean;
  onClose: () => void;
  onPass: () => void;
  onLike: () => void;
  onMessage: () => void;
  onSignale: () => void;
}) {
  const t = useT();
  const [menu, setMenu] = useState(false);
  const [raison, setRaison] = useState('');
  const [msg, setMsg] = useState<string>();
  const [copie, setCopie] = useState(false);
  const sb = useRef(supabaseBrowser()).current;
  const th = themeEffectif(c);
  const nbSlides = c.photos.length > 0 ? c.photos.length : 3;
  const [vue, setVue] = useState(0);
  useDefilement(c.photos.length, vue, setVue, c.photos.length > 1);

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
      try { await navigator.share(data); return; } catch { /* annulé par l'utilisateur */ }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopie(true);
      setTimeout(() => setCopie(false), 2000);
    } catch { /* presse-papiers indisponible */ }
  }

  function toucherPhoto(e: React.MouseEvent<HTMLDivElement>) {
    if ((e.target as HTMLElement).closest('button') || nbSlides <= 1) return;
    const r = e.currentTarget.getBoundingClientRect();
    const rel = (e.clientX - r.left) / r.width;
    if (rel < 0.45) setVue((v) => (v > 0 ? v - 1 : nbSlides - 1));
    else setVue((v) => (v + 1) % nbSlides);
  }

  const astro = c.astro ? infoAstro(c.astro, t.lang) : null;
  const sousTitre = [
    c.ville?.trim() || nomPays(c.pays, t.lang),
    c.profession ? t.v(c.profession) : null,
    astro ? `${astro.emoji}${astro.nom}` : null,
  ].filter(Boolean).join(' · ');

  // Points communs entre le visiteur et le profil (en aperçu personnel, illustre avec ses premiers choix).
  const mesInterets = apercu && !commun ? c.interets.slice(0, 2) : (commun?.interets ?? []);
  const mesLangues = apercu && !commun ? (c.langues ?? []).slice(0, 1) : (commun?.langues ?? []);
  const setIntCommun = new Set(mesInterets.map(normInteret));
  const setLangCommun = new Set(mesLangues.map((x) => x.trim().toLowerCase()));
  const interetsCommuns = c.interets.filter((x) => setIntCommun.has(normInteret(x)));
  const languesCommunes = (c.langues ?? []).filter((x) => setLangCommun.has(x.trim().toLowerCase()));

  const origine = nomPays(c.pays, t.lang) || c.ville?.trim() || '';
  const brefCandidats: ({ label: string; val: string } | null)[] = [
    c.style_vie ? { label: t('fiche.lifestyle'), val: t.v(c.style_vie) } : null,
    c.premier_rdv ? { label: t('fiche.firstDate'), val: t.v(c.premier_rdv) } : null,
    origine ? { label: t('fiche.origin'), val: origine } : null,
    c.musique ? { label: t('fiche.music'), val: c.musique } : null,
    c.intention ? { label: t('fiche.looking'), val: t.v(c.intention) } : null,
    c.etudes ? { label: t('fiche.studies'), val: t.v(c.etudes) } : null,
    c.taille_cm ? { label: t('fiche.height'), val: `${c.taille_cm} cm` } : null,
    c.enfants ? { label: t('fiche.kids'), val: t.v(c.enfants) } : null,
    c.religion && c.religion !== 'Je préfère ne pas dire' ? { label: t('fiche.religion'), val: t.v(c.religion) } : null,
  ];
  const bref = brefCandidats.filter((x): x is { label: string; val: string } => Boolean(x));

  return (
    <div className={`fiche${apercu ? ' fiche-apercu' : ''}`} role="dialog" aria-modal="true" aria-label={t('pile.profileOf', { name: c.prenom, age: c.age })}>
      <button type="button" className="fiche-close" onClick={onClose} aria-label={t('fiche.close')}>
        <XIcon size={18} />
      </button>

      <div className="fiche-in">
        <div className="fiche-ph" onClick={toucherPhoto}>
          {c.photos.length > 0 ? (
            c.photos.map((src, n) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={src}
                className={n === vue ? 'on' : ''}
                src={src}
                alt={n === vue ? t('pile.photoN', { n: n + 1, name: c.prenom }) : ''}
                aria-hidden={n === vue ? undefined : true}
                decoding="async"
              />
            ))
          ) : (
            <span className="fiche-ph-vide">{t('fiche.photoN', { n: vue + 1 })}</span>
          )}
          {c.verification_level > 0 && (
            <span className="fiche-badge-top gauche">
              <span aria-hidden="true">✓</span> {t(`lvl.${c.verification_level}`)}
            </span>
          )}
          {c.premium && (
            <span className="fiche-badge-top droite">
              <span aria-hidden="true">👑</span>{t('badge.premium')}
            </span>
          )}
        </div>

        {(c.photos.length > 1 || c.photos.length === 0) && (
          <div className="fiche-dots" role="tablist" aria-label={t('fiche.photos')}>
            {Array.from({ length: nbSlides }, (_, n) => (
              <button
                key={n}
                type="button"
                role="tab"
                aria-selected={n === vue}
                aria-label={t('fiche.photoN', { n: n + 1 })}
                className={n === vue ? 'on' : ''}
                onClick={() => setVue(n)}
              />
            ))}
          </div>
        )}

        <div className="fiche-corps">
          <div className="fiche-entete">
            <div className="fiche-nom">
              {c.prenom}{c.age ? `, ${c.age}` : ''}
              {(apercu || c.en_ligne) && <i className="fiche-online" aria-label={t('chat.online')} />}
            </div>
            {sousTitre && <div className="fiche-sous">{sousTitre}</div>}
          </div>

          {(interetsCommuns.length > 0 || languesCommunes.length > 0) && (
            <section className="fiche-sec">
              <h3>{t('fiche.commonT')}</h3>
              <div className="fiche-bloc">
                {interetsCommuns.length > 0 && (
                  <>
                    <span className="fiche-sub-txt">{t('fiche.commonBoth')}</span>
                    <div className="fiche-pills">
                      {interetsCommuns.map((x) => (
                        <span key={x} className="fiche-pill-or">{t.v(x)}</span>
                      ))}
                    </div>
                  </>
                )}
                {languesCommunes.length > 0 && (
                  <span className="fiche-mute-txt">
                    {t('fiche.commonLangs', { list: languesCommunes.map(t.v).join(', ') })}
                  </span>
                )}
              </div>
            </section>
          )}

          {c.booste && (
            <div className="fiche-boost" role="status">
              <b>{t('fiche.boostT')}</b>
              <span>{t('fiche.boostP')}</span>
            </div>
          )}

          {c.bio && <p className="fiche-bio">{c.bio}</p>}

          {bref.length > 0 && (
            <section className="fiche-sec">
              <h3>{t('fiche.briefT')}</h3>
              <div className="fiche-grille">
                {bref.map((i) => (
                  <div key={i.label} className="fiche-item">
                    <small>{i.label}</small>
                    <b>{i.val}</b>
                  </div>
                ))}
              </div>
            </section>
          )}

          {astro && (
            <section className="fiche-sec">
              <h3>{t('fiche.astroT')}</h3>
              <div className="fiche-bloc astro">
                <b>{astro.titre}</b>
                <p>{astro.texte}</p>
              </div>
            </section>
          )}

          {c.interets.length > 0 && (
            <section className="fiche-sec">
              <h3>{t('fiche.interestsShort')}</h3>
              <div className="fiche-pills">
                {c.interets.map((x) => (
                  <span key={x} className={`fiche-chip-int${setIntCommun.has(normInteret(x)) ? ' commun' : ''}`}>
                    {t.v(x)}
                  </span>
                ))}
              </div>
            </section>
          )}

          {(c.langues ?? []).length > 0 && (
            <section className="fiche-sec">
              <h3>{t('fiche.langs')}</h3>
              <div className="fiche-pills">
                {(c.langues ?? []).map((x) => (
                  <span key={x} className="fiche-chip-lang">{t.v(x)}</span>
                ))}
              </div>
            </section>
          )}

          {(c.lieux_favoris ?? []).length > 0 && (
            <section className="fiche-sec">
              <h3>{t('fiche.favPlaces')}</h3>
              <div className="fiche-lieux">
                {(c.lieux_favoris ?? []).map((l, idx) => (
                  <div key={`${l.nom}-${idx}`} className="fiche-lieu">
                    <b>{l.nom}</b>
                    <span>{t.v(l.type)}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {(c.prompts ?? []).length > 0 && (
            <section className="fiche-sec">
              <h3>{t('fiche.idealT')}</h3>
              <div className="col" style={{ gap: 10 }}>
                {(c.prompts ?? []).map((p) => {
                  const clePropre = `qp.${p.q}`;
                  const titreQ = t(clePropre);
                  return (
                    <div key={p.q} className="qa-bloc">
                      <small>{titreQ !== clePropre ? titreQ : t(`q.${p.q}`)}</small>
                      <p>{p.a}</p>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {th && !voyeurPremium && (
            <Link className="fiche-nudge" href="/abonnement#choix">
              <CrownIcon size={18} />{t('th.nudge')}
            </Link>
          )}

          <section className="fiche-sec">
            <h3>{t('fiche.shareT')}</h3>
            <p className="fiche-share-p">{t('fiche.shareP')}</p>
            <button type="button" className="fiche-btn-or" onClick={partager}>
              {copie ? t('fiche.copied') : t('fiche.recommend')}
            </button>
          </section>

          {!apercu && (
            <section className="fiche-sec fiche-mod">
              <button type="button" className="lien-doux" onClick={() => setMenu((v) => !v)} aria-expanded={menu}>
                <FlagIcon size={15} /> {t('fiche.report', { name: c.prenom })}
              </button>
              {menu && (
                <div className="col" style={{ gap: 10, marginTop: 8 }}>
                  <select className="zone fiche-zone" value={raison} onChange={(e) => setRaison(e.target.value)} aria-label={t('fiche.reason')}>
                    <option value="">{t('fiche.pick')}</option>
                    {RAISONS.map((k) => <option key={k} value={k}>{t(`rs.${k}`)}</option>)}
                  </select>
                  {msg && <div className="erreur" role="alert">{msg}</div>}
                  <button type="button" className="fiche-btn-ghost" disabled={!raison} onClick={signaler}>{t('fiche.reportBtn')}</button>
                </div>
              )}
            </section>
          )}
        </div>
      </div>

      {!apercu && (
        <div className="fiche-barre">
          <div>
            <button type="button" className="rond pass" disabled={occupe} onClick={onPass} aria-label={t('pile.passAria', { name: c.prenom })}><XIcon size={28} /></button>
            <button type="button" className="rond msg" disabled={occupe} onClick={onMessage} aria-label={t('pile.writeAria', { name: c.prenom })}><MsgIcon size={24} /></button>
            <button type="button" className="rond like" disabled={occupe} onClick={onLike} aria-label={t('pile.likeAria', { name: c.prenom })}><HeartIcon size={32} /></button>
          </div>
        </div>
      )}
    </div>
  );
}
