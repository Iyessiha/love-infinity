'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useT } from '@/components/I18n';
import { useMontant } from '@/components/Devise';
import { jouer, vibrer } from '@/components/SonsApp';
import { DUREE_EFFET, iconeCadeau, imageCadeau, palierCadeau, type Palier } from '@/lib/cadeaux';

/**
 * Grand effet d'envoi d'un cadeau (« façon TikTok ») : l'illustration monte en grand avec halo et étincelles, et
 * l'ampleur suit le palier de prix — petit : sans fond, en bas de l'écran ; moyen : halo discret ; grand : plein écran ;
 * xl : plein écran + rayons tournants ; prestige : l'animation signature du sticker (le jet traverse l'écran, la voiture
 * roule, le château s'élève…). Partagé par le Fil (envoi et réception), Découvrir (like + cadeau), les fiches membre
 * et les conversations. Transformations CSS uniquement (membre.css), sans effet si « réduire les animations ».
 */
export type EtatCadeauPop = {
  img?: string; emoji: string; nom: string; palier: Palier;
  /** Code du cadeau : animation signature à l'envoi (jet qui vole, voiture qui roule…). */
  code?: string;
  /** Cadeau reçu (Fil, publication à l'écran) : « de la part de », gain qui roule, solde. */
  recu?: { de: string; xof: number; avant: number | null };
};

/** Étincelles de l'overlay (positions déterministes) ; le nombre affiché dépend du palier. */
const ETINCELLES = Array.from({ length: 30 }, (_, i) => ({ left: 6 + ((i * 37) % 88), top: 8 + ((i * 53) % 76), delay: (i * 83) % 800, size: 6 + (i % 4) * 3 }));
const NB_ETINCELLES: Record<Palier, number> = { petit: 6, moyen: 10, grand: 14, xl: 22, prestige: 30 };

/** Nombre qui roule jusqu'à sa valeur (solde, gain) ; `formate` reçoit un nombre entier de FCFA. */
function CompteQuiRoule({ de, a, formate, duree = 700 }: { de: number; a: number; formate: (x: number) => string; duree?: number }) {
  const [v, setV] = useState(de);
  useEffect(() => {
    if (de === a) { setV(a); return; }
    const debut = performance.now();
    let raf = 0;
    const pas = (m: number) => {
      const p = Math.min(1, (m - debut) / duree);
      setV(Math.round(de + (a - de) * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(pas);
    };
    raf = requestAnimationFrame(pas);
    return () => cancelAnimationFrame(raf);
  }, [de, a, duree]);
  return <>{formate(v)}</>;
}

/** L'overlay lui-même (portail vers <body>, au-dessus des feuilles, sous rien d'autre que lui). */
export function CadeauPop({ pop }: { pop: EtatCadeauPop }) {
  const t = useT();
  const montant = useMontant();
  if (typeof document === 'undefined') return null;
  return createPortal(
    <div className={`fil-cadeau-pop ${pop.palier}`} data-cadeau={pop.code} aria-hidden="true">
      {(pop.palier === 'xl' || pop.palier === 'prestige') && <span className="fil-cadeau-rays" />}
      {pop.palier === 'petit' ? null : <span className="fil-cadeau-halo" />}
      {ETINCELLES.slice(0, NB_ETINCELLES[pop.palier]).map((e, i) => (
        <i key={i} style={{ left: `${e.left}%`, top: `${e.top}%`, width: e.size, height: e.size, animationDelay: `${e.delay}ms` }} />
      ))}
      <span className="fil-cadeau-img">
        {pop.img
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={pop.img} alt="" />
          : <i>{pop.emoji}</i>}
      </span>
      <b>{pop.nom}</b>
      {pop.recu && (
        <span className="fil-cadeau-recu">
          <small>{t('fil.giftReceivedFrom', { name: pop.recu.de })}</small>
          <b className="fil-cadeau-gain"><CompteQuiRoule de={0} a={pop.recu.xof} formate={(x) => `+${montant(x)}`} /></b>
          <small className="fil-cadeau-solde">
            {t('fil.walletNow', { x: '' })}<CompteQuiRoule de={pop.recu.avant ?? 0} a={(pop.recu.avant ?? 0) + pop.recu.xof} formate={montant} />
          </small>
        </span>
      )}
    </div>,
    document.body,
  );
}

/**
 * État et minuteur de l'effet pour les écrans qui envoient un cadeau sans avoir leur propre logique (Découvrir,
 * fiche membre, conversation) : `jouerEnvoi(cadeau)` joue le son « cadeau », vibre, affiche l'effet et le retire au
 * bout de la durée du palier. Rendu : `{pop && <CadeauPop pop={pop} />}`.
 */
export function useCadeauPop() {
  const [pop, setPop] = useState<EtatCadeauPop | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const couper = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setPop(null);
  }, []);
  const jouerEnvoi = useCallback((c: { icone: string; nom: string; prix_xof: number }) => {
    const palier = palierCadeau(c.prix_xof);
    jouer('cadeau');
    vibrer(15);
    setPop({ img: imageCadeau(c.icone, 640), emoji: iconeCadeau(c.icone), nom: c.nom, palier, code: c.icone });
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setPop(null), DUREE_EFFET[palier]);
  }, []);
  return { pop, jouerEnvoi, couper };
}
