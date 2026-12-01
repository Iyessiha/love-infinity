'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { forwardRef, useImperativeHandle, useState } from 'react';
import { useT } from '@/components/I18n';
import { LockIcon } from '@/components/Icons';
import { QUESTIONS, THEMES } from '@/lib/dict';
import { lieu } from '@/lib/pays';

export type Prompt = { q: string; a: string };
export type StyleHandle = { sauver: () => Promise<boolean> };

/** Édition du style du profil : questions signature (tous) et thème (Premium). */
export const StyleProfil = forwardRef<StyleHandle, { theme: string; prompts: Prompt[]; premium: boolean; apercu?: { photo: string | null; prenom: string; age: number | null; ville: string; pays?: string | null } }>(function StyleProfil({ theme: t0, prompts: p0, premium, apercu }, ref) {
  const t = useT();
  const router = useRouter();
  const [theme, setTheme] = useState(t0);
  const [prompts, setPrompts] = useState<Prompt[]>(p0);
  const [envoi, setEnvoi] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; texte: string }>();
  const pris = new Set(prompts.map((p) => p.q));
  const maj = (i: number, a: string) => { setMsg(undefined); setPrompts((l) => l.map((p, n) => (n === i ? { ...p, a: a.slice(0, 160) } : p))); };

  async function enregistrer(themeChoisi: string = theme, discret = false): Promise<boolean> {
    setEnvoi(true); setMsg(undefined);
    const garde = prompts.filter((p) => p.q && p.a.trim());
    let ok = false;
    try {
      const r = await fetch('/api/profile/style', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ theme: themeChoisi, prompts: garde }) });
      const j = await r.json().catch(() => null);
      ok = Boolean(j?.ok);
      if (ok) { if (!discret) setPrompts(garde); setMsg({ ok: true, texte: discret ? t('sty.themeSaved') : t('ed.saved') }); router.refresh(); }
      else setMsg({ ok: false, texte: j?.code === 'premium' ? t('sty.errPremium') : t('sty.err') });
    } catch { setMsg({ ok: false, texte: t('sty.err') }); }
    setEnvoi(false);
    return ok;
  }

  useImperativeHandle(ref, () => ({ sauver: () => enregistrer() }));

  return (
    <section className="ed-style">
      <details className="ed-acc"><summary className="ed-sum"><span className="ed-sum-t">{t('sty.prompts')}</span><span className="ed-sum-v">{`${prompts.filter((p) => p.q && p.a.trim()).length} / 3`}</span></summary>
      <p className="small">{t('sty.promptsP')}</p>
      {prompts.map((p, i) => (
        <div key={i} className="qa">
          <select className="zone" aria-label={t('sty.pick')} value={p.q} onChange={(e) => setPrompts((l) => l.map((x, n) => (n === i ? { ...x, q: e.target.value } : x)))}>
            <option value="">{t('sty.pick')}</option>
            {QUESTIONS.filter((q) => q === p.q || !pris.has(q)).map((q) => <option key={q} value={q}>{t(`q.${q}`)}</option>)}
          </select>
          <textarea className="zone" aria-label={t('sty.answer')} placeholder={t('sty.answer')} value={p.a} onChange={(e) => maj(i, e.target.value)} />
          <div className="row"><span className="small">{p.a.length} / 160</span><span className="sp" /><button type="button" className="lien-doux" onClick={() => setPrompts((l) => l.filter((_, n) => n !== i))}>{t('sty.remove')}</button></div>
        </div>
      ))}
      {prompts.length < 3 && <button type="button" className="cta ghost" style={{ height: 46, fontSize: 15 }} onClick={() => setPrompts((l) => [...l, { q: '', a: '' }])}>{t('sty.add')}</button>}

      </details>

      <details className="ed-acc" open><summary className="ed-sum"><span className="ed-sum-t">{t('sty.theme')}</span><span className="ed-sum-v">{t(`th.${theme}`)}</span></summary>
      <p className="small">{t('sty.themeP')}</p>
      {apercu && (
        <div className="apercu-wrap" aria-label={t('sty.preview')}>
          <div key={theme} className="dk-card" data-theme={theme !== 'classique' ? theme : undefined}>
            <div className="dk-ph">{/* eslint-disable-next-line @next/next/no-img-element */ apercu.photo && <img className="dk-img on" src={apercu.photo} alt="" />}</div>
            <div className="dk-info">
              <div className="dk-nom">{apercu.prenom}{apercu.age ? <span>{apercu.age}</span> : null}</div>
              {apercu.ville && <div className="dk-ligne">{lieu(apercu.ville, apercu.pays, t.lang)}</div>}
            </div>
          </div>
        </div>
      )}
      <div className="themes" role="radiogroup" aria-label={t('sty.theme')}>
        {THEMES.map((k) => {
          const verrou = k !== 'classique' && !premium;
          return (
            <button key={k} type="button" role="radio" aria-checked={theme === k} disabled={verrou} className={`theme${theme === k ? ' on' : ''}`} data-theme={k} onClick={() => { setTheme(k); setMsg(undefined); if (premium && k !== theme) void enregistrer(k, true); }}>
              <span className="theme-demo"><i /><i /><i /></span>
              <b>{t(`th.${k}`)}</b>
              {verrou && <em><LockIcon size={12} /> {t('sty.locked')}</em>}
            </button>
          );
        })}
      </div>
      {!premium && <Link className="lien-doux" href="/abonnement">{t('sty.unlock')}</Link>}
      {msg && <div className={msg.ok ? 'ok-msg' : 'erreur'} role={msg.ok ? 'status' : 'alert'}>{msg.texte}</div>}
      </details>
    </section>
  );
});
