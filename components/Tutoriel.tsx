'use client';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useT } from '@/components/I18n';
import { supabaseBrowser } from '@/lib/supabase/client';

type Etape = { id: string; page: string; sel?: string; centre?: 'accueil' | 'securite'; clic?: boolean };

/** Le tour fait le tour de l'app, page par page. `clic` : l'élément mis en avant est un lien, on peut cliquer dessus. */
const ETAPES: Etape[] = [
  { id: 'accueil', page: '/decouvrir', centre: 'accueil' },
  { id: 'Stories', page: '/decouvrir', sel: '.st-rail' },
  { id: 'Filtres', page: '/decouvrir', sel: '.mb-top .mb-ico' },
  { id: 'Boost', page: '/decouvrir', sel: '.bst-chip' },
  { id: 'Carte', page: '/decouvrir', sel: '.dk-card' },
  { id: 'Actions', page: '/decouvrir', sel: '.dk-actions' },
  { id: 'Reste', page: '/decouvrir', sel: '.dk-reste' },
  { id: 'FilBascule', page: '/decouvrir', sel: '.sw-fil a[href="/fil"]', clic: true },
  { id: 'Fil', page: '/fil', sel: '.fil-rail' },
  { id: 'Likes', page: '/likes', sel: '.nav a[href="/likes"]', clic: true },
  { id: 'Vip', page: '/vip', sel: '.nav a[href="/vip"]', clic: true },
  { id: 'Matchs', page: '/matchs', sel: '.nav a[href="/matchs"]', clic: true },
  { id: 'Moi', page: '/moi', sel: '.nav a[href="/moi"]', clic: true },
  { id: 'securite', page: '/moi', centre: 'securite' },
];
const CLE = 'li_tour';
const PAD = 6;

function lireIndex(): number | null {
  try {
    const v = JSON.parse(localStorage.getItem(CLE) ?? 'null') as { i?: number } | null;
    return typeof v?.i === 'number' ? v.i : null;
  } catch { return null; }
}
function ecrireIndex(i: number) {
  try { localStorage.setItem(CLE, JSON.stringify({ i })); } catch { /* stockage bloqué : le tour reste sur la page */ }
}
function effacer() {
  try { localStorage.removeItem(CLE); } catch { /* ignore */ }
}

/**
 * Visite guidée en surimpression, qui suit l'app de page en page. `demarrer` : lance le tour depuis Découvrir
 * (nouveaux membres) ; `relancer` : repart de zéro (« Revoir le tutoriel »). Sans ces options, il ne s'affiche
 * que si un tour est déjà en cours, sur la page de l'étape.
 */
export function Tutoriel({ demarrer = false, relancer = false }: { demarrer?: boolean; relancer?: boolean }) {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const [i, setI] = useState<number | null>(null);
  const [r, setR] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const actif = useRef(false);

  // À l'arrivée sur une page : reprend le tour là où il en est, ou le lance pour un nouveau membre.
  useEffect(() => {
    let idx = lireIndex();
    if (relancer && pathname === '/decouvrir') { idx = 0; ecrireIndex(0); }
    else if (idx === null && demarrer && pathname === '/decouvrir') { idx = 0; ecrireIndex(0); }
    if (idx === null) return;
    const id = window.setTimeout(() => {
      // Saute les étapes de cette page dont l'élément n'existe pas (ex. pas de carte si la pile est vide).
      let k = idx as number;
      while (k < ETAPES.length && ETAPES[k].page === pathname && ETAPES[k].sel && !document.querySelector(ETAPES[k].sel as string)) k++;
      if (k !== idx) ecrireIndex(k);
      if (k < ETAPES.length && ETAPES[k].page === pathname) { actif.current = true; setI(k); }
      else if (k >= ETAPES.length) finir();
    }, 350);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, demarrer, relancer]);

  const e = i !== null ? ETAPES[i] : undefined;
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

  // Cliquer sur l'élément mis en avant fait avancer le tour (le lien navigue tout seul).
  useEffect(() => {
    if (i === null || !e?.clic || !e.sel) return;
    const el = document.querySelector(e.sel);
    if (!el) return;
    const suite = (ev: Event) => {
      const suivante = ETAPES[i + 1];
      ecrireIndex(i + 1);
      if (!suivante) return;
      // Lien vers la page où l'on est déjà : rien ne change à l'écran, on passe nous-mêmes à l'étape suivante.
      const dest = (el as HTMLAnchorElement).getAttribute('href');
      if (suivante.page === pathname) { setI(i + 1); return; }
      if (dest !== suivante.page) { ev.preventDefault(); router.push(suivante.page); }
    };
    el.addEventListener('click', suite);
    return () => el.removeEventListener('click', suite);
  }, [i, e, pathname, router]);

  function finir() {
    effacer();
    actif.current = false;
    setI(null);
    void supabaseBrowser().rpc('tuto_termine').then(() => undefined);
  }

  function suivant() {
    if (i === null) return;
    const k = i + 1;
    if (k >= ETAPES.length) { finir(); return; }
    ecrireIndex(k);
    if (ETAPES[k].page !== pathname) { setI(null); router.push(ETAPES[k].page); return; }
    setI(k);
  }

  if (i === null || !e) return null;
  const dernier = i === ETAPES.length - 1;
  const total = ETAPES.length;

  const barre = (
    <div className="tr-pied">
      <span className="small">{i + 1} / {total}</span>
      <span className="sp" />
      {!dernier && <button type="button" className="tuto-passer" onClick={finir}>{t('tu.skip')}</button>}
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
        {e.clic && <p className="small">{t('tu.clic')}</p>}
        {barre}
      </div>
    </div>
  );
}
