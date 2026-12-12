'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';
import { LangSwitch, useT } from '@/components/I18n';
import { ThemeSwitch } from '@/components/ThemeSwitch';
import { ReglageDevise } from '@/components/Devise';
import { NotifReglages } from '@/components/NotifReglages';
import { SonsReglage } from '@/components/SonsReglage';
import { InstallReglage } from '@/components/InstallReglage';
import { EVT_PRESENCE } from '@/components/PresenceApp';
import { formatXof } from '@/lib/cadeaux';
import { SITE } from '@/lib/site';
import '@/app/membre.css';

export function Parametres({ email, pause: pause0, anon: anon0, presence: presence0, premium, solde }: {
  email: string; pause: boolean; anon: boolean; presence: boolean; premium: boolean;
  /** Ce qui reste sur mon portefeuille (FCFA) : crédits, gains, retrait en cours — avertissement avant suppression. */
  solde?: { credits: number; gains: number; attente: number } | null;
}) {
  const t = useT();
  const router = useRouter();
  const [pause, setPause] = useState(pause0);
  const [anon, setAnon] = useState(anon0);
  const [presence, setPresence] = useState(presence0);
  async function basculerPresence() {
    const nv = !presence;
    const { error } = await supabaseBrowser().rpc('regler_presence', { p_actif: nv });
    if (!error) {
      setPresence(nv);
      if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(EVT_PRESENCE, { detail: nv }));
    }
  }
  async function basculerAnon() {
    const nv = !anon;
    const { error } = await supabaseBrowser().rpc('regler_vue_anonyme', { p_actif: nv });
    if (!error) setAnon(nv);
  }
  async function basculer() {
    const nv = !pause;
    const { error } = await supabaseBrowser().rpc('mettre_en_pause', { p_pause: nv });
    if (!error) { setPause(nv); router.refresh(); }
  }
  const [mot, setMot] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const [err, setErr] = useState<string>();
  const ok = mot.trim().toUpperCase() === t('set.deleteWord');

  async function supprimer() {
    if (!ok || envoi) return;
    setEnvoi(true); setErr(undefined);
    try {
      const r = await fetch('/api/compte/supprimer', { method: 'POST' });
      const j = await r.json().catch(() => null);
      if (!j?.ok) throw new Error();
      window.location.href = '/';
    } catch { setErr(t('set.deleteErr')); setEnvoi(false); }
  }

  return (
    <div className="col" style={{ gap: 14 }}>
      <section className="reglage">
        <h2>{t('set.language')}</h2>
        <p>{t('set.languageP')}</p>
        <LangSwitch />
      </section>
      <section className="reglage">
        <h2>{t('set.theme')}</h2>
        <p>{t('set.themeP')}</p>
        <ThemeSwitch />
      </section>
      <section className="reglage">
        <h2>{t('set.deviseT')}</h2>
        <p>{t('set.deviseP')}</p>
        <ReglageDevise />
      </section>
      <section className="reglage">
        <h2>{t('set.pauseT')} <span className="small">· {pause ? t('set.pauseOn') : t('set.pauseOff')}</span></h2>
        <p>{t('set.pauseP')}</p>
        <button type="button" className="cta ghost" onClick={basculer}>{pause ? t('set.pauseBtnOn') : t('set.pauseBtnOff')}</button>
      </section>
      <section className="reglage">
        <h2>{t('set.anonT')}</h2>
        <p>{t('set.anonP')}</p>
        {premium
          ? <button type="button" className="cta ghost" onClick={basculerAnon}>{anon ? t('set.anonOn') : t('set.anonOff')}</button>
          : <Link className="cta ghost" href="/abonnement">{t('set.anonLock')}</Link>}
      </section>
      <section className="reglage">
        <h2>{t('set.presenceT')} <span className="small">· {presence ? t('set.presenceOn') : t('set.presenceOff')}</span></h2>
        <p>{t('set.presenceP')}</p>
        <button type="button" className="cta ghost" onClick={basculerPresence}>{presence ? t('set.presenceBtnOff') : t('set.presenceBtnOn')}</button>
      </section>
      <InstallReglage />
      <NotifReglages />
      <SonsReglage />
      <section className="reglage">
        <h2>{t('set.blockedT')}</h2>
        <p>{t('set.blockedP')}</p>
        <Link className="cta ghost" href="/moi/parametres/bloques">{t('set.blockedOpen')}</Link>
      </section>
      <section className="reglage">
        <h2>{t('set.account')}</h2>
        <p><b>{t('set.email')}</b><br />{email}</p>
      </section>
      <section className="reglage danger">
        <h2>{t('set.deleteT')}</h2>
        <p>{t('set.deleteP')}</p>
        {solde && (solde.credits > 0 || solde.gains > 0 || solde.attente > 0) && (
          <div className="alert" role="alert">
            <p>
              {t('set.deleteSolde', { credits: formatXof(solde.credits), gains: formatXof(solde.gains), attente: solde.attente > 0 ? t('set.deleteSoldeAttente', { x: formatXof(solde.attente) }) : '' })}
            </p>
            <p style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 14px' }}>
              <Link href="/moi/portefeuille">{t('set.deleteSoldeLink')}</Link>
              <a href={`mailto:${SITE.contact}`}>{t('set.deleteSoldeMail')}</a>
            </p>
          </div>
        )}
        <label className="small" style={{ fontWeight: 800 }} htmlFor="del">{t('set.deleteAsk')}</label>
        <input id="del" className="zone" style={{ minHeight: 48, height: 48 }} value={mot} onChange={(e) => setMot(e.target.value)} autoComplete="off" />
        {err && <div className="erreur" role="alert">{err}</div>}
        <button className="cta rouge" disabled={!ok || envoi} onClick={supprimer}>{envoi ? t('set.deleting') : t('set.deleteGo')}</button>
      </section>
    </div>
  );
}
