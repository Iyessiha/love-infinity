'use client';
import { useEffect, useRef } from 'react';

/**
 * Rail de profils qui défile tout seul, lentement, sur mobile (où le rail est en scroll horizontal),
 * pour que les visiteurs voient d'autres profils sans avoir à balayer. La liste est dupliquée une fois
 * (la copie est masquée en desktop et aux lecteurs d'écran) pour boucler sans à-coup. S'arrête si on
 * touche le rail, et ne démarre jamais si « réduire les animations » est activé.
 */
export function ProfilRail({ children, className, ariaLabel, toujoursAuto = false }: { children: React.ReactNode; className: string; ariaLabel: string; toujoursAuto?: boolean }) {
  const ref = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const bureau = window.matchMedia('(min-width: 1000px)');
    let actif = toujoursAuto || !bureau.matches; // `toujoursAuto` : rail du hero, qui défile aussi sur grand écran
    let pause = false;
    let raf: number | undefined;
    let pauseTimer: ReturnType<typeof setTimeout> | undefined;
    const vitesse = 0.45; // px par image, défilement lent et continu
    let pos = el.scrollLeft; // position flottante suivie à part : scrollLeft arrondit, donc un += fractionnaire ne s'accumule jamais tout seul

    function boucle() {
      if (actif && !pause) {
        const demi = el!.scrollWidth / 2;
        pos += vitesse;
        if (pos >= demi) pos -= demi;
        el!.scrollLeft = pos;
      }
      raf = requestAnimationFrame(boucle);
    }

    // Le scroll-snap du rail (pour le balayage manuel) empêche le défilement continu de bouger :
    // on le désactive pendant que l'auto-défilement tourne, et on le réactive dès que la personne touche le rail.
    function surInteraction() {
      pause = true;
      el!.classList.remove('pf-auto');
      if (pauseTimer) clearTimeout(pauseTimer);
      pauseTimer = setTimeout(() => { pos = el!.scrollLeft; pause = false; el!.classList.add('pf-auto'); }, 4000);
    }

    function surChangementTaille() { actif = toujoursAuto || !bureau.matches; }

    el.addEventListener('pointerdown', surInteraction);
    el.addEventListener('wheel', surInteraction, { passive: true });
    bureau.addEventListener('change', surChangementTaille);
    if (actif) el.classList.add('pf-auto');
    raf = requestAnimationFrame(boucle);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      if (pauseTimer) clearTimeout(pauseTimer);
      el.removeEventListener('pointerdown', surInteraction);
      el.removeEventListener('wheel', surInteraction);
      bureau.removeEventListener('change', surChangementTaille);
    };
  }, [toujoursAuto]);

  return <ul ref={ref} className={className} aria-label={ariaLabel}>{children}</ul>;
}
