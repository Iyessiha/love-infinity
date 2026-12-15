'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent } from 'react';
import { Turnstile } from '@/components/Turnstile';
import { ChampVille } from '@/components/ChampVille';
import { Chips } from '@/components/Chips';
import { Check, Chevron, CompassIcon, EyeIcon, GiftIcon, ImageIcon, LockIcon, PinIcon, ShieldIcon, TargetIcon } from '@/components/Icons';
import { LangSwitch, useT } from '@/components/I18n';
import { LogoComplet } from '@/components/Logo';
import { href } from '@/lib/i18n';
import { passwordOk, passwordRules, passwordStrength } from '@/lib/password';
import { drapeau, estPays, listePays, nomPays } from '@/lib/pays';
import { INTENTIONS } from '@/lib/profile';
import {
  AGE_MAX, AGE_MIN, NB_ETAPES, QUALITES,
  brouillonVide, chargeBrouillon, datePourAge, effaceBrouillon, noteEtape, paysDuNavigateur, sauveBrouillon, track,
  type Brouillon,
} from '@/lib/funnel';
import './funnel.css';
import { ConnexionGoogle } from '@/components/ConnexionGoogle';
import { supabaseBrowser } from '@/lib/supabase/client';

type Etape = 1 | 2 | 3 | 4 | 5 | 6;
/** Rang d'apparition d'un élément (carte de l'écran 7, liste des fonctions) : délai = rang × 70–120 ms. */
const ordre = (i: number): CSSProperties => ({ '--i': i } as CSSProperties);
const GENRES = [['homme', 'Un homme'], ['femme', 'Une femme']] as const;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SUR1 = ['fu.1.r1', 'fu.1.r2', 'fu.1.r3'] as const;

/**
 * Inscription en une question à la fois (6 écrans). Les réponses restent dans le navigateur (brouillon) et ne
 * partent au serveur qu'avec la dernière étape, qui crée le compte via `/api/signup` (email + mot de passe).
 * Compte déjà créé — Google depuis la landing ou cette page, ou email confirmé par code — : les étapes email et mot de
 * passe sont sautées, le parcours reprend à la première question sans réponse (qualités, ce qui te fait rire…) et ses
 * réponses construisent le profil via `/api/profile/funnel`, puis l'espace membre.
 */
