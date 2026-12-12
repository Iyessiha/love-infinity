'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { GiftIcon, WalletIcon, XIcon } from '@/components/Icons';
import { SelecteurCadeau } from '@/components/SelecteurCadeau';
import { QuotaCadeau } from '@/components/QuotaCadeau';
import { FeuilleRecharge } from '@/components/FeuilleRecharge';
import { useMontant } from '@/components/Devise';
import { useT } from '@/components/I18n';
import { catalogueEnMemoire, chargerCatalogue, useSolde } from '@/lib/portefeuilleClient';
import type { CadeauCatalogue } from '@/lib/cadeaux';

/**
 * Feuille « cadeau » partagée : le membre choisit un sticker (et un mot facultatif), puis `onEnvoyer` part.
 * `contexte` : 'like' = cadeau d'attention de Découvrir (accompagne le like, mise en avant, vue garantie 72 h) ;
 * 'chat' = cadeau offert dans une conversation (message-cadeau, pas de mise en avant ni de remboursement).
 * Catalogue et solde sont déjà en mémoire (voir `lib/portefeuilleClient`) : la feuille s'ouvre pleine.
 * Solde insuffisant : le bouton devient « Recharger » et ouvre la feuille de recharge sur place (aucun envoi refusé).
 * Si l'envoi est malgré tout refusé, rien n'est envoyé et la feuille reste ouverte (l'erreur s'affiche).
 */
export function FeuilleCadeau({ prenom, envoi, erreur, sansBalance = false, onClose, onEnvoyer, contexte = 'like', verifie = true }: {
  prenom: string;
  envoi: boolean;
  erreur?: string;
  /** Profil certifié (pièce d'identité validée) : sinon les cadeaux Prestige sont verrouillés dans la grille. */
  verifie?: boolean;
  /** L'envoi a été refusé pour solde insuffisant (code serveur) : la recharge est proposée dans l'alerte. */
  sansBalance?: boolean;
  onClose: () => void;
  onEnvoyer: (cadeau: string, message: string) => Promise<void>;
  contexte?: 'like' | 'chat';
}) {
  const t = useT();
  const montant = useMontant();
  const cleTitre = contexte === 'chat' ? 'fil.giftTitle' : 'pile.giftTitle'; // « Offrir un cadeau à {name} »
  const cleExplain = contexte === 'chat' ? 'chat.giftExplain' : 'pile.giftExplain';
  const pastilles = contexte === 'chat' ? ['chat.giftPh2', 'chat.giftPh3'] : ['fil.giftPh2', 'fil.giftPh3'];
  const [catalogue, setCatalogue] = useState<CadeauCatalogue[] | null>(catalogueEnMemoire);
  const [choisi, setChoisi] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [chargement, setChargement] = useState<string>();
  const [recharge, setRecharge] = useState(false);
  const solde = useSolde();

  useEffect(() => {
    let vivant = true;
    chargerCatalogue()
      .then((c) => { if (vivant) setCatalogue(c); })
      .catch(() => { if (vivant) setChargement(t('fil.giftErr')); });
    return () => { vivant = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const prix = catalogue?.find((c) => c.id === choisi)?.prix_xof ?? 0;
  const soldeCourt = solde !== null && prix > solde;
  const manque = soldeCourt ? prix - (solde ?? 0) : 0;
  const probleme = erreur ?? chargement;
  const balanceCourte = sansBalance || Boolean(erreur) && erreur === t('fil.giftNoBalance');

  return (
    <>
      <div className="fil-feuille" role="dialog" aria-modal="true" aria-label={t(cleTitre, { name: prenom })} onClick={onClose}>
        <div className="fil-feuille-in fil-feuille-cadeau" onClick={(ev) => ev.stopPropagation()}>
          <div className="fil-comp-tete">
            <h2>{t(cleTitre, { name: prenom })}</h2>
            <button type="button" className="fil-comp-x" aria-label={t('fil.cancel')} onClick={onClose}><XIcon size={18} /></button>
          </div>
          <p className="fil-cadeau-explain">{t(cleExplain, { name: prenom })}</p>
          <SelecteurCadeau catalogue={catalogue} choisi={choisi} onChoisir={setChoisi} verifie={verifie} />
          <div className="fil-champ-wrap">
            <textarea
              value={message}
              maxLength={120}
              rows={1}
              placeholder={t('fil.giftPh')}
              aria-label={t('fil.giftPh')}
              onChange={(ev) => setMessage(ev.target.value)}
            />
            <small>{message.length}/120</small>
          </div>
          <div className="pastilles" aria-label={t('msg.ideas')}>
            {pastilles.map((k) => (
              <button key={k} type="button" className="pastille" onClick={() => setMessage(t(k))}>{t(k)}</button>
            ))}
          </div>
          {probleme && (
            <div className="alert" role="alert">
              {probleme}{' '}
              {balanceCourte && <button type="button" className="lien-bouton" onClick={() => setRecharge(true)}>{t('fil.giftOk')}</button>}
            </div>
          )}
          {solde !== null && (
            <p className={`fil-solde${soldeCourt ? ' court' : ''}`}>
              <WalletIcon size={15} /> {t('fil.balance', { x: montant(solde) })}
              {' '}· {!soldeCourt && <Link href="/moi/portefeuille">{t('fil.giftOk')}</Link>}
              {soldeCourt && <><br />{t('rc.short', { x: montant(manque) })}</>}
            </p>
          )}
          <QuotaCadeau />
          {contexte === 'like' && <p className="fil-cadeau-explain">{t('pile.giftNote', { name: prenom })}</p>}
          <div className="fil-comp-actions">
            <button type="button" className="annule" onClick={onClose}>{t('fil.cancel')}</button>
            {soldeCourt
              ? <button type="button" className="fil-publier" onClick={() => setRecharge(true)}><WalletIcon size={17} /> {t('fil.giftOk')}</button>
              : (
                <button
                  type="button"
                  className="fil-publier"
                  disabled={!choisi || envoi || Boolean(chargement)}
                  onClick={() => void onEnvoyer(choisi as string, message.trim())}
                >
                  <GiftIcon size={17} /> {choisi ? t(contexte === 'chat' ? 'fil.giftSend' : 'pile.giftSend', { x: montant(prix) }) : t('pile.giftCta')}
                </button>
              )}
          </div>
        </div>
      </div>
      {recharge && <FeuilleRecharge manque={manque} onClose={() => setRecharge(false)} />}
    </>
  );
}
