'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ENFANTS, ETUDES, RELIGIONS, SITUATIONS_PRO, type LieuFavori } from '@/lib/profile';
import type { SigneAstro } from '@/lib/astro';
import { calculerAffinite, sejourEstActif, type MonProfilAffinite } from '@/lib/affinite';
import { FicheProfil } from '@/components/FicheProfil';
import { useDefilement } from '@/components/useDefilement';
import { aMotif, themeEffectif } from '@/lib/themes';
import { lieu, listePays, nomPays } from '@/lib/pays';
import { LockIcon, CrownIcon, GiftIcon, HeartIcon, InfoIcon, MicIcon, MsgIcon, PinIcon, ShieldIcon, SlidersIcon, SparklesIcon, XIcon, SendIcon, UndoIcon, BoltIcon, BriefcaseIcon, CapIcon } from '@/components/Icons';
import { SwitchFil } from '@/components/SwitchFil';
import { FeuilleCadeau } from '@/components/FeuilleCadeau';
import { CadeauPop, useCadeauPop } from '@/components/CadeauPop';
import { FeuilleRecharge } from '@/components/FeuilleRecharge';
import { catalogueEnMemoire, chargerCatalogue, fixerSolde } from '@/lib/portefeuilleClient';
import { useT } from '@/components/I18n';
import { usePresenceEnLigne } from '@/components/PresenceApp';
import { supabaseBrowser } from '@/lib/supabase/client';
import '@/app/membre.css';

export type Carte = {
  id: string; prenom: string; age: number; ville: string; bio: string | null; intention: string | null;
  profession: string | null; pays?: string; interets: string[]; langues: string[]; verification_level: number;
  taille_cm: number | null; etudes: string | null; membre_depuis: string; photos: string[];
  /** Situation professionnelle actuelle (salarié, indépendant, étudiant…), distincte du métier. */
  situation_pro?: string | null;
  theme?: string; prompts?: { q: string; a: string }[]; premium?: boolean; birth_date?: string | null; presence_visible?: boolean;
  astro?: SigneAstro; en_ligne?: boolean; booste?: boolean; anniversaire?: boolean;
  style_vie?: string | null; premier_rdv?: string | null; musique?: string | null;
  enfants?: string | null; enfants_nb?: number | null; tabac?: string | null; alcool?: string | null; religion?: string | null; lieux_favoris?: LieuFavori[];
  origine_pays?: string | null; sejour_pays?: string | null; sejour_ville?: string | null; sejour_fin?: string | null;
  vocal_url?: string | null; vocal_ms?: number | null; vocal_question?: string | null;
};

export type Filtres = {
  age_min: number; age_max: number; ville: string; pays?: string; intention: string;
  tmin?: number; tmax?: number; etu?: string; enf?: string; rel?: string; vf?: boolean;
  sit?: string;
  ha?: boolean; dia?: boolean;
};

type Action = 'like' | 'pass';
/** Cadeau d'attention : le like part avec un sticker du catalogue et un mot facultatif (≤ 120). */
type Offrande = { cadeau: string; message: string };

const SEUIL = 110;

