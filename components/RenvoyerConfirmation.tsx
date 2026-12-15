'use client';
import { useEffect, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';

type Etat = 'repos' | 'envoi' | 'ok' | 'err';

/** Renvoie l'email de confirmation d'inscription (Supabase Auth → Resend). Utile quand le premier mail n'est pas arrivé (indésirables, iCloud…). */
export function RenvoyerConfirmation({ email, labels }: {
  email: string;
  labels: { bouton: string; ok: string; err: string };
}) {
  const [etat, setEtat] = useState<Etat>('repos');
  const [delai, setDelai] = useState(0);

  useEffect(() => {
    if (delai <= 0) return;
    const id = setTimeout(() => setDelai((d) => d - 1), 1000);
    return () => clearTimeout(id);
  }, [delai]);

  async function renvoyer() {
    if (etat === 'envoi' || delai > 0) return;
    setEtat('envoi');
    // Même destination que l'email initial : sans elle, Supabase renvoie vers la page d'accueil au lieu de la suite de l'inscription.
    const { error } = await supabaseBrowser().auth.resend({
      type: 'signup',
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    setEtat(error ? 'err' : 'ok');
    setDelai(60);
  }

  return (
    <div className="col" style={{ gap: 8, alignItems: 'center', width: '100%', maxWidth: 420 }}>
      <button type="button" className="btn ghost" onClick={renvoyer} disabled={etat === 'envoi' || delai > 0} aria-live="polite">
        {delai > 0 ? `${labels.bouton} (${delai} s)` : labels.bouton}
      </button>
      {etat === 'ok' && <p className="small" role="status" style={{ textAlign: 'center' }}>{labels.ok}</p>}
      {etat === 'err' && <p className="small" role="alert" style={{ textAlign: 'center', color: 'var(--err)' }}>{labels.err}</p>}
    </div>
  );
}
