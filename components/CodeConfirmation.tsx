'use client';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';
import { useT } from '@/components/I18n';
import { track } from '@/lib/funnel';

/**
 * Code reçu par email, saisi et vérifié sur place : sur téléphone, personne ne quitte le navigateur pour la messagerie.
 * Le code est celui de l'email de confirmation envoyé à l'inscription (Supabase, type « signup ») ; sa longueur est
 * fixée côté Supabase (6 à 8 chiffres), la saisie l'accepte telle quelle.
 */
/** Longueurs acceptées : le nombre de chiffres du code est un réglage Supabase (Authentication → Email → OTP length). */
const LONGUEUR_MIN = 6;
const LONGUEUR_MAX = 8;

export function CodeConfirmation({ email }: { email: string }) {
  const router = useRouter();
  const t = useT();
  const [code, setCode] = useState('');
  const [etat, setEtat] = useState<'saisie' | 'verif' | 'erreur'>('saisie');

  async function verifier(e: FormEvent) {
    e.preventDefault();
    if (code.length < LONGUEUR_MIN || etat === 'verif') return;
    setEtat('verif');
    const { error } = await supabaseBrowser().auth.verifyOtp({ email, token: code, type: 'signup' });
    if (error) { setEtat('erreur'); return; }
    track('InscriptionConfirmee');
    // Le parcours reprend (dernières questions du profil), puis l'espace membre.
    router.push('/inscription?compte=1');
    router.refresh();
  }

  return (
    <form className="col" style={{ gap: 12, width: '100%', maxWidth: 360 }} onSubmit={verifier}>
      <label className="lbl" htmlFor="code" style={{ textAlign: 'center' }}>{t('ce.codeTitle')}</label>
      <input
        id="code" className="in" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]*" maxLength={LONGUEUR_MAX}
        value={code} aria-invalid={etat === 'erreur'} aria-describedby="code-aide"
        onChange={(e) => { setCode(e.target.value.replace(/\D/g, '').slice(0, LONGUEUR_MAX)); setEtat('saisie'); }}
        style={{ textAlign: 'center', fontSize: 28, fontWeight: 800, letterSpacing: '0.45em', height: 60, textIndent: '0.45em' }}
      />
      <span id="code-aide" className="small" style={{ textAlign: 'center' }}>{t('ce.codeLabel')}</span>
      {etat === 'erreur' && <div className="alert" role="alert">{t('ce.codeInvalid')}</div>}
      <button className="btn" type="submit" disabled={code.length < LONGUEUR_MIN || etat === 'verif'}>
        {etat === 'verif' ? t('ce.checking') : t('ce.codeCta')}
      </button>
    </form>
  );
}
