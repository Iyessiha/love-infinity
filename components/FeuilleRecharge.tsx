'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { WalletIcon, XIcon } from '@/components/Icons';
import { useT } from '@/components/I18n';
import { MONTANTS_RECHARGE, formatXof } from '@/lib/cadeaux';

/**
 * Feuille « Recharger » ouverte sur place quand le solde ne suffit pas (Découvrir, Fil, conversation) :
 * mêmes montants et même paiement que le portefeuille (Mobile Money ou carte via GeniusPay),
 * puis retour à la page d'où l'on vient pour offrir le cadeau. Le montant est fixé par la liste serveur.
 */
export function FeuilleRecharge({ manque, onClose }: { manque?: number; onClose: () => void }) {
  const t = useT();
  const retour = usePathname();
  // Presélection : le plus petit montant proposé qui couvre le manque, sinon le plus grand.
  const initial = MONTANTS_RECHARGE.find((x) => x >= (manque ?? 0)) ?? MONTANTS_RECHARGE[MONTANTS_RECHARGE.length - 1];
  const [choix, setChoix] = useState<number>(initial);
  const [envoi, setEnvoi] = useState(false);
  const [err, setErr] = useState<string>();

  async function payer() {
    if (envoi) return;
    setEnvoi(true); setErr(undefined);
    try {
      const r = await fetch('/api/paiement/creer', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'recharge', montant: choix, retour }) });
      const j = await r.json();
      if (!j.ok || !j.url) { setErr(j.message ?? t('err.pay')); setEnvoi(false); return; }
      window.location.href = j.url;
    } catch { setErr(t('err.payDown')); setEnvoi(false); }
  }

  return (
    <div className="fil-feuille" role="dialog" aria-modal="true" aria-label={t('rc.title')} onClick={onClose}>
      <div className="fil-feuille-in" onClick={(e) => e.stopPropagation()}>
        <div className="fil-comp-tete">
          <h2>{t('rc.title')}</h2>
          <button type="button" className="fil-comp-x" aria-label={t('fil.cancel')} onClick={onClose}><XIcon size={18} /></button>
        </div>
        <p>{manque && manque > 0 ? t('rc.missing', { x: `${formatXof(manque)} FCFA` }) : t('rc.sub')}</p>
        <div className="pw-montants" role="radiogroup" aria-label={t('pw.amount')}>
          {MONTANTS_RECHARGE.map((m) => (
            <button key={m} type="button" role="radio" aria-checked={choix === m} className={`pw-montant${choix === m ? ' on' : ''}`} onClick={() => setChoix(m)}>
              {formatXof(m)} FCFA
            </button>
          ))}
        </div>
        {err && <div className="alert" role="alert">{err}</div>}
        <div className="fil-comp-actions">
          <button type="button" className="annule" onClick={onClose}>{t('rc.later')}</button>
          <button type="button" className="fil-publier pw-cta" disabled={envoi} onClick={() => void payer()}>
            <span><WalletIcon size={17} /> {envoi ? t('msg.sending') : t('pw.topupGo')}</span>
            <small>{formatXof(choix)} FCFA · GeniusPay</small>
          </button>
        </div>
        <p className="small">{t('rc.how')} <Link href="/moi/portefeuille">{t('rc.wallet')}</Link></p>
      </div>
    </div>
  );
}
