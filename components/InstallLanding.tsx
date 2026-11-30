'use client';
import { useEffect, useState } from 'react';
import { estIOS, useInstall } from '@/lib/install';

/** Bouton « Installer l'application » de la page d'accueil : un appui lance l'installation (consignes sur iPhone). */
export function InstallLanding({ lang }: { lang: 'fr' | 'en' }) {
  const { peutInstaller, installee, installer } = useInstall();
  const [ios, setIos] = useState(false);
  const [aide, setAide] = useState(false);
  useEffect(() => setIos(estIOS()), []);
  if (installee || (!peutInstaller && !ios)) return null;
  const fr = lang === 'fr';
  return (
    <>
      <button type="button" className="lp-btn lp-btn-install" onClick={() => (peutInstaller ? installer() : setAide((v) => !v))}>
        {fr ? 'Installer l’application' : 'Install the app'}
      </button>
      {aide && <p className="lp-install-aide" role="status">{fr ? 'Touche le bouton Partager, puis « Sur l’écran d’accueil », puis « Ajouter ».' : 'Tap the Share button, then “Add to Home Screen”, then “Add”.'}</p>}
    </>
  );
}