export function Pile({ cartes, restants, moi, filtres, peutEcrire, certifie = true, stories, premium, abonne, boost, coupDeCoeurId }: {
  cartes: Carte[];
  restants: number | null;
  moi: { prenom: string; photo: string | null } & MonProfilAffinite;
  filtres: Filtres;
  peutEcrire: boolean;
  /** Profil certifié (niveau 3) : sinon les cadeaux Prestige sont verrouillés dans le sélecteur. */
  certifie?: boolean;
  stories?: React.ReactNode;
  premium?: boolean;
  abonne?: boolean;
  boost?: { actif_jusqua: string | null; prochain: string | null };
  coupDeCoeurId?: string | null;
}) {
  const router = useRouter();
  const t = useT();
  const [i, setI] = useState(0);
  const [photo, setPhoto] = useState(0);
  const [reste, setReste] = useState(restants);
  const [match, setMatch] = useState<{ c: Carte; id: string | null } | null>(null);
  const [erreur, setErreur] = useState<{ message: string; abo?: boolean; code?: string }>();
  const [upsell, setUpsell] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [fiche, setFiche] = useState(false);
  const [ecrire, setEcrire] = useState(false);
  const [cadeauOuvert, setCadeauOuvert] = useState(false);
  /** Vrai quand le dernier like + cadeau a déclenché un match : l'écran « C'est un match » prime sur l'effet du cadeau. */
  const matchRecu = useRef(false);
  const { pop: cadeauPop, jouerEnvoi } = useCadeauPop();
  const [recharge, setRecharge] = useState(false);
  const [brouillon, setBrouillon] = useState('');
  const [filtreOuvert, setFiltreOuvert] = useState(false);
  const [dx, setDx] = useState(0);
  const enLigne = usePresenceEnLigne();
  const [inactif, setInactif] = useState(false);
  const minuteurInactif = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    function reinitialiser() {
      setInactif(false);
      clearTimeout(minuteurInactif.current);
      minuteurInactif.current = setTimeout(() => setInactif(true), 25000);
    }
    reinitialiser();
    const evs = ['pointerdown', 'keydown', 'touchstart', 'scroll', 'wheel'] as const;
    evs.forEach((e) => window.addEventListener(e, reinitialiser, { passive: true }));
    return () => { clearTimeout(minuteurInactif.current); evs.forEach((e) => window.removeEventListener(e, reinitialiser)); };
  }, [i]);
  const [mode, setMode] = useState<'' | 'glisse' | 'vole' | 'retour'>('');
  // Catalogue préchargé : la première feuille cadeau s'ouvre instantanément.
  useEffect(() => { void chargerCatalogue().then(() => undefined, () => undefined); }, []);
  const [boostJusqua, setBoostJusqua] = useState(boost?.actif_jusqua ?? null);
  const [boostOccupe, setBoostOccupe] = useState(false);
  const depart = useRef<{ x: number } | null>(null);
  const bouge = useRef(false);
  const c = cartes[i];
  // Précharge les 2 premières photos des 3 profils suivants : plus de carte vide entre deux profils.
  useEffect(() => {
    for (const suivante of cartes.slice(i + 1, i + 4)) for (const src of suivante.photos.slice(0, 2)) { const im = new Image(); im.decoding = 'async'; im.src = src; }
  }, [i, cartes]);
  const suivante = cartes[i + 1];
  const th = c ? themeEffectif(c) : null;
  useDefilement(c?.photos.length ?? 0, photo, setPhoto, Boolean(c) && !fiche && !ecrire && !filtreOuvert && !match && !cadeauOuvert && mode === '' && !envoi);
  const nbFiltres =
    (filtres.age_min > 18 ? 1 : 0) +
    (filtres.age_max < 99 ? 1 : 0) +
    (filtres.ville ? 1 : 0) +
    (filtres.pays ? 1 : 0) +
    (filtres.intention ? 1 : 0) +
    (filtres.ha ? 1 : 0) +
    (filtres.dia ? 1 : 0) +
    (filtres.tmin ? 1 : 0) +
    (filtres.tmax ? 1 : 0) +
    (filtres.etu ? 1 : 0) +
    (filtres.enf ? 1 : 0) +
    (filtres.rel ? 1 : 0) +
    (filtres.sit ? 1 : 0) +
    (filtres.vf ? 1 : 0);

  // Index courant lisible hors rendu (retour arrière, annulation) et dernière action en route.
  const iRef = useRef(0);
  iRef.current = i;
  const enCours = useRef<{ carte: string; promesse: Promise<boolean> } | null>(null);

  /**
   * Enregistre le choix sur la carte courante. `immediat` : la pile avance tout de suite et le serveur répond ensuite
   * (like, passe, cadeau) ; s'il refuse, la carte revient tant qu'on n'a pas déjà agi sur la suivante.
   * Avec un cadeau, un seul appel atomique (like + débit) : si le cadeau est refusé, le like ne part pas.
   */
  const agir = useCallback(async (action: Action, note?: string, offrande?: Offrande, immediat = false): Promise<boolean> => {
    if (!c || envoi || enCours.current?.carte === c.id) return false;
    setErreur(undefined);
    const carte = c; const index = i;
    if (immediat) { setI((n) => n + 1); setPhoto(0); } else setEnvoi(true);
    const promesse = (async () => {
      try {
        const r = await fetch(offrande ? '/api/cadeau/aimer' : '/api/swipe', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(offrande ? { to: carte.id, cadeau: offrande.cadeau, message: offrande.message } : { to: carte.id, action, note }),
        });
        if (r.status === 401) { router.push('/connexion'); return false; }
        const j = await r.json();
        if (!j.ok) {
          setErreur({ message: j.message, abo: j.code === 'limite', code: j.code });
          if (j.code === 'limite') setUpsell(true);
          if (j.code === 'solde_insuffisant') setRecharge(true);
          return false;
        }
        if (j.restants !== undefined) setReste(j.restants);
        if (typeof j.cadeau?.solde_xof === 'number') fixerSolde(j.cadeau.solde_xof);
        if (j.match) { setMatch({ c: carte, id: j.matchId ?? null }); matchRecu.current = true; }
        return true;
      } catch {
        setErreur({ message: t('c.netErr') });
        return false;
      }
    })();
    enCours.current = { carte: carte.id, promesse };
    const ok = await promesse;
    if (enCours.current?.promesse === promesse) enCours.current = null;
    if (!immediat) setEnvoi(false);
    else if (!ok && iRef.current === index + 1) {
      // Refusé : la carte revient (elle n'a pas été likée ni débitée).
      setI(index); setPhoto(0); setMode('retour'); setDx(0);
      setTimeout(() => setMode(''), 260);
    }
    return ok;
  }, [c, envoi, router, t, i]);

  async function annuler() {
    if (i === 0 || envoi) return;
    if (!abonne) { router.push('/abonnement?plan=essentiel#choix'); return; }
    // Le swipe précédent est peut-être encore en route : on attend qu'il soit enregistré avant de l'annuler.
    if (enCours.current) await enCours.current.promesse;
    const idx = iRef.current;
    if (idx === 0 || !cartes[idx - 1]) return;
    setEnvoi(true); setErreur(undefined);
    const { error } = await supabaseBrowser().rpc('annuler_swipe', { p_to: cartes[idx - 1].id });
    setEnvoi(false);
    if (error) return setErreur({ message: error.message.includes('match_existe') ? t('pile.undoMatch') : t('pile.undoErr') });
    setI(idx - 1); setPhoto(0); setMatch(null);
  }

  async function lancerBoost() {
    if (!premium) { router.push('/abonnement#choix'); return; }
    setBoostOccupe(true); setErreur(undefined);
    const { error } = await supabaseBrowser().rpc('lancer_boost');
    setBoostOccupe(false);
    if (error) return setErreur({ message: t('boost.err') });
    setBoostJusqua(new Date(Date.now() + 30 * 60000).toISOString());
    router.refresh();
  }
  const boostActif = Boolean(boostJusqua && new Date(boostJusqua) > new Date());
  const boostAttente = Boolean(boost?.prochain && new Date(boost.prochain) > new Date());

  /** Fait sortir la carte puis enregistre le choix ; si la base refuse, la carte revient. */
  /** Fait sortir la carte, puis la pile avance sans attendre le serveur ; si la base refuse, la carte revient. */
  const envoler = useCallback(async (action: Action) => {
    if (!c || envoi || mode === 'vole') return;
    setFiche(false);
    setCadeauOuvert(false);
    setMode('vole');
    setDx(action === 'like' ? 700 : -700);
    setEnvoi(true);
    await new Promise((r) => setTimeout(r, 260));
    setEnvoi(false);
    setMode('');
    setDx(0);
    await agir(action, undefined, undefined, true);
  }, [c, envoi, mode, agir]);

  const offrandeEnCours = useRef(false);
  /** Cadeau d'attention : la feuille se referme et la carte s'envole tout de suite ; le débit et le like suivent. */
  async function offrir(cadeau: string, message: string) {
    if (!c || envoi || offrandeEnCours.current || mode === 'vole') return;
    offrandeEnCours.current = true;
    setCadeauOuvert(false);
    setMode('vole');
    setDx(700);
    setEnvoi(true);
    await new Promise((r) => setTimeout(r, 260));
    setEnvoi(false);
    setMode('');
    setDx(0);
    matchRecu.current = false;
    const ok = await agir('like', undefined, { cadeau, message }, true);
    offrandeEnCours.current = false;
    // Une fois le serveur d'accord (jamais d'effet pour un cadeau refusé) : le grand effet d'envoi du Fil, avec
    // l'animation signature des Prestige ; l'écran « C'est un match » prime s'il s'ouvre.
    const offert = catalogueEnMemoire()?.find((x) => x.id === cadeau);
    if (ok && offert && !matchRecu.current) jouerEnvoi(offert);
  }

  async function envoyerMessage(note: string) {
    const ok = await agir('like', note);
    if (ok) {
      setEcrire(false);
      setBrouillon('');
    }
    return ok;
  }

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (fiche || ecrire || filtreOuvert || match || cadeauOuvert) return;
      if (e.key === 'ArrowRight') envoler('like');
      if (e.key === 'ArrowLeft') envoler('pass');
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [envoler, fiche, ecrire, filtreOuvert, match, cadeauOuvert]);

  function bas(e: React.PointerEvent<HTMLDivElement>) {
    if (envoi || mode === 'vole' || (e.target as HTMLElement).closest('button')) return;
    depart.current = { x: e.clientX };
    bouge.current = false;
    e.currentTarget.setPointerCapture(e.pointerId);
    setMode('glisse');
  }
  function deplace(e: React.PointerEvent<HTMLDivElement>) {
    if (!depart.current) return;
    const d = e.clientX - depart.current.x;
    if (Math.abs(d) > 8) bouge.current = true;
    setDx(d);
  }
  function lache() {
    if (!depart.current) return;
    depart.current = null;
    if (dx > SEUIL) envoler('like');
    else if (dx < -SEUIL) envoler('pass');
    else { setMode('retour'); setDx(0); setTimeout(() => setMode(''), 250); }
  }
  function toucher(e: React.MouseEvent<HTMLDivElement>) {
    if (bouge.current || !c) return;
    const r = e.currentTarget.getBoundingClientRect();
    const rel = (e.clientX - r.left) / r.width;
    const n = c.photos.length;
    if (rel < 0.34 && photo > 0) setPhoto(photo - 1);
    else if (rel > 0.66 && photo < n - 1) setPhoto(photo + 1);
    else if (rel >= 0.34 && rel <= 0.66) setFiche(true);
  }

  const haut = (
    <>
    <header className="mb-top">
      <SwitchFil actif="decouvrir" />
      <span className="sp" />
      {boostActif
        ? <span className="bst-chip on" role="status"><BoltIcon size={15} />{t('pile.boostOn', { time: t.time(boostJusqua!) })}</span>
        : <button type="button" className={`bst-chip${premium && boostAttente ? ' off' : ''}`} onClick={lancerBoost} disabled={boostOccupe || Boolean(premium && boostAttente)} aria-label={t('boost.t')}><BoltIcon size={15} />{premium && boostAttente ? t('pile.boostWait') : t('pile.boost')}{!premium && <LockIcon size={13} />}</button>}
      <button className="mb-ico" onClick={() => setFiltreOuvert(true)} aria-label={t('pile.filters')}>
        <SlidersIcon />{nbFiltres > 0 && <span className="pt">{nbFiltres}</span>}
      </button>
    </header>
    {stories}
    </>
  );

  const overlays = (
    <>
      {filtreOuvert && <FeuilleFiltres f={filtres} premium={Boolean(abonne)} onClose={() => setFiltreOuvert(false)} />}
      {upsell && <FeuilleLimite onClose={() => setUpsell(false)} />}
      {recharge && <FeuilleRecharge onClose={() => setRecharge(false)} />}
      {match && <EcranMatch c={match.c} moi={moi} matchId={match.id} onClose={() => setMatch(null)} />}
      {inactif && !fiche && !match && !filtreOuvert && !ecrire && !upsell && !cadeauOuvert && (
        <div className="nudge-inactif" role="note">
          <MsgIcon size={18} />
          <div><b>{t('dec.idleT')}</b><p>{t('dec.idleP')}</p></div>
          <div className="nudge-inactif-act">
            <Link href="/matchs" className="cta" style={{ height: 38 }}>{t('dec.idleGo')}</Link>
            <button type="button" onClick={() => setInactif(false)}>{t('dec.idleStay')}</button>
          </div>
        </div>
      )}
    </>
  );

  if (!c) {
    return (
      <div className="dk">
        {haut}
        <div className="vide" style={{ flex: 1, justifyContent: 'center' }}>
          <div className="rond-deco"><HeartIcon size={38} /></div>
          <h2>{t('pile.seenAll')}</h2>
          <p>{nbFiltres ? t('pile.seenFilters') : t('pile.seenNone')}</p>
          <div className="col" style={{ width: '100%', maxWidth: 300 }}>
            {nbFiltres > 0 && <button className="cta" onClick={() => setFiltreOuvert(true)}>{t('pile.editFilters')}</button>}
            <button className={`cta${nbFiltres ? ' ghost' : ''}`} onClick={() => router.refresh()}>{t('pile.refresh')}</button>
          </div>
        </div>
        {overlays}
      </div>
    );
  }

  const rot = dx / 18;
  const p = Math.max(0, Math.min(1, Math.abs(dx) / SEUIL));
  const style: React.CSSProperties = { transform: `translateX(${dx}px) rotate(${rot}deg)`, opacity: mode === 'vole' ? 0 : 1 };

  const estCdc = Boolean(coupDeCoeurId && c.id === coupDeCoeurId);
  const affinite = calculerAffinite(moi, c);
  const sejourActif = Boolean(c.sejour_pays && (!c.sejour_fin || sejourEstActif(c.sejour_fin)));
  const destSejour = sejourActif ? (c.sejour_ville?.trim() || nomPays(c.sejour_pays, t.lang)) : '';
  // Pastilles de la carte : voix, séjour, intention, études, situation pro ; les centres d'intérêt comblent le reste (sans dépasser ~4 pastilles).
  const situationPro = c.situation_pro && c.situation_pro !== 'Je préfère ne pas dire' ? t.v(c.situation_pro) : '';
  const nbFixes = [Boolean(c.vocal_url), Boolean(destSejour), Boolean(c.intention), Boolean(c.etudes), Boolean(situationPro)].filter(Boolean).length;
  const nbInterets = nbFixes >= 3 ? 0 : nbFixes === 2 ? 1 : c.vocal_url || destSejour ? 1 : 2;

  return (
    <div className="dk">
      {haut}
      <div className="dk-scene">
        {suivante && <div className="dk-next" aria-hidden="true" />}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {suivante && aMotif(themeEffectif(suivante)) && <img src={`/themes/${themeEffectif(suivante)}.jpg`} alt="" width={1} height={1} decoding="async" style={{ position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none' }} />}
        {suivante?.photos[0] && <img src={suivante.photos[0]} alt="" width={1} height={1} decoding="async" style={{ position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none' }} />}
        <div
          key={c.id}
          className={`dk-card ${mode} ${mode === '' ? 'arrive' : ''}${estCdc ? ' cdc' : ''}`}
          data-theme={th ?? undefined}
          style={style}
          onPointerDown={bas} onPointerMove={deplace} onPointerUp={lache} onPointerCancel={lache}
          onClick={toucher}
          role="group" aria-label={t('pile.profileOf', { name: c.prenom, age: c.age })}
        >
          <div className="dk-ph" style={{ transform: `translate3d(${dx * 0.22}px, 0, 0)` }}>
            {c.photos.map((src, n) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={src} className={`dk-img${n === photo ? ' on' : ''}`} src={src} alt={n === photo ? t('pile.photoN', { n: n + 1, name: c.prenom }) : ''} aria-hidden={n === photo ? undefined : true} draggable={false} decoding="async" />
            ))}
          </div>
          {c.photos.length > 1 && <div className="dk-bars" aria-hidden="true">{c.photos.map((_, n) => <i key={n} className={n === photo ? 'on' : ''} />)}</div>}
          {estCdc ? (
            <span className="dk-cdc"><SparklesIcon size={13} />{t('dec.cdc')}</span>
          ) : th && !premium ? (
            <button type="button" className="dk-pill" onClick={(e) => { e.stopPropagation(); router.push('/abonnement#choix'); }}><CrownIcon size={12} />{t('th.premiumPill')}</button>
          ) : (
            <span className="dk-aff">{affinite.score} %</span>
          )}
          {c.verification_level > 0 && <span className={`dk-verif${c.verification_level >= 3 ? ' certif' : ''}`}><ShieldIcon size={14} />{t(c.verification_level >= 3 ? 'badge.verif3' : c.verification_level === 2 ? 'badge.verif2' : 'lvl.1')}</span>}
          {c.anniversaire && <span className="dk-anniv">🎂 {t('anniv.badge')}</span>}
          <span className="dk-stamp l" style={{ opacity: dx > 0 ? p : 0 }}>{t('pile.like')}</span>
          <span className="dk-stamp p" style={{ opacity: dx < 0 ? p : 0 }}>{t('pile.pass')}</span>
          <div className="dk-info">
            <div className="dk-nom">{c.prenom}<span>{c.age}</span>{c.premium && <em className="badge-prem"><CrownIcon size={12} />{t('badge.premium')}</em>}</div>
            <div className="dk-ligne"><PinIcon size={15} />{lieu(c.ville, c.pays, t.lang)}{c.profession ? ` · ${c.profession}` : ''}</div>
            <div className="dk-chips">
              {c.vocal_url && <span className="dk-chip-voc"><MicIcon size={12} /> {t('voc.title')}</span>}
              {destSejour && <span className="dk-chip-dia">✈ {destSejour}</span>}
              {c.intention && <span>{t.v(c.intention)}</span>}
              {c.etudes && <span className="dk-chip-ico"><CapIcon size={12} /> {t.v(c.etudes)}</span>}
              {situationPro && <span className="dk-chip-ico"><BriefcaseIcon size={12} /> {situationPro}</span>}
              {c.interets.slice(0, nbInterets).map((x) => <span key={x}>{t.v(x)}</span>)}
            </div>
          </div>
          <button className="dk-more" onClick={(e) => { e.stopPropagation(); setFiche(true); }} aria-label={t('pile.seeAll', { name: c.prenom })}><InfoIcon size={22} /></button>
        </div>
      </div>

      {erreur && (
        <div className="erreur" role="alert">
          {erreur.message}{erreur.abo && <> <Link href="/abonnement" style={{ color: 'var(--accent)', fontWeight: 800 }}>{t('pile.offers')}</Link></>}
        </div>
      )}
      <div className="dk-actions">
        <button className="rond undo" disabled={envoi || i === 0} onClick={annuler} aria-label={t(abonne ? 'pile.undo' : 'pile.undoLock')}><UndoIcon size={22} />{!abonne && <span className="undo-lock"><LockIcon size={11} /></span>}</button>
        <button className="rond pass" disabled={envoi} onClick={() => envoler('pass')} aria-label={t('pile.passAria', { name: c.prenom })}><XIcon size={28} /></button>
        <button className="rond msg" disabled={envoi} onClick={() => { setBrouillon(''); setEcrire(true); }} aria-label={t('pile.writeAria', { name: c.prenom })}><MsgIcon size={24} /></button>
        <button className="rond cadeau" disabled={envoi} onClick={() => { setErreur(undefined); setCadeauOuvert(true); }} aria-label={t('pile.giftAria', { name: c.prenom })}><GiftIcon size={22} /></button>
        <button className="rond like" disabled={envoi} onClick={() => envoler('like')} aria-label={t('pile.likeAria', { name: c.prenom })}><HeartIcon size={34} /></button>
      </div>
      <p className="dk-reste" role="status">{reste === null ? t('pile.unlimited') : <><b>{reste}</b> {t.n('pile.left', reste)}{!abonne && <> · <Link href="/abonnement?plan=essentiel#choix" className="dk-up">{t('up.tip')}</Link></>}</>}</p>

      {fiche && (
        <FicheProfil
          voyeurPremium={Boolean(premium)}
          coupDeCoeur={estCdc}
          c={c}
          commun={moi}
          enLigne={c.presence_visible !== false && Boolean(enLigne.has(c.id) || c.en_ligne)}
          occupe={envoi}
          onClose={() => setFiche(false)}
          onPass={() => envoler('pass')}
          onLike={() => envoler('like')}
          onMessage={() => { setFiche(false); setBrouillon(''); setEcrire(true); }}
          onReagirElement={(prefill) => { setFiche(false); setBrouillon(prefill); setEcrire(true); }}
          onSignale={() => { setFiche(false); setPhoto(0); setI((n) => n + 1); }}
        />
      )}
      {cadeauPop && <CadeauPop pop={cadeauPop} />}
      {cadeauOuvert && (
        <FeuilleCadeau
          prenom={c.prenom}
          envoi={envoi}
          erreur={erreur?.message}
          sansBalance={erreur?.code === 'solde_insuffisant'}
          verifie={certifie}
          onClose={() => { setCadeauOuvert(false); setErreur(undefined); }}
          onEnvoyer={offrir}
        />
      )}
      {ecrire && (
        <FeuilleMessage
          c={c}
          initialTexte={brouillon}
          peutEcrire={peutEcrire}
          envoi={envoi}
          erreur={erreur?.message}
          onClose={() => { setEcrire(false); setBrouillon(''); }}
          onEnvoyer={envoyerMessage}
        />
      )}
      {overlays}
    </div>
  );
}

export function FeuilleMessage({ c, initialTexte = '', peutEcrire, envoi, erreur, onClose, onEnvoyer }: {
  c: Carte; initialTexte?: string; peutEcrire: boolean; envoi: boolean; erreur?: string; onClose: () => void; onEnvoyer: (t: string) => Promise<boolean>;
}) {
  const t = useT();
  const [texte, setTexte] = useState(initialTexte);
  const idees = [
    t('msg.i1', { name: c.prenom }),
    c.interets[0] ? t('msg.i2', { x: t.v(c.interets[0]).toLowerCase() }) : t('msg.i2b', { name: c.prenom }),
    c.ville ? t('msg.i3', { city: c.ville.split(',')[0] }) : t('msg.i3b'),
  ];
  return (
    <div className="voile" onClick={onClose}>
      <div className="feuille" role="dialog" aria-modal="true" aria-label={t('msg.dialog', { name: c.prenom })} onClick={(e) => e.stopPropagation()}>
        <div className="poignee" />
        <h2>{t('msg.title', { name: c.prenom })}</h2>
        <p className="small" style={{ color: 'var(--mute)', fontSize: 14 }}>{t('msg.explain', { name: c.prenom })}</p>
        {!peutEcrire ? (
          <>
            <div className="erreur">{t('msg.needVerif')}</div>
            <Link className="cta" href="/verification">{t('msg.verifyCta')}</Link>
          </>
        ) : (
          <>
            <textarea className="zone" value={texte} maxLength={280} onChange={(e) => setTexte(e.target.value)} placeholder={t('msg.ph', { name: c.prenom })} aria-label={t('msg.yours')} autoFocus />
            <div className="small" style={{ textAlign: 'right', marginTop: -8 }}>{texte.length}/280</div>
            <div className="pastilles" aria-label={t('msg.ideas')}>{idees.map((idee) => <button key={idee} className="pastille" onClick={() => setTexte(idee)}>{idee}</button>)}</div>
            {erreur && <div className="erreur" role="alert">{erreur}</div>}
            <button className="cta or" disabled={envoi || !texte.trim()} onClick={() => onEnvoyer(texte.trim())}><SendIcon size={18} /> {envoi ? t('msg.sending') : t('msg.send')}</button>
          </>
        )}
      </div>
    </div>
  );
}

function FeuilleFiltres({ f, onClose, premium }: { f: Filtres; onClose: () => void; premium: boolean }) {
  const router = useRouter();
  const t = useT();
  const [min, setMin] = useState(String(f.age_min));
  const [max, setMax] = useState(String(f.age_max));
  const [ville, setVille] = useState(f.ville);
  const [pays, setPays] = useState(f.pays ?? '');
  const liste = listePays(t.lang);
  const [intention, setIntention] = useState(f.intention);
  const [ha, setHa] = useState(Boolean(f.ha));
  const [dia, setDia] = useState(Boolean(f.dia));
  const [tmin, setTmin] = useState(f.tmin ? String(f.tmin) : '');
  const [tmax, setTmax] = useState(f.tmax ? String(f.tmax) : '');
  const [etu, setEtu] = useState(f.etu ?? '');
  const [sit, setSit] = useState(f.sit ?? '');
  const [enf, setEnf] = useState(f.enf ?? '');
  const [rel, setRel] = useState(f.rel ?? '');
  const [vf, setVf] = useState(Boolean(f.vf));

  const nActifs = [
    (parseInt(min, 10) || 18) > 18 || (parseInt(max, 10) || 99) < 99,
    ville.trim() !== '',
    pays !== '',
    intention !== '',
    ha,
    Boolean(pays && dia),
    ...(premium ? [Boolean(parseInt(tmin, 10) || parseInt(tmax, 10)), etu !== '', sit !== '', enf !== '', rel !== '', vf] : []),
  ].filter(Boolean).length;

  function appliquer(reset = false) {
    const q = new URLSearchParams();
    if (!reset) {
      const a = Math.max(18, Math.min(99, parseInt(min, 10) || 18));
      const b = Math.max(a, Math.min(99, parseInt(max, 10) || 99));
      if (a > 18) q.set('min', String(a));
      if (b < 99) q.set('max', String(b));
      if (pays) q.set('pays', pays);
      if (pays && dia) q.set('dia', '1');
      if (ville.trim()) q.set('ville', ville.trim());
      if (intention) q.set('but', intention);
      if (ha) q.set('ha', '1');
      if (premium) {
        const a2 = parseInt(tmin, 10), b2 = parseInt(tmax, 10);
        if (a2 >= 120) q.set('tmin', String(a2));
        if (b2 >= 120 && b2 <= 230) q.set('tmax', String(b2));
        if (etu) q.set('etu', etu);
        if (sit) q.set('sit', sit);
        if (enf) q.set('enf', enf);
        if (rel) q.set('rel', rel);
        if (vf) q.set('vf', '1');
      }
    }
    onClose();
    router.push(`/decouvrir${q.size ? `?${q}` : ''}`);
  }

  return (
    <div className="voile" onClick={onClose}>
      <div className="feuille filtres" role="dialog" aria-modal="true" aria-label={t('flt.title')} onClick={(e) => e.stopPropagation()}>
        <div className="poignee" />
        <header className="flt-tete">
          <h2>{t('flt.title')}{nActifs > 0 && <span className="flt-n" aria-label={`${nActifs}`}>{nActifs}</span>}</h2>
          <button type="button" className="flt-x" onClick={onClose} aria-label={t('flt.close')}><XIcon size={20} /></button>
        </header>
        <div className="flt-corps">
        <div className="flt-bloc">
          <label className="small" style={{ fontWeight: 800, display: 'block', marginBottom: 6 }} htmlFor="f-min">{t('flt.age')}</label>
          <div className="champ-num"><input id="f-min" inputMode="numeric" value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, '').slice(0, 2))} placeholder="18" aria-label={t('flt.min')} /><span>{t('flt.to')}</span><input inputMode="numeric" value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, '').slice(0, 2))} aria-label={t('flt.max')} /></div>
        </div>
        <div className="flt-bloc">
          <label className="small" style={{ fontWeight: 800, display: 'block', marginBottom: 6 }} htmlFor="f-pays">{t('flt.country')}</label>
          <select id="f-pays" className="flt-select" value={pays} onChange={(e) => setPays(e.target.value)}>
            <option value="">{t('flt.allCountries')}</option>
            {liste.tete.map((c) => <option key={c.code} value={c.code}>{c.nom}</option>)}
            <option disabled>──────────</option>
            {liste.reste.map((c) => <option key={c.code} value={c.code}>{c.nom}</option>)}
          </select>
          {pays && (
            <label className="check" style={{ marginTop: 10 }}>
              <input type="checkbox" checked={dia} onChange={(e) => setDia(e.target.checked)} />
              <span>{t('flt.roots')}</span>
            </label>
          )}
          <label className="small" style={{ fontWeight: 800, display: 'block', margin: '12px 0 6px' }} htmlFor="f-ville">{t('flt.city')}</label>
          <div className="champ-num"><input id="f-ville" value={ville} onChange={(e) => setVille(e.target.value)} placeholder="Abidjan, Paris, Dakar…" /></div>
        </div>
        <div className="flt-bloc">
          <span className="small" style={{ fontWeight: 800, display: 'block', marginBottom: 6 }}>{t('flt.looking')}</span>
          <div className="pastilles">
            <button className={`pastille${intention === '' ? ' on' : ''}`} onClick={() => setIntention('')}>{t('flt.any')}</button>
            {['relation_serieuse', 'mariage', 'amitie', 'decouverte'].map((k) => <button key={k} className={`pastille${intention === k ? ' on' : ''}`} onClick={() => setIntention(k)}>{t.v(k)}</button>)}
          </div>
          <label className="check" style={{ marginTop: 12 }}>
            <input type="checkbox" checked={ha} onChange={(e) => setHa(e.target.checked)} />
            <span>{t('flt.highAff')}</span>
          </label>
        </div>
        <div className="flt-adv">
          <div className="row"><b className="small" style={{ fontWeight: 800 }}>{t('flt.adv')}</b><span className="sp" />{!premium && <Link className="flt-lock" href="/abonnement?plan=essentiel#choix">{t('flt.advUnlock')}</Link>}</div>
          <fieldset disabled={!premium} className="flt-set">
            <label className="small" style={{ fontWeight: 800 }}>{t('flt.height')}</label>
            <div className="champ-num"><input inputMode="numeric" value={tmin} onChange={(e) => setTmin(e.target.value.replace(/\D/g, '').slice(0, 3))} placeholder="150" aria-label={t('flt.min')} /><span>{t('flt.to')}</span><input inputMode="numeric" value={tmax} onChange={(e) => setTmax(e.target.value.replace(/\D/g, '').slice(0, 3))} placeholder="200" aria-label={t('flt.max')} /></div>
            <span className="small" style={{ fontWeight: 800 }}>{t('flt.studies')}</span>
            <div className="pastilles"><button type="button" className={`pastille${etu === '' ? ' on' : ''}`} onClick={() => setEtu('')}>{t('flt.any')}</button>{ETUDES.map((k) => <button type="button" key={k} className={`pastille${etu === k ? ' on' : ''}`} onClick={() => setEtu(k)}>{t.v(k)}</button>)}</div>
            <span className="small" style={{ fontWeight: 800 }}>{t('flt.workStatus')}</span>
            <div className="pastilles"><button type="button" className={`pastille${sit === '' ? ' on' : ''}`} onClick={() => setSit('')}>{t('flt.any')}</button>{SITUATIONS_PRO.filter((k) => k !== 'Je préfère ne pas dire').map((k) => <button type="button" key={k} className={`pastille${sit === k ? ' on' : ''}`} onClick={() => setSit(k)}>{t.v(k)}</button>)}</div>
            <span className="small" style={{ fontWeight: 800 }}>{t('flt.kids')}</span>
            <div className="pastilles"><button type="button" className={`pastille${enf === '' ? ' on' : ''}`} onClick={() => setEnf('')}>{t('flt.any')}</button>{ENFANTS.map(([k, l]) => <button type="button" key={k} className={`pastille${enf === k ? ' on' : ''}`} onClick={() => setEnf(k)}>{t.v(l)}</button>)}</div>
            <span className="small" style={{ fontWeight: 800 }}>{t('flt.religion')}</span>
            <div className="pastilles"><button type="button" className={`pastille${rel === '' ? ' on' : ''}`} onClick={() => setRel('')}>{t('flt.any')}</button>{RELIGIONS.filter((k) => k !== 'Je préfère ne pas dire').map((k) => <button type="button" key={k} className={`pastille${rel === k ? ' on' : ''}`} onClick={() => setRel(k)}>{t.v(k)}</button>)}</div>
            <label className="check"><input type="checkbox" checked={vf} onChange={(e) => setVf(e.target.checked)} /><span>{t('flt.verified')}</span></label>
          </fieldset>
        </div>
        </div>
        <footer className="flt-pied">
          <button className="cta ghost" onClick={() => appliquer(true)} disabled={nActifs === 0}>{t('flt.reset')}</button>
          <button className="cta" onClick={() => appliquer()}>{t('flt.apply')}</button>
        </footer>
      </div>
    </div>
  );
}

