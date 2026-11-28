'use client';
import { useSyncExternalStore } from 'react';

/** Installation de l'application (PWA) : mémorise l'invite du navigateur pour la proposer au bon moment. */
type Invite = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> };
type Etat = { invite: Invite | null; installee: boolean };

let etat: Etat = { invite: null, installee: false };
const abonnes = new Set<() => void>();
const maj = (e: Partial<Etat>) => { etat = { ...etat, ...e }; abonnes.forEach((f) => f()); };

export const estInstallee = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);

if (typeof window !== 'undefined') {
  etat = { invite: null, installee: estInstallee() };
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); maj({ invite: e as Invite }); });
  window.addEventListener('appinstalled', () => maj({ invite: null, installee: true }));
}

const abonner = (f: () => void) => { abonnes.add(f); return () => { abonnes.delete(f); }; };
const SERVEUR: Etat = { invite: null, installee: false };

export function useInstall() {
  const e = useSyncExternalStore(abonner, () => etat, () => SERVEUR);
  async function installer(): Promise<'accepted' | 'dismissed' | 'indispo'> {
    if (!e.invite) return 'indispo';
    await e.invite.prompt();
    const { outcome } = await e.invite.userChoice;
    maj({ invite: null });
    return outcome;
  }
  return { peutInstaller: Boolean(e.invite), installee: e.installee, installer };
}

export const estIOS = () =>
  typeof navigator !== 'undefined' &&
  (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
