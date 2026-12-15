'use client';
import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

/**
 * Animations du landing public (GSAP + ScrollTrigger) :
 *  - entrée du hero : titre révélé lettre par lettre, sous-titre, boutons, garanties, téléphone ;
 *  - apparition des sections au défilement ;
 *  - parallaxe « scrub » sur les visuels portant data-gsap-parallaxe ;
 *  - le téléphone du hero ralentit par rapport au défilement, dérive des portraits.
 * Tout est désactivé si l'utilisateur demande à réduire les animations ; sans JavaScript,
 * la page reste entièrement visible (les états initiaux sont posés par GSAP, jamais par le CSS).
 */
export function AnimationLanding() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger, SplitText);
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const racine = document.querySelector<HTMLElement>('main.lp');
      if (!racine) return;
      const dans = <T extends Element>(sel: string) => Array.from(racine.querySelectorAll<T>(sel));

      /* ---------- Hero ---------- */
      const titre = racine.querySelector<HTMLElement>('.lp2-hero-txt h1');
      // Chaque élément du hero a son propre tween (et non une timeline commune) : la timeline commune laissait
      // les boutons du hero à opacity 0 sur la page en production.
      const ease = 'power3.out';
      if (titre) {
        // masque par mot : les lettres montent depuis le bas sans déborder
        const split = SplitText.create(titre, { type: 'words,chars', mask: 'words' });
        gsap.from(split.chars, { yPercent: 115, duration: 0.85, ease: 'power4.out', stagger: { each: 0.016, from: 'start' }, delay: 0.15 });
      }
      gsap.from(dans('.lp2-hero .lp2-nouveau'), { y: -14, opacity: 0, duration: 0.5, ease, delay: 0.1 });
      gsap.from(dans('.lp2-hero .lp2-sous'), { y: 26, opacity: 0, duration: 0.75, ease, delay: 0.55 });
      gsap.from(dans('.lp2-hero .lp2-garanties li'), { y: 12, opacity: 0, stagger: 0.07, duration: 0.45, ease, delay: 1 });
      gsap.from(dans('.hero-tel'), { y: 90, opacity: 0, rotate: 3, scale: 0.96, duration: 1.2, ease: 'power4.out', delay: 0.25 });
      // léger flottement continu du téléphone une fois en place
      gsap.to(dans('.hero-tel'), { y: -10, duration: 2.6, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 1.6 });

      /* ---------- Sections : apparition au défilement ---------- */
      dans<HTMLElement>('main.lp > section:not(.lp2-hero)').forEach((section) => {
        const cibles = section.querySelectorAll(':scope > .lp-wrap > *, :scope > :not(.lp-wrap)');
        if (!cibles.length) return;
        gsap.from(cibles, {
          y: 46, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.1,
          scrollTrigger: { trigger: section, start: 'top 84%', once: true },
        });
      });

      /* ---------- Parallaxe des visuels ---------- */
      dans<HTMLElement>('[data-gsap-parallaxe]').forEach((el) => {
        const force = Number.parseFloat(el.dataset.gsapParallaxe || '0.2');
        const zoom = Number.parseFloat(el.dataset.gsapParallaxeZoom || (el.dataset.gsapParallaxeCible === 'img' ? '1.15' : '1'));
        const cible: HTMLElement | null = el.dataset.gsapParallaxeCible === 'img' ? el.querySelector('img') : el;
        if (!cible) return;
        gsap.fromTo(cible, { yPercent: -force * 100, scale: zoom }, {
          yPercent: force * 100, scale: zoom, ease: 'none',
          scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 0.6 },
        });
      });

      /* ---------- Profondeur : le téléphone ralentit par rapport au défilement ---------- */
      const hero = racine.querySelector('.lp2-hero');
      dans<HTMLElement>('.hero-tel').forEach((tel) => {
        if (!hero) return;
        // yPercent (et non y) : le flottement continu utilise déjà y, les deux se composent sans se contrarier
        gsap.to(tel, { yPercent: 18, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
      });

      /* Les polices et les images modifient les hauteurs : on recalibre les déclencheurs. */
      const rafraichir = () => ScrollTrigger.refresh();
      window.addEventListener('load', rafraichir);
      document.fonts?.ready.then(rafraichir).catch(() => undefined);
      return () => window.removeEventListener('load', rafraichir);
    });
    return () => mm.revert();
  }, []);
  return null;
}
