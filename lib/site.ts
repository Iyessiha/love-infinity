import type { Lang } from '@/lib/i18n';

export const SITE = {
  nom: 'loveinfinity',
  editeur: 'MonWe Infinity LLC',
  contact: 'contact@loveinfinity.app',
  gerante: 'Yessiha Ilboudo',
  siege: ['1209 Mountain Road PL NE, STE R', 'Albuquerque, NM 87110', 'United States'],
  depot: '3213688',
  maj: { fr: '7 décembre 2026', en: 'December 7, 2026' },
  reseaux: {
    youtube: 'https://www.youtube.com/channel/UChNE3tvkL6qruHGMuXat6Xg',
    facebook: 'https://www.facebook.com/loveinfinityapp',
    tiktok: 'https://www.tiktok.com/@loveinfinityapp',
    instagram: 'https://www.instagram.com/loveinfinity.app/',
    snapchat: 'https://www.snapchat.com/@loveinfinityapp',
    linkedin: 'https://www.linkedin.com/company/loveinfinity',
  },
};

type QR = { q: string; r: string };
export const FAQ: Record<Lang, { groupe: string; items: QR[] }[]> = {
  fr: [
    { groupe: 'Vérification', items: [
      { q: 'Pourquoi me demander mon identité ?', r: 'Pour que chaque personne que tu croises soit réelle. Tes photos et ton selfie vidéo (niveau 2) débloquent toute l’application ; la pièce d’identité (niveau 3) te donne le badge Certifié, une visibilité prioritaire et 7 jours d’Essentiel offerts.' },
      { q: 'Que deviennent ma vidéo et ma pièce d’identité ?', r: 'Elles sont lues par notre équipe, puis supprimées dès la décision. Seules tes photos de profil sont conservées.' },
      { q: 'Je n’ai pas de carte d’identité.', r: 'Le passeport et le permis de conduire sont acceptés. Pour une carte ou un permis, nous demandons le recto et le verso.' },
      { q: 'Ma vérification a été refusée. Que faire ?', r: 'Tu vois la raison du refus et tu peux refaire une demande, jusqu’à 3 par jour pour chaque type de vérification.' },
    ] },
    { groupe: 'Ma vie privée', items: [
      { q: 'Mon nom de famille est-il visible ?', r: 'Non. Seuls ton prénom et ton âge sont affichés. Ton nom sert uniquement à vérifier ton identité.' },
      { q: 'Qui voit mon numéro de téléphone ?', r: 'Personne. Il n’apparaît jamais sur ton profil. Un numéro ne peut servir qu’à un seul compte, ce qui bloque les doublons et les faux profils.' },
    ] },
    { groupe: 'Mon compte', items: [
      { q: 'Quel âge faut-il avoir ?', r: 'Il faut avoir 18 ans révolus. Un compte dont le titulaire est mineur est supprimé.' },
      { q: 'Dans quels pays loveinfinity est-il disponible ?', r: 'Dans tous les pays. loveinfinity s’adresse aux Africains d’Afrique et de la diaspora : tu indiques ton pays et ta ville à l’inscription, et tu peux filtrer les profils par pays dans Découvrir.' },
      { q: 'Dans quelles langues est le service ?', r: 'En français et en anglais. Tu peux changer de langue à tout moment.' },
      { q: 'Comment supprimer mon compte ?', r: 'Va dans Moi, puis Réglages, puis « Supprimer mon compte ». Ton profil, tes photos, tes matchs et tes messages sont effacés. Si tu as des crédits ou des gains, retire-les avant ou écris-nous sous 30 jours : nous te les remboursons après vérification. Tu peux aussi nous écrire à contact@loveinfinity.app.' },
    ] },
    { groupe: 'Abonnement', items: [
      { q: 'Que puis-je faire gratuitement ?', r: 'T’inscrire, te faire vérifier, découvrir des profils avec 5 likes par jour et recevoir tes matchs.' },
      { q: 'Comment je paie ?', r: 'Par Mobile Money (Wave, Orange Money, MTN, Moov) ou par carte, sur la page de paiement sécurisée de notre partenaire GeniusPay. Tu peux payer depuis n’importe quel pays : Mobile Money en Afrique de l’Ouest, carte bancaire partout. Les prix sont en FCFA. Nous ne voyons jamais ton code secret ni ton numéro de carte.' },
      { q: 'L’abonnement se renouvelle-t-il tout seul ?', r: 'Non. Tu paies une période et tu choisis de renouveler. Si tu renouvelles avant la fin, les jours restants sont conservés.' },
    ] },
    { groupe: 'Cadeaux et portefeuille', items: [
      { q: 'Comment fonctionne un cadeau ?', r: 'Tu recharges d’abord ton portefeuille (1 000 à 500 000 FCFA, par Mobile Money ou carte), puis tu offres un sticker avec ton like, sur une publication ou dans une conversation. Le catalogue va de 50 à 500 000 FCFA. Un cadeau met ton like en tête de sa file : il donne de la visibilité, jamais une réponse due.' },
      { q: 'Que reçoit la personne ?', r: '80 % du montant, sur son portefeuille de gains. Elle le retire par Mobile Money (Wave, Orange Money, MTN MoMo, Moov) ou en USDT dès 10 000 FCFA, une fois son identité certifiée, après un délai de sécurité de 7 jours. Les 20 % restants paient l’hébergement, la sécurisation et le versement des retraits.' },
      { q: 'Suis-je remboursé si mon cadeau n’est pas vu ?', r: 'Oui pour un like avec cadeau envoyé depuis un profil ou depuis Découvrir : si la personne ne l’ouvre pas sous 72 h, tu es remboursé à 100 % sur ton portefeuille, automatiquement. Un cadeau offert sur une publication ou en conversation est remis aussitôt.' },
      { q: 'Y a-t-il des limites ?', r: 'Oui : 5 cadeaux et 1 000 000 FCFA par jour et par membre, un seul cadeau par profil et par semaine. Les cadeaux Prestige (à partir de 75 000 FCFA) sont réservés aux profils certifiés (pièce d’identité validée).' },
    ] },
  ],
  en: [
    { groupe: 'Verification', items: [
      { q: 'Why do you ask for my identity?', r: 'So that everyone you meet is real. Level 1 (photos) is enough to get in, the video selfie unlocks messaging, and an ID document earns you the strongest badge.' },
      { q: 'What happens to my video and my ID?', r: 'Our team reviews them, then they are deleted as soon as a decision is made. Only your profile photos are kept.' },
      { q: 'I don’t have an ID card.', r: 'A passport or a driving licence is accepted. For a card or a licence, we ask for the front and the back.' },
      { q: 'My verification was refused. What now?', r: 'You can see the reason and submit a new request, up to 3 per day for each type of verification.' },
    ] },
    { groupe: 'My privacy', items: [
      { q: 'Is my last name visible?', r: 'No. Only your first name and age are shown. Your last name is used only to verify your identity.' },
      { q: 'Who can see my phone number?', r: 'Nobody. It never appears on your profile. A number can only be used for one account, which blocks duplicates and fake profiles.' },
    ] },
    { groupe: 'My account', items: [
      { q: 'How old do I need to be?', r: 'You must be 18 or older. An account held by a minor is deleted.' },
      { q: 'In which countries is loveinfinity available?', r: 'In every country. loveinfinity is for Africans on the continent and in the diaspora: you choose your country and city when you sign up, and you can filter profiles by country in Discover.' },
      { q: 'Which languages does the service support?', r: 'French and English. You can switch language at any time.' },
      { q: 'How do I delete my account?', r: 'Go to Me, then Settings, then “Delete my account”. Your profile, photos, matches and messages are erased. If you have credits or earnings, withdraw them first or write to us within 30 days: we refund them after checking. You can also write to contact@loveinfinity.app.' },
    ] },
    { groupe: 'Subscription', items: [
      { q: 'What can I do for free?', r: 'Sign up, get verified, discover profiles with 5 likes per day and receive your matches.' },
      { q: 'How do I pay?', r: 'With Mobile Money (Wave, Orange Money, MTN, Moov) or by card, on the secure payment page of our partner GeniusPay. You can pay from any country: Mobile Money in West Africa, bank card everywhere. Prices are in FCFA. We never see your PIN or your card number.' },
      { q: 'Does the subscription renew automatically?', r: 'No. You pay for a period and choose whether to renew. If you renew before it ends, your remaining days are kept.' },
    ] },
    { groupe: 'Gifts and wallet', items: [
      { q: 'How does a gift work?', r: 'You first top up your wallet (1,000 to 500,000 FCFA, by Mobile Money or card), then attach a sticker to your like, to a post or in a chat. The catalogue ranges from 50 to 500,000 FCFA. A gift puts your like at the top of their list: it buys visibility, never a reply owed.' },
      { q: 'What does the other person receive?', r: '80 % of the amount, on their gains wallet. They withdraw it via Mobile Money (Wave, Orange Money, MTN MoMo, Moov) or in USDT from 10,000 FCFA, once their identity is certified, after a 7-day security delay. The remaining 20 % pay for hosting, security and payouts.' },
      { q: 'Am I refunded if my gift is not seen?', r: 'Yes for a like with a gift sent from a profile or from Discover: if the person does not open it within 72 h, you get 100 % back on your wallet, automatically. A gift given on a post or in a chat is delivered straight away.' },
      { q: 'Are there limits?', r: 'Yes: 5 gifts and 1,000,000 FCFA per day per member, one gift per profile per week. Prestige gifts (from 75,000 FCFA) are reserved for certified profiles (ID checked).' },
    ] },
  ],
};
