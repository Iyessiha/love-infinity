'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { GiftIcon, WalletIcon, XIcon } from '@/components/Icons';
import { SelecteurCadeau } from '@/components/SelecteurCadeau';
import { useT } from '@/components/I18n';
import { supabaseBrowser } from '@/lib/supabase/client';
import { formatXof, type CadeauCatalogue } from '@/lib/cadeaux';

/**
 * Feuille « cadeau » partagée : le membre choisit un sticker (et un mot facultatif), puis `onEnvoyer` part.
 * `contexte` : 'like' = cadeau d'attention de Découvrir (accompagne le like, mise en avant, vue garantie 72 h) ;
 * 'chat' = cadeau offert dans une conversation (message-cadeau, pas de mise en avant ni de remboursement).
 * Si l'envoi est refusé, rien n'est envoyé et la feuille reste ouverte (l'erreur s'affiche).
 */
export function FeuilleCadeau({ prenom, envoi, erreur, onClose, onEnvoyer, contexte = 'like' }: {
  prenom: string;
  envoi: boolean;
  erreur?: string;
  onClose: () => void;
  onEnvoyer: (cadeau: string, message: string) => Promise<void>;
  contexte?: 'like' | 'chat';
}) {
  const t = useT();
  const cleTitre = contexte === 'chat' ? 'fil.giftTitle' : 'pile.giftTitle'; // « Offrir un cadeau à {name} »
  const cleExplain = contexte === 'chat' ? 'chat.giftExplain' : 'pile.giftExplain';
  const pastilles = contexte === 'chat' ? ['chat.giftPh2', 'chat.giftPh3'] : ['fil.giftPh2', 'fil.giftPh3'];
  const [catalogue, setCatalogue] = useState<CadeauCatalogue[] | null>(null);
  const [choisi, setChoisi] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [solde, setSolde] = useState<number | null>(null);
  const [chargement, setChargement] = useState<string>();

  useEffect(() => {
    let vivant = true;
    const sb = supabaseBrowser();
    void sb.from('cadeaux_catalogue').select('id,code,nom,icone,prix_xof').eq('actif', true).order('ordre')
      .then(({ data, error }) => { if (vivant) { if (error) setChargement(t('fil.giftErr')); else setCatalogue((data ?? []) as CadeauCatalogue[]); } });
    void sb.from('portefeuilles').select('solde_xof').limit(1)
      .then(({ data }) => { if (vivant) setSolde(data?.[0]?.solde_xof ?? 0); });
    return () => { vivant = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const prix = catalogue?.find((c) => c.id === choisi)?.prix_xof ?? 0;
  const soldeCourt = solde !== null && prix > solde;
  const probleme = erreur ?? chargement;

  return (
    <div className="fil-feuille" role="dialog" aria-modal="true" aria-label={t(cleTitre, { name: prenom })} onClick={onClose}>
      <div className="fil-feuille-in" onClick={(ev) => ev.stopPropagation()}>
        <div className="fil-comp-tete">
          <h2>{t(cleTitre, { name: prenom })}</h2>
          <button type="button" className="fil-comp-x" aria-label={t('fil.cancel')} onClick={onClose}><XIcon size={18} /></button>
        </div>
        <p>{t(cleExplain, { name: prenom })}</p>
        <SelecteurCadeau catalogue={catalogue} choisi={choisi} onChoisir={setChoisi} />
        <div className="fil-champ-wrap">
          <textarea
            value={message}
            maxLength={120}
            rows={2}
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
            {probleme === t('fil.giftNoBalance') && <Link href="/moi/portefeuille">{t('fil.giftOk')}</Link>}
          </div>
        )}
        {solde !== null && (
          <p className={`fil-solde${soldeCourt ? ' court' : ''}`}>
            <WalletIcon size={15} /> {t('fil.balance', { x: `${formatXof(solde)} FCFA` })}
            {' '}· <Link href="/moi/portefeuille">{t('fil.giftOk')}</Link>
          </p>
        )}
        {contexte === 'like' && <p>{t('pile.giftNote', { name: prenom })}</p>}
        <div className="fil-comp-actions">
          <button type="button" className="annule" onClick={onClose}>{t('fil.cancel')}</button>
          <button
            type="button"
            className="fil-publier"
            disabled={!choisi || envoi || Boolean(chargement)}
            onClick={() => void onEnvoyer(choisi as string, message.trim())}
          >
            <GiftIcon size={17} /> {choisi ? t(contexte === 'chat' ? 'fil.giftSend' : 'pile.giftSend', { x: `${formatXof(prix)} FCFA` }) : t('pile.giftCta')}
          </button>
        </div>
      </div>
    </div>
  );
}
