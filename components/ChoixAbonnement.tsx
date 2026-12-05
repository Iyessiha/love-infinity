'use client';
import { Montant, SelecteurDevise, convertir, useDevise } from '@/components/Devise';
import { useEffect, useRef, useState } from 'react';
import { useT } from '@/components/I18n';
import { MoyensPaiement } from '@/components/MoyensPaiement';
import { Check, CrownIcon, LockIcon } from '@/components/Icons';

type Plan = 'essentiel' | 'premium';
type Prix = { brut: number; remise_duree_pct: number; remise_promo_pct: number; total: number; code_ok: boolean };
const MOIS = [1, 3, 6, 12] as const;
type Mois = (typeof MOIS)[number];

/** Choix du plan, de la durée, du code promo, puis paiement. Les prix viennent de la base (calculer_prix). */
export function ChoixAbonnement({
  initial,
  mensuels,
  remises,
  labelRenew,
  planActuel = null,
}: {
  initial: Plan;
  mensuels: Record<Plan, number>;
  remises: Record<Mois, number>;
  labelRenew?: boolean;
  planActuel?: Plan | null;
}) {
  const t = useT();
  const loc = t.lang === 'en' ? 'en-GB' : 'fr-FR';
  const [plan, setPlan] = useState<Plan>(initial);
  const [mois, setMois] = useState<Mois>(3);
  const [code, setCode] = useState('');
  const [promoOuvert, setPromoOuvert] = useState(false);
  const [prix, setPrix] = useState<Prix>();
  const [envoi, setEnvoi] = useState(false);
  const [err, setErr] = useState<string>();
  const seq = useRef(0);

  useEffect(() => {
    const id = ++seq.current;
    const h = setTimeout(async () => {
      try {
        const r = await fetch('/api/paiement/prix', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'abonnement', plan, mois, code: code.trim() || undefined }) });
        const j = await r.json();
        if (id === seq.current && j.ok) setPrix(j);
      } catch { /* l'aperçu est facultatif : le vrai prix est recalculé au paiement */ }
    }, code ? 350 : 0);
    return () => clearTimeout(h);
  }, [plan, mois, code]);

  const dev = useDevise();
  const f = (n: number) => n.toLocaleString(loc);
  const mensuelRemise = (m: Mois, p: Plan = plan) => Math.round((mensuels[p] * (100 - remises[m])) / 100 / 50) * 50;
  const fmtDev = (xof: number) => {
    const c = convertir(xof, dev, loc);
    return `${c.nombre} ${c.unite}`;
  };

  async function payer() {
    setEnvoi(true); setErr(undefined);
    try {
      const r = await fetch('/api/paiement/creer', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'abonnement', plan, mois, code: code.trim() || undefined }) });
      const j = await r.json();
      if (!j.ok) { setErr(j.message); setEnvoi(false); return; }
      window.location.href = j.url;
    } catch { setErr(t('c.netErr')); setEnvoi(false); }
  }

  const nom = plan === 'premium' ? t('me.premium') : t('me.essential');
  const estUpgrade = planActuel === 'essentiel' && plan === 'premium';
  const estRenouvellement = Boolean(labelRenew && (!planActuel || planActuel === plan));
  const economie = prix && prix.brut > prix.total ? prix.brut - prix.total : 0;

  const avantages = plan === 'premium'
    ? [t('pk.p1'), t('pk.p2'), t('pk.p3'), t('pk.p4'), t('pk.p5'), t('pk.p6')]
    : [t('pk.e1'), t('pk.e2'), t('pk.e3'), t('pk.e4')];

  return (
    <section className={`pk${plan === 'premium' ? ' pk-est-prem' : ''}`} aria-label={t('pk.title')}>
      <div className="pk-entete">
        <SelecteurDevise lang={t.lang} />
      </div>

      <div className="pk-plans" role="radiogroup" aria-label={t('pk.plan')}>
        {(['essentiel', 'premium'] as const).map((p) => {
          const selectionne = plan === p;
          const estMonOffre = planActuel === p;
          return (
            <button
              key={p}
              type="button"
              role="radio"
              aria-checked={selectionne}
              className={`pk-plan ${p}${selectionne ? ' on' : ''}`}
              onClick={() => setPlan(p)}
            >
              {p === 'premium' && !estMonOffre && <i className="pk-plan-ruban">{t('pk.popular')}</i>}
              {estMonOffre && <i className="pk-plan-ruban actif">{t('ab.enCours')}</i>}
              <div className="pk-plan-tete">
                <b>
                  {p === 'premium' && <CrownIcon size={16} />}
                  {p === 'premium' ? t('me.premium') : t('me.essential')}
                </b>
              </div>
              <small className="pk-plan-acc">{p === 'premium' ? t('pk.premTag') : t('pk.essTag')}</small>
              <span className="pk-plan-des">{t('pk.fromDev', { amount: fmtDev(mensuelRemise(12, p)) })}</span>
            </button>
          );
        })}
      </div>

      <ul className="pk-avantages" aria-live="polite">
        {avantages.map((av) => (
          <li key={av}>
            <span className="pk-av-ico"><Check size={13} /></span>
            <span>{av}</span>
          </li>
        ))}
      </ul>

      <div className="pk-durees" role="radiogroup" aria-label={t('pk.duration')}>
        {MOIS.map((m) => {
          const c = convertir(mensuelRemise(m), dev, loc);
          return (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={mois === m}
              className={`pk-duree${mois === m ? ' on' : ''}`}
              onClick={() => setMois(m)}
            >
              {m === 6 && <i className="pk-best">{t('pk.best')}</i>}
              <b>{t.n('pk.months', m)}</b>
              <span className="pk-mens">
                {c.nombre} <small>{c.unite} {t('pk.perMonth')}</small>
              </span>
              {remises[m] > 0 ? <em>{t('pk.save', { n: remises[m] })}</em> : <em className="neutre">{t('pk.noCommit')}</em>}
            </button>
          );
        })}
      </div>

      <div className="pk-promo-wrap">
        <button
          type="button"
          className="pk-promo-btn"
          aria-expanded={promoOuvert || Boolean(code)}
          onClick={() => setPromoOuvert((v) => !v)}
        >
          <span>{t('pk.promoToggle')}</span>
          <i>{promoOuvert || Boolean(code) ? '−' : '+'}</i>
        </button>
        {(promoOuvert || Boolean(code)) && (
          <label className="pk-code">
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 24))}
              placeholder={t('pk.promoPh')}
              aria-label={t('pk.promo')}
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
            />
            {code && prix && (
              <small className={prix.code_ok ? 'ok' : 'ko'} role="status">
                {prix.code_ok ? t('pk.promoOk', { n: prix.remise_promo_pct }) : t('pk.promoKo')}
              </small>
            )}
          </label>
        )}
      </div>

      <div className="pk-resume">
        <div className="pk-total" aria-live="polite">
          <div className="pk-total-g">
            <span>{t('pk.total')} · {nom} ({t.n('pk.months', mois)})</span>
            <div className="pk-total-eco">
              {prix && prix.total < prix.brut && <s><Montant xof={prix.brut} loc={loc} /></s>}
              {economie > 0 && <em className="pk-eco-badge">{t('pk.savedAmount', { amount: fmtDev(economie) })}</em>}
            </div>
          </div>
          <div className="pk-total-d">
            <b>{prix ? convertir(prix.total, dev, loc).nombre : '…'} <small>{convertir(0, dev, loc).unite}</small></b>
            {prix && dev !== 'XOF' && <span className="pk-fcfa-ref">{t('ab.payfcfaN', { n: f(prix.total) })}</span>}
          </div>
        </div>

        {Boolean(planActuel) && <p className="pk-cumul"><Check size={14} /> {t('pk.keepDays')}</p>}

        <button type="button" className="of-cta or pk-go" onClick={payer} disabled={envoi || !prix}>
          {estUpgrade ? <CrownIcon size={18} /> : <LockIcon size={18} />}
          {envoi
            ? t('ab.redirect')
            : estUpgrade
              ? t('pk.upgrade', { plan: nom })
              : estRenouvellement
                ? t('pk.renew', { plan: nom })
                : t('pk.go', { plan: nom })}
        </button>

        {err && <div className="alert" role="alert">{err}</div>}

        <p className="pk-payee">{t('pk.payee')}</p>
      </div>

      <div className="pk-modes">
        <p>{t('pk.local')}</p>
        <MoyensPaiement />
        <small className="pk-note">{t('pk.note')}</small>
      </div>
    </section>
  );
}
