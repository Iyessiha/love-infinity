'use client';
import { useEffect, useRef, useState } from 'react';
import { MuteIcon, SoundIcon } from '@/components/Icons';
import { MEDIA } from '@/lib/media';

/** Propriétés non standards que les navigateurs exposent pour savoir si un média a une piste son. */
type VideoSondee = HTMLVideoElement & { mozHasAudio?: boolean; webkitAudioDecodedByteCount?: number; audioTracks?: { length: number } };

const aUnePiste = (v: VideoSondee) =>
  v.mozHasAudio === true || (v.audioTracks?.length ?? 0) > 0 || (v.webkitAudioDecodedByteCount ?? 0) > 0;

/**
 * Vidéo de plage du héros, avec la mer en son.
 * Elle démarre muette — les navigateurs n'autorisent l'autoplay qu'à ce prix — et la pastille
 * « Activer le son » l'allume au premier geste. Si le clip n'embarque aucune piste (le cas des
 * banques de vidéos), c'est la boucle de vagues de /sons qui joue : le visiteur entend la mer
 * dans les deux cas. Le son suit l'écran, il se tait dès que la plage défile hors champ.
 */
export function HeroVideo({ src, poster, labels }: { src: string; poster: string; labels: { on: string; off: string } }) {
  const [actif, setActif] = useState(false);
  const [son, setSon] = useState(false);
  const ref = useRef<HTMLVideoElement>(null);
  const vagues = useRef<HTMLAudioElement | null>(null);
  const piste = useRef<boolean | null>(null);

  useEffect(() => {
    const calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const econome = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    setActif(!calme && !econome);
  }, []);

  // Un clip muet ne se déclare pas : on laisse tourner une seconde et demie et on regarde ce que
  // le navigateur a décodé. Connu d'avance, le geste du visiteur trouve tout de suite le bon son.
  useEffect(() => {
    if (!actif) return;
    const id = setTimeout(() => {
      const v = ref.current as VideoSondee | null;
      if (v && piste.current === null) piste.current = aUnePiste(v);
    }, 1500);
    return () => clearTimeout(id);
  }, [actif]);

  // La pastille vit avec la vidéo : hors champ ou onglet en arrière-plan, plus de roulement de vagues.
  useEffect(() => {
    if (!son) return;
    const v = ref.current;
    if (!v) return;
    let aLEcran = true;
    const ajuster = () => {
      const joue = aLEcran && !document.hidden;
      if (joue) void v.play().catch(() => undefined);
      else v.pause();
      const a = vagues.current;
      if (!a) return;
      if (joue) void a.play().catch(() => undefined);
      else a.pause();
    };
    let obs: IntersectionObserver | undefined;
    if (typeof IntersectionObserver !== 'undefined') {
      obs = new IntersectionObserver((entrees) => { aLEcran = entrees[0]?.isIntersecting ?? true; ajuster(); }, { threshold: 0.05 });
      obs.observe(v);
    }
    document.addEventListener('visibilitychange', ajuster);
    return () => { obs?.disconnect(); document.removeEventListener('visibilitychange', ajuster); };
  }, [son]);

  // Le composant part (changement de page) : on coupe la boucle.
  useEffect(() => () => { vagues.current?.pause(); vagues.current = null; }, []);

  function basculer() {
    const v = ref.current as VideoSondee | null;
    if (!v) return;
    if (son) {
      v.muted = true;
      vagues.current?.pause();
      setSon(false);
      return;
    }
    // Le clic est le geste que le navigateur exigeait pour laisser sortir du son : on le prend maintenant.
    if (piste.current === null) piste.current = aUnePiste(v);
    if (piste.current) {
      v.muted = false;
    } else {
      if (!vagues.current) {
        const a = new Audio(MEDIA.heroAmbience);
        a.loop = true;
        a.volume = 0.75;
        vagues.current = a;
      }
      void vagues.current.play().catch(() => undefined);
    }
    setSon(true);
  }

  return (
    <>
      <div className="lp-hero-media" aria-hidden="true" style={{ backgroundImage: `url(${poster})` }}>
        {actif && <video ref={ref} src={src} poster={poster} autoPlay muted loop playsInline preload="metadata" />}
      </div>
      {/* La pastille reste hors de la zone décorative : un bouton dans un aria-hidden serait invisible au clavier. */}
      {actif && (
        <button type="button" className={`lp-hero-son${son ? ' on' : ''}`} onClick={basculer} aria-pressed={son}>
          {son ? <SoundIcon size={17} /> : <MuteIcon size={17} />}
          <span>{son ? labels.off : labels.on}</span>
        </button>
      )}
    </>
  );
}
