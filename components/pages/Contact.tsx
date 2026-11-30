import { InfoPage } from '@/components/InfoPage';
import { SITE } from '@/lib/site';
import { href, tr, type Lang } from '@/lib/i18n';

export function Contact({ lang }: { lang: Lang }) {
  const t = tr(lang);
  const mail = <a href={`mailto:${SITE.contact}`}>{SITE.contact}</a>;
  return (
    <InfoPage lang={lang} path="/contact" titre={t('Nous contacter', 'Contact us')} cta={false} intro={t('Une question, un problème de paiement, un signalement, une demande sur tes données ? Écris-nous.', 'A question, a payment issue, a report, a request about your data? Write to us.')}>
      <h2 className="lp-doc-h2">{t('Par email', 'By email')}</h2>
      <p>{mail}</p>
      <p>{t('Écris depuis l’adresse de ton compte pour que nous puissions te retrouver. Nous répondons en français ou en anglais, en général sous 2 jours ouvrés.', 'Write from your account address so we can find you. We reply in French or English, usually within 2 working days.')}</p>

      <h2 className="lp-doc-h2">{t('Ce qu’il faut nous indiquer', 'What to include')}</h2>
      <ul>
        <li>{t('Paiement : la date, le montant, le moyen utilisé et, si tu l’as, la référence du paiement.', 'Payment: the date, amount, method used and, if you have it, the payment reference.')}</li>
        <li>{t('Signalement : le prénom du profil et ce qui s’est passé. Pour un danger immédiat, contacte d’abord les secours de ton pays.', 'Report: the profile’s first name and what happened. For immediate danger, contact your local emergency services first.')}</li>
        <li>{t('Données personnelles : ce que tu demandes (accès, correction, suppression). Tu peux aussi supprimer ton compte toi-même dans Moi, Réglages.', 'Personal data: what you are asking for (access, correction, deletion). You can also delete your account yourself in Me, Settings.')}</li>
      </ul>

      <h2 className="lp-doc-h2">{t('Avant de nous écrire', 'Before you write')}</h2>
      <p>{t('La réponse est peut-être dans la ', 'The answer may be in the ')}<a href={href(lang, '/faq')}>{t('foire aux questions', 'FAQ')}</a>{t(' ou dans la page ', ' or on the ')}<a href={href(lang, '/securite')}>{t('sécurité', 'safety page')}</a>.</p>

      <h2 className="lp-doc-h2">{t('Éditeur', 'Publisher')}</h2>
      <p>{SITE.editeur}, {SITE.siege.join(', ')}. <a href={href(lang, '/mentions-legales')}>{t('Mentions légales', 'Legal notice')}</a></p>
    </InfoPage>
  );
}
