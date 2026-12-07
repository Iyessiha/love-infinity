import { InfoPage } from '@/components/InfoPage';
import { SITE } from '@/lib/site';
import { href, tr, type Lang } from '@/lib/i18n';

export function Remboursement({ lang }: { lang: Lang }) {
  const t = tr(lang);
  const mail = <a href={`mailto:${SITE.contact}`}>{SITE.contact}</a>;
  return (
    <InfoPage lang={lang} path="/remboursement" titre={t('Politique de remboursement', 'Refund policy')} maj={SITE.maj[lang]} cta={false} intro={t('Comment fonctionnent les paiements et dans quels cas nous remboursons.', 'How payments work and when we refund.')}>
      <h2 className="lp-doc-h2">{t('Ce que tu achètes', 'What you buy')}</h2>
      <p>{t('Un abonnement à durée fixe (Essentiel ou Premium), payé en FCFA pour 1, 3, 6 ou 12 mois. Il n’y a pas de renouvellement automatique : rien n’est débité sans ton action. Le service est numérique et s’active dès la confirmation du paiement.', 'A fixed-term subscription (Essential or Premium), paid in FCFA for 1, 3, 6 or 12 months. There is no automatic renewal: nothing is charged without your action. The service is digital and activates as soon as payment is confirmed.')}</p>
      <p>{t('Des recharges de portefeuille (1 000 à 500 000 FCFA), qui servent à offrir des cadeaux (de 50 à 500 000 FCFA). Un cadeau est consommé au moment où il est envoyé : il met ton like en avant et n’ouvre droit à aucune réponse.', 'Wallet top-ups (1,000 to 500,000 FCFA), used to give gifts (50 to 500,000 FCFA). A gift is consumed when it is sent: it puts your like forward and entitles you to no reply.')}</p>

      <h2 className="lp-doc-h2">{t('Nous remboursons ou corrigeons', 'We refund or fix')}</h2>
      <ul>
        <li>{t('Un paiement débité sans que ton abonnement s’active.', 'A payment charged without your subscription activating.')}</li>
        <li>{t('Un double paiement pour la même période.', 'A double payment for the same period.')}</li>
        <li>{t('Une erreur de montant de notre part.', 'An amount error on our side.')}</li>
        <li>{t('Un like envoyé avec un cadeau depuis un profil ou depuis Découvrir que la personne n’ouvre pas sous 72 h : remboursement automatique et intégral sur ton portefeuille de crédits (sauf si le destinataire a déjà retiré le montant).', 'A like sent with a gift from a profile or from Discover that the person does not open within 72 h: automatic refund in full to your credits wallet (unless the recipient has already withdrawn the amount).')}</li>
        <li>{t('Les crédits, gains ou retrait en cours qui restaient sur un compte que tu as supprimé : sur demande par email dans les 30 jours, après vérification de ton identité, par Mobile Money (ou USDT). Rien n’est versé automatiquement à la suppression.', 'Credits, earnings or a withdrawal in progress left on an account you deleted: on request by email within 30 days, after checking your identity, by Mobile Money (or USDT). Nothing is paid out automatically on deletion.')}</li>
        <li>{t('Une panne prolongée du service, imputable à nous, qui t’a empêché(e) d’utiliser ton abonnement : nous prolongeons ton abonnement ou nous remboursons la période concernée.', 'A prolonged outage of the service, caused by us, that prevented you from using your subscription: we extend your subscription or refund the period concerned.')}</li>
      </ul>

      <h2 className="lp-doc-h2">{t('Nous ne remboursons pas', 'We do not refund')}</h2>
      <ul>
        <li>{t('La période en cours quand tu supprimes ton compte ou que tu n’utilises plus le service.', 'The current period when you delete your account or stop using the service.')}</li>
        <li>{t('Un compte suspendu ou supprimé pour manquement aux conditions d’utilisation.', 'An account suspended or deleted for breaching the terms of use.')}</li>
        <li>{t('Un changement d’avis après activation de l’abonnement, sauf si la loi de ton pays te donne un droit de rétractation.', 'A change of mind after the subscription has activated, unless the law of your country gives you a right of withdrawal.')}</li>
        <li>{t('Un cadeau déjà ouvert par son destinataire, sauf si la loi de ton pays en dispose autrement.', 'A gift already opened by its recipient, unless the law of your country says otherwise.')}</li>
      </ul>
      <p>{t('Ces règles ne limitent pas les droits que la loi de ton pays peut te reconnaître en tant que consommateur.', 'These rules do not limit the rights that the law of your country may grant you as a consumer.')}</p>

      <h2 className="lp-doc-h2">{t('Comment demander', 'How to ask')}</h2>
      <p>{t('Écris à ', 'Write to ')}{mail}{t(' depuis l’adresse de ton compte, avec la date, le montant, le moyen de paiement et la référence si tu l’as. Idéalement dans les 30 jours suivant le paiement. Nous répondons sous 5 jours ouvrés.', ' from your account address, with the date, amount, payment method and the reference if you have it. Ideally within 30 days of the payment. We reply within 5 working days.')}</p>
      <p>{t('Un remboursement accepté est renvoyé par le même moyen de paiement. Les délais de réception dépendent de ton opérateur ou de ta banque.', 'An approved refund is sent back through the same payment method. Delivery times depend on your operator or bank.')}</p>

      <h2 className="lp-doc-h2">{t('Paiement sécurisé', 'Secure payment')}</h2>
      <p>{t('Les paiements passent par notre partenaire GeniusPay. Nous ne voyons jamais ton code secret ni ton numéro de carte. Voir aussi les ', 'Payments go through our partner GeniusPay. We never see your PIN or your card number. See also the ')}<a href={href(lang, '/conditions')}>{t('conditions d’utilisation', 'terms of use')}</a> {t('et les', 'and the')} <a href={href(lang, '/tarifs')}>{t('tarifs', 'pricing')}</a>.</p>
    </InfoPage>
  );
}
