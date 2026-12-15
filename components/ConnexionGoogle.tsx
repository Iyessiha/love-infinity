'use client';
import { useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';
import { useT } from '@/components/I18n';

/** Logo « G » de Google (icône vectorielle, sans dépendance). */
function LogoGoogle() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true" style={{ flex: 'none' }}>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

/**
 * « Continuer avec Google » : démarre la connexion OAuth avec le client Supabase existant.
 * Le retour se fait sur la route de rappel de CE site (`/auth/callback`), construite à partir de
 * l'origine courante, qui échange le code contre une session comme pour les emails de confirmation,
 * puis envoie vers la même page que la connexion par mot de passe.
 */
/**
 * `suite` : page de CE site où reprendre après la connexion (typiquement /inscription : le compte est créé tout de
 * suite, le parcours sert ensuite à construire le profil). `variante="lp"` : style des boutons de la landing.
 * `desactive` / `aide` : bouton indisponible tant que les conditions ne sont pas remplies (ex. conditions acceptées).
 */
export function ConnexionGoogle({ suite, variante, separateur, desactive = false, aide }: { suite?: string; variante?: 'lp'; separateur?: string; desactive?: boolean; aide?: string } = {}) {
  const t = useT();
  const [attente, setAttente] = useState(false);
  const [erreur, setErreur] = useState<string>();

  async function continuer() {
    if (attente || desactive) return;
    setAttente(true);
    setErreur(undefined);
    const redirectTo = `${window.location.origin}/auth/callback${suite ? `?next=${encodeURIComponent(suite)}` : ''}`;
    const { error } = await supabaseBrowser().auth.signInWithOAuth({ provider: 'google', options: { redirectTo } });
    if (error) {
      // Le navigateur n'est pas parti vers Google : la page reste utilisable.
      setAttente(false);
      setErreur(t('auth.googleFail'));
    }
  }

  return (
    <div className="col" style={{ gap: 10, flex: variante === 'lp' ? 'none' : undefined }}>
      {separateur && <p className="small" style={{ textAlign: 'center' }}>{separateur}</p>}
      <button type="button" className={variante === 'lp' ? 'lp-btn lp-btn-google' : 'btn ghost google'} onClick={continuer} disabled={attente || desactive}>
        <LogoGoogle />
        {attente ? t('auth.googleWait') : t('auth.google')}
      </button>
      {desactive && aide && <p className="small" style={{ textAlign: 'center', margin: 0 }}>{aide}</p>}
      {erreur && <div className="alert" role="alert">{erreur}</div>}
    </div>
  );
}
