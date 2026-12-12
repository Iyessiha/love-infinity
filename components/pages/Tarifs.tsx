import { InfoPage } from '@/components/InfoPage';
import { Offres } from '@/components/Offres';
import { href, tr, type Lang } from '@/lib/i18n';
import { lireTarifs } from '@/lib/tarifs';
import { MoyensPaiement } from '@/components/MoyensPaiement';

export async function Tarifs({ lang }: { lang: Lang }) {
  const t = tr(lang);
  const { plans, remises } = await lireTarifs();
  return (
    <InfoPage lang={lang} path="/tarifs" titre={t('Tarifs', 'Pricing')} intro={t('Gratuit pour commencer. Des abonnements simples, sans pièces qui expirent.', 'Free to start. Simple subscriptions, no coins that expire.')}>
      <Offres
        lang={lang}
        plans={plans}
        remises={remises}
        cta={(code) => <a className={`of-cta${code === 'premium' ? ' or' : ''}`} href="/inscription">{code === 'gratuit' ? t('Commencer gratuitement', 'Start for free') : t('Créer mon compte', 'Create my account')}</a>}
      />
      <h2 className="lp-doc-h2">{t('Paiement', 'Payment')}</h2>
      <p>{t('Mobile Money (Wave, Orange Money, MTN, Moov) ou carte, sur la page de paiement sécurisée de notre partenaire GeniusPay. Les moyens proposés dépendent de ton pays. Nous ne voyons jamais ton code secret ni ton numéro de carte.', 'Mobile Money (Wave, Orange Money, MTN, Moov) or card, on the secure payment page of our partner GeniusPay. The options offered depend on your country. We never see your PIN or your card number.')}</p>
      <MoyensPaiement />
      <h2 className="lp-doc-h2">{t('Renouvellement', 'Renewal')}</h2>
      <p>{t('Aucun renouvellement automatique : tu paies la durée choisie (1, 3, 6 ou 12 mois) et tu décides de continuer. Si tu renouvelles avant la fin, les jours restants sont ajoutés à ta nouvelle période.', 'No automatic renewal: you pay for the duration you chose (1, 3, 6 or 12 months) and decide whether to continue. If you renew before it ends, your remaining days are added to your new period.')}</p>
      <h2 className="lp-doc-h2">{t('Cadeaux et portefeuille', 'Gifts and wallet')}</h2>
      <ul>
        <li>{t('Un cadeau se paie avec les crédits de ton portefeuille, rechargé par Mobile Money ou carte : 1 000, 2 000, 5 000, 10 000, 20 000, 50 000, 100 000, 200 000 ou 500 000 FCFA. Tes crédits n’expirent pas.', 'A gift is paid with your wallet credits, topped up by Mobile Money or card: 1,000, 2,000, 5,000, 10,000, 20,000, 50,000, 100,000, 200,000 or 500,000 FCFA. Your credits do not expire.')}</li>
        <li>{t('Le catalogue compte 20 cadeaux, de 50 à 500 000 FCFA. 80 % de chaque cadeau va à la personne qui le reçoit, 20 % à la plateforme (hébergement, sécurisation, versement des retraits).', 'The catalogue has 20 gifts, from 50 to 500,000 FCFA. 80 % of each gift goes to the person who receives it, 20 % to the platform (hosting, security, payouts).')}</li>
        <li>{t('Limites : 5 cadeaux et 1 000 000 FCFA par jour et par membre ; un seul cadeau par profil et par semaine depuis un profil ou depuis Découvrir. Les cadeaux Prestige (à partir de 75 000 FCFA) sont réservés aux profils certifiés (pièce d’identité validée).', 'Limits: 5 gifts and 1,000,000 FCFA per day per member; one gift per profile per week from a profile or from Discover. Prestige gifts (from 75,000 FCFA) are reserved for certified profiles (ID checked).')}</li>
        <li>{t('Vue garantie : un like avec cadeau non ouvert sous 72 h est remboursé à 100 % sur ton portefeuille.', 'Guaranteed view: a like with a gift not opened within 72 h is refunded in full to your wallet.')}</li>
        <li>{t('Retirer ses gains : dès 10 000 FCFA, profil certifié requis, délai de sécurité de 7 jours, puis validation par notre équipe. Mobile Money (Wave, Orange Money, MTN MoMo, Moov) en Afrique de l’Ouest, USDT ailleurs. Comme pour tout retrait Mobile Money, ton opérateur peut appliquer ses propres frais de transfert, en plus des 80 % que tu reçois sur chaque cadeau.', 'Withdrawing your earnings: from 10,000 FCFA, certified profile required, a 7-day security delay, then validation by our team. Mobile Money (Wave, Orange Money, MTN MoMo, Moov) in West Africa, USDT elsewhere. As with any Mobile Money withdrawal, your operator may apply its own transfer fee, on top of the 80 % you receive from each gift.')}</li>
        <li>{t('Avant de supprimer ton compte : retire ton solde, ou écris-nous sous 30 jours pour le récupérer — rien n’est versé automatiquement.', 'Before deleting your account: withdraw your balance, or write to us within 30 days to get it back — nothing is paid out automatically.')}</li>
      </ul>
      <h2 className="lp-doc-h2">{t('Un souci de paiement ?', 'A payment problem?')}</h2>
      <p>{t('Si un paiement est débité sans que ton abonnement s’active, écris-nous : nous corrigeons ou nous remboursons. Les détails sont sur la page ', 'If a payment is charged but your subscription does not activate, write to us: we fix it or refund you. Details are on the ')}<a href={href(lang, '/remboursement')}>{t('Remboursement', 'Refunds')}</a>{t('.', ' page.')}</p>
    </InfoPage>
  );
}
