'use client';
import { useEffect, useState } from 'react';
import { useT } from '@/components/I18n';
import { estIOS, useInstall } from '@/lib/install';

/** Réglages : installer l'application sur l'écran d'accueil (toujours disponible, même si l'invite a été masquée). */
export function InstallReglage() {
  const t = useT();
  const { peutInstaller, installee, installer } = useInstall();
  const [ios, setIos] = useState(false);
  const [aide, setAide] = useState(false);
  useEffect(() => setIos(estIOS()), []);

  return (
    <section className="reglage">
      <h2>{t('in.t')}</h2>
      {installee ? <p>{t('in.done')}</p> : (
        <>
          <p>{t('in.p')}</p>
          <button type="button" className="cta ghost" onClick={() => (peutInstaller ? installer() : setAide(true))}>{t('in.btn')}</button>
          {aide && <p className="small" role="status">{ios ? t('in.ios') : t('in.other')}</p>}
        </>
      )}
    </section>
  );
}
