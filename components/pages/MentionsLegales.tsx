import { InfoPage } from '@/components/InfoPage';
import { SITE } from '@/lib/site';
import { href, tr, type Lang } from '@/lib/i18n';

export function MentionsLegales({ lang }: { lang: Lang }) {
  const t = tr(lang);
  const mail = <a href={`mailto:${SITE.contact}`}>{SITE.contact}</a>;
  return (
    <InfoPage lang={lang} path="/mentions-legales" titre={t('Mentions légales', 'Legal notice')} maj={SITE.maj[lang]} cta={false} intro={t('Qui édite Love Infinity, qui l’héberge et comment nous joindre.', 'Who publishes Love Infinity, who hosts it and how to reach us.')}>
      <h2 className="lp-doc-h2">{t('Éditeur du service', 'Publisher')}</h2>
      <p><b>{SITE.editeur}</b>{t(', société à responsabilité limitée (LLC) immatriculée dans l’État du Nouveau-Mexique (États-Unis), n° de dépôt ', ', a limited liability company (LLC) registered in the State of New Mexico (United States), filing no. ')}{SITE.depot}.</p>
      <p>{t('Siège : ', 'Registered office: ')}{SITE.siege.join(', ')}.</p>
      <p>{t('Gérante et directrice de la publication : ', 'Manager and publication director: ')}{SITE.gerante}.</p>
      <p>{t('Le service est exploité depuis Abidjan, Côte d’Ivoire.', 'The service is run from Abidjan, Côte d’Ivoire.')}</p>
      <p>{t('Contact : ', 'Contact: ')}{mail}</p>

      <h2 className="lp-doc-h2">{t('Hébergement', 'Hosting')}</h2>
      <ul>
        <li>{t('Site : Vercel Inc., États-Unis.', 'Website: Vercel Inc., United States.')}</li>
        <li>{t('Base de données et fichiers : Supabase, serveurs situés en Europe (Irlande).', 'Database and files: Supabase, servers located in Europe (Ireland).')}</li>
      </ul>

      <h2 className="lp-doc-h2">{t('Paiement', 'Payment')}</h2>
      <p>{t('Les paiements sont encaissés par ', 'Payments are collected by ')}<b>{SITE.editeur}</b>{t(' et traités par GeniusPay. Nous ne conservons aucun numéro de carte ni code secret Mobile Money.', ' and processed by GeniusPay. We do not store any card number or Mobile Money PIN.')}</p>

      <h2 className="lp-doc-h2">{t('Propriété intellectuelle', 'Intellectual property')}</h2>
      <p>{t('Le nom Love Infinity, le logo, les textes, les illustrations et le code de l’application appartiennent à ', 'The Love Infinity name, logo, texts, illustrations and application code belong to ')}{SITE.editeur}{t('. Toute reproduction sans autorisation écrite est interdite. Les photos et textes publiés par les membres restent la propriété de leurs auteurs.', '. Any reproduction without written permission is prohibited. Photos and text posted by members remain the property of their authors.')}</p>

      <h2 className="lp-doc-h2">{t('Signaler un contenu', 'Report content')}</h2>
      <p>{t('Un contenu ou un profil te paraît illicite ou dangereux ? Signale-le depuis l’application (bouton de signalement), ou écris-nous à ', 'Does a content or profile look unlawful or dangerous to you? Report it from the app (report button), or write to us at ')}{mail}{t('. Nous l’examinons et le retirons si nécessaire.', '. We review it and remove it if necessary.')}</p>

      <h2 className="lp-doc-h2">{t('Pour aller plus loin', 'Learn more')}</h2>
      <p><a href={href(lang, '/conditions')}>{t('Conditions d’utilisation', 'Terms of use')}</a> · <a href={href(lang, '/confidentialite')}>{t('Confidentialité', 'Privacy')}</a> · <a href={href(lang, '/remboursement')}>{t('Remboursement', 'Refunds')}</a></p>
    </InfoPage>
  );
}
