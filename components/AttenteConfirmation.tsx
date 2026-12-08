'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useT } from '@/components/I18n';
import { track } from '@/lib/funnel';
import '@/app/confirmer-email/attente.css';

const INTERVALLE_MS = 4000;

/**
 * « Ouvre ta boîte mail » : vérifie en temps réel si le lien de confirmation a été ouvert dans ce navigateur
 * (toutes les 4 s, et dès que l'onglet redevient visible), puis avance seule vers le tableau de bord d'accueil.
 * Si le lien s'ouvre ailleurs (webview d'une application de messagerie), un bouton permet de revérifier.
 */
export function AttenteConfirmation() {
  const router = useRouter();
  const t = useT();
  const [etat, setEtat] = useState<'attente' | 'verif' | 'ok' | 'rate'>('attente');
  const parti = useRef(false);

  const verifier = useCallback(async (manuel: boolean) => {
    if (parti.current) return;
    if (manuel) setEtat('verif');
    try {
      const r = await fetch('/api/signup/etat', { cache: 'no-store' });
      const j = await r.json();
      if (j.ok && j.confirme) {
        parti.current = true;
        setEtat('ok');
        track('InscriptionConfirmee');
        window.setTimeout(() => router.push('/espace'), 900);
        return;
      }
      if (manuel) setEtat('rate');
    } catch {
      if (manuel) setEtat('rate');
    }
  }, [router]);

  useEffect(() => {
    const auRetour = () => { if (document.visibilityState === 'visible') void verifier(false); };
    const minuteur = window.setInterval(auRetour, INTERVALLE_MS);
    document.addEventListener('visibilitychange', auRetour);
    window.addEventListener('focus', auRetour);
    return () => {
      window.clearInterval(minuteur);
      document.removeEventListener('visibilitychange', auRetour);
      window.removeEventListener('focus', auRetour);
    };
  }, [verifier]);

  return (
    <div className="at">
      <div className="at-env" aria-hidden="true">
        <div className="at-env-corp" />
        <div className="at-env-couvercle" />
        <span className="at-env-rond" />
      </div>
      <p className="sub" role="status" style={{ textAlign: 'center', margin: 0 }}>{etat === 'ok' ? t('ce.checked') : t('ce.wait')}</p>
      <button type="button" className="btn ghost at-btn" disabled={etat === 'verif' || etat === 'ok'} onClick={() => void verifier(true)}>
        {etat === 'verif' ? t('ce.checking') : t('ce.checkedManually')}
      </button>
      {etat === 'rate' && <p className="small" role="status">{t('ce.notYet')}</p>}
    </div>
  );
}
