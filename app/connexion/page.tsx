'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';
import { Chevron } from '@/components/Icons';
import { LangSwitch, useT } from '@/components/I18n';
import { LogoComplet } from '@/components/Logo';
import { ConnexionGoogle } from '@/components/ConnexionGoogle';

export default function Connexion() {
  const router = useRouter();
  const t = useT();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [erreur, setErreur] = useState<string>();
  const [envoi, setEnvoi] = useState(false);
  // Après un lien de confirmation ouvert dans un autre navigateur que celui de l'inscription : l'email est confirmé,
  // il reste à se connecter pour reprendre l'inscription là où elle s'était arrêtée.
  const [confirme, setConfirme] = useState(false);
  // Retour de Google sans session (connexion annulée ou refusée) : message dédié, la page reste utilisable.
  const [googleAnnule, setGoogleAnnule] = useState(false);
  useEffect(() => {
    try {
      const q = new URLSearchParams(window.location.search);
      if (q.get('confirme') === '1') setConfirme(true);
      if (q.get('erreur') === 'google') setGoogleAnnule(true);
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

  return (
    <main className="ph">
      <Link className="back" href="/"><Chevron /> {t('c.back')}</Link>
      <div className="marque-ph"><LogoComplet width={84} /></div>
      <h1>{t('auth.welcome')}</h1>
      {confirme && <div className="alert" role="status" style={{ background: '#E9F3EC', borderColor: '#B9DDC6' }}>{t('auth.confirme')}</div>}
      {googleAnnule && <div className="alert" role="status">{t('auth.googleCancel')}</div>}
      <ConnexionGoogle />
      <p className="small" style={{ textAlign: 'center' }}>{t('c.or')}</p>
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