export function EcranMatch({ c, moi, matchId, onClose }: { c: Carte; moi: { prenom: string; photo: string | null }; matchId: string | null; onClose: () => void }) {
  const t = useT();
  return (
    <div className="match" role="dialog" aria-modal="true" aria-label={t('match.aria')}>
      <div className="coeurs" aria-hidden="true">{Array.from({ length: 10 }, (_, n) => <i key={n} style={{ left: `${6 + n * 9.5}%`, animationDelay: `${(n % 5) * 0.5}s` }}><HeartIcon size={18 + (n % 3) * 8} /></i>)}</div>
      <div className="match-ph">
        <div>{/* eslint-disable-next-line @next/next/no-img-element */ moi.photo && <img src={moi.photo} alt={moi.prenom} />}</div>
        <div>{/* eslint-disable-next-line @next/next/no-img-element */ c.photos[0] && <img src={c.photos[0]} alt={c.prenom} />}</div>
      </div>
      <h1>{t('match.title')}</h1>
      <p style={{ maxWidth: 300 }}>{t('match.text', { name: c.prenom })}</p>
      {matchId ? <Link className="cta or" href={`/matchs/${matchId}`}>{t('match.send')}</Link> : <Link className="cta or" href="/matchs">{t('match.see')}</Link>}
      <button className="cta ghost" style={{ color: 'var(--clair)', borderColor: 'rgba(251,246,238,.6)' }} onClick={onClose}>{t('match.keep')}</button>
    </div>
  );
}

/** Feuille affichée quand un membre gratuit a utilisé ses likes du jour. */
function FeuilleLimite({ onClose }: { onClose: () => void }) {
  const t = useT();
  return (
    <div className="voile" role="dialog" aria-modal="true" aria-labelledby="up-t" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="feuille up-feuille">
        <div className="poignee" />
        <div className="tuto-rond" aria-hidden="true"><HeartIcon size={32} /></div>
        <h2 id="up-t">{t('up.likesT')}</h2>
        <p className="tuto-intro">{t('up.likesP')}</p>
        <p className="up-demain">{t('up.demain')}</p>
        <Link className="cta or" href="/abonnement?plan=essentiel#choix">{t('up.cta')}</Link>
        <Link className="cta ghost" href="/fil">{t('up.fil')}</Link>
        <p className="up-demain">{t('up.filP')}</p>
        <button type="button" className="cta ghost" onClick={onClose}>{t('up.revenir')}</button>
      </div>
    </div>
  );
}
