'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabaseBrowser } from '@/lib/supabase/client';
import { useT } from '@/components/I18n';
import { useMontant } from '@/components/Devise';
import { Check, GiftIcon, WalletIcon } from '@/components/Icons';
import { AIDE_METHODE, MONTANTS_RECHARGE, formatXof, iconeCadeau, imageCadeau, methodesPour, nomMethode, type MethodeRetrait } from '@/lib/cadeaux';

export type ParamsPortefeuille = { retrait_min_xof: number; retrait_delai_jours: number; retrait_niveau: number };
export type RetraitRow = { id: string; montant_xof: number; methode: string; coordonnees: string; statut: 'en_attente' | 'valide' | 'refuse'; echeance_le: string; traite_le: string | null; motif_refus: string | null; cree_le: string };
export type MouvementRow = { type: string; montant_xof: number; solde_apres_xof: number | null; libelle: string | null; cree_le: string; cadeau_id?: string | null; icone?: string | null };

export function Portefeuille({
  solde, enAttente, totalRecharge, totalRecu, niveau, pays, params, retraits, mouvements, paiement,
}: {
  solde: number; enAttente: number; totalRecharge: number; totalRecu: number; niveau: number; pays: string | null;
  params: ParamsPortefeuille; retraits: RetraitRow[]; mouvements: MouvementRow[]; paiement?: string;
}) {
  const t = useT();
  const router = useRouter();
  // Montants affichés dans la devise des réglages ; les montants payés (recharge, retrait) restent en FCFA.
  const xof = useMontant();
  const [choix, setChoix] = useState<number>(MONTANTS_RECHARGE[0]);
  const [rechargeEnvoi, setRechargeEnvoi] = useState(false);
  const [errRecharge, setErrRecharge] = useState<string>();
  const [montant, setMontant] = useState('');
  const [methode, setMethode] = useState<MethodeRetrait>(methodesPour(pays)[0]);
  const [coords, setCoords] = useState('');
  const [retraitEnvoi, setRetraitEnvoi] = useState(false);
  const [errRetrait, setErrRetrait] = useState<string>();
  const [okRetrait, setOkRetrait] = useState(false);
  const methodes = methodesPour(pays);
  const enCours = retraits.find((r) => r.statut === 'en_attente');
  const certifie = niveau >= params.retrait_niveau;

  // Retour de GeniusPay : on rafraîchit le solde peu après (le webhook crédite avant le retour, en général).
  useEffect(() => {
    if (paiement !== 'ok') return;
    const h = setTimeout(() => router.refresh(), 3500);
    return () => clearTimeout(h);
  }, [paiement, router]);

  async function recharger() {
    if (rechargeEnvoi) return;
    setRechargeEnvoi(true); setErrRecharge(undefined);
    try {
      const r = await fetch('/api/paiement/creer', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'recharge', montant: choix }) });
      const j = await r.json();
      if (!j.ok || !j.url) { setErrRecharge(j.message ?? t('err.pay')); setRechargeEnvoi(false); return; }
      window.location.href = j.url;
    } catch { setErrRecharge(t('err.payDown')); setRechargeEnvoi(false); }
  }

  async function retirer() {
    const m = Number(montant);
    if (!Number.isInteger(m) || m <= 0 || !coords.trim() || retraitEnvoi) return;
    setRetraitEnvoi(true); setErrRetrait(undefined); setOkRetrait(false);
    const { error } = await supabaseBrowser().rpc('demander_retrait', { p_montant: m, p_methode: methode, p_coordonnees: coords.trim() });
    setRetraitEnvoi(false);
    if (error) {
      // La base lève des erreurs nommées (SQLSTATE P0001) : « solde_insuffisant », « montant_minimum »…
      const cle = `pw.err.${error.message}`;
      const msg = t(cle);
      return setErrRetrait(msg === cle ? t('pw.err.net') : msg);
    }
    setMontant(''); setCoords('');
    setOkRetrait(true);
    router.refresh();
  }

  const date = (d: string) => t.date(d, { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <>
      {paiement === 'ok' && <div className="pw-ok pw-alerte" role="status"><Check size={16} /> {t('pw.payOk')}</div>}
      {paiement === 'echec' && <div className="alert pw-alerte" role="alert">{t('pw.payKo')}</div>}

      <section className="pw-solde" aria-label={t('pw.balance')}>
        <span className="pw-solde-l"><WalletIcon size={18} /> {t('pw.balance')}</span>
        <b>{xof(solde)}</b>
        <div className="pw-stats">
          <div><small>{t('pw.pending')}</small><span>{xof(enAttente)}</span></div>
          <div><small>{t('pw.recharged')}</small><span>{xof(totalRecharge)}</span></div>
          <div><small>{t('pw.received')}</small><span>{xof(totalRecu)}</span></div>
        </div>
      </section>

      <section className="card col pw-bloc">
        <h2><GiftIcon size={20} /> {t('pw.topup')}</h2>
        <p className="small">{t('pw.topupText')}</p>
        <div className="pw-montants" role="radiogroup" aria-label={t('pw.amount')}>
          {MONTANTS_RECHARGE.map((m) => (
            <button key={m} type="button" role="radio" aria-checked={choix === m} className={`pw-montant${choix === m ? ' on' : ''}`} onClick={() => setChoix(m)}>
              {formatXof(m)} FCFA
            </button>
          ))}
        </div>
        {errRecharge && <div className="alert" role="alert">{errRecharge}</div>}
        <button type="button" className="cta" disabled={rechargeEnvoi} onClick={() => void recharger()}>
          {rechargeEnvoi ? t('msg.sending') : t('pw.topupGo', { x: `${formatXof(choix)} FCFA` })}
        </button>
        <p className="small pw-how">{t('pw.how')}</p>
      </section>

      <section className="card col pw-bloc">
        <h2>{t('pw.withdraw')}</h2>
        <p className="small">{t('pw.withdrawRules', { min: xof(params.retrait_min_xof), d: params.retrait_delai_jours })}</p>

        {enCours ? (
          <div className="pw-en-cours" role="status">
            {t('pw.pendingOne', { x: xof(enCours.montant_xof), m: nomMethode(enCours.methode), date: date(enCours.echeance_le) })}
          </div>
        ) : !certifie ? (
          <>
            <p className="small">{t('pw.withdrawVerifyText')}</p>
            <Link className="cta ghost" href="/verification">{t('pw.withdrawVerify')}</Link>
          </>
        ) : (
          <form className="col" onSubmit={(e) => { e.preventDefault(); void retirer(); }}>
            <label className="pw-champ">
              <span>{t('pw.amount')} · FCFA</span>
              <input type="number" inputMode="numeric" min={params.retrait_min_xof} max={solde} step={1} value={montant} onChange={(e) => setMontant(e.target.value)} placeholder={String(params.retrait_min_xof)} required />
            </label>
            <label className="pw-champ">
              <span>{t('pw.method')}</span>
              <select value={methode} onChange={(e) => setMethode(e.target.value as MethodeRetrait)}>
                {methodes.map((m) => <option key={m} value={m}>{nomMethode(m)}</option>)}
              </select>
            </label>
            <label className="pw-champ">
              <span>{t('pw.coords')}</span>
              <input type="text" value={coords} maxLength={120} onChange={(e) => setCoords(e.target.value)} placeholder={AIDE_METHODE[methode] ?? t('pw.coordsPh')} autoComplete="off" required />
            </label>
            {errRetrait && <div className="alert" role="alert">{errRetrait}</div>}
            {okRetrait && <div className="pw-ok" role="status">{t('pw.asked', { d: params.retrait_delai_jours })}</div>}
            <button type="submit" className="cta" disabled={retraitEnvoi || solde < params.retrait_min_xof}>
              {retraitEnvoi ? t('pw.asking') : t('pw.ask')}
            </button>
            {solde < params.retrait_min_xof && <p className="small">{t('pw.err.solde_insuffisant')}</p>}
          </form>
        )}
      </section>

      {retraits.length > 0 && (
        <section className="card col pw-bloc">
          <h2>{t('pw.withdraw')} · {retraits.length}</h2>
          <ul className="pw-retraits">
            {retraits.map((r) => (
              <li key={r.id}>
                <span><b>{xof(r.montant_xof)}</b> · {nomMethode(r.methode)} <small>· {r.coordonnees}</small></span>
                <span className={`pw-pill ${r.statut}`}>{t(`pw.s.${r.statut}`)}</span>
                {r.statut === 'refuse' && r.motif_refus && <small>{t('pw.refus', { m: r.motif_refus })}</small>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card col pw-bloc">
        <h2>{t('pw.history')}</h2>
        {mouvements.length === 0 ? (
          <p className="small">{t('pw.empty')}</p>
        ) : (
          <ul className="pw-hist">
            {mouvements.map((m, i) => (
              <li key={`${m.cree_le}-${i}`}>
                <span className="pw-hist-g">
                  {m.icone && (
                    imageCadeau(m.icone)
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img className="pw-hist-ico" src={imageCadeau(m.icone)} alt="" width={32} height={32} />
                      : <i className="pw-hist-ico" aria-hidden="true">{iconeCadeau(m.icone)}</i>
                  )}
                  <span>
                    <b>{t(`pw.t.${m.type}`) === `pw.t.${m.type}` ? (m.libelle ?? m.type) : t(`pw.t.${m.type}`)}</b>
                    <small>{date(m.cree_le)}{m.solde_apres_xof !== null ? ` · ${t('pw.balance')} ${xof(m.solde_apres_xof)}` : ''}</small>
                  </span>
                </span>
                <span className={`pw-montant-l ${m.montant_xof >= 0 ? 'pos' : 'neg'}`}>{m.montant_xof >= 0 ? '+' : '−'}{xof(Math.abs(m.montant_xof))}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
