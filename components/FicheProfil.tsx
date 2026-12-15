'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { supabaseBrowser } from '@/lib/supabase/client';
import {
  BoltIcon, BriefcaseIcon, CalendarIcon, CapIcon, ChevronLeft, CrownIcon, FlagIcon, GiftIcon, GlassIcon,
  GlobeIcon, HeartIcon, MoonIcon, MsgIcon, PinIcon, PlayIcon, RulerIcon, ShareIcon, SmokeIcon,
  ShieldIcon, SparklesIcon, SunIcon, TargetIcon, UserIcon, XIcon,
} from '@/components/Icons';
import { useT } from '@/components/I18n';
import type { Carte } from '@/components/Pile';
import { LecteurVocalProfil } from '@/components/VocalProfil';
import { useDefilement } from '@/components/useDefilement';
import { calculerAffinite, sejourEstActif, type MonProfilAffinite, type RaisonAffinite } from '@/lib/affinite';
import { themeEffectif } from '@/lib/themes';
import { drapeau, lieu, nomPays } from '@/lib/pays';
import type { PublicationFiche } from '@/lib/stories';
import { infoAstro, signeAstro } from '@/lib/astro';

const RAISONS = ['faux_profil', 'arnaque', 'harcelement', 'contenu_inapproprie', 'mineur', 'autre'];

const normInteret = (s: string) => (s.trim().toLowerCase() === 'voyages' ? 'voyage' : s.trim().toLowerCase());

