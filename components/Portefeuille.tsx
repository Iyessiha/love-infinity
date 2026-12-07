'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { supabaseBrowser } from '@/lib/supabase/client';
import { useT } from '@/components/I18n';
import { useMontant } from '@/components/Devise';
import { ArrowDownIcon, ArrowUpIcon, Check, ChevronRight, GiftIcon, MegaphoneIcon, PlusIcon, ShieldIcon, WalletIcon } from '@/components/Icons';
import { AIDE_METHODE, MONTANTS_RECHARGE, PRESTIGE_MIN, formatXof, methodesPour, nomMethode, type CadeauCatalogue, type MethodeRetrait } from '@/lib/cadeaux';
import { chargerCatalogue, fixerGains, fixerSolde } from '@/lib/portefeuilleClient';
import { VignetteCadeau, bloquerClicDroit } from '@/components/CadeauProtege';

export type ParamsPortefeuille = { retrait_min_xof: number; retrait_delai_jours: number; retrait_niveau: number };
export type RetraitRow = { id: string; montant_xof: number; methode: string; coordonnees: string; statut: 'en_attente' | 'valide' | 'refuse'; echeance_le: string; traite_le: string | null; motif_refus: string | null; cree_le: string };
export type MouvementRow = { type: string; montant_xof: number; solde_apres_xof: number | null; libelle: string | null; cree_le: string; cadeau_id?: string | null; icone?: string | null };
export type RechargeRow = { id: string; montant_xof: number; statut: 'pending' | 'paid' | 'failed' | 'cancelled' | 'expired'; cree_le: string; paye_le: string | null };
/** Programme ambassadeur (ledger séparé) : seulement de quoi renvoyer vers sa page. */
export type AmbassadeurResume = { statut: 'en_attente' | 'actif' | 'refuse' | 'suspendu'; disponibleXof: number } | null;

type Filtre = 'tout' | 'recharge' | 'cadeau' | 'retrait';
const CATEGORIE: Record<string, Filtre> = { recharge: 'recharge', cadeau_envoye: 'cadeau', cadeau_recu: 'cadeau', cadeau_rembourse: 'cadeau', cadeau_repris: 'cadeau', part_plateforme: 'cadeau', retrait_demande: 'retrait', retrait_annule: 'retrait', retrait_valide: 'retrait' };
// Mouvements qui touchent le portefeuille GAINS (les autres touchent les crédits) : sert à libeller le solde d'après.
const SUR_GAINS = new Set(['cadeau_recu', 'cadeau_repris', 'retrait_demande', 'retrait_annule', 'retrait_valide']);

/**
 * Deux portefeuilles, deux usages :
 *  • **Portefeuille (crédits)** — `solde` : l'argent que le membre met sur son compte (GeniusPay) pour offrir des cadeaux. Non retirable.
 *  • **Portefeuille Gains** — `gains` : 80 % des cadeaux reçus, retirable par Mobile Money une fois l'identité certifiée. Non dépensable.
 * En haut, les deux soldes côte à côte ; puis deux compartiments : **Mes recharges** (montants rapides, bouton « Recharger mes crédits », aperçu du catalogue,
 * dernières recharges) et **Mes gains** (retrait, verrou certification, retrait en cours, résumé ambassadeur, derniers cadeaux reçus, derniers retraits) ;
 * enfin l'historique complet, filtrable, où le solde d'après est celui du portefeuille concerné (crédits ou gains).
 * Les visuels de cadeaux (aperçus comme historique) sont affichés via <VignetteCadeau> : clic droit, glisser-déposer et appui long bloqués.
 * Montants affichés dans la devise des réglages ; les montants payés (recharge, retrait) restent en FCFA.
 */
