import { InfoPage } from '@/components/InfoPage';
import { SITE } from '@/lib/site';
import { tr, type Lang } from '@/lib/i18n';

export function Confidentialite({ lang }: { lang: Lang }) {
  const t = tr(lang);
  const mail = <a href={`mailto:${SITE.contact}`}>{SITE.contact}</a>;
  return (
    <InfoPage lang={lang} path="/confidentialite" titre={t('Politique de confidentialité', 'Privacy policy')} maj={SITE.maj[lang]} cta={false} intro={t('Nous collectons seulement ce qui sert à faire fonctionner loveinfinity et à protéger ses membres. Cette page explique quoi, pourquoi et pour combien de temps.', 'We collect only what is needed to run loveinfinity and protect its members. This page explains what, why and for how long.')}>
      <h2 className="lp-doc-h2">{t('Qui est responsable de tes données', 'Who is responsible for your data')}</h2>
      <p>{SITE.editeur}{t(', société de droit américain (Nouveau-Mexique) exploitant loveinfinity depuis Abidjan, Côte d’Ivoire. Contact : ', ', a US company (New Mexico) operating loveinfinity from Abidjan, Côte d’Ivoire. Contact: ')}{mail}.</p>

      <h2 className="lp-doc-h2">{t('Les données que nous collectons', 'The data we collect')}</h2>
      <ul>
        <li><b>{t('Compte :', 'Account:')}</b> {t('adresse email, mot de passe (stocké sous forme chiffrée, que nous ne pouvons pas lire), pays et numéro de téléphone.', 'email address, password (stored in hashed form, which we cannot read), country and phone number.')}</li>
        <li><b>{t('Profil :', 'Profile:')}</b> {t('prénom, nom (jamais affiché), date de naissance, ville, genre, ce que tu recherches, photos, biographie et les informations facultatives que tu choisis de renseigner (profession, études, langues, religion, enfants, tabac, alcool, centres d’intérêt).', 'first name, last name (never displayed), date of birth, city, gender, what you are looking for, photos, bio and the optional details you choose to add (job, education, languages, religion, children, smoking, alcohol, interests).')}</li>
        <li><b>{t('Vérification :', 'Verification:')}</b> {t('vidéo selfie et pièce d’identité (recto et verso ou page photo).', 'video selfie and ID document (front and back, or photo page).')}</li>
        <li><b>{t('Utilisation :', 'Usage:')}</b> {t('likes, passes, matchs, messages, blocages et signalements, cadeaux envoyés et reçus (avec le mot qui les accompagne), fleurs et réactions sur le Fil.', 'likes, passes, matches, messages, blocks and reports, gifts sent and received (with the note attached), flowers and reactions on the Fil.')}</li>
        <li><b>{t('Publications :', 'Posts:')}</b> {t('les stories (visibles 24 h) et les publications du Fil (visibles 7 jours) que tu postes : photo ou vidéo, légende et date.', 'the stories (visible for 24 hours) and Fil posts (visible for 7 days) you publish: photo or video, caption and date.')}</li>
        <li><b>{t('Sorties :', 'Outings:')}</b> {t('les propositions de sortie échangées dans une discussion (type, lieu, date) et ta réponse au point de sécurité après la sortie.', 'the outing suggestions exchanged in a chat (type, place, date) and your answer to the safety check after the outing.')}</li>
        <li><b>{t('Notifications :', 'Notifications:')}</b> {t('si tu les actives, l’identifiant technique de ton appareil fourni par ton navigateur, nécessaire pour t’envoyer les notifications, et tes préférences. Les notifications ne contiennent jamais le texte de tes messages.', 'if you turn them on, the technical identifier of your device provided by your browser, needed to send you notifications, and your preferences. Notifications never contain the text of your messages.')}</li>
        <li><b>{t('Paiement :', 'Payment:')}</b> {t('le montant, la date et l’état de tes paiements (abonnements et recharges de portefeuille), les mouvements de ton portefeuille et de tes gains. Les données de carte ou de Mobile Money sont traitées par notre partenaire de paiement GeniusPay et ne passent pas par nos serveurs.', 'the amount, date and status of your payments (subscriptions and wallet top-ups), the movements of your wallet and earnings. Card and Mobile Money details are handled by our payment partner GeniusPay and never pass through our servers.')}
        </li>
        <li><b>{t('Retraits :', 'Withdrawals:')}</b> {t('le numéro Mobile Money ou l’adresse de wallet USDT que tu nous indiques pour recevoir tes gains, et l’état de ta demande.', 'the Mobile Money number or USDT wallet address you give us to receive your earnings, and the status of your request.')}</li>
        <li><b>{t('Sécurité :', 'Security:')}</b> {t('une empreinte chiffrée de ton adresse IP et de ton numéro pour lutter contre les faux comptes. L’adresse IP elle-même n’est pas conservée en clair.', 'a hashed fingerprint of your IP address and your number to fight fake accounts. The IP address itself is not stored in clear.')}</li>
      </ul>
      <p>{t('Certaines de ces informations, comme la religion, la vie de famille ou les photos, peuvent être sensibles. Tu es libre de ne pas les renseigner, et tu choisis ce qui apparaît sur ton profil.', 'Some of this information, such as religion, family life or photos, can be sensitive. You are free not to provide it, and you choose what appears on your profile.')}</p>

      <h2 className="lp-doc-h2">{t('Pourquoi nous les utilisons', 'Why we use it')}</h2>
      <ul>
        <li>{t('Créer ton compte et te proposer des profils compatibles.', 'Create your account and suggest compatible profiles.')}</li>
        <li>{t('Vérifier que les profils sont réels et protéger les membres contre les faux comptes, les arnaques et le harcèlement.', 'Check that profiles are real and protect members from fake accounts, scams and harassment.')}</li>
        <li>{t('Permettre les conversations entre personnes qui se sont plu mutuellement.', 'Allow conversations between people who liked each other.')}</li>
        <li>{t('Gérer les abonnements, les paiements, les cadeaux, le portefeuille et les retraits de gains.', 'Manage subscriptions, payments, gifts, the wallet and earnings withdrawals.')}</li>
        <li>{t('T’envoyer des emails liés à ton compte (confirmation, bienvenue, match, vérification, paiement, sécurité) et, si tu les actives, des notifications.', 'Send you account emails (confirmation, welcome, match, verification, payment, security) and, if you turn them on, notifications.')}</li>
        <li>{t('Traduire à ta demande les messages que tu reçois dans ta langue.', 'Translate on request the messages you receive into your language.')}</li>
        <li>{t('Afficher des annonces dans le Fil pour les membres non Premium. Les annonceurs ne reçoivent aucune donnée personnelle sur toi, seulement des totaux de vues et de clics.', 'Show ads in the Fil to non-Premium members. Advertisers receive no personal data about you, only totals of views and clicks.')}</li>
        <li>{t('Respecter nos obligations légales et traiter les signalements.', 'Meet our legal obligations and handle reports.')}</li>
      </ul>
      <p>{t('Nous ne vendons pas tes données et nous ne les utilisons pas pour de la publicité de tiers.', 'We do not sell your data and we do not use it for third-party advertising.')}</p>

      <h2 className="lp-doc-h2">{t('Ce que les autres membres voient', 'What other members see')}</h2>
      <p>{t('Ton prénom, ton âge, ta ville, tes photos, ta biographie, tes centres d’intérêt, ton intention et tes badges de vérification. Ils ne voient jamais ton nom de famille, ton email, ton numéro de téléphone ni tes documents d’identité.', 'Your first name, age, city, photos, bio, interests, intention and verification badges. They never see your last name, email, phone number or identity documents.')}</p>

      <h2 className="lp-doc-h2">{t('Combien de temps nous les gardons', 'How long we keep it')}</h2>
      <ul>
        <li><b>{t('Vidéo selfie et pièce d’identité :', 'Video selfie and ID:')}</b> {t('supprimées dès la décision de vérification.', 'deleted as soon as the verification decision is made.')}</li>
        <li><b>{t('Photo de référence :', 'Reference photo:')}</b> {t('une image fixe tirée de ta vidéo selfie, gardée tant que ton compte est actif, pour contrôler tes nouvelles photos. Elle est supprimée avec ton compte.', 'a still image taken from your selfie video, kept while your account is active, to check your new photos. It is deleted with your account.')}</li>
        <li><b>{t('Profil, photos et messages :', 'Profile, photos and messages:')}</b> {t('tant que ton compte existe.', 'as long as your account exists.')}</li>
        <li><b>{t('Stories et publications du Fil :', 'Stories and Fil posts:')}</b> {t('supprimées automatiquement après 24 heures pour les stories et 7 jours pour les publications, ou plus tôt si tu les supprimes.', 'deleted automatically after 24 hours for stories and 7 days for posts, or sooner if you delete them.')}</li>
        <li><b>{t('Notifications :', 'Notifications:')}</b> {t('l’identifiant de ton appareil est supprimé quand tu désactives les notifications ou quand il n’est plus valide.', 'your device identifier is deleted when you turn notifications off or when it is no longer valid.')}</li>
        <li><b>{t('Après suppression du compte :', 'After account deletion:')}</b> {t('tes données sont effacées, sauf celles que la loi nous oblige à conserver, par exemple les traces de paiement et les éléments liés à un signalement. Si un solde restait sur ton portefeuille, nous conservons pendant 13 mois un registre minimal (numéro, email, crédits, gains, retrait en cours) pour pouvoir te le rembourser sur demande.', 'your data is erased, except what the law requires us to keep, for example payment records and items linked to a report. If a balance was left on your wallet, we keep for 13 months a minimal record (phone number, email, credits, earnings, withdrawal in progress) so that we can refund it on request.')}</li>
      </ul>

      <h2 className="lp-doc-h2">{t('Avec qui nous partageons des données', 'Who we share data with')}</h2>
      <p>{t('Uniquement avec les prestataires nécessaires au service. Ils agissent pour notre compte et n’utilisent pas tes données pour eux-mêmes :', 'Only with the providers needed to run the service. They act on our behalf and do not use your data for themselves:')}</p>
      <ul>
        <li>{t('Vercel : hébergement du site.', 'Vercel: website hosting.')}</li>
        <li>{t('Supabase : base de données, authentification et stockage des fichiers. Les données sont hébergées en Europe (Irlande).', 'Supabase: database, authentication and file storage. Data is hosted in Europe (Ireland).')}</li>
        <li>{t('GeniusPay : paiement.', 'GeniusPay: payment.')}</li>
        <li>{t('Anthropic (API Claude) : sur demande de notre équipe, les photos de ton profil et les photos ou pièce d’identité envoyées pour vérification sont analysées pour proposer une suggestion à l’équipe. La décision reste toujours humaine. Les vidéos selfie ne sont pas envoyées à ce service.', 'Anthropic (Claude API): when our team requests it, your profile photos and the photos or ID document sent for verification are analysed to suggest a decision to the team. The final decision always stays with a human. Selfie videos are not sent to this service.')}</li>
        <li>{t('Resend : envoi des emails.', 'Resend: email delivery.')}</li>
        <li>{t('Le service de notifications de ton navigateur (Google, Apple ou Mozilla) : acheminement des notifications que tu as activées.', 'Your browser’s notification service (Google, Apple or Mozilla): delivery of the notifications you turned on.')}</li>
        <li>{t('Un service de traduction automatique : seulement le texte du message que tu demandes de traduire, sans ton nom ni tes coordonnées.', 'An automatic translation service: only the text of the message you ask to translate, without your name or contact details.')}</li>
      </ul>
      <p>{t('Nous pouvons aussi communiquer des informations si une autorité compétente l’exige légalement, ou pour protéger la sécurité d’un membre.', 'We may also disclose information if a competent authority legally requires it, or to protect the safety of a member.')}</p>

      <h2 className="lp-doc-h2">{t('Transferts hors de ton pays', 'Transfers outside your country')}</h2>
      <p>{t('Nos prestataires peuvent traiter des données en Europe, aux États-Unis ou ailleurs. Dans ce cas, nous veillons à ce qu’ils offrent des garanties de protection adaptées. Notre société est établie aux États-Unis et exploite le service depuis la Côte d’Ivoire.', 'Our providers may process data in Europe, the United States or elsewhere. In that case we make sure they provide appropriate safeguards. Our company is established in the United States and runs the service from Côte d’Ivoire.')}</p>

      <h2 className="lp-doc-h2">{t('Sécurité des données', 'Data security')}</h2>
      <p>{t('Les connexions sont chiffrées (HTTPS), les mots de passe sont chiffrés, l’accès aux documents de vérification est limité à notre équipe, et la base de données applique des règles d’accès strictes. Aucun système n’est infaillible : si une atteinte à tes données présentait un risque pour toi, nous te préviendrions et préviendrions l’autorité compétente.', 'Connections are encrypted (HTTPS), passwords are hashed, access to verification documents is limited to our team, and the database enforces strict access rules. No system is perfect: if a breach of your data put you at risk, we would tell you and the competent authority.')}</p>

      <h2 className="lp-doc-h2">{t('Ton consentement', 'Your consent')}</h2>
      <p>{t('Pour les données sensibles (vidéo selfie, pièce d’identité, notifications), nous nous appuyons sur ton accord, que tu peux retirer à tout moment : en supprimant ton compte, en désactivant les notifications dans les réglages, ou en nous écrivant.', 'For sensitive data (video selfie, ID document, notifications) we rely on your consent, which you can withdraw at any time: by deleting your account, turning off notifications in settings, or writing to us.')}</p>

      <h2 className="lp-doc-h2">{t('Tes droits', 'Your rights')}</h2>
      <p>{t('Tu peux supprimer ton compte toi-même dans Moi, Réglages, « Supprimer mon compte ». Pour demander l’accès à tes données, leur correction, ou t’opposer à certains usages, écris-nous à ', 'You can delete your account yourself in Me, Settings, “Delete my account”. To ask for access to your data, its correction, or to object to certain uses, write to us at ')}{mail}{t(' depuis l’adresse de ton compte. Nous répondons dans un délai maximum de 30 jours. Tu peux aussi saisir l’autorité de protection des données de ton pays. En Côte d’Ivoire, il s’agit de l’ARTCI, en application de la loi n° 2013-450 du 19 juin 2013 relative à la protection des données à caractère personnel.', ' from your account address. We reply within 30 days at most. You can also contact the data protection authority of your country. In Côte d’Ivoire this is the ARTCI, under Law No. 2013-450 of 19 June 2013 on the protection of personal data.')}</p>

      <h2 className="lp-doc-h2">{t('Cookies', 'Cookies')}</h2>
      <p>{t('Nous utilisons uniquement les cookies et le stockage local nécessaires à ta connexion, à ta langue et au fonctionnement de l’application (y compris son installation et ses notifications). Nous n’utilisons pas de cookies publicitaires ni de suivi par des tiers.', 'We only use the cookies and local storage needed for your login, your language and the app to work (including its installation and notifications). We use no advertising cookies and no third-party tracking.')}</p>

      <h2 className="lp-doc-h2">{t('Âge minimum', 'Minimum age')}</h2>
      <p>{t('loveinfinity est réservé aux personnes de 18 ans et plus. Si nous découvrons qu’un compte appartient à une personne mineure, nous le supprimons.', 'loveinfinity is for people aged 18 and over. If we find that an account belongs to a minor, we delete it.')}</p>

      <h2 className="lp-doc-h2">{t('Modifications', 'Changes')}</h2>
      <p>{t('Si nous changeons cette politique de façon importante, nous te prévenons dans l’application ou par email. La date de dernière mise à jour figure en haut de la page.', 'If we make a significant change to this policy, we will tell you in the app or by email. The date of the last update is at the top of the page.')}</p>
    </InfoPage>
  );
}
