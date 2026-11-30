'use client';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { estIOS, useInstall } from '@/lib/install';

const TXT = {
  fr: {
    titre: 'Installe Love Infinity', sous: 'Un seul geste pour l’avoir sur ton écran d’accueil.', installer: 'Installer', plus: 'Plus tard', fermer: 'Fermer',
    iosT: 'Ajoute Love Infinity à ton écran d’accueil',
    ios1: 'Touche le bouton Partager', ios2: 'Choisis « Sur l’écran d’accueil »', ios3: 'Touche « Ajouter »',
  },
  en: {
    titre: 'Install Love Infinity', sous: 'One tap to put it on your home screen.', installer: 'Install', plus: 'Not now', fermer: 'Close',
    iosT: 'Add Love Infinity to your home screen',
    ios1: 'Tap the Share button', ios2: 'Choose “Add to Home Screen”', ios3: 'Tap “Add”',
  },
};
const langue = () => (typeof document !== 'undefined' && document.documentElement.lang?.startsWith('en') ? 'en' : 'fr') as 'fr' | 'en';
const CLE = 'li-install-masque';
const MEMBRE = /^\/(decouvrir|fil|likes|matchs|moi|vip|abonnement|profil)(\/|$)/;

/** Enregistre le service worker (nécessaire à l'installation) et propose l'installation sur l'écran d'accueil. */
export function InstallApp() {
  const { peutInstaller, installee, installer } = useInstall();
  const path = usePathname();
  const [masque, setMasque] = useState(true);
  const [ios, setIos] = useState(false);
  const [aide, setAide] = useState(false);

  useEffect(() => {
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
    // Ouvrir l'application = avoir vu les mouvements : on retire la pastille de l'icône.
    if ('clearAppBadge' in navigator) (navigator as Navigator & { clearAppBadge: () => Promise<void> }).clearAppBadge().catch(() => {});
    setIos(estIOS());
    try {
      const t = Number(localStorage.getItem(CLE) ?? 0);
      setMasque(Date.now() - t < 7 * 86400000);
    } catch { setMasque(false); }
  }, []);

  const cache = () => { setMasque(true); setAide(false); try { localStorage.setItem(CLE, String(Date.now())); } catch { /* stockage bloqué */ } };
  if (installee || masque || path.startsWith('/admin') || (!peutInstaller && !ios)) return null;

  const x = TXT[langue()];
  const membre = MEMBRE.test(path.replace(/^\/en/, ''));
  return (
    <div className={`inst${membre ? ' membre' : ''}`} role="dialog" aria-label={x.titre}>
      <img src="/icon-192.png" width={44} height={44} alt="" />
      <div className="inst-txt">
        <strong>{aide ? x.iosT : x.titre}</strong>
        {aide ? (
          <ol><li>{x.ios1}</li><li>{x.ios2}</li><li>{x.ios3}</li></ol>
        ) : <span>{x.sous}</span>}
      </div>
      {!aide && (
        <button type="button" className="inst-go" onClick={async () => { if (peutInstaller) { const r = await installer(); if (r !== 'indispo') cache(); } else setAide(true); }}>{x.installer}</button>
      )}
      <button type="button" className="inst-x" aria-label={x.fermer} onClick={cache}>×</button>
    </div>
  );
}