export function Portefeuille({
  solde, gains, enAttente, totalRecharge, totalRecu, niveau, pays, params, retraits, mouvements, recharges, ambassadeur, paiement,
}: {
  solde: number; gains: number; enAttente: number; totalRecharge: number; totalRecu: number; niveau: number; pays: string | null;
  params: ParamsPortefeuille; retraits: RetraitRow[]; mouvements: MouvementRow[]; recharges: RechargeRow[]; ambassadeur: AmbassadeurResume; paiement?: string;
}) {
  const t = useT();
  const router = useRouter();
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
  const [retraitOuvert, setRetraitOuvert] = useState(false);
  const [filtre, setFiltre] = useState<Filtre>('tout');
  // Aperçu du catalogue (cache partagé de portefeuilleClient : déjà chargé sur la plupart des écrans).
  const [catalogue, setCatalogue] = useState<CadeauCatalogue[]>([]);
  useEffect(() => {
    let vivant = true;
    chargerCatalogue().then((c) => { if (vivant) setCatalogue(c); }).catch(() => undefined);
    return () => { vivant = false; };
  }, []);
  const methodes = methodesPour(pays);
  const enCours = retraits.find((r) => r.statut === 'en_attente');
  const certifie = niveau >= params.retrait_niveau;
  const formulaireRetrait = retraitOuvert || Boolean(errRetrait) || okRetrait;

  // Les montants affichés partout ailleurs (feuilles cadeau, Fil, conversations) suivent la page portefeuille.
  useEffect(() => { fixerSolde(solde); fixerGains(gains); }, [solde, gains]);
  const sousMinimum = gains < params.retrait_min_xof;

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
  const heure = (d: string) => t.date(d, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const historique = useMemo(() => (filtre === 'tout' ? mouvements : mouvements.filter((m) => CATEGORIE[m.type] === filtre)), [filtre, mouvements]);
  // Derniers cadeaux reçus (80 % de leur valeur est arrivée sur le portefeuille Gains) : l'aperçu du compartiment « gains ».
  const cadeauxRecus = useMemo(() => mouvements.filter((m) => m.type === 'cadeau_recu').slice(0, 12), [mouvements]);
  const nomDuCadeau = (icone: string | null | undefined) => catalogue.find((c) => c.icone === icone)?.nom;
  const nbPar = (f: Filtre) => (f === 'tout' ? mouvements.length : mouvements.filter((m) => CATEGORIE[m.type] === f).length);
  const libelle = (m: MouvementRow) => { const k = `pw.t.${m.type}`; const trad = t(k); return trad === k ? (m.libelle ?? m.type) : trad; };

  return (
    <>
      {paiement === 'ok' && <div className="pw-ok pw-alerte" role="status"><Check size={16} /> {t('pw.payOk')}</div>}
      {paiement === 'echec' && <div className="alert pw-alerte" role="alert">{t('pw.payKo')}</div>}

      {/* Les deux portefeuilles, côte à côte : crédits (pour offrir) · gains (pour retirer). La seule carte colorée de la page. */}
      <section className="pw-solde" aria-label={t('pw.title')}>
        <span className="pw-solde-l"><WalletIcon size={18} /> {t('pw.title')}</span>
        <div className="pw-soldes">
          <div>
            <small>{t('pw.creditsShort')}</small>
            <b>{xof(solde)}</b>
            <span>{t('pw.creditsHint')} · {t('pw.recharged')} {xof(totalRecharge)}</span>
          </div>
          <div>
            <small><GiftIcon size={13} /> {t('pw.walletGains')}</small>
            <b>{xof(gains)}</b>
            <span>{enAttente > 0 ? t('pw.gainsHintPending', { x: xof(enAttente) }) : t('pw.gainsHint')}</span>
          </div>
        </div>
      </section>

      <div className="pw-deux">
        {/* ───────── Compartiment 1 : mes recharges (crédits) ───────── */}
        <section className="pw-compartiment recharge" aria-labelledby="pw-cred">
          <header className="pw-comp-tete">
            <span className="pw-comp-ico" aria-hidden="true"><PlusIcon size={20} /></span>
            <div><h2 id="pw-cred">{t('pw.creditsT')}</h2><p>{t('pw.creditsP')}</p></div>
          </header>
          <div className="pw-kpi deux credits">
            <div><small>{t('pw.available')}</small><b>{xof(solde)}</b></div>
            <div><small>{t('pw.recharged')}</small><b>{xof(totalRecharge)}</b></div>
          </div>
          <div className="pw-montants" role="radiogroup" aria-label={t('pw.amount')}>
            {MONTANTS_RECHARGE.map((m) => (
              <button key={m} type="button" role="radio" aria-checked={choix === m} className={`pw-montant${choix === m ? ' on' : ''}`} onClick={() => setChoix(m)}>
                {formatXof(m)} FCFA
              </button>
            ))}
          </div>
          {errRecharge && <div className="alert" role="alert">{errRecharge}</div>}
          <button type="button" className="cta pw-cta" disabled={rechargeEnvoi} onClick={() => void recharger()}>
            <span>{rechargeEnvoi ? t('msg.sending') : t('pw.topupGo')}</span>
            <small>{formatXof(choix)} FCFA · {t('pw.payVia')}</small>
          </button>
          <h3 className="pw-sous-titre">{t('pw.offer')}</h3>
          {catalogue.length === 0
            ? <p className="small pw-none">{t('pw.none')}</p>
            : (
              <div className="pw-cadeaux" role="list" aria-label={t('pw.offer')} onContextMenu={bloquerClicDroit}>
                {catalogue.map((c) => (
                  <div key={c.id} className={`pw-cadeau${c.prix_xof >= PRESTIGE_MIN ? ' prestige' : ''}`} role="listitem" aria-label={`${c.nom} · ${formatXof(c.prix_xof)} FCFA`} title={c.nom}>
                    <VignetteCadeau code={c.icone} px={48} />
                    <small>{formatXof(c.prix_xof)}</small>
                  </div>
                ))}
              </div>
            )}
          <h3 className="pw-sous-titre">{t('pw.lastRecharges')}</h3>
          {recharges.length === 0
            ? <p className="small pw-none">{t('pw.none')}</p>
            : (
              <ul className="pw-lignes">
                {recharges.map((r) => (
                  <li key={r.id}>
                    <span className="pw-ligne-ico" aria-hidden="true"><ArrowDownIcon size={16} /></span>
                    <span className="pw-ligne-txt"><b>{formatXof(r.montant_xof)} FCFA</b><small>{r.paye_le ? date(r.paye_le) : date(r.cree_le)}</small></span>
                    <span className={`pw-pill ${r.statut}`}>{t(`pw.rs.${r.statut}`)}</span>
                  </li>
                ))}
              </ul>
            )}
        </section>

        {/* ───────── Compartiment 2 : mes gains ───────── */}
        <section className="pw-compartiment gains" aria-labelledby="pw-gains">
          <header className="pw-comp-tete">
            <span className="pw-comp-ico" aria-hidden="true"><GiftIcon size={20} /></span>
            <div><h2 id="pw-gains">{t('pw.gainsT')}</h2><p>{t('pw.gainsP')}</p></div>
          </header>
          <div className="pw-kpi deux">
            <div><small>{t('pw.withdrawable')}</small><b>{xof(gains)}</b></div>
            <div><small>{t('pw.received')}</small><b>{xof(totalRecu)}</b></div>
          </div>

          {enCours ? (
            <div className="pw-en-cours" role="status">
              <ArrowUpIcon size={16} /> <span>{t('pw.pendingOne', { x: xof(enCours.montant_xof), m: nomMethode(enCours.methode), date: date(enCours.echeance_le) })}</span>
            </div>
          ) : !certifie ? (
            <div className="pw-verrou">
              <ShieldIcon size={18} />
              <p>{t('pw.withdrawVerifyText')}</p>
              <Link className="cta ghost" href="/verification">{t('pw.withdrawVerify')}</Link>
            </div>
          ) : formulaireRetrait ? (
            <form className="col pw-form" onSubmit={(e) => { e.preventDefault(); void retirer(); }}>
              <label className="pw-champ">
                <span>{t('pw.amount')} · FCFA</span>
                <input type="number" inputMode="numeric" min={params.retrait_min_xof} max={gains} step={1} value={montant} onChange={(e) => setMontant(e.target.value)} placeholder={String(params.retrait_min_xof)} required />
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
              <button type="submit" className="cta" disabled={retraitEnvoi || sousMinimum}>
                <ArrowUpIcon size={18} /> {retraitEnvoi ? t('pw.asking') : t('pw.ask')}
              </button>
              {sousMinimum && <p className="small">{t('pw.underMin', { x: xof(params.retrait_min_xof - gains), min: xof(params.retrait_min_xof) })}</p>}
            </form>
          ) : (
            <>
              <button type="button" className="cta ghost pw-cta-retirer" onClick={() => setRetraitOuvert(true)} disabled={sousMinimum}>
                <ArrowUpIcon size={18} /> {t('pw.withdraw')}
              </button>
              <p className="small pw-regles">{t('pw.withdrawRules', { min: xof(params.retrait_min_xof), d: params.retrait_delai_jours })}</p>
              {sousMinimum && <p className="small">{t('pw.underMin', { x: xof(params.retrait_min_xof - gains), min: xof(params.retrait_min_xof) })}</p>}
            </>
          )}

          {ambassadeur && ambassadeur.statut === 'actif' && (
            <Link className="pw-amb" href="/moi/ambassadeur">
              <MegaphoneIcon size={18} />
              <span><b>{t('pw.ambT')}</b><small>{t('pw.ambDispo', { x: xof(ambassadeur.disponibleXof) })}</small></span>
              <ChevronRight size={18} />
            </Link>
          )}

          <h3 className="pw-sous-titre">{t('pw.giftsReceived')}</h3>
          {cadeauxRecus.length === 0
            ? <p className="small pw-none">{t('pw.giftsReceivedEmpty')}</p>
            : (
              <div className="pw-cadeaux recus" role="list" aria-label={t('pw.giftsReceived')} onContextMenu={bloquerClicDroit}>
                {cadeauxRecus.map((m, i) => (
                  <div key={`${m.cree_le}-${i}`} className="pw-cadeau" role="listitem" aria-label={`+${xof(m.montant_xof)}`} title={nomDuCadeau(m.icone)}>
                    <VignetteCadeau code={m.icone} px={56} />
                    <small>+{xof(m.montant_xof)}</small>
                  </div>
                ))}
              </div>
            )}

          <h3 className="pw-sous-titre">{t('pw.lastRetraits')}</h3>
          {retraits.length === 0
            ? <p className="small pw-none">{t('pw.none')}</p>
            : (
              <ul className="pw-lignes">
                {retraits.map((r) => (
                  <li key={r.id}>
                    <span className="pw-ligne-ico" aria-hidden="true"><ArrowUpIcon size={16} /></span>
                    <span className="pw-ligne-txt"><b>{xof(r.montant_xof)} · {nomMethode(r.methode)}</b><small>{date(r.cree_le)}{r.statut === 'refuse' && r.motif_refus ? ` · ${t('pw.refus', { m: r.motif_refus })}` : ''}</small></span>
                    <span className={`pw-pill ${r.statut}`}>{t(`pw.s.${r.statut}`)}</span>
                  </li>
                ))}
              </ul>
            )}
        </section>
      </div>

      {/* ───────── Historique complet, filtrable ───────── */}
      <section className="card col pw-bloc" aria-labelledby="pw-hist">
        <div className="pw-hist-tete">
          <h2 id="pw-hist">{t('pw.history')}</h2>
          <div className="pw-filtres" role="tablist" aria-label={t('pw.history')}>
            {(['tout', 'recharge', 'cadeau', 'retrait'] as Filtre[]).map((f) => (
              <button key={f} type="button" role="tab" aria-selected={filtre === f} className={filtre === f ? 'on' : ''} onClick={() => setFiltre(f)}>
                {t(`pw.f.${f}`)} <small>{nbPar(f)}</small>
              </button>
            ))}
          </div>
        </div>
        {historique.length === 0 ? (
          <p className="small">{t(filtre === 'tout' ? 'pw.empty' : 'pw.none')}</p>
        ) : (
          <ul className="pw-hist">
            {historique.map((m, i) => (
              <li key={`${m.cree_le}-${i}`}>
                <span className="pw-hist-g">
                  {m.icone && <VignetteCadeau code={m.icone} px={32} className="pw-hist-ico" />}
                  <span>
                    <b>{libelle(m)}</b>
                    <small>{heure(m.cree_le)}{m.solde_apres_xof !== null ? ` · ${t(SUR_GAINS.has(m.type) ? 'pw.afterGains' : 'pw.afterCredits', { x: xof(m.solde_apres_xof) })}` : ''}</small>
                  </span>
                </span>
                <span className={`pw-montant-l ${m.montant_xof >= 0 ? 'pos' : 'neg'}`}>{m.montant_xof >= 0 ? '+' : '−'}{xof(Math.abs(m.montant_xof))}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="small pw-how">{t('pw.how')}</p>
      </section>
    </>
  );
}
