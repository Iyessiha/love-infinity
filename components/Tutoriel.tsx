'use client';
import { useState } from 'react';
import { CompassIcon, CrownIcon, HeartIcon, LockIcon, MsgIcon, ShieldIcon } from '@/components/Icons';
import { useT } from '@/components/I18n';
import { supabaseBrowser } from '@/lib/supabase/client';

const ETAPES = [
  { n: 1, Icone: ShieldIcon, lignes: ['a', 'b', 'c'] },
  { n: 2, Icone: CompassIcon, lignes: ['a', 'b', 'c'] },
  { n: 3, Icone: HeartIcon, lignes: ['a', 'b', 'c'] },
  { n: 4, Icone: MsgIcon, lignes: ['a', 'b', 'c'] },
  { n: 5, Icone: CrownIcon, lignes: ['a', 'b', 'c'] },
  { n: 6, Icone: LockIcon, lignes: ['a', 'b', 'c', 'd'] },
] as const;

/** Visite guidée affichée une seule fois à l'arrivée d'un nouveau membre (ou à la demande depuis « Moi »). */
export function Tutoriel({ initial = true }: { initial?: boolean }) {
  const t = useT();
  const [ouvert, setOuvert] = useState(initial);
  const [i, setI] = useState(0);
  if (!ouvert) return null;
  const e = ETAPES[i];
  const dernier = i === ETAPES.length - 1;

  function fermer() {
    setOuvert(false);
    void supabaseBrowser().rpc('tuto_termine');
  }

  return (
    <div className="voile tuto-voile" role="dialog" aria-modal="true" aria-labelledby="tuto-t">
      <div className="feuille tuto">
        <div className="tuto-tete">
          <span className="small">{t('tu.step', { n: i + 1, total: ETAPES.length })}</span>
          <span className="sp" />
          {!dernier && <button type="button" className="tuto-passer" onClick={fermer}>{t('tu.skip')}</button>}
        </div>
        <div className="tuto-rond" aria-hidden="true"><e.Icone size={34} /></div>
        <h2 id="tuto-t">{t(`tu.${e.n}t`)}</h2>
        <p className="tuto-intro">{t(`tu.${e.n}p`)}</p>
        <ul className="tuto-liste">
          {e.lignes.map((l) => <li key={l}>{t(`tu.${e.n}${l}`)}</li>)}
        </ul>
        <div className="tuto-points" aria-hidden="true">{ETAPES.map((x, k) => <i key={x.n} className={k === i ? 'on' : undefined} />)}</div>
        <button type="button" className="cta" onClick={() => (dernier ? fermer() : setI(i + 1))}>{dernier ? t('tu.start') : t('tu.next')}</button>
      </div>
    </div>
  );
}
