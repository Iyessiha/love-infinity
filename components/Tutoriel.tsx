'use client';
import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { useT } from '@/components/I18n';
import { supabaseBrowser } from '@/lib/supabase/client';

type Etape = { id: string; sel?: string; centre?: 'accueil' | 'securite' };

const ETAPES: Etape[] = [
  { id: 'accueil', centre: 'accueil' },
  { id: 'Stories', sel: '.st-rail' },
  { id: 'Filtres', sel: '.mb-top .mb-ico' },
  { id: 'Boost', sel: '.bst-chip' },
  { id: 'Carte', sel: '.dk-card' },
  { id: 'Actions', sel: '.dk-actions' },
  { id: 'Reste', sel: '.dk-reste' },
  { id: 'Likes', sel: '.nav a[href="/likes"]' },
  { id: 'Vip', sel: '.nav a[href="/vip"]' },
  { id: 'Matchs', sel: '.nav a[href="/matchs"]' },
  { id: 'Moi', sel: '.nav a[href="/moi"]' },
  { id: 'securite', centre: 'securite' },
];
const PAD = 6;

/** Visite guidée en surimpression : met en lumière chaque élément réel de l'écran Découvrir et l'explique. */
export function Tutoriel({ initial = true }: { initial?: boolean }) {
  const t = useT();
  const [ouvert, setOuvert] = useState(initial);
  const [etapes, setEtapes] = useState<Etape[] | null>(null);
  const [i, setI] = useState(0);
  const [r, setR] = useState<{ x: number; y: number; w: number; h: number } | null>(null);

  // Ne garde que les étapes dont l'élément existe réellement à l'écran (ex. pas de carte si la pile est vide).
  useEffect(() => {
    if (!ouvert) return;
    const id = window.setTimeout(() => setEtapes(ETAPES.filter((e) => !e.sel || document.querySelector(e.sel))), 350);
    return () => window.clearTimeout(id);
  }, [ouvert]);

  const e = etapes?.[i];
  const mesurer = useCallback(() => {
    if (!e?.sel) { setR(null); return; }
    const el = document.querySelector(e.sel);
    if (!el) { setR(null); return; }
    const b = el.getBoundingClientRect();
    setR({ x: b.left - PAD, y: b.top - PAD, w: b.width + PAD * 2, h: b.height + PAD * 2 });
  }, [e]);

  useLayoutEffect(() => {
    mesurer();
    const id = window.setTimeout(mesurer, 250);
    window.addEventListener('resize', mesurer);
    return () => { window.clearTimeout(id); window.removeEventListener('resize', mesurer); };
  }, [mesurer]);

  if (!ouvert || !etapes || !e) return null;
  const dernier = i === etapes.length - 1;

  function fermer() {
    setOuvert(false);
    void supabaseBrowser().rpc('tuto_termine').then(() => undefined);
  }
  const suivant = () => (dernier ? fermer() : setI(i + 1));

  const barre = (
    <div className="tr-pied">
      <span className="small">{i + 1} / {etapes.length}</span>
      <span className="sp" />
      {!dernier && <button type="button" className="tuto-passer" onClick={fermer}>{t('tu.skip')}</button>}
      <button type="button" className="tr-suivant" onClick={suivant}>{dernier ? t('tu.start') : t('tu.next')}</button>
    </div>
  );

  if (e.centre) {
    return (
      <div className="tr-fond" role="dialog" aria-modal="true" aria-labelledby="tr-t">
        <div className="tr-centre">
          <h2 id="tr-t">{e.centre === 'accueil' ? t('tu.1t') : t('tu.6t')}</h2>
          <p>{e.centre === 'accueil' ? t('tu.1p') : t('tu.6p')}</p>
          {e.centre === 'securite' && <ul className="tuto-liste">{(['a', 'b', 'c', 'd'] as const).map((l) => <li key={l}>{t(`tu.6${l}`)}</li>)}</ul>}
          {barre}
        </div>
      </div>
    );
  }

  // La bulle va sous l'élément s'il est en haut de l'écran, au-dessus sinon ; sur un grand élément, en bas de l'écran.
  const haut = typeof window !== 'undefined' ? window.innerHeight : 800;
  const grand = r ? r.h > haut * 0.45 : false;
  const pos: React.CSSProperties = !r ? { top: 120 } : grand ? { bottom: 112 } : r.y + r.h / 2 < haut / 2 ? { top: r.y + r.h + 12 } : { bottom: haut - r.y + 12 };

  return (
    <div className="tr-fond tr-guide" role="dialog" aria-modal="true" aria-labelledby="tr-t">
      {r && <div className="tr-trou" style={{ left: r.x, top: r.y, width: r.w, height: r.h }} />}
      <div className="tr-bulle" style={pos}>
        <h2 id="tr-t">{t(`tu.s${e.id}T`)}</h2>
        <p>{t(`tu.s${e.id}P`)}</p>
        {barre}
      </div>
    </div>
  );
}
