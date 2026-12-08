'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Turnstile } from '@/components/Turnstile';
import { LangSwitch, useT } from '@/components/I18n';
import { Check, Chevron, ShieldIcon } from '@/components/Icons';
import { passwordRules, passwordStrength } from '@/lib/password';
import { href, tr, type Lang } from '@/lib/i18n';
import { MEDIA } from '@/lib/media';
import s from './Tunnel.module.css';

type Intention = 'serieuse' | 'mariage' | 'amitie' | 'decouverte';
type Intake = {
  intention?: Intention;
  valeurs: string[];
  pays?: string;
  ville?: string;
  ageMin: number;
  ageMax: number;
  rire?: string;
};

const CLE = 'li_tunnel';
const VIDE: Intake = { valeurs: [], ageMin: 25, ageMax: 40 };
const ETAPES = ['accueil', 'intention', 'valeurs', 'lieu', 'age', 'rire', 'apercu', 'email', 'acces', 'fin'] as const;
type Etape = (typeof ETAPES)[number];
/** Les huit étapes que l'utilisateur voit dans la barre de progression. */
const BARRE: Etape[] = ['intention', 'valeurs', 'lieu', 'age', 'rire', 'apercu', 'email', 'acces'];

const INTENTIONS: { id: Intention; fr: string; en: string; dfr: string; den: string }[] = [
  { id: 'serieuse', fr: 'Relation sérieuse', en: 'Serious relationship', dfr: 'Construire quelque chose de durable.', den: 'Build something that lasts.' },
  { id: 'mariage', fr: 'Mariage', en: 'Marriage', dfr: 'Trouver la personne avec qui avancer.', den: 'Find the person to build a life with.' },
  { id: 'amitie', fr: 'Amitié', en: 'Friendship', dfr: 'Rencontrer des gens près de chez toi.', den: 'Meet people near you.' },
  { id: 'decouverte', fr: 'Découverte', en: 'Discovery', dfr: 'Voir ce qui se présente, sans pression.', den: 'See what comes up, no pressure.' },
];

const VALEURS = [
  { id: 'sincerite', fr: 'Sincérité', en: 'Honesty' },
  { id: 'humour', fr: 'Humour', en: 'Humor' },
  { id: 'famille', fr: 'Famille', en: 'Family' },
  { id: 'foi', fr: 'Foi', en: 'Faith' },
  { id: 'ambition', fr: 'Ambition', en: 'Ambition' },
  { id: 'voyage', fr: 'Voyages', en: 'Travel' },
  { id: 'cuisine', fr: 'Cuisine', en: 'Cooking' },
  { id: 'culture', fr: 'Culture', en: 'Culture' },
];

const PAYS = ['Côte d’Ivoire', 'Burkina Faso', 'Sénégal', 'Mali', 'Togo', 'Bénin', 'Ghana', 'Nigeria', 'Cameroun', 'France', 'Belgique', 'Canada', 'Autre'];

const RIRE: { fr: string; en: string }[] = [
  { fr: 'Les imitations', en: 'Impressions' },
  { fr: 'Les jeux de mots', en: 'Puns' },
  { fr: 'Les situations du quotidien', en: 'Everyday situations' },
  { fr: 'Les taquineries entre amis', en: 'Friendly teasing' },
  { fr: 'Les films absurdes', en: 'Absurd movies' },
];

const EMAIL_OK = (v: string) => /.+@.+\..+/.test(v);
const DELAI_CHOIX = 380;

