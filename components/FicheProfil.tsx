'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { supabaseBrowser } from '@/lib/supabase/client';
import { BoltIcon, Check, ChevronLeft, CrownIcon, FlagIcon, HeartIcon, MsgIcon, ShieldIcon, XIcon } from '@/components/Icons';
import { useT } from '@/components/I18n';
import type { Carte } from '@/components/Pile';
import { useDefilement } from '@/components/useDefilement';
import { themeEffectif } from '@/lib/themes';
import { nomPays } from '@/lib/pays';
import { infoAstro } from '@/lib/astro';

const RAISONS = ['faux_profil', 'arnaque', 'harcelement', 'contenu_inapproprie', 'mineur', 'autre'];

const normInteret = (s: string) => (s.trim().toLowerCase() === 'voyages' ? 'voyage' : s.trim().toLowerCase());

/** Fiche profil signature (Crème & Prune) : photo encadrée, badges à leur place, points communs, en bref, astro, intérêts, langues, lieux favoris, mon idéal, confiance et partage. */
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
  const [signalEnvoi, setSignalEnvoi] = useState(false);
  const [copie, setCopie] = useState(false);
  const sb = useRef(supabaseBrowser()).current;
  const swipeX = useRef<number | null>(null);
  const glisse = useRef(false);

  const th = themeEffectif(c);
  const photos = c.photos.filter(Boolean);
  const nbPhotos = photos.length;
  const [vue, setVue] = useState(0);
  const idxVue = nbPhotos > 0 ? Math.min(vue, nbPhotos - 1) : 0;

  useEffect(() => {
    setVue(0);
    setMenu(false);
    setRaison('');
    setMsg(undefined);
    setSignalEnvoi(false);
  }, [c.id]);

  useDefilement(nbPhotos, idxVue, setVue, nbPhotos > 1);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const k = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'SELECT' || tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'Escape') onClose();
      else if (nbPhotos > 1 && e.key === 'ArrowLeft') setVue((v) => (v > 0 ? v - 1 : nbPhotos - 1));
      else if (nbPhotos > 1 && e.key === 'ArrowRight') setVue((v) => (v + 1) % nbPhotos);
    };
    window.addEventListener('keydown', k);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', k);
    };
  }, [onClose, nbPhotos]);

  async function signaler() {
    if (!raison || signalEnvoi || occupe) return;
    setSignalEnvoi(true);
    setMsg(undefined);
    const { error } = await sb.rpc('signaler', { p_user: c.id, p_reason: raison });
    setSignalEnvoi(false);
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
      try {
        await navigator.share(data);
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopie(true);
      setTimeout(() => setCopie(false), 2000);
    } catch { /* presse-papiers indisponible */ }
  }

  function debutSwipePhoto(e: React.PointerEvent<HTMLDivElement>) {
    if (nbPhotos <= 1) return;
    swipeX.current = e.clientX;
    glisse.current = false;
  }

  function finSwipePhoto(e: React.PointerEvent<HTMLDivElement>) {
    if (swipeX.current === null || nbPhotos <= 1) return;
    const delta = e.clientX - swipeX.current;
    swipeX.current = null;
    if (Math.abs(delta) >= 36) {
      glisse.current = true;
      if (delta > 0) setVue((v) => (v > 0 ? v - 1 : nbPhotos - 1));
      else setVue((v) => (v + 1) % nbPhotos);
    }
  }

  function toucherPhoto(e: React.MouseEvent<HTMLDivElement>) {
    if (glisse.current) { glisse.current = false; return; }
    if ((e.target as HTMLElement).closest('button') || nbPhotos <= 1) return;
    const r = e.currentTarget.getBoundingClientRect();
    const rel = (e.clientX - r.left) / r.width;
    if (rel < 0.5) setVue((v) => (v > 0 ? v - 1 : nbPhotos - 1));
    else setVue((v) => (v + 1) % nbPhotos);
  }

  const niveauVerif = Math.min(3, Math.max(0, c.verification_level ?? 0));
  const astro = c.astro ? infoAstro(c.astro, t.lang) : null;
  const villeOuPays = c.ville?.trim() || nomPays(c.pays, t.lang);
  const sousTitre = [
    villeOuPays,
    c.profession ? t.v(c.profession) : null,
    astro ? `${astro.emoji} ${astro.nom}` : null,
  ].filter(Boolean).join(' · ');

  const interets = Array.from(new Set((c.interets ?? []).map((x) => x.trim()).filter(Boolean)));
  const langues = Array.from(new Set((c.langues ?? []).map((x) => x.trim()).filter(Boolean)));

  // Points communs uniquement lors de la consultation du profil d'un autre membre.
  const mesInterets = !apercu ? (commun?.interets ?? []) : [];
  const mesLangues = !apercu ? (commun?.langues ?? []) : [];
  const setIntCommun = new Set(mesInterets.map(normInteret));
  const setLangCommun = new Set(mesLangues.map((x) => x.trim().toLowerCase()));
  const interetsCommuns = interets.filter((x) => setIntCommun.has(normInteret(x)));
  const languesCommunes = langues.filter((x) => setLangCommun.has(x.trim().toLowerCase()));

  const origine = nomPays(c.pays, t.lang);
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

  const lieuxFavoris = (c.lieux_favoris ?? []).filter((l) => l && l.nom?.trim() && l.type?.trim());
  const promptsValides = (c.prompts ?? []).filter((p) => p && typeof p.q === 'string' && typeof p.a === 'string' && p.q.trim() && p.a.trim());

  const dateMembreValide = Boolean(c.membre_depuis && !Number.isNaN(new Date(c.membre_depuis).getTime()));
  const bioPropre = c.bio?.trim() ?? '';

  return (
    <div className={`fiche${apercu ? ' fiche-apercu' : ''}`} role="dialog" aria-modal="true" aria-label={t('pile.profileOf', { name: c.prenom, age: c.age })}>
      <header className="fiche-top">
        <div className="fiche-top-in">
          {apercu ? (
            <span className="fiche-apercu-tag">{t('fiche.previewNote')}</span>
          ) : (
            <button type="button" className="fiche-retour" onClick={onClose}>
              <ChevronLeft size={18} />
              <span>{t('c.back')}</span>
            </button>
          )}
          <button type="button" className="fiche-close" onClick={onClose} aria-label={t('fiche.close')}>
            <XIcon size={18} />
          </button>
        </div>
      </header>

      <div className="fiche-in">
        <div
          className={`fiche-ph${nbPhotos > 1 ? ' cliquable' : ''}`}
          data-themed={voyeurPremium && th ? '1' : undefined}
          onPointerDown={debutSwipePhoto}
          onPointerUp={finSwipePhoto}
          onPointerCancel={() => { swipeX.current = null; }}
          onClick={toucherPhoto}
        >
          {nbPhotos > 0 ? (
            photos.map((src, n) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={`${src}-${n}`}
                className={n === idxVue ? 'on' : ''}
                src={src}
                alt={n === idxVue ? t('pile.photoN', { n: n + 1, name: c.prenom }) : ''}
                aria-hidden={n === idxVue ? undefined : true}
                draggable={false}
                decoding="async"
              />
            ))
          ) : (
            <span className="fiche-ph-initiale" aria-hidden="true">
              {c.prenom?.trim().charAt(0).toUpperCase() || '♥'}
            </span>
          )}

          {(niveauVerif > 0 || c.premium) && (
            <div className="fiche-ph-badges">
              {niveauVerif > 0 && (
                <span className="fiche-badge-verif">
                  <ShieldIcon size={14} />
                  <span>{t(`lvl.${niveauVerif}`)}</span>
                </span>
              )}
              {c.premium && (
                <span className="fiche-badge-prem">
                  <CrownIcon size={13} />
                  <span>{t('badge.premium')}</span>
                </span>
              )}
            </div>
          )}
        </div>

        {nbPhotos > 1 && (
          <div className="fiche-dots" role="tablist" aria-label={t('fiche.photos')}>
            {photos.map((_, n) => (
              <button
                key={n}
                type="button"
                role="tab"
                aria-selected={n === idxVue}
                aria-label={t('fiche.photoN', { n: n + 1 })}
                className={n === idxVue ? 'on' : ''}
                onClick={() => setVue(n)}
              />
            ))}
          </div>
        )}

        <div className="fiche-corps">
          <div className="fiche-entete">
            <div className="fiche-nom">
              <span>{c.prenom}{c.age > 0 ? `, ${c.age}` : ''}</span>
              {(apercu || c.en_ligne) && <i className="fiche-online" role="img" aria-label={t('chat.online')} title={t('chat.online')} />}
            </div>
            {sousTitre && <div className="fiche-sous">{sousTitre}</div>}
          </div>

          {c.booste && (
            <div className="fiche-boost" role="status">
              <span className="fiche-boost-ico" aria-hidden="true"><BoltIcon size={16} /></span>
              <div>
                <b>{t('fiche.boostT')}</b>
                <span>{t('fiche.boostP')}</span>
              </div>
            </div>
          )}

          {!apercu && (interetsCommuns.length > 0 || languesCommunes.length > 0) && (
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

          {bioPropre && <p className="fiche-bio">{bioPropre}</p>}

          {bref.length > 0 && (
            <section className="fiche-sec">
              <h3>{t('fiche.briefT')}</h3>
              <div className="fiche-grille">
                {bref.map((item, idx) => (
                  <div key={item.label} className={`fiche-item${bref.length % 2 === 1 && idx === bref.length - 1 ? ' large' : ''}`}>
                    <small>{item.label}</small>
                    <b>{item.val}</b>
                  </div>
                ))}
              </div>
            </section>
          )}

          {astro && (
            <section className="fiche-sec">
              <h3>{t('fiche.astroT')}</h3>
              <div className="fiche-bloc astro">
                <b>{astro.emoji} {astro.titre}</b>
                <p>{astro.texte}</p>
              </div>
            </section>
          )}

          {interets.length > 0 && (
            <section className="fiche-sec">
              <h3>{t('fiche.interestsShort')}</h3>
              <div className="fiche-pills">
                {interets.map((x) => (
                  <span key={x} className={`fiche-chip-int${!apercu && setIntCommun.has(normInteret(x)) ? ' commun' : ''}`}>
                    {t.v(x)}
                  </span>
                ))}
              </div>
            </section>
          )}

          {langues.length > 0 && (
            <section className="fiche-sec">
              <h3>{t('fiche.langs')}</h3>
              <div className="fiche-pills">
                {langues.map((x) => (
                  <span key={x} className="fiche-chip-lang">{t.v(x)}</span>
                ))}
              </div>
            </section>
          )}

          {lieuxFavoris.length > 0 && (
            <section className="fiche-sec">
              <h3>{t('fiche.favPlaces')}</h3>
              <div className="fiche-lieux">
                {lieuxFavoris.map((l, idx) => (
                  <div key={`${l.nom}-${idx}`} className="fiche-lieu">
                    <b>{l.nom}</b>
                    <span>{t.v(l.type)}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {promptsValides.length > 0 && (
            <section className="fiche-sec">
              <h3>{t('fiche.idealT')}</h3>
              <div className="col" style={{ gap: 10 }}>
                {promptsValides.map((p, idx) => {
                  const clePropre = `qp.${p.q}`;
                  const titreQ = t(clePropre);
                  const cleLongue = `q.${p.q}`;
                  const titreLong = t(cleLongue);
                  const labelQ = titreQ !== clePropre ? titreQ : (titreLong !== cleLongue ? titreLong : p.q);
                  return (
                    <div key={`${p.q}-${idx}`} className="qa-bloc">
                      <small>{labelQ}</small>
                      <p>{p.a}</p>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <section className="fiche-sec">
            <h3>{t('fiche.trust')}</h3>
            <div className="fiche-bloc confiance">
              <div className="badges">
                {[1, 2, 3].map((n) => {
                  const acquis = niveauVerif >= n;
                  return (
                    <div key={n} className={`badge${acquis ? '' : ' non'}`}>
                      <ShieldIcon size={16} />
                      <span>{t(`lvl.${n}`)}</span>
                      {acquis ? <span className="badge-ok" aria-hidden="true"><Check size={14} /></span> : <span className="badge-etat">{t('me.todo')}</span>}
                    </div>
                  );
                })}
              </div>
              {dateMembreValide && (
                <span className="fiche-mute-txt">
                  {t('fiche.since', { date: t.date(c.membre_depuis, { month: 'long', year: 'numeric' }) })}
                </span>
              )}
            </div>
          </section>

          {!apercu && th && !voyeurPremium && (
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
                  <button type="button" className="fiche-btn-ghost" disabled={!raison || signalEnvoi || occupe} onClick={signaler}>{t('fiche.reportBtn')}</button>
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
