'use client';
import { useEffect } from 'react';

/**
 * Parallaxe au défilement, pour tout élément portant `data-parallaxe` :
 *   - `data-parallaxe="0.2"` : force (déplacement max ≈ 20 px) ;
 *   - `data-parallaxe-cible="img"` : déplace l'image visible à l'intérieur (agrandie pour éviter les bords) ;
 *   - sinon déplace l'élément lui-même (son conteneur doit masquer les débordements) ;
 *   - `data-parallaxe-zoom="1"` : pas d'agrandissement de l'image (illustrations cadrées).
 * Écoute tous les conteneurs défilants (fenêtre, fiches en plein écran…), en une seule passe par image,
 * et se désactive complètement si l'utilisateur demande de réduire les animations.
 */
export function Parallaxe() {
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0;
    let elements: HTMLElement[] = [];
    const collecter = () => {
      elements = Array.from(document.querySelectorAll<HTMLElement>('[data-parallaxe]'));
    };
    const cibleDe = (el: HTMLElement): HTMLElement | null => {
      if (el.dataset.parallaxeCible === 'img') return el.querySelector<HTMLElement>('img.on, img');
      return el;
    };
    const appliquer = (cible: HTMLElement, y: number, zoom: number) => {
      cible.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)${zoom !== 1 ? ` scale(${zoom})` : ''}`;
    };
    const update = () => {
      raf = 0;
      if (mq.matches) return;
      const vh = window.innerHeight || 1;
      for (const el of elements) {
        const cible = cibleDe(el);
        if (!cible) continue;
        const r = el.getBoundingClientRect();
        if (r.bottom < -240 || r.top > vh + 240) continue;
        const force = Number.parseFloat(el.dataset.parallaxe || '0.15') || 0;
        const p = Math.max(-1, Math.min(1, ((r.top + r.height / 2) - vh / 2) / (vh / 2)));
        const zoom = el.dataset.parallaxeZoom ? Number.parseFloat(el.dataset.parallaxeZoom) || 1 : cible.tagName === 'IMG' || cible !== el ? 1.1 : 1;
        appliquer(cible, -p * force * 100, zoom);
      }
    };
    const planifier = () => { if (!raf) raf = requestAnimationFrame(update); };
    const surPreference = () => {
      if (mq.matches) {
        for (const el of elements) { const c = cibleDe(el); if (c) c.style.transform = ''; }
        return;
      }
      planifier();
    };
    const obs = new MutationObserver(() => { collecter(); planifier(); });
    collecter();
    obs.observe(document.body, { childList: true, subtree: true });
    document.addEventListener('scroll', planifier, { capture: true, passive: true });
    window.addEventListener('resize', planifier);
    mq.addEventListener('change', surPreference);
    planifier();
    return () => {
      obs.disconnect();
      document.removeEventListener('scroll', planifier, true);
      window.removeEventListener('resize', planifier);
      mq.removeEventListener('change', surPreference);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
  return null;
}