function majuscule(s: string): string {
  if (!s) return s;
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Traduit une valeur de profil même si la casse en base diffère (ex. « licence » -> « Licence » / « Bachelor’s »). */
function traduireVal(t: ReturnType<typeof useT>, raw: string): string {
  const s = raw.trim();
  if (!s) return '';
  const direct = t.v(s);
  if (direct !== s) return direct;
  const cap = majuscule(s.toLowerCase());
  const viaCap = t.v(cap);
  if (viaCap !== cap) return viaCap;
  return s === s.toLowerCase() ? cap : s;
}

function libelleRaisonAffinite(t: ReturnType<typeof useT>, r: RaisonAffinite): string {
  if (r.cle === 'interets') return t.n('aff.r.interets', r.n);
  if (r.cle === 'langues') return t.n('aff.r.langues', r.n);
  return t(`aff.r.${r.cle}`);
}

/** Fiche profil signature (Crème & Prune par défaut, bascule Prune adouci disponible) : photo encadrée, badges à leur place, affinité, voix 15 s, diaspora/séjour, réactions contextuelles, points communs, publications du Fil, en bref, astro, questions, intérêts, langues, lieux favoris ; partage (⤴ dans l'en-tête) et signalement / blocage en bas. */
export type ActionsFiche = { etat: 'aucun' | 'like' | 'match'; occupe?: boolean; onLike: () => void; onCadeau: () => void; onMessage?: () => void };
export function FicheProfil({
  voyeurPremium = true,
  apercu = false,
  sansActions = false,
  masquerMessage = false,
  coupDeCoeur = false,
  c,
  commun,
  communs,
  enLigne = false,
  occupe = false,
  onClose,
  onPass = () => undefined,
  onLike = () => undefined,
  onMessage = () => undefined,
  onReagirElement,
  onSignale = () => undefined,
  publications,
  actions,
}: {
  voyeurPremium?: boolean;
  apercu?: boolean;
  sansActions?: boolean;
  masquerMessage?: boolean;
  coupDeCoeur?: boolean;
  c: Carte;
  commun?: MonProfilAffinite;
  communs?: MonProfilAffinite;
  enLigne?: boolean;
  occupe?: boolean;
  onClose: () => void;
  onPass?: () => void;
  onLike?: () => void;
  onMessage?: () => void;
  onReagirElement?: (prefill: string) => void;
  onSignale?: () => void;
  /** Trois dernières publications du Fil de ce membre ; toucher l'une ouvre le Fil dessus (`/fil?p=<id>`). */
  publications?: PublicationFiche[];
  /** Barre d'actions de la fiche d'un membre (Like · Message si match · Cadeau) ; absente pour l'aperçu et la pile. */
  actions?: ActionsFiche;
}) {
  const t = useT();
  const [menu, setMenu] = useState(false);
  const [raison, setRaison] = useState('');
  const [msg, setMsg] = useState<string>();
  const [signalEnvoi, setSignalEnvoi] = useState(false);
  const [copie, setCopie] = useState(false);
  const [ambiance, setAmbiance] = useState<'clair' | 'sombre'>('clair');
  const [blocageDemande, setBlocageDemande] = useState(false);
  const [blocageEnvoi, setBlocageEnvoi] = useState(false);
  // Bio longue : 4 lignes puis « …plus » (la mesure se fait serée, pour savoir si elle déborde).
  const bioRef = useRef<HTMLParagraphElement>(null);
  const [bioDeborde, setBioDeborde] = useState(false);
  const [bioOuverte, setBioOuverte] = useState(false);

  const bioPropre = c.bio?.trim() ?? '';
  const dateMembreValide = Boolean(c.membre_depuis && !Number.isNaN(new Date(c.membre_depuis).getTime()));
  const ficheRef = useRef<HTMLDivElement>(null);
  const sb = useRef(supabaseBrowser()).current;
  const swipeX = useRef<number | null>(null);
  const glissePhoto = useRef(false);

  // Glisser vers le bas depuis le haut de la fiche pour fermer sur mobile
  const [glisseY, setGlisseY] = useState(0);
  const [enGlissade, setEnGlissade] = useState(false);
  const toucheDepartY = useRef(0);
  const toucheDepartX = useRef(0);
  const depuisHaut = useRef(false);

  const th = themeEffectif(c);
  const photos = c.photos.filter(Boolean);
  const nbPhotos = photos.length;
  const [vue, setVue] = useState(0);
  const idxVue = nbPhotos > 0 ? Math.min(vue, nbPhotos - 1) : 0;

  useEffect(() => {
    const v = typeof window !== 'undefined' ? localStorage.getItem('fiche-ambiance') : null;
    if (v === 'sombre') setAmbiance('sombre');
  }, []);

  function basculerAmbiance() {
    const suivant = ambiance === 'clair' ? 'sombre' : 'clair';
    setAmbiance(suivant);
    try { localStorage.setItem('fiche-ambiance', suivant); } catch { /* stockage indisponible */ }
  }

  useEffect(() => {
    setVue(0);
    setMenu(false);
    setRaison('');
    setMsg(undefined);
    setSignalEnvoi(false);
    setBlocageDemande(false);
    setBioOuverte(false);
    if (ficheRef.current) ficheRef.current.scrollTop = 0;
  }, [c.id]);

  // La bio est toujours serrée à 4 lignes tant qu'elle n'est pas ouverte : c'est ce qui permet de mesurer le débordement.
  useEffect(() => {
    const mesurer = () => { const el = bioRef.current; if (el) setBioDeborde(el.scrollHeight > el.clientHeight + 2); };
    mesurer();
    // La police (Playfair) arrive après le premier rendu ; un changement de largeur religne le texte.
    void document.fonts?.ready.then(mesurer).catch(() => undefined);
    window.addEventListener('resize', mesurer);
    return () => window.removeEventListener('resize', mesurer);
  }, [bioPropre, t.lang]);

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

  function toucheDebut(e: React.TouchEvent) {
    depuisHaut.current = (ficheRef.current?.scrollTop ?? 0) <= 2;
    if (!depuisHaut.current) return;
    toucheDepartY.current = e.touches[0].clientY;
    toucheDepartX.current = e.touches[0].clientX;
    setEnGlissade(true);
  }

  function toucheBouge(e: React.TouchEvent) {
    if (!depuisHaut.current) return;
    const dy = e.touches[0].clientY - toucheDepartY.current;
    const dx = Math.abs(e.touches[0].clientX - toucheDepartX.current);
    if (dy > 0 && dy > dx) setGlisseY(Math.min(dy, 260));
  }

  function toucheFin() {
    if (glisseY > 110) onClose();
    else setGlisseY(0);
    setEnGlissade(false);
    depuisHaut.current = false;
  }

  async function signaler() {
    if (!raison || signalEnvoi || occupe) return;
    setSignalEnvoi(true);
    setMsg(undefined);
    const { error } = await sb.rpc('signaler', { p_user: c.id, p_reason: raison });
    setSignalEnvoi(false);
    if (error) return setMsg(error.message.includes('trop_de') ? t('c.reportLimit') : t('c.actionErr'));
    onSignale();
  }

  /** Bloquer sans signaler (la fiche se referme : la personne disparaît du Fil et de Découvrir). */
  async function bloquer() {
    if (blocageEnvoi || occupe) return;
    setBlocageEnvoi(true);
    setMsg(undefined);
    const { error } = await sb.rpc('bloquer', { p_user: c.id });
    setBlocageEnvoi(false);
    if (error) return setMsg(t('fiche.blockErr'));
    onSignale();
  }

  function lienPartage() {
    return typeof window !== 'undefined' ? window.location.origin : '';
  }

  async function copierLien() {
    try {
      await navigator.clipboard.writeText(lienPartage());
      setCopie(true);
      setTimeout(() => setCopie(false), 2000);
    } catch { /* presse-papiers indisponible */ }
  }

  async function partager() {
    const url = lienPartage();
    const data = { title: 'loveinfinity', text: t('fiche.shareText'), url };
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share(data);
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
      }
    }
    await copierLien();
  }

  function debutSwipePhoto(e: React.PointerEvent<HTMLDivElement>) {
    if (nbPhotos <= 1) return;
    swipeX.current = e.clientX;
    glissePhoto.current = false;
  }

  function finSwipePhoto(e: React.PointerEvent<HTMLDivElement>) {
    if (swipeX.current === null || nbPhotos <= 1) return;
    const delta = e.clientX - swipeX.current;
    swipeX.current = null;
    if (Math.abs(delta) >= 36) {
      glissePhoto.current = true;
      if (delta > 0) setVue((v) => (v > 0 ? v - 1 : nbPhotos - 1));
      else setVue((v) => (v + 1) % nbPhotos);
    }
  }

  function toucherPhoto(e: React.MouseEvent<HTMLDivElement>) {
    if (glissePhoto.current) { glissePhoto.current = false; return; }
    if ((e.target as HTMLElement).closest('button') || nbPhotos <= 1) return;
    const r = e.currentTarget.getBoundingClientRect();
    const rel = (e.clientX - r.left) / r.width;
    if (rel < 0.5) setVue((v) => (v > 0 ? v - 1 : nbPhotos - 1));
    else setVue((v) => (v + 1) % nbPhotos);
  }

  const niveauVerif = Math.min(3, Math.max(0, c.verification_level ?? 0));
  const labelVerif = niveauVerif >= 3 ? t('badge.verif3') : niveauVerif === 2 ? t('badge.verif2') : t('lvl.1');
  const estEnLigne = apercu || enLigne || (c.presence_visible !== false && Boolean(c.en_ligne));

  const cleAstro = c.astro ?? signeAstro(c.birth_date);
  const astro = cleAstro ? infoAstro(cleAstro, t.lang) : null;
  const lieuAffiche = lieu(c.ville, c.pays, t.lang, true);
  const metierAffiche = c.profession ? traduireVal(t, c.profession) : '';

  const interets = Array.from(new Set((c.interets ?? []).map((x) => x.trim()).filter(Boolean)));
  const langues = Array.from(new Set((c.langues ?? []).map((x) => x.trim()).filter(Boolean)));

  const sourceCommun = commun ?? communs;
  const mesInterets = !apercu ? (sourceCommun?.interets ?? []) : [];
  const mesLangues = !apercu ? (sourceCommun?.langues ?? []) : [];
  const setIntCommun = new Set(mesInterets.map(normInteret));
  const setLangCommun = new Set(mesLangues.map((x) => x.trim().toLowerCase()));
  const interetsCommuns = interets.filter((x) => setIntCommun.has(normInteret(x)));
  const languesCommunes = langues.filter((x) => setLangCommun.has(x.trim().toLowerCase()));

  const affinite = !apercu && sourceCommun ? calculerAffinite(sourceCommun, c) : null;
  const peutReagir = Boolean(!apercu && !sansActions && !masquerMessage && onReagirElement);

  // Racines & prochain séjour (Diaspora / Voyage)
  const origineNom = c.origine_pays && (!c.pays || c.origine_pays.toUpperCase() !== c.pays.toUpperCase())
    ? nomPays(c.origine_pays, t.lang)
    : '';
  const sejourValide = Boolean(c.sejour_pays && (!c.sejour_fin || sejourEstActif(c.sejour_fin)));
  const lieuSejour = sejourValide ? lieu(c.sejour_ville ?? '', c.sejour_pays, t.lang, true) : '';
  const texteSejour = lieuSejour
    ? (c.sejour_fin
        ? t('dia.tripBadge', { place: lieuSejour, date: t.date(c.sejour_fin, { day: 'numeric', month: 'short' }) })
        : t('dia.tripBadgeNoDate', { place: lieuSejour }))
    : '';

  // En bref : attributs complémentaires normalisés, sans répéter inutilement Ville & Profession déjà présents sous le nom.
  // Enfants : « 2 enfants » / « 4+ enfants » quand le nombre est renseigné, sinon le projet (« J'en veux », « Aucun »…).
  const enfantsVal = c.enfants_nb && c.enfants_nb > 0
    ? t.n('fiche.kidsN', c.enfants_nb, { n: c.enfants_nb >= 4 ? '4+' : c.enfants_nb })
    : c.enfants ? traduireVal(t, c.enfants) : '';
  const brefPrincipaux: ({ icone: React.ReactNode; label: string; val: string } | null)[] = [
    c.intention ? { icone: <TargetIcon size={14} />, label: t('fiche.looking'), val: traduireVal(t, c.intention) } : null,
    enfantsVal ? { icone: <UserIcon size={14} />, label: t('fiche.kids'), val: enfantsVal } : null,
    c.tabac ? { icone: <SmokeIcon size={14} />, label: t('fiche.smoke'), val: traduireVal(t, c.tabac) } : null,
    c.alcool ? { icone: <GlassIcon size={14} />, label: t('fiche.alcohol'), val: traduireVal(t, c.alcool) } : null,
    c.religion && c.religion !== 'Je préfère ne pas dire' ? { icone: <ShieldIcon size={14} />, label: t('fiche.religion'), val: traduireVal(t, c.religion) } : null,
    c.taille_cm ? { icone: <RulerIcon size={14} />, label: t('fiche.height'), val: `${c.taille_cm} cm` } : null,
    c.etudes ? { icone: <CapIcon size={14} />, label: t('fiche.studies'), val: traduireVal(t, c.etudes) } : null,
    c.situation_pro && c.situation_pro !== 'Je préfère ne pas dire' ? { icone: <BriefcaseIcon size={14} />, label: t('fiche.workStatus'), val: traduireVal(t, c.situation_pro) } : null,
    c.style_vie ? { icone: <UserIcon size={14} />, label: t('fiche.lifestyle'), val: traduireVal(t, c.style_vie) } : null,
    c.premier_rdv ? { icone: <HeartIcon size={13} filled={false} />, label: t('fiche.firstDate'), val: traduireVal(t, c.premier_rdv) } : null,
    c.musique ? { icone: <GlobeIcon size={14} />, label: t('fiche.music'), val: c.musique.trim() } : null,
  ];
  let bref = brefPrincipaux.filter((x): x is { icone: React.ReactNode; label: string; val: string } => Boolean(x));
  if (bref.length === 0) {
    const secours: ({ icone: React.ReactNode; label: string; val: string } | null)[] = [
      lieuAffiche ? { icone: <PinIcon size={14} />, label: t('fiche.city'), val: lieuAffiche } : null,
      metierAffiche ? { icone: <BriefcaseIcon size={14} />, label: t('fiche.job'), val: metierAffiche } : null,
      nomPays(c.pays, t.lang) && !lieuAffiche ? { icone: <GlobeIcon size={14} />, label: t('fiche.origin'), val: `${drapeau(c.pays)} ${nomPays(c.pays, t.lang)}`.trim() } : null,
    ];
    bref = secours.filter((x): x is { icone: React.ReactNode; label: string; val: string } => Boolean(x));
  }

  const lieuxFavoris = (c.lieux_favoris ?? []).filter((l) => l && l.nom?.trim() && l.type?.trim());
  const promptsValides = (c.prompts ?? []).filter((p) => p && typeof p.q === 'string' && typeof p.a === 'string' && p.q.trim() && p.a.trim());


  return (
    <div
      ref={ficheRef}
      className={`fiche${apercu || sansActions ? ' fiche-apercu' : ''}`}
      data-ambiance={ambiance}
      role="dialog"
      aria-modal="true"
      aria-label={t('pile.profileOf', { name: c.prenom, age: c.age })}
      style={glisseY ? { transform: `translateY(${glisseY}px)`, transition: enGlissade ? 'none' : 'transform .25s ease', opacity: Math.max(1 - glisseY / 400, 0.55) } : undefined}
      onTouchStart={toucheDebut}
      onTouchMove={toucheBouge}
      onTouchEnd={toucheFin}
    >
      <div className="fiche-shell">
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
            <span className="fiche-poignee" aria-hidden="true" />
            <div className="fiche-top-actions">
              {!apercu && (
                <>
                  {copie && <span className="fiche-copie" role="status">{t('fiche.copied')}</span>}
                  <button type="button" className="fiche-mode-btn" onClick={partager} aria-label={t('fiche.share')} title={t('fiche.share')}>
                    <ShareIcon size={17} />
                  </button>
                </>
              )}
              <button
                type="button"
                className="fiche-mode-btn"
                onClick={basculerAmbiance}
                aria-label={t(ambiance === 'clair' ? 'fiche.modeSombre' : 'fiche.modeClair')}
                title={t(ambiance === 'clair' ? 'fiche.modeSombre' : 'fiche.modeClair')}
              >
                {ambiance === 'clair' ? <MoonIcon size={17} /> : <SunIcon size={17} />}
              </button>
              <button type="button" className="fiche-close" onClick={onClose} aria-label={t('fiche.close')}>
                <XIcon size={18} />
              </button>
            </div>
          </div>
        </header>

        <div className="fiche-in">
          <div className={`fiche-cadre${th && voyeurPremium ? ` cadre-${th}` : ''}`}>
            <div
              className={`fiche-ph${nbPhotos > 1 ? ' cliquable' : ''}`}
              data-parallaxe="0.3"
              data-parallaxe-cible="img"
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

              {(niveauVerif > 0 || c.premium || c.anniversaire) && (
                <div className="fiche-ph-badges">
                  {c.anniversaire && <span className="fiche-anniv">🎂 {t('anniv.badge')}</span>}
                  {niveauVerif > 0 && (
                    <span className={`fiche-badge-verif${niveauVerif >= 3 ? ' certif' : ''}`}>
                      <ShieldIcon size={14} />
                      <span>{labelVerif}</span>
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
            {coupDeCoeur && (
              <div className="fiche-cdc" role="status">
                <span className="fiche-cdc-ico" aria-hidden="true"><SparklesIcon size={18} /></span>
                <div>
                  <b>{t('dec.cdc')}</b>
                  <span>{t('dec.cdcSub')}</span>
                </div>
              </div>
            )}

            <div className="fiche-entete">
              <div className="fiche-nom">
                <span>{c.prenom}</span>
                {c.age > 0 && <span className="fiche-age">{c.age}</span>}
                {estEnLigne && <i className="fiche-online" role="img" aria-label={t('chat.online')} title={t('chat.online')} />}
              </div>
              {(lieuAffiche || metierAffiche || astro) && (
                <div className="fiche-sous">
                  {lieuAffiche && <span className="fiche-sous-lieu">{!drapeau(c.pays) && <PinIcon size={15} />}{lieuAffiche}</span>}
                  {metierAffiche && <span>{lieuAffiche ? ` · ${metierAffiche}` : metierAffiche}</span>}
                  {astro && <span className="astro-sym">{(lieuAffiche || metierAffiche) ? ' · ' : ''}{astro.emoji} {astro.nom}</span>}
                </div>
              )}
              {dateMembreValide && (
                <p className="fiche-depuis fiche-depuis-ligne">{t('fiche.since', { date: t.date(c.membre_depuis, { month: 'long', year: 'numeric' }) })}</p>
              )}
              {(origineNom || texteSejour) && (
                <div className="fiche-diaspora">
                  {origineNom && (
                    <span className="fiche-dia-pill">
                      {!drapeau(c.origine_pays) && <GlobeIcon size={13} />} {t('dia.rootsBadge', { country: `${drapeau(c.origine_pays)} ${origineNom}`.trim() })}
                    </span>
                  )}
                  {texteSejour && (
                    <span className="fiche-dia-pill sejour">
                      <CalendarIcon size={13} /> {texteSejour}
                    </span>
                  )}
                </div>
              )}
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

            {affinite && (
              <section className="fiche-sec">
                <div className="fiche-affinite">
                  <div className="fiche-aff-haut">
                    <span className="fiche-aff-titre"><HeartIcon size={14} /> {t('aff.title')}</span>
                    <b className="fiche-aff-score">{t('aff.badge', { n: affinite.score })}</b>
                  </div>
                  <div className="fiche-aff-jauge" aria-hidden="true">
                    <i style={{ width: `${affinite.score}%` }} />
                  </div>
                  {affinite.raisons.length > 0 && (
                    <div className="fiche-pills" style={{ marginTop: 8 }}>
                      {affinite.raisons.map((r, idx) => (
                        <span key={`${r.cle}-${idx}`} className="fiche-pill-or">
                          {libelleRaisonAffinite(t, r)}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            )}

            {c.vocal_url && (
              <section className="fiche-sec">
                <LecteurVocalProfil
                  url={c.vocal_url}
                  ms={c.vocal_ms}
                  question={c.vocal_question}
                  onReagir={peutReagir ? () => onReagirElement!(t('react.quoteVoice')) : undefined}
                />
              </section>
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
                          <span key={x} className="fiche-pill-or">{traduireVal(t, x)}</span>
                        ))}
                      </div>
                    </>
                  )}
                  {languesCommunes.length > 0 && (
                    <span className="fiche-mute-txt">
                      {t('fiche.commonLangs', { list: languesCommunes.map((x) => traduireVal(t, x)).join(', ') })}
                    </span>
                  )}
                </div>
              </section>
            )}

            {bioPropre && (
              <div className="fiche-bio-wrap">
                <p ref={bioRef} className={`fiche-bio${bioOuverte ? '' : ' serre'}`}>{bioPropre}</p>
                {bioDeborde && (
                  <button type="button" className="fiche-bio-plus" onClick={() => setBioOuverte((v) => !v)} aria-expanded={bioOuverte}>
                    {t(bioOuverte ? 'fiche.less' : 'fiche.more')}
                  </button>
                )}
                {peutReagir && (
                  <button
                    type="button"
                    className="fp-react-btn fp-react-inline"
                    onClick={() => onReagirElement!(t('react.quoteBio', { txt: bioPropre.length > 42 ? `${bioPropre.slice(0, 42)}…` : bioPropre }))}
                  >
                    <MsgIcon size={12} /> {t('react.btn')}
                  </button>
                )}
              </div>
            )}

            {!apercu && publications && publications.length > 0 && (
              <section className="fiche-sec">
                <h3>{t('fiche.posts')}</h3>
                <div className="fiche-pubs" role="list" aria-label={t('fiche.posts')}>
                  {publications.map((p) => (
                    <Link key={p.id} role="listitem" className={`fiche-pub ${p.kind}${p.kind === 'texte' ? ` st-fond f${p.fond ?? 0}` : ''}`} href={`/fil?p=${p.id}`} aria-label={t('fiche.postOpen')}>
                      {p.kind === 'texte' ? <p>{p.texte}</p> : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.url} alt="" loading="lazy" draggable={false} />
                      )}
                      {p.kind === 'video' && <span className="fiche-pub-video" aria-hidden="true"><PlayIcon size={14} /></span>}
                    </Link>
                  ))}
                </div>
                <p className="small fiche-posts-hint">{t('fiche.postsHint')}</p>
              </section>
            )}

            {bref.length > 0 && (
              <section className="fiche-sec">
                <h3>{t('fiche.briefT')}</h3>
                <div className="fiche-grille">
                  {bref.map((item, idx) => (
                    <div key={item.label} className={`fiche-item${bref.length % 2 === 1 && idx === bref.length - 1 ? ' large' : ''}`}>
                      <small>{item.icone}<span>{item.label}</span></small>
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
                  <div className="astro-ligne">
                    <span className="astro-medaillon astro-sym" aria-hidden="true">{astro.emoji}</span>
                    <b>{astro.titre}</b>
                  </div>
                  <p>{astro.texte}</p>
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
                        <div className="qa-bloc-haut">
                          <small>{labelQ}</small>
                          {peutReagir && (
                            <button
                              type="button"
                              className="fp-react-btn"
                              onClick={() => onReagirElement!(t('react.quotePrompt', { txt: p.a.length > 36 ? `${p.a.slice(0, 36)}…` : p.a }))}
                            >
                              <MsgIcon size={12} /> {t('react.btn')}
                            </button>
                          )}
                        </div>
                        <p>{p.a}</p>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {interets.length > 0 && (
              <section className="fiche-sec">
                <h3>{t('fiche.interestsShort')}</h3>
                <div className="fiche-pills">
                  {interets.map((x) => (
                    <span key={x} className={`fiche-chip-int${!apercu && setIntCommun.has(normInteret(x)) ? ' commun' : ''}`}>
                      {traduireVal(t, x)}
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
                    <span key={x} className="fiche-chip-lang">{traduireVal(t, x)}</span>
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
                      <span>{traduireVal(t, l.type)}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {!apercu && th && !voyeurPremium && (
              <Link className="fiche-nudge" href="/abonnement#choix">
                <CrownIcon size={18} />{t('th.nudge')}
              </Link>
            )}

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
                    <div className="fiche-blocage">
                      {blocageDemande ? (
                        <>
                          <p className="small">{t('fiche.blockConfirm', { name: c.prenom })}</p>
                          <div className="row" style={{ gap: 8 }}>
                            <button type="button" className="fiche-btn-ghost rouge" disabled={blocageEnvoi || occupe} onClick={bloquer}>{t('fiche.blockYes')}</button>
                            <button type="button" className="fiche-btn-ghost" onClick={() => setBlocageDemande(false)}>{t('fiche.blockNo')}</button>
                          </div>
                        </>
                      ) : (
                        <button type="button" className="fiche-btn-ghost" onClick={() => setBlocageDemande(true)}>{t('fiche.block', { name: c.prenom })}</button>
                      )}
                    </div>
                  </div>
                )}
              </section>
            )}
          </div>
        </div>

        {!apercu && sansActions && actions && (
          <div className="fiche-barre">
            <div className="fiche-barre-capsule">
              <button type="button" className="rond cadeau" disabled={actions.occupe} onClick={actions.onCadeau} aria-label={t('fiche.giftAria', { name: c.prenom })} title={t('fiche.giftAria', { name: c.prenom })}><GiftIcon size={22} /></button>
              {actions.etat === 'match' && actions.onMessage && (
                <button type="button" className="rond msg" onClick={actions.onMessage} aria-label={t('pile.writeAria', { name: c.prenom })} title={t('pile.writeAria', { name: c.prenom })}><MsgIcon size={20} /></button>
              )}
              <button
                type="button"
                className={`rond like${actions.etat !== 'aucun' ? ' fait' : ''}`}
                disabled={actions.occupe || actions.etat !== 'aucun'}
                onClick={actions.onLike}
                aria-label={actions.etat === 'match' ? t('fiche.matchNow') : actions.etat === 'like' ? t('fiche.likeSentAlready') : t('pile.likeAria', { name: c.prenom })}
                title={actions.etat === 'match' ? t('fiche.matchNow') : actions.etat === 'like' ? t('fiche.likeSentAlready') : t('pile.likeAria', { name: c.prenom })}
              >
                <HeartIcon size={28} filled={actions.etat !== 'aucun'} />
              </button>
            </div>
          </div>
        )}

        {!apercu && !sansActions && (
          <div className="fiche-barre">
            <div className="fiche-barre-capsule">
              <button type="button" className="rond pass" disabled={occupe} onClick={onPass} aria-label={t('pile.passAria', { name: c.prenom })}><XIcon size={26} /></button>
              {!masquerMessage && (
                <button type="button" className="rond msg" disabled={occupe} onClick={onMessage} aria-label={t('pile.writeAria', { name: c.prenom })}><MsgIcon size={22} /></button>
              )}
              <button type="button" className="rond like" disabled={occupe} onClick={onLike} aria-label={t('pile.likeAria', { name: c.prenom })}><HeartIcon size={30} /></button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