export function Tunnel() {
  const t = useT();
  const L = tr(t.lang as Lang);
  const router = useRouter();
  const startedAt = useRef(Date.now());
  const minuteur = useRef<number | undefined>(undefined);
  const pasPremier = useRef(false);

  const [etape, setEtape] = useState<Etape>('accueil');
  const [intake, setIntake] = useState<Intake>(VIDE);
  const [email, setEmail] = useState('');
  // Le mot de passe n'est jamais gardé dans le brouillon.
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [cgu, setCgu] = useState(false);
  const [website, setWebsite] = useState('');
  const [token, setToken] = useState<string>();
  const [erreur, setErreur] = useState<string>();
  const [envoi, setEnvoi] = useState(false);
  const [lienInvalide, setLienInvalide] = useState(false);
  const onToken = useCallback((x: string) => setToken(x), []);
  // Photos d'illustration qui ne chargent pas : on affiche une initiale au lieu d'une image cassée.
  const [illusCassees, setIllusCassees] = useState<Record<string, boolean>>({});

  // Restaure le brouillon et le parrainage. Tout est dans un try : le navigateur peut bloquer localStorage.
  useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      const ref = sp.get('ref');
      if (ref && /^[A-Za-z0-9]{6,12}$/.test(ref)) localStorage.setItem('li_ref', ref.toUpperCase());
      if (sp.get('lien') === 'invalide') setLienInvalide(true);
      const brut = localStorage.getItem(CLE);
      if (brut) {
        const d = JSON.parse(brut) as { etape?: Etape; intake?: Partial<Intake>; email?: string };
        if (d.intake) setIntake({ ...VIDE, ...d.intake });
        if (d.email) setEmail(d.email);
        if (d.etape && (ETAPES as readonly string[]).includes(d.etape) && d.etape !== 'fin' && d.etape !== 'acces') {
          setEtape(d.etape);
        }
      }
    } catch { /* navigation privée ou stockage bloqué : le parcours reste utilisable */ }
  }, []);

  // Sauvegarde à chaque changement, sans écraser le brouillon au premier rendu.
  useEffect(() => {
    if (!pasPremier.current) { pasPremier.current = true; return; }
    try { localStorage.setItem(CLE, JSON.stringify({ etape, intake, email })); } catch { /* ignore */ }
  }, [etape, intake, email]);

  useEffect(() => () => window.clearTimeout(minuteur.current), []);

  const idx = ETAPES.indexOf(etape);
  const suivante = ETAPES[Math.min(idx + 1, ETAPES.length - 1)];
  const rang = BARRE.indexOf(etape);
  const avancement = etape === 'fin' ? 100 : rang < 0 ? 0 : ((rang + 1) / BARRE.length) * 100;

  /** Choix qui enchaîne tout seul : l'utilisateur voit sa sélection avant de passer à la suite. */
  function choisirEtPasser(maj: Partial<Intake>) {
    setIntake((v) => ({ ...v, ...maj }));
    window.clearTimeout(minuteur.current);
    minuteur.current = window.setTimeout(() => setEtape(suivante), DELAI_CHOIX);
  }

  function basculerValeur(id: string) {
    setIntake((v) => {
      if (v.valeurs.includes(id)) return { ...v, valeurs: v.valeurs.filter((x) => x !== id) };
      if (v.valeurs.length >= 3) return v;
      return { ...v, valeurs: [...v.valeurs, id] };
    });
  }

  const ageOk = intake.ageMin >= 18 && intake.ageMax <= 99 && intake.ageMin <= intake.ageMax;
  const regles = passwordRules(password);
  const force = passwordStrength(password);
  const identiques = password.length > 0 && password === confirm;
  const captchaRequis = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);
  const pretAcces = Object.values(regles).every(Boolean) && identiques && cgu && (!captchaRequis || Boolean(token));

  async function envoyer(e: React.FormEvent) {
    e.preventDefault();
    if (!pretAcces || envoi) return;
    setEnvoi(true);
    setErreur(undefined);
    try {
      const r = await fetch('/api/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password,
          acceptCgu: cgu,
          website,
          startedAt: startedAt.current,
          captchaToken: token,
          intake,
        }),
      });
      const j = await r.json();
      if (j.ok) {
        try { localStorage.removeItem(CLE); } catch { /* ignore */ }
        setEtape('fin');
      } else {
        setErreur(j.message);
      }
    } catch {
      setErreur(t('su.netErr'));
    } finally {
      setEnvoi(false);
    }
  }

  // Dernière image : l'écran de confirmation mène à la boîte mail, puis au lien de confirmation.
  useEffect(() => {
    if (etape !== 'fin') return;
    const id = window.setTimeout(() => router.push(`/confirmer-email?e=${encodeURIComponent(email)}`), 1800);
    return () => window.clearTimeout(id);
  }, [etape, email, router]);

  const intention = INTENTIONS.find((o) => o.id === intake.intention);
  const nomsValeurs = intake.valeurs.map((id) => VALEURS.find((v) => v.id === id)).filter(Boolean) as typeof VALEURS;
  const rireChoisi = RIRE.find((r) => r.fr === intake.rire);
  const illustrations = MEDIA.profils.slice(0, 3);

  return (
    <main className="ph">
      {etape === 'accueil' ? (
        <Link className="back" href="/"><Chevron /> {t('c.back')}</Link>
      ) : etape !== 'fin' ? (
        <button type="button" className={`back ${s.retour}`} onClick={() => setEtape(ETAPES[Math.max(0, idx - 1)])}>
          <Chevron /> {t('c.back')}
        </button>
      ) : null}

      <div className={s.progress} aria-hidden="true">
        <i className={s.progressFill} style={{ width: `${avancement}%` }} />
      </div>

      <section key={etape} className={s.stage} aria-live="polite">
        {etape === 'accueil' && (
          <>
            <h1>{L('Bienvenue. Trouvons ce qui te ressemble.', 'Welcome. Let’s find what fits you.')}</h1>
            <p className="sub">{L('Trois minutes, quelques questions. Pas de mot de passe pour l’instant : tu choisiras le tien à la fin.', 'Three minutes, a few questions. No password yet: you’ll choose yours at the end.')}</p>
            {lienInvalide && <div className="alert" role="status">{t('su.lienInvalide')}</div>}
            <button type="button" className="btn" onClick={() => setEtape('intention')}>{L('Commencer', 'Start')}</button>
          </>
        )}

        {etape === 'intention' && (
          <>
            <h1>{L('Tu cherches quoi, là ?', 'What are you looking for?')}</h1>
            <div className={s.choix} role="radiogroup" aria-label={L('Intention', 'Intention')}>
              {INTENTIONS.map((o) => (
                <button
                  type="button"
                  key={o.id}
                  role="radio"
                  aria-checked={intake.intention === o.id}
                  className={s.option}
                  onClick={() => choisirEtPasser({ intention: o.id })}
                >
                  <b>{L(o.fr, o.en)}</b>
                  <small>{L(o.dfr, o.den)}</small>
                </button>
              ))}
            </div>
            <p className={s.pourquoi}>{L('Pourquoi : tu ne verras que des personnes qui cherchent la même chose.', 'Why: you’ll only see people looking for the same thing.')}</p>
          </>
        )}

        {etape === 'valeurs' && (
          <>
            <h1>{L('Ce qui compte le plus pour toi ?', 'What matters most to you?')}</h1>
            <p className="sub">{L('Choisis jusqu’à trois valeurs.', 'Pick up to three values.')}</p>
            <div className={s.chips}>
              {VALEURS.map((v) => {
                const on = intake.valeurs.includes(v.id);
                return (
                  <button type="button" key={v.id} aria-pressed={on} className={s.chip} onClick={() => basculerValeur(v.id)}>
                    {on && <Check size={14} />} {L(v.fr, v.en)}
                  </button>
                );
              })}
            </div>
            <p className={s.pourquoi}>{L(`${intake.valeurs.length} sur 3 choisie${intake.valeurs.length > 1 ? 's' : ''}`, `${intake.valeurs.length} of 3 picked`)}</p>
            <button type="button" className="btn" disabled={intake.valeurs.length < 1} onClick={() => setEtape('lieu')}>{L('Continuer', 'Continue')}</button>
          </>
        )}

        {etape === 'lieu' && (
          <>
            <h1>{L('Où tu vis ?', 'Where do you live?')}</h1>
            <p className="sub">{L('Pour te montrer les personnes de ta région en premier.', 'So we show you people from your area first.')}</p>
            <div className="field">
              <label className="lbl" htmlFor="pays">{L('Pays', 'Country')}</label>
              <select id="pays" className="in" value={intake.pays ?? ''} onChange={(e) => setIntake((v) => ({ ...v, pays: e.target.value }))}>
                <option value="" disabled>{L('Choisis ton pays', 'Choose your country')}</option>
                {PAYS.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="field">
              <label className="lbl" htmlFor="ville">{L('Ville', 'City')}</label>
              <input id="ville" className="in" value={intake.ville ?? ''} maxLength={60} onChange={(e) => setIntake((v) => ({ ...v, ville: e.target.value }))} placeholder={L('Ta ville', 'Your city')} />
            </div>
            <button type="button" className="btn" disabled={!intake.pays || (intake.ville ?? '').trim().length < 2} onClick={() => setEtape('age')}>{L('Continuer', 'Continue')}</button>
          </>
        )}

        {etape === 'age' && (
          <>
            <h1>{L('Qui tu cherches, en âge ?', 'What age range are you looking for?')}</h1>
            <p className="sub">{L('Tu pourras changer ça plus tard.', 'You can change this later.')}</p>
            <div className={s.duo}>
              <div className="field">
                <label className="lbl" htmlFor="age-min">{L('Âge minimum', 'Minimum age')}</label>
                <input id="age-min" className="in" type="number" inputMode="numeric" min={18} max={99} value={intake.ageMin} onChange={(e) => setIntake((v) => ({ ...v, ageMin: Number(e.target.value) }))} />
              </div>
              <div className="field">
                <label className="lbl" htmlFor="age-max">{L('Âge maximum', 'Maximum age')}</label>
                <input id="age-max" className="in" type="number" inputMode="numeric" min={18} max={99} value={intake.ageMax} onChange={(e) => setIntake((v) => ({ ...v, ageMax: Number(e.target.value) }))} />
              </div>
            </div>
            {!ageOk && <span className="hint err">{L('Entre 18 et 99 ans, et le minimum avant le maximum.', 'Between 18 and 99, minimum before maximum.')}</span>}
            <button type="button" className="btn" disabled={!ageOk} onClick={() => setEtape('rire')}>{L('Continuer', 'Continue')}</button>
          </>
        )}

        {etape === 'rire' && (
          <>
            <h1>{L('Ce qui te fait rire en premier ?', 'What makes you laugh first?')}</h1>
            <div className={s.choix} role="radiogroup" aria-label={L('Ce qui te fait rire', 'What makes you laugh')}>
              {RIRE.map((r) => (
                <button
                  type="button"
                  key={r.fr}
                  role="radio"
                  aria-checked={intake.rire === r.fr}
                  className={s.option}
                  onClick={() => choisirEtPasser({ rire: r.fr })}
                >
                  <b>{L(r.fr, r.en)}</b>
                </button>
              ))}
            </div>
            <p className={s.pourquoi}>{L('Pourquoi : c’est ce qui rend ton premier message naturel.', 'Why: it’s what makes your first message feel natural.')}</p>
          </>
        )}

        {etape === 'apercu' && (
          <>
            <h1>{L('Voici ta carte, presque prête.', 'Here’s your card, almost ready.')}</h1>
            <div className={s.carte}>
              <div className={s.ligne} style={{ '--d': '0ms' } as React.CSSProperties}>
                <span className={s.etiquette}>{L('Ton intention', 'Your intention')}</span>
                <b>{intention ? L(intention.fr, intention.en) : '—'}</b>
              </div>
              <div className={s.ligne} style={{ '--d': '140ms' } as React.CSSProperties}>
                <span className={s.etiquette}>{L('Ce qui compte', 'What matters')}</span>
                <div className={s.petitesChips}>
                  {nomsValeurs.map((v) => <i key={v.id}>{L(v.fr, v.en)}</i>)}
                </div>
              </div>
              <div className={s.ligne} style={{ '--d': '280ms' } as React.CSSProperties}>
                <span className={s.etiquette}>{L('Où tu vis', 'Where you live')}</span>
                <b>{[intake.ville, intake.pays].filter(Boolean).join(', ')}</b>
              </div>
              <div className={s.ligne} style={{ '--d': '420ms' } as React.CSSProperties}>
                <span className={s.etiquette}>{L('Tu cherches', 'You’re looking for')}</span>
                <b>{L(`${intake.ageMin} à ${intake.ageMax} ans`, `${intake.ageMin} to ${intake.ageMax} years old`)}</b>
              </div>
              <div className={s.ligne} style={{ '--d': '560ms' } as React.CSSProperties}>
                <span className={s.etiquette}>{L('Ce qui te fait rire', 'What makes you laugh')}</span>
                <b>{rireChoisi ? L(rireChoisi.fr, rireChoisi.en) : '—'}</b>
              </div>
            </div>
            <p className={s.note}>{L('Ton profil devient visible une fois vérifié.', 'Your profile becomes visible once verified.')}</p>

            <h2 className={s.sousTitre}>{L('Ce qui t’attend', 'What awaits you')}</h2>
            <ul className={s.benefices}>
              <li><ShieldIcon size={16} /> {L('Des profils vérifiés, un par un.', 'Profiles verified one by one.')}</li>
              <li><ShieldIcon size={16} /> {L('Un fil de photos et vidéos, du haut vers le bas.', 'A feed of photos and videos, top to bottom.')}</li>
              <li><ShieldIcon size={16} /> {L('Un premier message plus facile à écrire, grâce à tes réponses.', 'A first message that’s easier to write, thanks to your answers.')}</li>
            </ul>
            <div className={s.illus}>
              {illustrations.map((m) => (
                <figure key={m.nom}>
                  {illusCassees[m.nom] ? (
                    <span className={s.repli} aria-hidden="true">{m.nom.charAt(0)}</span>
                  ) : (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={`https://images.unsplash.com/${m.id}?auto=format&fit=crop&crop=faces,top&w=240&h=300&q=70`}
                      alt=""
                      width={120}
                      height={150}
                      loading="lazy"
                      onError={() => setIllusCassees((v) => ({ ...v, [m.nom]: true }))}
                    />
                  )}
                  <figcaption>{m.nom}, {m.age}</figcaption>
                </figure>
              ))}
            </div>
            <p className={s.note}>{L('Profils d’illustration, pour montrer le style de l’app.', 'Illustrative profiles, to show the app’s style.')}</p>
            <button type="button" className="btn" onClick={() => setEtape('email')}>{L('Je veux voir mon profil', 'I want to see my profile')}</button>
          </>
        )}

        {etape === 'email' && (
          <>
            <h1>{L('Où on t’envoie ton accès ?', 'Where should we send your access?')}</h1>
            <p className="sub">{L('On garde ta progression. Tu reprends où tu t’es arrêté(e).', 'We keep your progress. You pick up where you left off.')}</p>
            <div className="field">
              <label className="lbl" htmlFor="email">{t('auth.email')}</label>
              <input id="email" className="in" type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="prenom@exemple.com" />
              <span className="hint">{t('su.emailHint')}</span>
            </div>
            <button type="button" className="btn" disabled={!EMAIL_OK(email)} onClick={() => setEtape('acces')}>{L('Continuer', 'Continue')}</button>
          </>
        )}

        {etape === 'acces' && (
          <form onSubmit={envoyer} className="col" style={{ gap: 14 }} noValidate>
            <h1>{L('Choisis ton mot de passe.', 'Choose your password.')}</h1>
            <p className="sub">{L('Dernière étape. Ton profil se complète ensuite, pas à pas.', 'Last step. Your profile is completed afterwards, step by step.')}</p>
            <div className="field">
              <label className="lbl" htmlFor="pw">{t('auth.password')}</label>
              <input id="pw" className="in" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
              <div className="meter" aria-hidden="true">{[1, 2, 3, 4].map((i) => <i key={i} className={force >= i ? 'on' : ''} />)}</div>
              <div className="rules">
                <span>{regles.longueur ? <b><Check size={14} /></b> : '•'} {t('su.r8')}</span>
                <span>{regles.lettre ? <b><Check size={14} /></b> : '•'} {t('su.rLetter')}</span>
                <span>{regles.chiffre ? <b><Check size={14} /></b> : '•'} {t('su.rDigit')}</span>
              </div>
            </div>
            <div className="field">
              <label className="lbl" htmlFor="pw2">{t('su.confirm')}</label>
              <input id="pw2" className={`in${confirm ? (identiques ? ' ok' : ' err') : ''}`} type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
              {confirm && !identiques && <span className="hint err">{t('su.mismatch')}</span>}
            </div>
            {/* Piège à robots : invisible pour les humains */}
            <div className="hp" aria-hidden="true">
              <label>{t('su.website')}<input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></label>
            </div>
            <label className="check">
              <input type="checkbox" checked={cgu} onChange={(e) => setCgu(e.target.checked)} />
              <span>{t('su.cgu1')}<Link href={href(t.lang as Lang, '/conditions')} target="_blank" className="link" style={{ fontSize: 14 }}>{t('su.cgu2')}</Link>{t('su.cgu3')}<Link href={href(t.lang as Lang, '/confidentialite')} target="_blank" className="link" style={{ fontSize: 14 }}>{t('su.cgu4')}</Link>.</span>
            </label>
            <Turnstile onToken={onToken} />
            {erreur && <div className="alert" role="alert">{erreur}</div>}
            <button className="btn" type="submit" disabled={!pretAcces || envoi}>{envoi ? t('su.creating') : t('su.submit')}</button>
          </form>
        )}

        {etape === 'fin' && (
          <div className={s.fin}>
            <span className={s.coche} aria-hidden="true"><Check size={34} /></span>
            <h1>{L('Ton compte est créé.', 'Your account is created.')}</h1>
            <p className="sub">{L('Ouvre ta boîte mail et confirme ton adresse. Ensuite, on continue ensemble.', 'Open your inbox and confirm your address. Then we continue together.')}</p>
          </div>
        )}
      </section>

      {etape !== 'fin' && <LangSwitch />}
    </main>
  );
}
