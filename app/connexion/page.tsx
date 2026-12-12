'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';
import { Chevron } from '@/components/Icons';
import { LangSwitch, useT } from '@/components/I18n';
import { LogoComplet } from '@/components/Logo';

/** Logo Google « G » (couleurs d'origine, exigées par la charte de connexion Google). */
function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

export default function Connexion() {
  const router = useRouter();
  const t = useT();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [erreur, setErreur] = useState<string>();
  const [envoi, setEnvoi] = useState(false);
  const [envoiGoogle, setEnvoiGoogle] = useState(false);
  // Après un lien de confirmation ouvert dans un autre navigateur que celui de l'inscription : l'email est confirmé,
  // il reste à se connecter pour reprendre l'inscription là où elle s'était arrêtée.
  const [confirme, setConfirme] = useState(false);
  useEffect(() => {
    try {
      if (new URLSearchParams(window.location.search).get('confirme') === '1') setConfirme(true);
    } catch { /* ignore */ }
  }, []);

  async function entrer(e: React.FormEvent) {
    e.preventDefault();
    setEnvoi(true);
    setErreur(undefined);
    const { error } = await supabaseBrowser().auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    setEnvoi(false);
    if (error) {
      // Message volontairement général : on ne dit pas si l'email existe
      return setErreur(error.message.toLowerCase().includes('confirm') ? t('auth.confirmFirst') : t('auth.bad'));
    }
    router.push('/espace');
    router.refresh();
  }

  /** Connexion ou création de compte avec Google : le navigateur part chez Google puis revient sur /auth/callback. */
  async function connecterGoogle() {
    setErreur(undefined);
    setEnvoiGoogle(true);
    const { error } = await supabaseBrowser().auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    // En cas de succès la page quitte le site : on ne revient ici que si le départ a échoué.
    if (error) {
      setEnvoiGoogle(false);
      setErreur(t('auth.googleErr'));
    }
  }

  return (
    <main className="ph">
      <Link className="back" href="/"><Chevron /> {t('c.back')}</Link>
      <div className="marque-ph"><LogoComplet width={84} /></div>
      <h1>{t('auth.welcome')}</h1>
      {confirme && <div className="alert" role="status" style={{ background: '#E9F3EC', borderColor: '#B9DDC6' }}>{t('auth.confirme')}</div>}
      <button className="btn ghost" type="button" onClick={connecterGoogle} disabled={envoiGoogle || envoi} style={{ gap: 10 }}>
        <GoogleIcon />{envoiGoogle ? t('auth.loggingIn') : t('auth.google')}
      </button>
      <div aria-hidden="true" style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#5E4A53', fontSize: 14 }}>
        <span style={{ flex: 1, height: 1, background: '#E6D6CC' }} />{t('auth.or')}<span style={{ flex: 1, height: 1, background: '#E6D6CC' }} />
      </div>
      <form onSubmit={entrer} className="col" style={{ gap: 14 }}>
        <div className="field"><label className="lbl" htmlFor="email">{t('auth.email')}</label><input id="email" className="in" type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div className="field"><label className="lbl" htmlFor="pw">{t('auth.password')}</label><input id="pw" className="in" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        {erreur && <div className="alert" role="alert">{erreur}</div>}
        <button className="btn" type="submit" disabled={!email || !password || envoi}>{envoi ? t('auth.loggingIn') : t('auth.login')}</button>
        <Link className="link" href="/mot-de-passe-oublie">{t('auth.forgot')}</Link>
        <Link className="link" href="/inscription">{t('auth.create')}</Link>
      </form>
      <LangSwitch />
    </main>
  );
}