export default function Inscription() {
  const router = useRouter();
  const t = useT();
  const startedAt = useRef(Date.now());
  const titreRef = useRef<HTMLHeadingElement>(null);
  const [b, setB] = useState<Brouillon>(brouillonVide);
  const [pret, setPret] = useState(false);
  const [reprise, setReprise] = useState(false);
  const [lienInvalide, setLienInvalide] = useState(false);
  const [password, setPassword] = useState('');
  const [voir, setVoir] = useState(false);
  const [cgu, setCgu] = useState(false);
  const [website, setWebsite] = useState('');
  const [token, setToken] = useState<string>();
  const [erreur, setErreur] = useState<string>();
  const [envoi, setEnvoi] = useState(false);
  // Compte déjà existant (Google, ou email confirmé par code) : le parcours ne demande ni email ni mot de passe.
  const [connecte, setConnecte] = useState(false);
  const onToken = useCallback((tk: string) => setToken(tk), []);
  const maj = useCallback((patch: Partial<Brouillon>) => setB((x) => ({ ...x, ...patch })), []);
  const etape = Math.min(NB_ETAPES, Math.max(connecte ? 2 : 1, b.etape)) as Etape;
  const liste = useMemo(() => listePays(t.lang), [t.lang]);

  // Ouverture : code de parrainage, lien expiré, puis brouillon (on reprend où l'on s'était arrêté).
  useEffect(() => {
    const charge = chargeBrouillon();
    const sp = new URLSearchParams(window.location.search);
    const ref = sp.get('ref');
    if (ref && /^[A-Za-z0-9]{6,12}$/.test(ref)) {
      try { localStorage.setItem('li_ref', ref.toUpperCase()); } catch { /* stockage indisponible */ }
    }
    if (sp.get('lien') === 'invalide') setLienInvalide(true);
    if (!charge.pays) {
      const p = paysDuNavigateur();
      if (p && estPays(p)) charge.pays = p;
    }
    const ouvrir = (user: boolean, suite: boolean) => {
      if (user) {
        // Compte déjà créé : reprise à la première question sans réponse ; si tout est répondu, on termine tout de suite.
        charge.compte = true;
        const restante = premiereEtapeAFaire(charge);
        charge.etape = restante ?? NB_ETAPES;
        setConnecte(true);
        setB(charge);
        setPret(true);
        noteEtape(charge.session, charge.etape, charge.pays);
        track('InscriptionEtape', { etape: charge.etape });
        if (suite && restante === null) void terminer(charge);
        return;
      }
      if (charge.compte && charge.email) {
        router.replace(`/confirmer-email?e=${encodeURIComponent(charge.email)}`);
        return;
      }
      setReprise(!suite && charge.etape > 1);
      setB(charge);
      setPret(true);
      noteEtape(charge.session, charge.etape, charge.pays);
      track('InscriptionEtape', { etape: charge.etape });
    };
    supabaseBrowser().auth.getUser()
      .then(({ data }) => ouvrir(Boolean(data.user), sp.get('compte') === '1'))
      .catch(() => ouvrir(false, false));
  }, [router]);

  // Chaque réponse est gardée tout de suite : fermer l'onglet ne fait rien perdre.
  useEffect(() => { if (pret) sauveBrouillon(b); }, [b, pret]);

  // Changement d'écran : en haut de page, le focus suit la question (lecteurs d'écran).
  useEffect(() => {
    if (!pret) return;
    window.scrollTo({ top: 0 });
    titreRef.current?.focus({ preventScroll: true });
  }, [etape, pret]);

  const age = b.age ?? 30;
  const ageMin = b.ageMin ?? AGE_MIN;
  const regles = passwordRules(password);
  const force = passwordStrength(password);
  const captchaRequis = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);
  const vide = connecte && ((etape === 5 && !(b.qualites?.length)) || (etape === 6 && !(b.rire ?? '').trim()));

  const valide: Record<Etape, boolean> = {
    1: true,
    2: Boolean(b.genre && b.recherche),
    3: Boolean(b.pays && estPays(b.pays) && (b.ville ?? '').trim().length >= 2),
    4: Boolean(b.intention),
    5: connecte ? true : EMAIL.test((b.email ?? '').trim()),
    6: connecte ? true : passwordOk(password) && cgu && (!captchaRequis || Boolean(token)),
  };
  const cta = etape === 1 ? t('fu.start')
    : etape === NB_ETAPES ? (connecte ? (envoi ? t('su.creating') : t('fu.finish')) : envoi ? t('su.creating') : t('su.submit'))
    : vide ? t('fu.skip') : t('fu.next');

  function aller(n: Etape) {
    setReprise(false);
    maj({ etape: n });
    noteEtape(b.session, n, b.pays);
    track('InscriptionEtape', { etape: n });
  }

  function retour() {
    if (etape <= (connecte ? 2 : 1)) { router.push(connecte ? '/espace' : '/'); return; }
    setReprise(false);
    maj({ etape: etape - 1 });
  }

  function recommencer() {
    const zero = brouillonVide();
    setPassword(''); setCgu(false); setErreur(undefined); setReprise(false);
    setB(zero);
    noteEtape(zero.session, 1);
  }

  /** Réponses du parcours telles qu'envoyées avec la création du compte (puis reportées dans le profil après confirmation). */
  function reponsesDe(x: Brouillon): Record<string, unknown> {
    const r: Record<string, unknown> = {};
    const prenom = (x.prenom ?? '').trim(), ville = (x.ville ?? '').trim(), rire = (x.rire ?? '').trim();
    if (prenom.length >= 2) r.prenom = prenom;
    if (x.age) r.birth_date = datePourAge(x.age);
    if (ville.length >= 2) r.ville = ville;
    if (x.pays) r.pays = x.pays;
    if (x.genre) r.genre = x.genre;
    if (x.recherche) r.recherche = x.recherche;
    if (x.intention) r.intention = x.intention;
    if (x.qualites?.length) r.qualites = x.qualites;
    if (x.ageMin) r.recherche_age_min = x.ageMin;
    if (rire) r.rire = rire;
    return r;
  }

  /** Compte déjà créé : première question encore sans réponse (2 à 6) ; null si tout est renseigné. */
  function premiereEtapeAFaire(x: Brouillon): Etape | null {
    if (!(x.genre && x.recherche)) return 2;
    if (!(x.pays && (x.ville ?? '').trim().length >= 2)) return 3;
    if (!x.intention) return 4;
    if (!x.qualites?.length) return 5;
    if (!(x.rire ?? '').trim()) return 6;
    return null;
  }

  /** Compte déjà créé (Google, ou email confirmé par code) : les réponses du parcours construisent le profil, puis l'espace membre. */
  async function terminer(x: Brouillon) {
    if (envoi) return;
    setEnvoi(true);
    setErreur(undefined);
    try {
      const r = await fetch('/api/profile/funnel', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(reponsesDe(x)),
      });
      if (r.status === 401) { router.push('/connexion'); return; }
      const j = await r.json();
      if (!j.ok) return setErreur(t('su.netErr'));
      effaceBrouillon();
      track('InscriptionCompteCree');
      router.push('/espace');
      router.refresh();
    } catch {
      setErreur(t('su.netErr'));
    } finally {
      setEnvoi(false);
    }
  }

  async function valider() {
    if (!valide[etape] || envoi) return;
    if (etape === 2) maj({ age, ageMin });
    if (etape === 3) maj({ ville: (b.ville ?? '').trim() });
    if (etape === 5 && !connecte) maj({ email: (b.email ?? '').trim().toLowerCase() });
    if (etape === 6 && connecte) maj({ rire: (b.rire ?? '').trim() || undefined });
    if (etape < NB_ETAPES) { aller((etape + 1) as Etape); return; }
    if (connecte) { await terminer(b); return; }

    setEnvoi(true);
    setErreur(undefined);
    try {
      const r = await fetch('/api/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: b.email, password, acceptCgu: cgu, website, startedAt: startedAt.current, captchaToken: token, reponses: reponsesDe(b) }),
      });
      const j = await r.json();
      if (j.ok) {
        const suivant: Brouillon = { ...b, compte: true, etape: NB_ETAPES };
        setB(suivant);
        sauveBrouillon(suivant);
        track('InscriptionCompteCree');
        router.push(`/confirmer-email?e=${encodeURIComponent(b.email ?? '')}`);
      } else {
        setErreur(j.message);
      }
    } catch {
      setErreur(t('su.netErr'));
    } finally {
      setEnvoi(false);
    }
  }

  // Entrée = « Continuer » partout, sauf sur les boutons (qui ont leur propre action) et dans la réponse libre
  // (Maj+Entrée pour passer à la ligne).
  function clavier(e: KeyboardEvent<HTMLFormElement>) {
    if (e.key !== 'Enter') return;
    const c = e.target as HTMLElement;
    if (c instanceof HTMLButtonElement || c instanceof HTMLAnchorElement || c instanceof HTMLSelectElement) return;
    if (c instanceof HTMLTextAreaElement && e.shiftKey) return;
    if (c instanceof HTMLInputElement && (c.type === 'checkbox' || c.type === 'range')) return;
    e.preventDefault();
    void valider();
  }

  if (!pret) return <main className="ph fu" aria-busy="true" />;

  function ecranQualites() {
    return (
        <>
          <div className="fu-visuel fu-visuel-m" data-parallaxe="0.1" data-parallaxe-cible="img" data-parallaxe-zoom="1"><img src="/illus/valeurs.webp" alt="" width={320} height={320} loading="lazy" decoding="async" /></div>
          <h1 ref={titreRef} tabIndex={-1}>{t('fu.3.t')}</h1>
          <p className="fu-why">{t('fu.3.why')}</p>
          <Chips options={QUALITES} value={b.qualites ?? []} max={3} onChange={(v: Brouillon['qualites']) => maj({ qualites: v })} />
          <p className="small fu-compte">{t('fu.3.n', { n: b.qualites?.length ?? 0 })}</p>
        </>
      );
  }

  function ecranEmail() {
    return (
        <>
          <div className="fu-visuel fu-visuel-m" data-parallaxe="0.1" data-parallaxe-cible="img" data-parallaxe-zoom="1"><img src="/illus/boite.webp" alt="" width={320} height={320} loading="lazy" decoding="async" /></div>
          <h1 ref={titreRef} tabIndex={-1}>{t('fu.8.t')}</h1>
          <p className="fu-why">{t('fu.8.why')}</p>
          <p className="fu-why fu-why-2">{t('fu.8.progress')}</p>
          <div className="field">
            <label className="lbl" htmlFor="email">{t('auth.email')}</label>
            <input id="email" className="in" type="email" autoComplete="email" inputMode="email" value={b.email ?? ''}
              placeholder="prenom@exemple.com" onChange={(e) => maj({ email: e.target.value })} />
          </div>
        </>
      );
  }

  function ecranRire() {
    return (
        <>
          <div className="fu-visuel fu-visuel-m" data-parallaxe="0.1" data-parallaxe-cible="img" data-parallaxe-zoom="1"><img src="/illus/rire.webp" alt="" width={320} height={320} loading="lazy" decoding="async" /></div>
          <h1 ref={titreRef} tabIndex={-1}>{t('fu.6.t')}</h1>
          <p className="fu-why">{t('fu.6.why')}</p>
          <div className="field">
            <label className="lbl fu-sr" htmlFor="rire">{t('fu.6.t')}</label>
            <textarea id="rire" className="in fu-textarea" rows={4} maxLength={160} value={b.rire ?? ''}
              placeholder={t('fu.6.ph')} onChange={(e) => maj({ rire: e.target.value })} />
            <span className="hint fu-compte">{t('fu.6.n', { n: (b.rire ?? '').length })}</span>
          </div>
        </>
      );
  }

  function ecranMotDePasse() {
    return (
        <>
          <div className="fu-visuel fu-visuel-s"><img src="/illus/acces.webp" alt="" width={320} height={320} loading="lazy" decoding="async" /></div>
          <h1 ref={titreRef} tabIndex={-1}>{t('fu.9.t')}</h1>
          <p className="fu-why">{t('fu.9.why')}</p>
          <p className="fu-recap"><span>{b.email}</span>
            <button type="button" className="fu-lien" onClick={() => maj({ etape: 8 })}>{t('fu.9.edit')}</button>
          </p>
          <div className="field">
            <label className="lbl" htmlFor="pw">{t('auth.password')}</label>
            <div className="fu-pw">
              <input id="pw" className="in" type={voir ? 'text' : 'password'} autoComplete="new-password" value={password}
                onChange={(e) => setPassword(e.target.value)} />
              <button type="button" className="fu-oeil" onClick={() => setVoir((v) => !v)} aria-pressed={voir}
                aria-label={voir ? t('fu.9.hide') : t('fu.9.show')}><EyeIcon size={20} /></button>
            </div>
            <div className="meter" aria-hidden="true">{[1, 2, 3, 4].map((i) => <i key={i} className={force >= i ? 'on' : ''} />)}</div>
            <div className="rules">
              <span>{regles.longueur ? <b><Check size={14} /></b> : '•'} {t('su.r8')}</span>
              <span>{regles.lettre ? <b><Check size={14} /></b> : '•'} {t('su.rLetter')}</span>
              <span>{regles.chiffre ? <b><Check size={14} /></b> : '•'} {t('su.rDigit')}</span>
            </div>
          </div>
          {/* Piège à robots : invisible pour les humains */}
          <div className="hp" aria-hidden="true">
            <label>{t('su.website')}<input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></label>
          </div>
          <label className="check">
            <input type="checkbox" checked={cgu} onChange={(e) => setCgu(e.target.checked)} />
            <span>{t('su.cgu1')}<Link href={href(t.lang, '/conditions')} target="_blank" className="link" style={{ fontSize: 14 }}>{t('su.cgu2')}</Link>{t('su.cgu3')}<Link href={href(t.lang, '/confidentialite')} target="_blank" className="link" style={{ fontSize: 14 }}>{t('su.cgu4')}</Link></span>
          </label>
          <Turnstile onToken={onToken} />
          <p className="small fu-compte">{t('fu.9.have')} <Link className="link" href="/connexion">{t('fu.9.login')}</Link></p>
        </>
      );
  }

  function ecran() {
    switch (etape) {
      case 1: return (
        <>
          <div className="marque-ph"><LogoComplet width={72} /></div>
          <div className="fu-visuel fu-flotte" data-parallaxe="0.1" data-parallaxe-cible="img" data-parallaxe-zoom="1">
            <img src="/illus/accueil.webp" alt="" width={720} height={720} fetchPriority="high" decoding="async" />
          </div>
          <h1 ref={titreRef} tabIndex={-1}>{t('fu.1.t')}</h1>
          <p className="fu-why">{t('fu.1.p')}</p>
          <ul className="fu-points">
            {SUR1.map((k) => <li key={k}><Check size={16} /><span>{t(k)}</span></li>)}
          </ul>
          <LangSwitch className="fu-lang" />
        </>
      );
      case 2: return (
        <>
          <div className="fu-visuel fu-visuel-m" data-parallaxe="0.1" data-parallaxe-cible="img" data-parallaxe-zoom="1"><img src="/illus/rencontre.webp" alt="" width={320} height={320} loading="lazy" decoding="async" /></div>
          <h1 ref={titreRef} tabIndex={-1}>{t('fu.5.t')}</h1>
          <p className="fu-why">{t('fu.5.why')}</p>
          <section className="fu-bloc">
            <span className="fu-surtitre">{t('fu.5.toi')}</span>
            <label className="lbl" htmlFor="age">{t('fu.5.age')}</label>
            <div className="fu-age">
              <input id="age" className="fu-range" type="range" min={AGE_MIN} max={AGE_MAX} value={age}
                aria-valuetext={`${age} ${t('fu.ans')}`} onChange={(e) => maj({ age: Number(e.target.value) })} />
              <output key={age} htmlFor="age">{age}</output>
            </div>
            <div className="field"><span className="lbl">{t('pf.iam')}</span>
              <Chips options={GENRES} value={b.genre} onChange={(v: 'homme' | 'femme') => maj({ genre: v })} />
            </div>
          </section>
          <section className="fu-bloc">
            <span className="fu-surtitre">{t('fu.5.seek')}</span>
            <div className="field"><span className="lbl">{t('pf.meet')}</span>
              <Chips options={GENRES} value={b.recherche} onChange={(v: 'homme' | 'femme') => maj({ recherche: v })} />
            </div>
            <label className="lbl" htmlFor="ageMin">{t('fu.5.ageMin')}</label>
            <div className="fu-age">
              <input id="ageMin" className="fu-range" type="range" min={AGE_MIN} max={AGE_MAX} value={ageMin}
                aria-valuetext={`${ageMin} ${t('fu.ans')}`} onChange={(e) => maj({ ageMin: Number(e.target.value) })} />
              <output key={ageMin} htmlFor="ageMin">{ageMin}</output>
            </div>
          </section>
        </>
      );
      case 3: return (
        <>
          <div className="fu-visuel" data-parallaxe="0.1" data-parallaxe-cible="img" data-parallaxe-zoom="1"><img src="/illus/ville.webp" alt="" width={720} height={720} loading="lazy" decoding="async" /></div>
          <h1 ref={titreRef} tabIndex={-1}>{t('fu.4.t')}</h1>
          <p className="fu-why">{t('fu.4.why')}</p>
          <div className="field">
            <label className="lbl" htmlFor="pays">{t('ph.country')}</label>
            <select id="pays" className="in" value={b.pays ?? ''} autoComplete="country"
              onChange={(e) => maj({ pays: e.target.value || undefined, ville: '' })}>
              <option value="" disabled>{t('fu.4.pick')}</option>
              {liste.tete.map((c) => <option key={c.code} value={c.code}>{drapeau(c.code)} {c.nom}</option>)}
              <option disabled>──────────</option>
              {liste.reste.map((c) => <option key={c.code} value={c.code}>{drapeau(c.code)} {c.nom}</option>)}
            </select>
          </div>
          <div className="field">
            <label className="lbl" htmlFor="ville">{t('pf.city')}</label>
            <ChampVille id="ville" pays={b.pays ?? ''} value={b.ville ?? ''} onChange={(v) => maj({ ville: v })} placeholder={t('pf.cityPh')} />
          </div>
        </>
      );
      case 4: return (
        <>
          <h1 ref={titreRef} tabIndex={-1}>{t('fu.2.t')}</h1>
          <p className="fu-why">{t('fu.2.why')}</p>
          <div className="fu-choix-liste" role="radiogroup" aria-label={t('fu.2.t')}>
            {INTENTIONS.map(([k]) => (
              <button key={k} type="button" role="radio" aria-checked={b.intention === k}
                className={`fu-choix${b.intention === k ? ' on' : ''}`} onClick={() => maj({ intention: k })}>
                <img className="fu-choix-img" src={`/illus/intention-${k}.webp`} alt="" width={56} height={56} loading="lazy" decoding="async" />
                <span className="fu-choix-texte">
                  <span className="fu-choix-t">{t.v(k)}</span>
                  <span className="fu-choix-p">{t(`fu.2.${k}`)}</span>
                </span>
                <span className="fu-choix-check" aria-hidden="true"><Check size={14} /></span>
              </button>
            ))}
          </div>
        </>
      );
      case 5: return connecte ? ecranQualites() : ecranEmail();
      case 6: return connecte ? ecranRire() : ecranMotDePasse();
      default: return null;
    }
  }

  return (
    <main className="ph fu">
      <header className="fu-top">
        {etape === 1
          ? <Link className="back" href="/"><Chevron /> {t('c.back')}</Link>
          : <button type="button" className="back fu-back" onClick={retour}><Chevron /> {t('c.back')}</button>}
        <span className="fu-step">{t('fu.step', { n: etape })}</span>
      </header>
      <div className="bar" aria-hidden="true">{Array.from({ length: NB_ETAPES }, (_, i) => <i key={i} className={i < etape - 1 ? 'on' : i === etape - 1 ? 'on cur' : ''} />)}</div>
      <form className="fu-form" noValidate onSubmit={(e: FormEvent) => { e.preventDefault(); void valider(); }} onKeyDown={clavier}>
        <div className="fu-ecran" key={etape}>
          {reprise && etape > 1 && (
            <div className="fu-reprise" role="status">
              <span>{t('fu.resume')}</span>
              <button type="button" className="fu-lien" onClick={recommencer}>{t('fu.restart')}</button>
            </div>
          )}
          {lienInvalide && <div className="alert" role="status">{t('su.lienInvalide')}</div>}
          {ecran()}
        </div>
        <div className="fu-actions">
          {erreur && <div className="alert" role="alert">{erreur}</div>}
          {/* Google : juste au-dessus du bouton de création, mêmes conditions que l'inscription par email (conditions
              acceptées, vérification passée). Le compte est créé tout de suite, le parcours construit ensuite le profil. */}
          {etape === NB_ETAPES && !connecte && <ConnexionGoogle suite="/inscription" desactive={!cgu || (captchaRequis && !token)} aide={t('auth.googleCgu')} />}
          <button className="btn" type="submit" disabled={!valide[etape] || envoi}>{cta}</button>
        </div>
      </form>
    </main>
  );
}
