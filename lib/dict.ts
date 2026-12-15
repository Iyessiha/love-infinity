import type { Lang } from '@/lib/i18n';

/** Textes de l'application (espace membre, connexion, profil). Chaque clé : [français, anglais]. */
export const D: Record<string, [string, string]> = {
  // Commun
  'c.back': ['Retour', 'Back'],
  'c.continue': ['Continuer', 'Continue'],
  'c.saving': ['Enregistrement…', 'Saving…'],
  'c.save': ['Enregistrer', 'Save'],
  'c.optional': ['facultatif', 'optional'],
  'c.netErr': ['Connexion impossible. Réessaie.', 'Can’t connect. Try again.'],
  'c.loading': ['Chargement…', 'Loading…'],
  'c.actionErr': ['Action impossible. Réessaie.', 'Couldn’t do that. Try again.'],
  'c.reportLimit': ['Limite de signalements atteinte pour aujourd’hui.', 'You’ve reached today’s report limit.'],
  'lang.label': ['Langue', 'Language'],

  // Navigation
  'nav.menu': ['Menu principal', 'Main menu'],
  'nav.discover': ['Découvrir', 'Discover'],
  'nav.likes': ['Likes', 'Likes'],
  'nav.messages': ['Messages', 'Messages'],
  'nav.me': ['Moi', 'Me'],
  'nav.badge': ['{n} nouveau(x)', '{n} new'],

  // Niveaux de confiance
  'lvl.1': ['Photos vérifiées', 'Photos verified'],
  'lvl.2': ['Selfie vérifié', 'Selfie verified'],
  'lvl.3': ['Identité vérifiée', 'Identity verified'],
  'badge.verif2': ['Vérifié', 'Verified'],
  'badge.verif3': ['Certifié', 'Certified'],
  'fiche.modeClair': ['Passer en mode clair', 'Switch to light mode'],
  'fiche.modeSombre': ['Passer en mode sombre', 'Switch to dark mode'],
  'fiche.swipeClose': ['Glisser vers le bas pour fermer', 'Swipe down to close'],
  'dec.idleT': ['Toujours là ?', 'Still there?'],
  'dec.idleP': ['Pendant que tu réfléchis, jette un œil à tes conversations en cours.', "While you think it over, check out your ongoing conversations."],
  'dec.idleGo': ['Voir le fil', 'Go to messages'],
  'dec.idleStay': ['Continuer ici', 'Keep browsing'],

  // Raisons de signalement
  'rs.faux_profil': ['Faux profil', 'Fake profile'],
  'rs.arnaque': ['Arnaque ou demande d’argent', 'Scam or request for money'],
  'rs.harcelement': ['Harcèlement', 'Harassment'],
  'rs.contenu_inapproprie': ['Contenu inapproprié', 'Inappropriate content'],
  'rs.mineur': ['Personne mineure', 'Underage person'],
  'rs.autre': ['Autre', 'Other'],

  // Valeurs de profil
  'v.homme': ['Un homme', 'A man'],
  'v.femme': ['Une femme', 'A woman'],
  'v.relation_serieuse': ['Relation sérieuse', 'Serious relationship'],
  'v.mariage': ['Mariage', 'Marriage'],
  'v.amitie': ['Amitié', 'Friendship'],
  'v.decouverte': ['Découverte', 'Getting to know people'],
  'v.aucun': ['Aucun', 'None'],
  'v.jai': ['J’en ai', 'I have some'],
  'v.jen_veux': ['J’en veux', 'I want some'],
  'v.jen_veux_pas': ['Je n’en veux pas', 'I don’t want any'],
  'v.Cuisine': ['Cuisine', 'Cooking'],
  'v.Voyages': ['Voyage', 'Travel'],
  'v.Voyage': ['Voyage', 'Travel'],
  'v.Musique': ['Musique', 'Music'],
  'v.Sport': ['Sport', 'Sports'],
  'v.Cinéma': ['Cinéma', 'Cinema'],
  'v.Lecture': ['Lecture', 'Reading'],
  'v.Foi': ['Foi', 'Faith'],
  'v.Mode': ['Mode', 'Fashion'],
  'v.Entrepreneuriat': ['Entrepreneuriat', 'Entrepreneurship'],
  'v.Français': ['Français', 'French'],
  'v.Anglais': ['Anglais', 'English'],
  'v.Autre': ['Autre', 'Other'],
  'v.Bac': ['Bac', 'High school'],
  'v.Licence': ['Licence', 'Bachelor’s'],
  'v.Master': ['Master', 'Master’s'],
  'v.Doctorat': ['Doctorat', 'Doctorate'],
  'v.Étudiant(e)': ['Étudiant(e)', 'Student'],
  'v.Sans emploi': ['Sans emploi', 'Unemployed'],
  'v.Salarié(e)': ['Salarié(e)', 'Employed'],
  'v.Indépendant(e) / Freelance': ['Indépendant(e) / Freelance', 'Self-employed / Freelance'],
  'v.Entrepreneur(e)': ['Entrepreneur(e)', 'Entrepreneur'],
  'v.Commerçant(e)': ['Commerçant(e)', 'Shopkeeper'],
  'v.Fonctionnaire': ['Fonctionnaire', 'Civil servant'],
  'v.Enseignant(e)': ['Enseignant(e)', 'Teacher'],
  'v.Ingénieur(e)': ['Ingénieur(e)', 'Engineer'],
  'v.Médecin': ['Médecin', 'Doctor'],
  'v.Infirmier(e)': ['Infirmier(e)', 'Nurse'],
  'v.Pharmacien(ne)': ['Pharmacien(ne)', 'Pharmacist'],
  'v.Avocat(e)': ['Avocat(e)', 'Lawyer'],
  'v.Comptable': ['Comptable', 'Accountant'],
  'v.Informaticien(ne)': ['Informaticien(ne)', 'IT professional'],
  'v.Commercial(e) / Marketing': ['Commercial(e) / Marketing', 'Sales / Marketing'],
  'v.Communication / Événementiel': ['Communication / Événementiel', 'Communications / Events'],
  'v.Créateur(rice) de contenu / Influenceur(e)': ['Créateur(rice) de contenu / Influenceur(e)', 'Content creator / Influencer'],
  'v.Banque / Finance': ['Banque / Finance', 'Banking / Finance'],
  'v.Ressources humaines / Administration': ['Ressources humaines / Administration', 'HR / Administration'],
  'v.Agent immobilier(ère)': ['Agent immobilier(ère)', 'Real estate agent'],
  'v.Artiste': ['Artiste', 'Artist'],
  'v.Mannequin': ['Mannequin', 'Model'],
  'v.Photographe / Vidéaste': ['Photographe / Vidéaste', 'Photographer / Videographer'],
  'v.Graphiste / Designer': ['Graphiste / Designer', 'Graphic designer'],
  'v.Journaliste': ['Journaliste', 'Journalist'],
  'v.Maquilleur(e)': ['Maquilleur(e)', 'Make-up artist'],
  'v.Coiffeur(e)': ['Coiffeur(e)', 'Hairdresser'],
  'v.Esthéticien(ne)': ['Esthéticien(ne)', 'Beautician'],
  'v.Chauffeur(e)': ['Chauffeur(e)', 'Driver'],
  'v.Agriculteur(rice)': ['Agriculteur(rice)', 'Farmer'],
  'v.Artisan(e)': ['Artisan(e)', 'Craftsperson'],
  'v.Militaire / Police': ['Militaire / Police', 'Military / Police'],
  'v.Ouvrier(ère)': ['Ouvrier(ère)', 'Worker'],
  'v.Hôtellerie / Restauration': ['Hôtellerie / Restauration', 'Hospitality / Catering'],
  'v.Transport / Logistique': ['Transport / Logistique', 'Transport / Logistics'],
  'v.Retraité(e)': ['Retraité(e)', 'Retired'],
  'v.Chrétienne': ['Chrétienne', 'Christian'],
  'v.Musulmane': ['Musulmane', 'Muslim'],
  'v.Je préfère ne pas dire': ['Je préfère ne pas dire', 'Prefer not to say'],
  'v.Non': ['Non', 'No'],
  'v.Parfois': ['Parfois', 'Sometimes'],
  'v.Souvent': ['Souvent', 'Often'],

  // Découverte
  'pile.title': ['Découvrir', 'Discover'],
  'pile.filters': ['Filtres de recherche', 'Search filters'],
  'pile.seenAll': ['Tu as tout vu pour l’instant', 'You’ve seen everyone for now'],
  'pile.seenFilters': ['Aucun autre profil ne correspond à tes filtres. Élargis ta recherche pour en voir plus.', 'No other profile matches your filters. Widen your search to see more.'],
  'pile.seenNone': ['De nouveaux membres arrivent chaque jour. Reviens bientôt, ou actualise.', 'New members join every day. Come back soon, or refresh.'],
  'pile.editFilters': ['Modifier les filtres', 'Edit filters'],
  'pile.refresh': ['Actualiser', 'Refresh'],
  'pile.profileOf': ['Profil de {name}, {age} ans', '{name}’s profile, {age}'],
  'pile.photoN': ['Photo {n} de {name}', 'Photo {n} of {name}'],
  'pile.prevPhoto': ['Photo précédente', 'Previous photo'],
  'pile.nextPhoto': ['Photo suivante', 'Next photo'],
  'pile.like': ['J’AIME', 'LIKE'],
  'pile.pass': ['PASSER', 'PASS'],
  'pile.seeAll': ['Voir tout le profil de {name}', 'See {name}’s full profile'],
  'pile.offers': ['Voir les offres', 'See plans'],
  'pile.passAria': ['Passer {name}', 'Pass on {name}'],
  'pile.writeAria': ['Écrire à {name}', 'Message {name}'],
  'pile.likeAria': ['Aimer {name}', 'Like {name}'],
  'pile.unlimited': ['Likes illimités', 'Unlimited likes'],
  'pile.left.1': ['like restant aujourd’hui', 'like left today'],
  'pile.left.n': ['likes restants aujourd’hui', 'likes left today'],

  // Message d'intro
  'msg.dialog': ['Message pour {name}', 'Message for {name}'],
  'msg.title': ['Écrire à {name}', 'Write to {name}'],
  'msg.explain': ['Ton message accompagne ton like. Si {name} t’aime aussi, c’est le premier message de votre conversation.', 'Your message goes with your like. If {name} likes you back, it becomes the first message of your conversation.'],
  'msg.needVerif': ['Pour écrire un message, vérifie d’abord ton selfie vidéo. C’est ce qui rassure tout le monde ici.', 'To send a message, first verify your video selfie. It’s what keeps everyone here at ease.'],
  'msg.verifyCta': ['Vérifier mon profil', 'Verify my profile'],
  'msg.ph': ['Dis quelque chose à {name}…', 'Say something to {name}…'],
  'msg.yours': ['Ton message', 'Your message'],
  'msg.ideas': ['Idées de premier message', 'First-message ideas'],
  'msg.sending': ['Envoi…', 'Sending…'],
  'msg.send': ['Envoyer avec mon like', 'Send with my like'],
  'msg.i1': ['Salut {name} ! Ton profil m’a fait sourire. Comment se passe ta semaine ?', 'Hi {name}! Your profile made me smile. How’s your week going?'],
  'msg.i2': ['Ton intérêt pour « {x} » m’a donné envie de te parler. C’est quoi ton meilleur souvenir lié à ça ?', 'Your interest in “{x}” made me want to say hi. What’s your best memory linked to it?'],
  'msg.i2b': ['Bonjour {name}, qu’est-ce qui te passionne en ce moment ?', 'Hi {name}, what are you into these days?'],
  'msg.i3': ['Tu es à {city} ? Quel est ton endroit préféré là-bas ?', 'You’re in {city}? What’s your favourite spot there?'],
  'msg.i3b': ['Quel est ton endroit préféré dans ta ville ?', 'What’s your favourite spot in your city?'],

  // Filtres
  'flt.title': ['Filtres', 'Filters'],
  'flt.age': ['Âge', 'Age'],
  'flt.min': ['Âge minimum', 'Minimum age'],
  'flt.max': ['Âge maximum', 'Maximum age'],
  'flt.to': ['à', 'to'],
  'flt.city': ['Ville', 'City'],
  'flt.looking': ['Ce qu’il ou elle cherche', 'What they’re looking for'],
  'flt.any': ['Peu importe', 'Anything'],
  'flt.apply': ['Voir les profils', 'Show profiles'],
  'flt.reset': ['Réinitialiser', 'Reset'],

  // Match
  'match.aria': ['Nouveau match', 'New match'],
  'match.title': ['C’est un match !', 'It’s a match!'],
  'match.text': ['Toi et {name} vous êtes plu. Lancez la conversation maintenant.', 'You and {name} liked each other. Start the conversation now.'],
  'match.send': ['Envoyer un message', 'Send a message'],
  'match.see': ['Voir mes messages', 'See my messages'],
  'match.keep': ['Continuer à découvrir', 'Keep discovering'],

  // Fiche profil
  'fiche.close': ['Fermer le profil', 'Close profile'],
  'fiche.about': ['À propos', 'About'],
  'fiche.info': ['En bref', 'At a glance'],
  'fiche.city': ['Ville', 'City'],
  'fiche.job': ['Profession', 'Job'],
  'fiche.studies': ['Études', 'Education'],
  'fiche.workStatus': ['Situation pro', 'Work status'],
  'fiche.height': ['Taille', 'Height'],
  'fiche.langs': ['Langues', 'Languages'],
  'fiche.looking': ['Je cherche', 'Looking for'],
  'fiche.interests': ['Centres d’intérêt', 'Interests'],
  'fiche.photos': ['Photos', 'Photos'],
  'fiche.trust': ['Confiance', 'Trust'],
  'fiche.notDone': [' · non fait', ' · not done'],
  'fiche.since': ['Membre depuis {date}', 'Member since {date}'],
  'fiche.report': ['Signaler ou bloquer {name}', 'Report or block {name}'],
  'fiche.smoke': ['Tabac', 'Smoking'],
  'fiche.seePlans': ['Voir les abonnements', 'See plans'],
  'fiche.postOpen': ['Ouvrir sur le Fil', 'Open on the feed'],
  'fiche.alcohol': ['Alcool', 'Alcohol'],
  'fiche.share': ['Partager ce profil', 'Share this profile'],
  'fiche.more': ['…plus', 'More'],
  'fiche.less': ['…moins', 'Less'],
  'fiche.posts': ['Ses publications', 'Their posts'],
  'fiche.postsHint': ['Toucher ouvre le Fil sur la publication.', 'Tap to open the feed on that post.'],
  'fiche.block': ['Bloquer {name}', 'Block {name}'],
  'fiche.blockConfirm': ['Bloquer {name} ? Cette personne ne pourra plus voir ton profil ni t’écrire.', 'Block {name}? They won’t be able to see your profile or message you.'],
  'fiche.blockYes': ['Oui, bloquer', 'Yes, block'],
  'fiche.blockNo': ['Annuler', 'Cancel'],
  'fiche.blockErr': ['Le blocage n’a pas pu être enregistré.', 'Blocking failed.'],
  'fiche.giftAria': ['Offrir un cadeau à {name}', 'Send {name} a gift'],
  'fiche.likeSent': ['Like envoyé.', 'Like sent.'],
  'fiche.likeSentAlready': ['Like déjà envoyé', 'Like already sent'],
  'fiche.matchNow': ['C’est un match !', 'It’s a match!'],
  'fiche.matchOpen': ['Ouvrir la conversation', 'Open the conversation'],
  'fiche.giftSent': ['Cadeau envoyé 🎁 · {name} passe en avant.', 'Gift sent 🎁 · {name} is featured.'],
  'fiche.reason': ['Raison du signalement', 'Reason for report'],
  'fiche.pick': ['Choisir une raison', 'Choose a reason'],
  'fiche.reportBtn': ['Signaler et bloquer', 'Report and block'],

  // Likes reçus
  'likes.title': ['Likes', 'Likes'],
  'likes.needActive': ['Ton profil doit être validé pour recevoir et voir des likes.', 'Your profile must be approved before you can receive and see likes.'],
  'likes.emptyT': ['Pas encore de like', 'No likes yet'],
  'likes.emptyP': ['Complète ton profil et ajoute des photos : les profils soignés reçoivent bien plus de likes.', 'Complete your profile and add photos: well-kept profiles get far more likes.'],
  'likes.improve': ['Améliorer mon profil', 'Improve my profile'],
  'likes.banner.1': ['1 personne t’a liké', '1 person liked you'],
  'likes.banner.n': ['{n} personnes t’ont liké', '{n} people liked you'],
  'likes.bannerP': ['Passe en Premium pour voir qui c’est, lire leurs messages et liker en retour pour matcher tout de suite.', 'Go Premium to see who it is, read their messages and like back to match right away.'],
  'likes.premium': ['Découvrir Premium', 'Discover Premium'],
  'likes.msgIn': ['Message reçu', 'Message received'],
  'likes.someone': ['Quelqu’un', 'Someone'],
  'likes.likeBack': ['Liker', 'Like back'],
  'likes.likeBackAria': ['Aimer {name} en retour', 'Like {name} back'],
  'likes.match': ['C’est un match ! Écrire', 'It’s a match! Write'],
  'likes.passed': ['Profil passé', 'Profile passed'],

  // Messages
  'msgs.title': ['Messages', 'Messages'],
  'msgs.emptyT': ['Aucun match pour l’instant', 'No matches yet'],
  'msgs.emptyP': ['Quand toi et quelqu’un vous aimez mutuellement, la conversation apparaît ici. Continue à découvrir des profils.', 'When you and someone like each other, the conversation shows up here. Keep discovering profiles.'],
  'msgs.discover': ['Découvrir des profils', 'Discover profiles'],
  'msgs.new': ['Nouveaux matchs', 'New matches'],
  'msgs.convs': ['Conversations', 'Conversations'],

  // Conversation
  'chat.back': ['Retour aux messages', 'Back to messages'],
  'chat.matchOn': ['Match du {date}', 'Matched on {date}'],
  'chat.options': ['Options de la conversation', 'Conversation options'],
  'chat.block': ['Bloquer {name}', 'Block {name}'],
  'chat.report': ['Signaler {name}', 'Report {name}'],
  'chat.convWith': ['Conversation avec {name}', 'Conversation with {name}'],
  'chat.emptyT': ['Vous vous êtes plu', 'You liked each other'],
  'chat.emptyP': ['Brise la glace avec {name}. Ne partage jamais d’argent ni de code reçu par message.', 'Break the ice with {name}. Never send money or share a code you received by message.'],
  'chat.i1': ['Salut {name} ! Comment s’est passée ta journée ?', 'Hi {name}! How was your day?'],
  'chat.i2': ['Qu’est-ce qui t’a plu dans mon profil ?', 'What did you like about my profile?'],
  'chat.i3': ['Tu préfères un café ou une sortie en plein air pour une première rencontre ?', 'Would you rather have a coffee or an outdoor outing for a first meet?'],
  'chat.read': [' · Lu', ' · Read'],
  'chat.ph': ['Écris à {name}…', 'Write to {name}…'],
  'chat.send': ['Envoyer', 'Send'],
  'chat.blocked': ['{name} est bloqué(e). Vous ne vous verrez plus.', '{name} is blocked. You won’t see each other anymore.'],
  'chat.reported': ['Merci. Notre équipe examine ton signalement et {name} est bloqué(e).', 'Thank you. Our team is reviewing your report and {name} is blocked.'],
  'chat.you': ['Ton message', 'Your message'],
  'e.verif': ['Vérifie ton selfie vidéo pour pouvoir écrire.', 'Verify your video selfie to be able to write.'],
  'e.fast': ['Doucement, tu écris trop vite. Réessaie dans une minute.', 'Slow down, you’re writing too fast. Try again in a minute.'],
  'e.gone': ['Cette conversation n’est plus disponible.', 'This conversation is no longer available.'],
  'e.inactive': ['Ton compte n’est pas encore activé.', 'Your account isn’t active yet.'],
  'e.notSent': ['Message non envoyé. Réessaie.', 'Message not sent. Try again.'],

  // Mon profil
  'me.title': ['Mon profil', 'My profile'],
  'moi.tabsAria': ['Sections du profil', 'Profile sections'],
  'moi.tabProfil': ['Profil', 'Profile'],
  'moi.tabVisibilite': ['Visibilité', 'Visibility'],
  'moi.tabGains': ['Parrainage', 'Referrals'],
  'moi.quick': ['Actions du profil', 'Profile actions'],
  'moi.secApp': ['L’application', 'The app'],
  'moi.menu': ['Menu de l’application', 'App menu'],
  'moi.gainsIntro': ['Fais connaître loveinfinity, c’est récompensé : le programme Ambassadeur (50 FCFA par inscription vérifiée + 5 % sur le premier abonnement de tes filleuls) et le parrainage (7 jours d’Essentiel offerts par ami validé).', 'Spread the word about loveinfinity and get rewarded: the Ambassador programme (50 FCFA per verified signup + 5 % on your referrals’ first subscription) and referrals (7 free Essential days per validated friend).'],
  'me.gainsLink': ['{x} de cadeaux reçus, à retirer par Mobile Money.', '{x} from gifts received, withdrawable via Mobile Money.'],
  'me.editShort': ['Modifier', 'Edit'],
  'me.previewShort': ['Aperçu', 'Preview'],
  'me.postsShort': ['Publications', 'Posts'],
  'ref.badge': ['Cercle de Confiance', 'Trusted Circle'],
  'ref.title': ['Invite tes amis, gagne 7 jours Essentiel', 'Invite friends, earn 7 days Essential'],
  'ref.sub': ['Pour chaque ami(e) qui valide son Selfie, vous recevez tous les deux 7 jours Essentiel offerts.', 'For every friend who verifies their Selfie, you both get 7 free days of Essential.'],
  'ref.copy': ['Copier le lien', 'Copy link'],
  'ref.copied': ['Lien copié ✓', 'Link copied ✓'],
  'ref.share': ['Partager', 'Share'],
  'ref.shareText': ['Rejoins-moi sur loveinfinity avec mon code {code} !', 'Join me on loveinfinity with my code {code}!'],
  'ref.validated': ['validé(s)', 'validated'],
  'ref.pending': ['en attente', 'pending'],
  'me.mainPhoto': ['Ma photo principale', 'My main photo'],
  'me.addPhoto': ['Ajouter ma photo', 'Add my photo'],
  'me.matches': ['Matchs', 'Matches'],
  'me.likesIn': ['Likes reçus', 'Likes received'],
  'me.likesLeft': ['Likes restants', 'Likes left'],
  'me.trust': ['Confiance', 'Trust'],
  'me.st.pending': ['En attente de validation', 'Awaiting approval'],
  'me.st.active': ['Profil actif', 'Profile active'],
  'me.st.suspended': ['Compte suspendu', 'Account suspended'],
  'me.st.banned': ['Compte banni', 'Account banned'],
  'me.todo': ['à faire', 'to do'],
  'me.complete': ['Compléter ma vérification', 'Complete my verification'],
  'me.certifT': ['Certifie ton profil', 'Certify your profile'],
  'me.certifP': ['Badge « Certifié », visibilité prioritaire et 7 jours d’Essentiel offerts.', '« Certified » badge, priority visibility and 7 free days of Essential.'],
  'me.certifCta': ['Vérifier ma pièce d’identité', 'Verify my ID document'],
  'me.idRequired': ['Pièce d’identité exigée par l’équipe', 'ID document required by the team'],
  'me.aboutMe': ['À propos de moi', 'About me'],
  'me.looking': ['Je cherche : {x}', 'Looking for: {x}'],
  'me.edit': ['Modifier mon profil', 'Edit my profile'],
  'me.sub': ['Abonnement', 'Subscription'],
  'me.free': ['Gratuit', 'Free'],
  'me.premium': ['Premium', 'Premium'],
  'me.essential': ['Essentiel', 'Essential'],
  'me.pay': ['Mes paiements', 'My payments'],
  'in.t': ['Installer l’application', 'Install the app'],
  'in.p': ['Ajoute loveinfinity à ton écran d’accueil : il s’ouvre en plein écran, comme une application.', 'Add loveinfinity to your home screen: it opens full screen, like an app.'],
  'in.btn': ['Installer sur cet appareil', 'Install on this device'],
  'in.done': ['L’application est déjà installée sur cet appareil.', 'The app is already installed on this device.'],
  'in.ios': ['Touche le bouton Partager de Safari, puis « Sur l’écran d’accueil », puis « Ajouter ».', 'Tap Safari’s Share button, then “Add to Home Screen”, then “Add”.'],
  'in.other': ['Ouvre le menu de ton navigateur (⋮ ou ⋯) puis choisis « Installer l’application » ou « Ajouter à l’écran d’accueil ».', 'Open your browser menu (⋮ or ⋯) and choose “Install app” or “Add to Home screen”.'],
  'hp.title': ['Mes paiements', 'My payments'],
  'hp.current': ['Abonnement en cours', 'Current subscription'],
  'hp.until': ['actif jusqu’au {date}', 'active until {date}'],
  'hp.left': ['{n} jours restants', '{n} days left'],
  'hp.ended': ['Ton abonnement {plan} a pris fin le {date}.', 'Your {plan} subscription ended on {date}.'],
  'hp.none': ['Tu n’as pas encore d’abonnement.', 'You don’t have a subscription yet.'],
  'hp.renew': ['Renouveler', 'Renew'],
  'hp.subscribe': ['Choisir une offre', 'Choose a plan'],
  'hp.history': ['Historique', 'History'],
  'hp.empty': ['Aucun paiement pour le moment.', 'No payments yet.'],
  'hp.months': ['{n} mois', '{n} month(s)'],
  'hp.promo': ['Code promo : {code}', 'Promo code: {code}'],
  'hp.ref': ['Référence : {ref}', 'Reference: {ref}'],
  'hp.help': ['Un souci avec un paiement ? Écris-nous en indiquant la référence :', 'Problem with a payment? Write to us with the reference:'],
  'hp.st.paid': ['Payé', 'Paid'],
  'hp.st.failed': ['Échoué', 'Failed'],
  'hp.st.cancelled': ['Annulé', 'Cancelled'],
  'hp.st.expired': ['Expiré', 'Expired'],
  'hp.st.refunded': ['Remboursé', 'Refunded'],
  'me.security': ['Sécurité et confidentialité', 'Safety and privacy'],
  'me.help': ['Aide et sécurité', 'Help and safety'],
  'me.signout': ['Se déconnecter', 'Log out'],
  'me.settings': ['Paramètres', 'Settings'],
  'me.strength': ['Profil complété à {n} %', 'Profile {n}% complete'],
  'me.strengthTip': ['Chaque détail ajouté augmente tes chances de match.', 'Every detail you add increases your chances of matching.'],

  // Modifier le profil
  'ed.title': ['Modifier mon profil', 'Edit my profile'],
  'ed.photos': ['Mes photos', 'My photos'],
  'ed.photoN': ['Ma photo {n}', 'My photo {n}'],
  'ed.managePhotos': ['Gérer mes photos et ma vérification', 'Manage my photos and verification'],
  'ed.bio': ['À propos de moi', 'About me'],
  'ed.bioPh': ['Quelques mots qui te ressemblent…', 'A few words that sound like you…'],
  'ed.job': ['Profession', 'Job'],
  'ed.height': ['Taille (cm)', 'Height (cm)'],
  'ed.studies': ['Études', 'Education'],
  'ed.workStatus': ['Situation professionnelle', 'Work status'],
  'ed.unset': ['Non précisé', 'Not specified'],
  'ed.langs': ['Langues parlées', 'Languages spoken'],
  'ed.looking': ['Je cherche', 'Looking for'],
  'ed.kids': ['Enfants', 'Children'],
  'ed.kidsNb': ['Combien d’enfants ?', 'How many children?'],
  'ed.tobacco': ['Tabac', 'Smoking'],
  'ed.alcohol': ['Alcool', 'Alcohol'],
  'ed.religion': ['Religion', 'Religion'],
  'ed.interests': ['Centres d’intérêt (5 maximum)', 'Interests (up to 5)'],
  'ed.saved': ['Profil enregistré.', 'Profile saved.'],

  // Paramètres
  'set.title': ['Paramètres', 'Settings'],
  'set.language': ['Langue', 'Language'],
  'set.deviseT': ['Devise d’affichage', 'Display currency'],
  'set.deviseP': ['Les montants de l’application s’affichent dans cette devise. Le prix de référence et le paiement restent en FCFA.', 'Amounts across the app are shown in this currency. The reference price and the payment remain in FCFA.'],
  'set.deviseNote': ['Montants indicatifs, convertis du prix en FCFA.', 'Indicative amounts, converted from the price in FCFA.'],
  'set.deviseErr': ['Impossible d’enregistrer la devise. Réessaie.', 'Could not save the currency. Try again.'],
  'set.languageP': ['La langue de toute l’application.', 'The language used across the whole app.'],
  'set.account': ['Compte', 'Account'],
  'set.email': ['Adresse email', 'Email address'],
  'set.danger': ['Zone sensible', 'Danger zone'],
  'set.deleteT': ['Supprimer mon compte', 'Delete my account'],
  'set.deleteP': ['Action définitive : ton profil, tes photos, tes matchs et tes messages sont effacés. Un abonnement en cours n’est pas remboursé.', 'This is permanent: your profile, photos, matches and messages are erased. A subscription in progress is not refunded.'],
  'set.deleteAsk': ['Pour confirmer, écris SUPPRIMER', 'To confirm, type DELETE'],
  'set.deleteWord': ['SUPPRIMER', 'DELETE'],
  'set.deleteGo': ['Supprimer définitivement', 'Delete permanently'],
  'set.deleting': ['Suppression…', 'Deleting…'],
  'set.deleteErr': ['La suppression a échoué. Réessaie ou écris-nous.', 'Deletion failed. Try again or write to us.'],
  'set.deleteSolde': ['Il te reste {credits} FCFA de crédits et {gains} FCFA de gains.{attente} Ils ne sont pas versés automatiquement à la suppression du compte : retire-les avant, ou écris-nous sous 30 jours pour les récupérer.', 'You still have {credits} FCFA of credits and {gains} FCFA of earnings.{attente} They are not paid out automatically when the account is deleted: withdraw them first, or write to us within 30 days to get them back.'],
  'set.deleteSoldeAttente': [' Un retrait de {x} FCFA est en cours.', ' A withdrawal of {x} FCFA is in progress.'],
  'set.deleteSoldeLink': ['Voir mon portefeuille', 'See my wallet'],
  'set.deleteSoldeMail': ['Écrire au support', 'Write to support'],

  // Connexion / inscription
  'auth.welcome': ['Content de te revoir', 'Welcome back'],
  'auth.email': ['Email', 'Email'],
  'auth.password': ['Mot de passe', 'Password'],
  'auth.login': ['Me connecter', 'Log in'],
  'auth.loggingIn': ['Connexion…', 'Logging in…'],
  'auth.forgot': ['Mot de passe oublié ?', 'Forgot your password?'],
  'auth.create': ['Créer un compte', 'Create an account'],
  'auth.bad': ['Email ou mot de passe incorrect.', 'Incorrect email or password.'],
  'auth.google': ['Continuer avec Google', 'Continue with Google'],
  'auth.googleWait': ['Ouverture de Google…', 'Opening Google…'],
  'auth.googleFail': ['La connexion avec Google n’a pas pu démarrer. Réessaie, ou entre ton email et ton mot de passe.', 'Google sign-in could not start. Try again, or use your email and password.'],
  'auth.googleCancel': ['Connexion avec Google annulée. Tu peux réessayer ou te connecter avec ton email.', 'Google sign-in was cancelled. Try again or sign in with your email.'],
  'auth.googleCgu': ['Accepte les conditions et termine la vérification ci-dessus pour continuer avec Google.', 'Accept the terms and complete the check above to continue with Google.'],
  'auth.confirmFirst': ['Confirme d’abord ton email avec le lien reçu.', 'Please confirm your email first using the link we sent.'],
  'auth.confirme': ['Ton email est bien confirmé. Entre ton mot de passe : ton inscription reprend là où tu t’étais arrêté.', 'Your email is confirmed. Enter your password and your sign-up resumes where you left off.'],
  'su.lienInvalide': ['Ce lien de confirmation a expiré ou a déjà servi. Remets ton email et ton mot de passe pour en recevoir un nouveau — ou connecte-toi si ton compte est déjà confirmé.', 'This confirmation link has expired or was already used. Enter your email and password again to get a new one — or log in if your account is already confirmed.'],
  'su.title': ['Crée ton compte', 'Create your account'],
  'su.emailHint': ['Nous t’envoyons un code pour confirmer ton adresse.', 'We’ll send you a code to confirm your address.'],
  'su.r8': ['8 caractères minimum', 'At least 8 characters'],
  'su.rLetter': ['Une lettre', 'A letter'],
  'su.rDigit': ['Un chiffre', 'A number'],
  'su.confirm': ['Confirme le mot de passe', 'Confirm password'],
  'su.mismatch': ['Les mots de passe ne sont pas identiques.', 'Passwords don’t match.'],
  'su.website': ['Site web', 'Website'],
  'su.cgu1': ['J’ai 18 ans ou plus et j’accepte les ', 'I’m 18 or older and I accept the '],
  'su.cgu2': ['conditions d’utilisation', 'terms of use'],
  'su.cgu3': [' et la ', ' and the '],
  'su.cgu4': ['politique de confidentialité', 'privacy policy'],
  'su.creating': ['Création…', 'Creating…'],
  'su.submit': ['Créer mon compte', 'Create my account'],
  'su.netErr': ['Connexion impossible. Vérifie ton réseau et réessaie.', 'Can’t connect. Check your network and try again.'],
  'fg.title': ['Mot de passe oublié', 'Forgot password'],
  'fg.sent': ['Si un compte existe avec cette adresse, un lien de réinitialisation vient d’être envoyé. Pense à regarder tes courriers indésirables. Le lien est valable peu de temps.', 'If an account exists for this address, a reset link has just been sent. Check your spam folder. The link is valid for a short time.'],
  'fg.backLogin': ['Retour à la connexion', 'Back to log in'],
  'fg.intro': ['Entre l’email de ton compte. Nous t’envoyons un lien pour choisir un nouveau mot de passe.', 'Enter your account email. We’ll send you a link to choose a new password.'],
  'fg.sending': ['Envoi…', 'Sending…'],
  'fg.send': ['Envoyer le lien', 'Send the link'],
  'fg.expired': ['Ce lien a expiré ou a déjà servi. Indique ton email pour en recevoir un nouveau.', 'This link has expired or was already used. Enter your email to get a new one.'],
  'np.title': ['Nouveau mot de passe', 'New password'],
  'np.hint': ['8 caractères minimum, avec au moins une lettre et un chiffre. Note-le dans un endroit sûr.', 'At least 8 characters, with at least one letter and one number. Keep it somewhere safe.'],
  'np.show': ['Afficher le mot de passe', 'Show password'],
  'np.err': ['Le lien a expiré ou le mot de passe est refusé. Refais une demande depuis « Mot de passe oublié ».', 'The link has expired or the password was refused. Request a new one from “Forgot password”.'],
  'ce.title': ['Vérifie ton email', 'Check your email'],
  'ce.t1': ['Nous avons envoyé un code de confirmation à ', 'We sent a confirmation code to '],
  'ce.t2': ['. Entre-le ci-dessous pour continuer.', '. Enter it below to continue.'],
  'ce.addr': ['ton adresse', 'your address'],
  'ce.spam': ['Pense à regarder tes courriers indésirables.', 'Check your spam folder too.'],
  'ce.resend': ['Renvoyer le code', 'Resend the code'],
  'ce.resendOk': ['Nouveau code envoyé. Vérifie aussi le dossier « Indésirables ».', 'New code sent. Also check the Junk folder.'],
  'ce.resendErr': ['Envoi impossible pour le moment. Réessaie dans une minute.', 'Could not send right now. Try again in a minute.'],
  'ce.icloud': ['Sur iCloud / iPhone : ouvre Mail → boîte « Indésirables » (Junk), sélectionne l’email de loveinfinity puis « Non indésirable », et ajoute noreply@loveinfinity.app à tes contacts.', 'On iCloud / iPhone: open Mail → “Junk” mailbox, select the loveinfinity email then “Not Junk”, and add noreply@loveinfinity.app to your contacts.'],

  // Téléphone
  'ph.soonT': ['Bientôt chez toi', 'Coming to you soon'],
  'ph.soonP': ['loveinfinity est ouvert à tous les pays.', 'We’re opening country by country. We’ll keep your email and let you know as soon as we open where you live.'],
  'ph.title': ['Ton numéro de téléphone', 'Your phone number'],
  'ph.intro': ['Un numéro ne peut servir qu’à un seul compte. Il nous permet de te contacter si besoin. Aucun SMS ne t’est envoyé.', 'A number can only be used for one account. It lets us reach you if needed. No SMS is sent to you.'],
  'ph.country': ['Ton pays', 'Your country'],
  'ph.number': ['Numéro de téléphone', 'Phone number'],
  'ph.private': ['Ton numéro reste privé : il n’apparaît jamais sur ton profil.', 'Your number stays private: it never appears on your profile.'],
  'ph.closed': ['loveinfinity n’est pas encore ouvert dans ce pays. Nous gardons ton email et te prévenons dès l’ouverture chez toi.', 'loveinfinity isn’t open in this country yet. We’ll keep your email and let you know as soon as we open where you live.'],
  'ph.save': ['Enregistrer mon numéro', 'Save my number'],

  // Profil (onboarding)
  'pf.t1': ['Présente-toi', 'Introduce yourself'],
  'pf.t2': ['À propos de toi', 'About you'],
  'pf.t3': ['Ton style de vie', 'Your lifestyle'],
  'pf.lastStep': ['Dernière étape avant tes photos', 'Last step before your photos'],
  'pf.optional': ['Facultatif · à compléter quand tu veux', 'Optional · complete it whenever you like'],
  'pf.privNote': ['Les informations privées sont indiquées sous chaque champ.', 'Private details are noted under each field.'],
  'pf.first': ['Prénom', 'First name'],
  'pf.last': ['Nom', 'Last name'],
  'pf.nameHint': ['Seul ton prénom est affiché. Ton nom reste privé : il sert à vérifier ton identité.', 'Only your first name is shown. Your last name stays private: it’s used to verify your identity.'],
  'pf.birth': ['Date de naissance', 'Date of birth'],
  'pf.city': ['Ville', 'City'],
  'pf.ageHint': ['18 ans minimum. Seul ton âge est affiché.', '18 or older. Only your age is shown.'],
  'pf.iam': ['Je suis', 'I am'],
  'pf.meet': ['Je veux rencontrer', 'I want to meet'],
  'pf.photosHint': ['Ensuite, il ne restera plus que tes photos et ton selfie pour entrer dans l’application.', 'Next, only your photos and selfie are left before you enter the app.'],
  'pf.word': ['Un mot sur toi', 'A few words about you'],
  'pf.wordPh': ['Passionnée de cuisine et de voyages. Je cherche quelqu’un de sincère…', 'Into cooking and travel. Looking for someone sincere…'],
  'pf.choose': ['Choisir', 'Choose'],
  'pf.intentHint': ['Une seule intention, que tu pourras modifier.', 'One intention only, which you can change later.'],
  'pf.relHint': ['Visible sur ton profil uniquement si tu le choisis.', 'Shown on your profile only if you choose to.'],

  // Compte suspendu
  'cs.title': ['Compte indisponible', 'Account unavailable'],
  'cs.text': ['Le compte {email} est suspendu ou fermé après un contrôle de notre équipe. Pour demander un réexamen, écris-nous à l’adresse indiquée sur la page de contact.', 'The account {email} is suspended or closed following a review by our team. To request a new review, write to us at the address shown on the contact page.'],

  // Abonnement
  'ab.title': ['Abonnement', 'Subscription'],
  'ab.ok': ['Merci ! Ton paiement est en cours de confirmation. Ton abonnement s’active en quelques secondes.', 'Thank you! Your payment is being confirmed. Your subscription activates within seconds.'],
  'ab.fail': ['Le paiement n’a pas abouti. Aucun montant n’est débité en cas d’échec. Tu peux réessayer.', 'The payment didn’t go through. Nothing is charged if it fails. You can try again.'],
  'ab.active': ['Abonnement {plan} actif jusqu’au {date}. Renouveler ajoute 30 jours à cette date.', '{plan} subscription active until {date}. Renewing adds 30 days to that date.'],
  'ab.methods': ['Paiement par Mobile Money (Wave, Orange Money, MTN, Moov) ou par carte bancaire, depuis n’importe quel pays. Pas de pièces qui expirent.', 'Pay with Mobile Money (Wave, Orange Money, MTN, Moov) or by bank card, from any country. No coins that expire.'],
  'ab.for': ['pour {n} jours', 'for {n} days'],
  'ab.renew': ['Renouveler', 'Renew'],
  'ab.choose': ['Choisir {plan}', 'Choose {plan}'],
  'ab.redirect': ['Redirection…', 'Redirecting…'],

  // Aperçu avant validation
  'ap.title': ['Aperçu', 'Preview'],
  'ap.noteT': ['Aperçu avant validation', 'Preview before approval'],
  'ap.noteP': ['Voici {n} profil(s) du jour. Tu pourras liker et écrire dès que tes photos seront validées. Ton profil n’est visible de personne en attendant.', 'Here are {n} profile(s) of the day. You’ll be able to like and write as soon as your photos are approved. Nobody can see your profile meanwhile.'],
  'ap.none': ['Pas encore de profil à te montrer. Reviens bientôt.', 'No profile to show you yet. Come back soon.'],
  'ap.back': ['Retour à mon dossier', 'Back to my file'],
};

export type T = ((key: string, vars?: Record<string, string | number>) => string) & {
  lang: Lang;
  /** Pluriel : `key.1` pour un, `key.n` sinon. */
  n: (key: string, n: number, vars?: Record<string, string | number>) => string;
  /** Valeur de profil (intention, intérêt, langue…) : traduite si connue, sinon telle quelle. */
  v: (value: string) => string;
  /** Formate une date selon la langue. */
  date: (d: string | Date, opts?: Intl.DateTimeFormatOptions) => string;
  time: (d: string | Date) => string;
};

export function makeT(lang: Lang): T {
  const i = lang === 'en' ? 1 : 0;
  const loc = lang === 'en' ? 'en-GB' : 'fr-FR';
  const base = (key: string, vars?: Record<string, string | number>) => {
    let s = D[key]?.[i] ?? D[key]?.[0] ?? key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
    return s;
  };
  const t = base as T;
  t.lang = lang;
  t.n = (key, n, vars) => base(`${key}.${(lang === 'en' ? n === 1 : n < 2) ? '1' : 'n'}`, { n, ...vars });
  t.v = (value) => D[`v.${value}`]?.[i] ?? value;
  t.date = (d, opts) => new Date(d).toLocaleDateString(loc, opts ?? { day: 'numeric', month: 'long' });
  t.time = (d) => new Date(d).toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' });
  return t;
}

/** Sous-ensemble du dictionnaire envoyé au navigateur (même contenu que D : environ 20 Ko). */
export const COOKIE_LANG = 'li_lang';

D['ab.adv.e1'] = ['Likes illimités', 'Unlimited likes'];
D['ab.adv.e2'] = ['Messages avec tous tes matchs', 'Messages with all your matches'];
D['ab.adv.p1'] = ['Tout Essentiel', 'Everything in Essential'];
D['ab.adv.p2'] = ['Profil mis en avant', 'Boosted profile'];
D['ab.adv.p3'] = ['Voir qui t’a liké', 'See who liked you'];
D['ab.heroT'] = ['Choisis comment tu veux être vu', 'Choose how you want to be seen'];
D['ab.heroP'] = ['Des profils vérifiés pour tout le monde. Les offres te donnent plus de visibilité, plus de likes et des outils pour te démarquer.', 'Verified profiles for everyone. Plans give you more visibility, more likes and tools to stand out.'];
D['ab.free'] = ['Inclus', 'Included'];
D['ab.current'] = ['Ton offre actuelle', 'Your current plan'];

// Questions signature et thèmes
export const QUESTIONS = ['dimanche', 'rire', 'simple', 'voyage', 'plat', 'qualite', 'fierte', 'rdv'] as const;
export const THEMES = ['classique', 'sahel', 'zellige', 'berbere', 'vagues', 'batik', 'pivoine', 'damas', 'emeraude', 'mandala', 'kente', 'nuit', 'or', 'soleil', 'lagune', 'bogolan', 'wax', 'gentleman'] as const;
/** Thèmes à motif : l'image /themes/<id>.jpg entoure les photos et habille toute la carte. */
export const THEMES_MOTIF = ['sahel', 'zellige', 'berbere', 'vagues', 'batik', 'pivoine', 'damas', 'emeraude', 'mandala', 'kente'] as const;
D['q.dimanche'] = ['Mon dimanche idéal…', 'My ideal Sunday…'];
D['q.rire'] = ['Ce qui me fait rire…', 'What makes me laugh…'];
D['q.simple'] = ['Une chose simple qui me rend heureux(se)…', 'A simple thing that makes me happy…'];
D['q.voyage'] = ['Mon prochain voyage…', 'My next trip…'];
D['q.plat'] = ['Mon plat préféré…', 'My favourite dish…'];
D['q.qualite'] = ['Ce que j’apprécie chez quelqu’un…', 'What I value in someone…'];
D['q.fierte'] = ['Ce dont je suis fier(e)…', 'Something I’m proud of…'];
D['q.rdv'] = ['Mon premier rendez-vous idéal…', 'My ideal first date…'];
D['th.classique'] = ['Classique', 'Classic'];
D['th.nuit'] = ['Nuit d’Abidjan', 'Abidjan Night'];
D['th.or'] = ['Or royal', 'Royal gold'];
D['th.soleil'] = ['Soleil', 'Sunshine'];
D['th.lagune'] = ['Lagune', 'Lagoon'];
D['sty.title'] = ['Mon style', 'My style'];
D['sty.prompts'] = ['Questions signature', 'Signature questions'];
D['sty.promptsP'] = ['Réponds à jusqu’à 3 questions : ce sont de vrais sujets pour démarrer la conversation.', 'Answer up to 3 questions: they give people a real way to start a conversation.'];
D['sty.add'] = ['Ajouter une question', 'Add a question'];
D['sty.pick'] = ['Choisir une question', 'Choose a question'];
D['sty.answer'] = ['Ta réponse', 'Your answer'];
D['sty.remove'] = ['Retirer', 'Remove'];
D['sty.theme'] = ['Thème de profil', 'Profile theme'];
D['sty.themeP'] = ['Choisis l’ambiance de ta fiche. Les thèmes sont réservés à Premium.', 'Choose the mood of your profile. Themes are for Premium members.'];
D['sty.locked'] = ['Premium', 'Premium'];
D['sty.unlock'] = ['Débloquer les thèmes avec Premium', 'Unlock themes with Premium'];
D['sty.err'] = ['Enregistrement impossible. Réessaie.', 'Couldn’t save. Try again.'];
D['sty.errPremium'] = ['Ce thème demande un abonnement Premium actif.', 'This theme needs an active Premium subscription.'];
D['fiche.prompts'] = ['Questions', 'Questions'];
D['fiche.previewNote'] = ['Aperçu : c’est ainsi que les autres voient ton profil.', 'Preview: this is how others see your profile.'];
D['me.preview'] = ['Voir mon profil comme les autres', 'See my profile as others see it'];
D['fiche.communs'] = ['Points communs avec toi', 'In common with you'];
D['fiche.communsLang'] = ['Langues en commun : {x}', 'Languages in common: {x}'];
D['fiche.astro'] = ['Pour le fun : astro', 'Just for fun: astro'];
D['fiche.astroSigne'] = ['Signe : {s}', 'Sign: {s}'];
D['fiche.astroCompat'] = ["Signes qui s'entendent souvent bien avec {a} : {b}. Pour rire, pas pour décider.", "Signs that often get along well with {a}: {b}. For fun, not for deciding."];
D['signe.belier'] = ['Bélier', 'Aries'];
D['signe.taureau'] = ['Taureau', 'Taurus'];
D['signe.gemeaux'] = ['Gémeaux', 'Gemini'];
D['signe.cancer'] = ['Cancer', 'Cancer'];
D['signe.lion'] = ['Lion', 'Leo'];
D['signe.vierge'] = ['Vierge', 'Virgo'];
D['signe.balance'] = ['Balance', 'Libra'];
D['signe.scorpion'] = ['Scorpion', 'Scorpio'];
D['signe.sagittaire'] = ['Sagittaire', 'Sagittarius'];
D['signe.capricorne'] = ['Capricorne', 'Capricorn'];
D['signe.verseau'] = ['Verseau', 'Aquarius'];
D['signe.poissons'] = ['Poissons', 'Pisces'];
D['fiche.copied'] = ['Lien copié', 'Link copied'];
D['fiche.shareText'] = ['Découvre loveinfinity, des rencontres avec des profils vérifiés.', 'Discover loveinfinity, dating with verified profiles.'];
// Stories
D['st.title'] = ['Stories', 'Stories'];
D['st.add'] = ['Ma story', 'Your story'];
D['st.addP'] = ['Ajouter', 'Add'];
D['st.close'] = ['Fermer', 'Close'];
D['st.del'] = ['Supprimer', 'Delete'];
D['st.err'] = ['Envoi impossible. Réessaie.', 'Couldn’t upload. Try again.'];
D['st.limit'] = ['Limite de stories atteinte pour ton offre. Passe à une offre supérieure ou attends l’expiration.', 'Story limit reached for your plan. Upgrade or wait for one to expire.'];
D['st.sending'] = ['Envoi…', 'Uploading…'];
D['st.hint'] = ['Disparaît après 24 h', 'Disappears after 24 h'];
D['st.empty'] = ['Aucune story pour le moment. Publie la première !', 'No stories yet. Post the first one!'];
D['st.views'] = ['Vues', 'Views'];
D['st.viewsN.1'] = ['{n} vue', '{n} view'];
D['st.viewsN.n'] = ['{n} vues', '{n} views'];
D['st.seenBy'] = ['Vu par', 'Seen by'];
D['st.premiumSee'] = ['Découvre qui a vu ta story avec Essentiel ou Premium', 'See who viewed your story with Essential or Premium'];
D['st.noViews'] = ['Pas encore de vue.', 'No views yet.'];
D['st.errBig'] = ['Vidéo trop lourde (50 Mo maximum). Essaye un clip plus court ou filmé en 1080p.', 'Video too large (50 MB max). Try a shorter clip or shoot in 1080p.'];
D['st.errLong'] = ['Vidéo trop longue (60 secondes maximum).', 'Video too long (60 seconds max).'];
// Vidéo de plus de 60 s : on publie les 60 premières secondes, découpées dans le navigateur (lib/video.ts).
D['st.trimming'] = ['Découpage de la vidéo… {p} %', 'Trimming the video… {p} %'];
D['st.soundOn'] = ['Activer le son', 'Turn sound on'];
D['st.soundOff'] = ['Couper le son', 'Turn sound off'];
D['st.chooseT'] = ['Que veux-tu publier ?', 'What do you want to share?'];
D['st.chooseText'] = ['Un texte', 'A text'];
D['st.chooseMedia'] = ['Une photo ou une vidéo', 'A photo or a video'];
D['st.text'] = ['Story texte', 'Text story'];
D['st.textPh'] = ['Écris quelque chose…', 'Write something…'];
D['st.bg'] = ['Fond', 'Background'];
D['st.publish'] = ['Publier', 'Post'];
D['st.errContact'] = ['Pas de numéro, lien ou identifiant dans une story.', 'No phone number, link or handle in a story.'];
D['th.kente'] = ['Kente', 'Kente'];
D['th.bogolan'] = ['Bogolan', 'Bogolan'];
D['th.wax'] = ['Wax', 'Wax'];
D['th.gentleman'] = ['Gentleman', 'Gentleman'];
D['th.sahel'] = ['Sahel', 'Sahel'];
D['th.zellige'] = ['Zellige', 'Zellige'];
D['th.berbere'] = ['Berbère', 'Berber'];
D['th.vagues'] = ['Vagues', 'Waves'];
D['th.batik'] = ['Batik', 'Batik'];
D['th.pivoine'] = ['Pivoine', 'Peony'];
D['th.damas'] = ['Damas', 'Damask'];
D['th.emeraude'] = ['Émeraude', 'Emerald'];
D['th.mandala'] = ['Mandala', 'Mandala'];
D['th.premiumPill'] = ['Thème Premium', 'Premium theme'];
D['th.nudge'] = ['Passe Premium pour habiller ton profil comme celui-ci', 'Go Premium to style your profile like this one'];
D['chat.reply'] = ['Répondre', 'Reply'];
D['chat.copy'] = ['Copier', 'Copy'];
D['chat.copied'] = ['Copié', 'Copied'];
D['chat.del'] = ['Supprimer', 'Delete'];
D['chat.deleted'] = ['Message supprimé', 'Message deleted'];
D['chat.replyTo'] = ['Réponse à {name}', 'Replying to {name}'];
D['chat.me'] = ['Toi', 'You'];
D['chat.typing'] = ['{name} écrit…', '{name} is typing…'];
D['chat.online'] = ['En ligne', 'Online'];
D['chat.newMsgs'] = ['Nouveaux messages', 'New messages'];
D['chat.down'] = ['Aller au dernier message', 'Jump to latest'];
D['chat.failed'] = ['Non envoyé · Réessayer', 'Not sent · Retry'];
D['chat.sending'] = ['Envoi…', 'Sending…'];
D['chat.emoji'] = ['Emojis', 'Emojis'];
D['chat.edit'] = ['Modifier', 'Edit'];
D['chat.edited'] = ['modifié', 'edited'];
D['chat.editing'] = ['Modifier le message', 'Editing message'];
D['chat.cancelEdit'] = ['Annuler la modification', 'Cancel edit'];
D['chat.premiumOnly'] = ['Modifier ou supprimer un message envoyé est réservé aux membres Premium.', 'Editing or deleting a sent message is for Premium members.'];
D['chat.seePremium'] = ['Découvrir Premium', 'See Premium'];
D['e.premium'] = ['Cette action est réservée aux membres Premium.', 'This action is for Premium members only.'];
D['chat.cancelReply'] = ['Annuler la réponse', 'Cancel reply'];
D['chat.react'] = ['Réagir', 'React'];
D['chat.today'] = ['Aujourd’hui', 'Today'];
D['chat.yesterday'] = ['Hier', 'Yesterday'];
D['msgs.search'] = ['Rechercher une conversation', 'Search conversations'];
D['msgs.all'] = ['Tous', 'All'];
D['msgs.unread'] = ['Non lus', 'Unread'];
D['msgs.noResult'] = ['Aucune conversation ne correspond.', 'No conversation matches.'];
D['msgs.youPrefix'] = ['Toi : ', 'You: '];
D['chat.play'] = ['Écouter', 'Play'];
D['chat.pause'] = ['Pause', 'Pause'];
D['chat.audioErr'] = ['Indisponible', 'Unavailable'];
D['chat.photo'] = ['Photo envoyée', 'Photo sent'];
D['chat.addPhoto'] = ['Envoyer une photo', 'Send a photo'];
D['chat.rec'] = ['Message vocal', 'Voice message'];
D['chat.recStop'] = ['Envoyer le vocal', 'Send voice message'];
D['chat.recCancel'] = ['Annuler le vocal', 'Cancel voice message'];
D['chat.micDenied'] = ['Autorise le micro dans ton navigateur pour envoyer un vocal.', 'Allow the microphone in your browser to send a voice message.'];
D['chat.recording'] = ['Enregistrement…', 'Recording…'];
D['chat.photoBody'] = ['📷 Photo', '📷 Photo'];
D['chat.voiceBody'] = ['🎤 Vocal', '🎤 Voice'];
D['sty.themeSaved'] = ['Thème enregistré : il s’applique déjà à ton profil.', 'Theme saved: it’s already on your profile.'];
D['sty.preview'] = ['Aperçu de ton profil', 'Preview of your profile'];
D['badge.premium'] = ['Premium', 'Premium'];
D['me.styleT'] = ['Mon style', 'My style'];
D['me.styleOn'] = ['Tu es Premium : choisis un thème et réponds aux questions signature pour te démarquer.', 'You’re Premium: pick a theme and answer the signature questions to stand out.'];
D['me.styleOff'] = ['10 thèmes à motifs africains (Berbère, Zellige, Kente, Mandala…). Débloque-les avec Premium.', '10 African pattern themes (Berber, Zellige, Kente, Mandala…). Unlock them with Premium.'];
D['me.styleCta'] = ['Personnaliser mon profil', 'Customise my profile'];
D['me.styleCtaOff'] = ['Voir les thèmes', 'See the themes'];
D['me.subT'] = ['Ton abonnement', 'Your subscription'];
D['me.subFree'] = ['Tu es en plan gratuit. Passe à Essentiel ou Premium pour voir plus de profils et te démarquer.', 'You are on the free plan. Upgrade to Essential or Premium to see more profiles and stand out.'];
D['me.subActive'] = ['Plan {plan} actif jusqu’au {date}.', '{plan} plan active until {date}.'];
D['me.subGo'] = ['Choisir mon abonnement', 'Choose my subscription'];
D['me.subRenew'] = ['Renouveler mon abonnement', 'Renew my subscription'];
D['ab.enCours'] = ['En cours', 'Active'];
D['ab.jusquau'] = ['Jusqu’au', 'Until'];
D['ab.jours'] = ['{n} jours restants', '{n} days left'];
D['hp.totalPaid'] = ['Total payé', 'Total paid'];
D['hp.count'] = ['Paiements', 'Payments'];
D['hp.last'] = ['Dernier', 'Last'];
D['ed.secAbout'] = ['Présentation', 'About'];
D['ed.secLooking'] = ['Ce que je recherche', 'What I am looking for'];
D['ed.secLife'] = ['Mode de vie', 'Lifestyle'];
D['ed.secInterests'] = ['Centres d’intérêt (5 maximum)', 'Interests (up to 5)'];
D['ph.count'] = ['{n} / 6 photos', '{n} / 6 photos'];
D['ph.addFirst'] = ['Photo principale', 'Main photo'];
D['st.like'] = ['Liker {name}', 'Like {name}'];
D['st.liked'] = ['Liké', 'Liked'];
D['st.match'] = ['C’est un match avec {name} !', 'It’s a match with {name}!'];
D['st.see'] = ['Voir', 'See'];
// Vérification
D['vf.lvl1'] = ['Photos', 'Photos'];
D['vf.lvl1t'] = ['Nos équipes vérifient que tes photos sont réelles et nettes.', 'Our team checks that your photos are real and clear.'];
D['vf.lvl2'] = ['Selfie vidéo', 'Video selfie'];
D['vf.lvl2t'] = ['Une courte vidéo avec un geste au hasard prouve que c’est bien toi. Validée, elle débloque toute l’application : découverte, matchs et messages.', 'A short video with a random gesture proves it’s really you. Once approved, it unlocks the whole app: discovery, matches and messages.'];
D['vf.lvl3'] = ['Pièce d’identité', 'ID document'];
D['vf.lvl3t'] = ['Recto et verso de ta pièce, supprimée dès la décision. Tu obtiens le badge « Certifié », une visibilité prioritaire et 7 jours d’Essentiel offerts.', 'Front and back of your ID, deleted as soon as we decide. You get the « Certified » badge, priority visibility and 7 free days of Essential.'];
D['vf.n.photos'] = ['tes photos', 'your photos'];
D['vf.n.selfie'] = ['ton selfie vidéo', 'your video selfie'];
D['vf.n.document'] = ['ta pièce d’identité', 'your ID document'];
D['vf.d.none'] = ['sous 24 heures', 'within 24 hours'];
D['vf.d.lt1'] = ['moins d’une heure', 'less than an hour'];
D['vf.d.h'] = ['environ {n} h', 'about {n} h'];
D['vf.d.d'] = ['environ {n} jours', 'about {n} days'];
D['vf.s1'] = ['Ajouter au moins 3 photos', 'Add at least 3 photos'];
D['vf.s2'] = ['Écrire une présentation d’au moins 40 caractères', 'Write an intro of at least 40 characters'];
D['vf.s3'] = ['Indiquer ta profession', 'Add your job'];
D['vf.s4'] = ['Dire ce que tu recherches', 'Say what you’re looking for'];
D['vf.s5'] = ['Choisir au moins 3 centres d’intérêt', 'Pick at least 3 interests'];
D['vf.okT'] = ['Ton profil est validé', 'Your profile is approved'];
D['vf.okP'] = ['Bienvenue ! Tu peux découvrir des profils dès maintenant.', 'Welcome! You can start discovering profiles now.'];
D['vf.discover'] = ['Découvrir des profils', 'Discover profiles'];
D['vf.reviewT'] = ['Ton dossier est en cours d’examen', 'Your file is being reviewed'];
D['vf.r1'] = ['Dossier reçu', 'File received'];
D['vf.r1p'] = ['Nous avons bien reçu {x}.', 'We’ve received {x}.'];
D['vf.r2'] = ['Examen par notre équipe', 'Review by our team'];
D['vf.r2q'] = ['Tu es n° {n} sur {total} dans la file.', 'You’re number {n} of {total} in the queue.'];
D['vf.r2n'] = ['Ton dossier est le prochain à être examiné.', 'Your file is next in line.'];
D['vf.r3'] = ['Décision', 'Decision'];
D['vf.r3p'] = ['Cette page se met à jour toute seule dès que c’est décidé.', 'This page updates by itself as soon as we decide.'];
D['vf.delay'] = ['Délai habituel : {d}.', 'Usual delay: {d}.'];
D['vf.delayP'] = ['Tu peux fermer cette page : le statut sera à jour à ton retour.', 'You can close this page: the status will be up to date when you’re back.'];
D['vf.preview'] = ['Voir un aperçu des profils', 'Preview profiles'];
D['vf.waitT'] = ['Profite de l’attente', 'Make the most of the wait'];
D['vf.waitP'] = ['Un profil complet reçoit plus de likes. Termine-le pendant que nous vérifions.', 'A complete profile gets more likes. Finish it while we check.'];
D['vf.levels'] = ['Tes niveaux de vérification', 'Your verification levels'];
D['vf.verify'] = ['Vérifie ton profil', 'Verify your profile'];
D['vf.sub'] = ['La vidéo selfie (niveau 2) débloque toute l’application : découverte, matchs et messages. La pièce d’identité (niveau 3) donne le badge « Certifié », une visibilité prioritaire et 7 jours d’Essentiel offerts.', 'The video selfie (level 2) unlocks the whole app: discovery, matches and messages. The ID document (level 3) gives the « Certified » badge, priority visibility and 7 free days of Essential.'];
D['vf.pending'] = ['En cours de vérification.', 'Being checked.'];
D['vf.rejected'] = ['Refusé : {r}. Tu peux réessayer.', 'Declined: {r}. You can try again.'];
D['vf.noReason'] = ['raison non précisée', 'no reason given'];
D['vf.approved'] = ['Validé', 'Approved'];
D['vf.retry'] = ['Réessayer', 'Try again'];
D['vf.start'] = ['Commencer', 'Start'];
D['fu.finish'] = ['Terminer mon profil', 'Finish my profile'];
D['ce.codeTitle'] = ['Entre le code reçu par email', 'Enter the code we emailed you'];
D['ce.codeLabel'] = ['Code de confirmation', 'Confirmation code'];
D['ce.codeCta'] = ['Valider', 'Verify'];
D['ce.codeInvalid'] = ['Code incorrect ou expiré. Vérifie les chiffres du dernier email reçu, ou demande un nouveau code.', 'Incorrect or expired code. Check the digits in the latest email, or request a new code.'];
D['vf.needPhoto'] = ['Ajouter d’abord une photo', 'Add a photo first'];
D['vf.needPhotoT'] = ['La vidéo selfie est comparée à ta photo de profil : ajoute au moins une photo avant de la filmer.', 'Your selfie video is compared with your profile photo: add at least one photo before filming.'];
D['vf.blockPhoto'] = ['Il manque une photo : ton dossier ne peut pas être examiné tant que tu n’en as pas ajouté une. Ajoute-la maintenant, l’examen démarre dès qu’elle est là.', 'A photo is missing: your file cannot be reviewed until you add one. Add it now: the review starts as soon as it is there.'];
D['vf.addPhoto'] = ['Ajouter une photo', 'Add a photo'];
D['pf.known'] = ['Déjà précisé pendant ton inscription', 'Already given during sign-up'];
D['pf.edit'] = ['Modifier', 'Change'];
D['vf.footer'] = ['Ton compte sera activé dès que ta vidéo selfie sera validée (avec au moins une photo).', 'Your account will be activated as soon as your video selfie is approved (with at least one photo).'];
// Palier Certifié (niveau 3) proposé aux membres actifs niveau 2
D['vf.upT'] = ['Passe au niveau 3 : profil Certifié', 'Go to level 3: Certified profile'];
D['vf.upP'] = ['Badge « Certifié », visibilité prioritaire dans Découvrir, label Diaspora / séjour et 7 jours d’Essentiel offerts.', '« Certified » badge, priority visibility in Discover, Diaspora / trip label and 7 free days of Essential.'];
D['vf.upCta'] = ['Vérifier ma pièce d’identité', 'Verify my ID document'];
D['vf.dc.gift'] = ['🎁 7 jours d’Essentiel offerts à la validation de ta pièce.', '🎁 7 free days of Essential once your ID is approved.'];
D['vf.sf.unlock'] = ['Dès validation, tu accèdes à toute l’application : découverte, matchs et messages.', 'Once approved, you get the whole app: discovery, matches and messages.'];
// photos
D['vf.ph.t'] = ['Tes photos', 'Your photos'];
D['vf.ph.sub'] = ['2 minimum, 6 maximum. Visage visible, sans lunettes de soleil. Elles seront comparées à ta vidéo.', '2 minimum, 6 maximum. Face visible, no sunglasses. They’ll be compared with your video.'];
D['vf.ph.big'] = ['Une photo dépasse 8 Mo.', 'A photo is over 8 MB.'];
D['vf.ph.min'] = ['Ajoute au moins 2 photos.', 'Add at least 2 photos.'];
D['vf.ph.change'] = ['Changer les photos', 'Change photos'];
D['vf.ph.choose'] = ['Choisir mes photos', 'Choose my photos'];
D['vf.ph.send'] = ['Envoyer pour vérification', 'Send for review'];
D['vf.sending'] = ['Envoi…', 'Sending…'];
D['vf.sendErr'] = ['Envoi impossible. Réessaie.', 'Couldn’t send. Try again.'];
D['vf.tooMany'] = ['Trop d’essais aujourd’hui. Réessaie demain.', 'Too many attempts today. Try again tomorrow.'];
// selfie
D['vf.sf.t'] = ['Selfie vidéo', 'Video selfie'];
D['vf.sf.perm'] = ['Autorise la caméra et le micro pour continuer.', 'Allow the camera and microphone to continue.'];
D['vf.sf.busy'] = ['Une vérification est déjà en cours ou impossible pour le moment.', 'A check is already in progress or isn’t possible right now.'];
D['vf.notReceived'] = ['Nous n’avons pas reçu ta vidéo : recommence l’enregistrement.', 'We did not receive your video: record it again.'];
D['vf.r1None'] = ['Aucun élément reçu pour l’instant : recommence l’envoi.', 'Nothing received yet: send it again.'];
D['vf.sf.big'] = ['Vidéo trop lourde. Réessaie.', 'Video too large. Try again.'];
D['vf.sf.rec'] = ['Enregistrement… 4 secondes', 'Recording… 4 seconds'];
D['vf.sf.send'] = ['Envoyer', 'Send'];
D['vf.sf.redo'] = ['Refaire', 'Redo'];
D['vf.sf.review'] = ['Ta vidéo est prête. Tu peux l’envoyer ou la refaire.', 'Your video is ready. You can send it or redo it.'];
D['vf.sf.intro'] = ['Place ton visage dans l’ovale, puis appuie sur Commencer. L’enregistrement dure 4 secondes et s’arrête tout seul : fais le geste demandé pendant ce temps. La vidéo est supprimée après la décision.', 'Place your face in the oval, then tap Start. Recording lasts 4 seconds and stops by itself: do the requested gesture during that time. The video is deleted after the decision.'];
D['vf.sf.cam'] = ['Commencer', 'Start'];
D['vf.sf.go'] = ['Je fais le geste, j’enregistre', 'I do the gesture and record'];
D['vf.sf.stop'] = ['Terminer', 'Finish'];
D['vf.sf.sending'] = ['Envoi en cours…', 'Sending…'];
// gestes (stockés en français par la base)
D['v.Tourne lentement la tête vers la droite'] = ['Tourne lentement la tête vers la droite', 'Slowly turn your head to the right'];
D['v.Tourne lentement la tête vers la gauche'] = ['Tourne lentement la tête vers la gauche', 'Slowly turn your head to the left'];
D['v.Cligne deux fois des yeux'] = ['Cligne deux fois des yeux', 'Blink twice'];
D['v.Souris, puis lève la main droite'] = ['Souris, puis lève la main droite', 'Smile, then raise your right hand'];
D['v.Touche ton oreille gauche avec ta main droite'] = ['Touche ton oreille gauche avec ta main droite', 'Touch your left ear with your right hand'];
D['v.Dis ton prénom à voix haute'] = ['Dis ton prénom à voix haute', 'Say your first name out loud'];
// motifs de refus (affichés au membre)
D['v.Visage différent des photos'] = ['Visage différent des photos', 'Face doesn’t match the photos'];
D['v.Photo floue ou trop sombre'] = ['Photo floue ou trop sombre', 'Photo blurry or too dark'];
D['v.Geste demandé non réalisé'] = ['Geste demandé non réalisé', 'Requested gesture not performed'];
D['v.Verso manquant'] = ['Verso manquant', 'Back side missing'];
D['v.Document illisible ou expiré'] = ['Document illisible ou expiré', 'Document unreadable or expired'];
D['v.Visage non visible'] = ['Visage non visible', 'Face not visible'];
D['v.Contenu inapproprié'] = ['Contenu inapproprié', 'Inappropriate content'];
D['v.Photo qui n’est pas la tienne'] = ['Photo qui n’est pas la tienne', 'Photo isn’t yours'];
D['v.Vidéo floue ou trop sombre'] = ['Vidéo floue ou trop sombre', 'Video blurry or too dark'];
D['v.Nom ou âge différent du profil'] = ['Nom ou âge différent du profil', 'Name or age doesn’t match the profile'];
D['v.Autre'] = ['Autre', 'Other'];
// document
D['vf.dc.t'] = ['Pièce d’identité', 'ID document'];
D['vf.dc.type'] = ['Type de document', 'Document type'];
D['vf.dc.national_id'] = ['Carte nationale d’identité', 'National ID card'];
D['vf.dc.driver_license'] = ['Permis de conduire', 'Driving licence'];
D['vf.dc.passport'] = ['Passeport', 'Passport'];
D['vf.dc.rectoCard'] = ['Recto, côté photo', 'Front, photo side'];
D['vf.dc.rectoPass'] = ['Page photo du passeport', 'Passport photo page'];
D['vf.dc.verso'] = ['Verso', 'Back'];
D['vf.dc.tap'] = ['Touche pour photographier', 'Tap to take a photo'];
D['vf.dc.big'] = ['Une image dépasse 8 Mo.', 'An image is over 8 MB.'];
D['vf.dc.busy'] = ['Une vérification est déjà en cours.', 'A check is already in progress.'];
D['vf.dc.legible'] = ['Toutes les informations doivent être lisibles. Ton nom doit être identique à celui de ton profil.', 'All details must be readable. Your name must match your profile.'];
D['vf.dc.consent'] = ['J’accepte que ma pièce soit consultée uniquement pour confirmer mon identité, puis supprimée dès la décision.', 'I agree my document is viewed only to confirm my identity, then deleted as soon as a decision is made.'];
D['vf.dc.send'] = ['Envoyer', 'Send'];
// Messages d'erreur des API
D['err.login'] = ['Connecte-toi pour continuer.', 'Sign in to continue.'];
D['err.badreq'] = ['Requête invalide.', 'Invalid request.'];
D['err.likes'] = ['Tu as utilisé tes 5 likes du jour. Reviens demain ou passe à un abonnement.', 'You’ve used your 5 likes for today. Come back tomorrow or upgrade.'];
D['err.verifmsg'] = ['Vérifie ton selfie vidéo pour pouvoir écrire un message.', 'Verify your video selfie to be able to message.'];
D['err.inactive'] = ['Ton compte n’est pas encore activé.', 'Your account isn’t activated yet.'];
D['err.notActive'] = ['Cette action nécessite un compte actif.', 'This action requires an active account.'];
D['err.gone'] = ['Ce profil n’est plus disponible.', 'This profile is no longer available.'];
D['err.step'] = ['Étape inconnue.', 'Unknown step.'];
D['err.fields'] = ['Vérifie les champs du formulaire.', 'Check the form fields.'];
D['err.save'] = ['Enregistrement impossible. Réessaie.', 'Couldn’t save. Try again.'];
D['err.plan'] = ['Offre introuvable.', 'Plan not found.'];
D['err.pay'] = ['Paiement indisponible. Réessaie.', 'Payment unavailable. Try again.'];
D['err.payDown'] = ['Le service de paiement ne répond pas. Réessaie dans un instant.', 'The payment service isn’t responding. Try again in a moment.'];
D['err.signupFields'] = ['Vérifie ton email, ton mot de passe et les conditions.', 'Check your email, password and the terms.'];
D['err.fast'] = ['Un instant, puis réessaie.', 'One moment, then try again.'];
D['err.tooMany'] = ['Trop d’essais. Réessaie dans une heure.', 'Too many attempts. Try again in an hour.'];
D['err.pwd'] = ['Mot de passe : 8 caractères minimum, avec une lettre et un chiffre.', 'Password: at least 8 characters, with a letter and a number.'];
D['err.email'] = ['Cette adresse email ne peut pas être utilisée. Essaie-en une autre.', 'This email address can’t be used. Try another one.'];
D['err.captcha'] = ['Vérification anti-robot échouée. Réessaie.', 'Anti-bot check failed. Try again.'];
D['err.signup'] = ['Inscription impossible pour le moment. Réessaie.', 'Sign-up isn’t possible right now. Try again.'];
D['err.confirm'] = ['Confirme d’abord ton email.', 'Confirm your email first.'];
D['err.phone'] = ['Numéro invalide.', 'Invalid number.'];
D['err.phoneCountry'] = ['Ce numéro n’est pas valide pour ce pays.', 'This number isn’t valid for this country.'];
D['err.phoneBlocked'] = ['Ce numéro ne peut pas être utilisé.', 'This number can’t be used.'];
D['err.phoneUsed'] = ['Ce numéro est déjà utilisé. Connecte-toi ou réinitialise ton mot de passe.', 'This number is already in use. Sign in or reset your password.'];
D['nf.t'] = ['Cette page n’existe pas', 'This page doesn’t exist'];
D['nf.p'] = ['Le lien est peut-être incorrect, ou la page a été déplacée.', 'The link may be wrong, or the page has moved.'];
D['nf.home'] = ['Retour à l’accueil', 'Back to home'];
D['nf.app'] = ['Découvrir des profils', 'Discover profiles'];
// Gestion des matchs et pause
D['chat.unmatch'] = ['Défaire le match avec {name}', 'Unmatch from {name}'];
D['chat.unmatchAsk'] = ['Les messages seront supprimés pour vous deux. Confirmer ?', 'Messages will be deleted for both of you. Confirm?'];
D['chat.unmatchYes'] = ['Oui, défaire le match', 'Yes, unmatch'];
D['chat.unmatched'] = ['Le match avec {name} a été défait.', 'You unmatched from {name}.'];
D['set.pauseT'] = ['Mettre mon profil en pause', 'Pause my profile'];
D['set.pauseP'] = ['Tu n’apparais plus dans Découvrir, les Likes et les Stories. Tes matchs et conversations restent actifs.', 'You no longer appear in Discover, Likes and Stories. Your matches and chats stay active.'];
D['set.pauseOn'] = ['Profil en pause', 'Profile paused'];
D['set.pauseOff'] = ['Profil visible', 'Profile visible'];
D['set.pauseBtnOn'] = ['Remettre mon profil en ligne', 'Put my profile back online'];
D['set.pauseBtnOff'] = ['Mettre en pause', 'Pause'];
D['set.blockedT'] = ['Personnes bloquées', 'Blocked people'];
D['set.blockedP'] = ['Gère les profils que tu as bloqués.', 'Manage the profiles you’ve blocked.'];
D['set.blockedOpen'] = ['Voir la liste', 'View list'];
D['blk.empty'] = ['Tu n’as bloqué personne.', 'You haven’t blocked anyone.'];
D['blk.unblock'] = ['Débloquer', 'Unblock'];
D['blk.done'] = ['Débloqué', 'Unblocked'];
D['blk.note'] = ['Débloquer ne recrée pas de match : la personne pourra de nouveau apparaître dans Découvrir.', 'Unblocking doesn’t restore a match: the person may appear in Discover again.'];
D['e.contact'] = ['Pour ta sécurité, les numéros, liens et réseaux sociaux ne sont autorisés qu’après quelques échanges.', 'For your safety, phone numbers, links and social handles are only allowed after a few messages.'];
D['e.scam'] = ['Ce message n’est pas autorisé : les demandes d’argent ou de crypto sont interdites.', 'This message isn’t allowed: requests for money or crypto are prohibited.'];
D['chat.live'] = ['En ligne', 'Live'];
// Gestion des photos
D['ph.addBtn'] = ['Ajouter une photo', 'Add a photo'];
D['ph.left'] = ['Déplacer vers la gauche', 'Move left'];
D['ph.right'] = ['Déplacer vers la droite', 'Move right'];
D['ph.del'] = ['Supprimer la photo', 'Delete photo'];
D['ph.main'] = ['Principale', 'Main'];
D['ph.pending'] = ['En attente', 'Pending'];
D['ph.pendingP'] = ['Les nouvelles photos sont visibles par les autres après validation de notre équipe (en général sous 24 h). Toi, tu les vois déjà.', 'New photos become visible to others once our team approves them (usually within 24 h). You can already see them.'];
D['ph.min'] = ['Garde au moins 2 photos validées.', 'Keep at least 2 approved photos.'];
D['ph.max'] = ['6 photos maximum.', '6 photos maximum.'];
D['ph.err'] = ['Action impossible. Réessaie.', 'Couldn’t do that. Try again.'];
D['ph.hint'] = ['La première photo est celle qu’on voit en premier.', 'The first photo is the one people see first.'];
// Filtres avancés, boost, vue anonyme
D['flt.close'] = ['Fermer les filtres', 'Close filters'];
D['pf.country'] = ['Pays', 'Country'];
D['pf.cityPh'] = ['Ex. Abidjan, Paris, Montréal…', 'E.g. Abidjan, Paris, Montreal…'];
D['pf.jobOtherPh'] = ['Précise ta profession', 'Specify your profession'];
D['flt.country'] = ['Pays', 'Country'];
D['flt.allCountries'] = ['Tous les pays', 'All countries'];
D['ed.place'] = ['Où tu vis', 'Where you live'];
D['ed.placeSave'] = ['Enregistrer mon lieu', 'Save my location'];
D['ed.placeOk'] = ['Lieu mis à jour.', 'Location updated.'];
D['flt.adv'] = ['Filtres avancés', 'Advanced filters'];
D['flt.advLock'] = ['Réservés aux abonnés', 'Subscribers only'];
D['flt.advUnlock'] = ['Débloquer avec Essentiel', 'Unlock with Essential'];
D['flt.height'] = ['Taille (cm)', 'Height (cm)'];
D['flt.studies'] = ['Études', 'Studies'];
D['flt.workStatus'] = ['Situation pro', 'Work status'];
D['flt.kids'] = ['Enfants', 'Children'];
D['flt.religion'] = ['Religion', 'Religion'];
D['flt.verified'] = ['Profils vérifiés (selfie ou plus)', 'Verified profiles (selfie or higher)'];
D['boost.t'] = ['Boost', 'Boost'];
D['boost.p'] = ['Passe en tête de la découverte pendant 30 minutes. Un boost par semaine.', 'Go to the top of discovery for 30 minutes. One boost per week.'];
D['boost.go'] = ['Booster mon profil', 'Boost my profile'];
D['boost.active'] = ['Boost actif jusqu’à {time}', 'Boost active until {time}'];
D['boost.next'] = ['Prochain boost possible le {date}', 'Next boost available on {date}'];
D['boost.lock'] = ['Disponible avec Premium', 'Available with Premium'];
D['boost.err'] = ['Boost impossible pour le moment.', 'Can’t boost right now.'];
D['set.anonT'] = ['Vue anonyme des stories', 'Anonymous story viewing'];
D['set.anonP'] = ['Regarde les stories des autres sans apparaître dans leur liste de vues. Premium.', 'Watch other people’s stories without appearing in their viewers list. Premium.'];
D['set.anonOn'] = ['Désactiver', 'Turn off'];
D['set.anonOff'] = ['Activer', 'Turn on'];
D['set.anonLock'] = ['Débloquer avec Essentiel', 'Unlock with Essential'];
D['set.presenceT'] = ['Présence en ligne', 'Online presence'];
D['set.presenceP'] = ['Montre aux autres membres un point vert quand tu es sur l’app en ce moment.', 'Shows other members a green dot when you’re currently on the app.'];
D['set.presenceOn'] = ['Visible', 'Visible'];
D['set.presenceOff'] = ['Masquée', 'Hidden'];
D['set.presenceBtnOn'] = ['Rendre visible', 'Make visible'];
D['set.presenceBtnOff'] = ['Masquer', 'Hide'];

D['pk.title'] = ['Choisir mon abonnement', 'Choose my subscription'];
D['pk.plan'] = ['Offre', 'Plan'];
D['pk.duration'] = ['Durée', 'Duration'];
D['pk.from'] = ['dès {n} FCFA / mois', 'from {n} FCFA / month'];
D['pk.best'] = ['Meilleure offre', 'Best offer'];
D['pk.months.1'] = ['{n} mois', '{n} month'];
D['pk.months.n'] = ['{n} mois', '{n} months'];
D['pk.perMonth'] = ['/ mois', '/ month'];
D['pk.save'] = ['Économise {n} %', 'Save {n}%'];
D['pk.noCommit'] = ['Sans engagement', 'No commitment'];
D['pk.promo'] = ['Code promo', 'Promo code'];
D['pk.promoPh'] = ['Entre ton code', 'Enter your code'];
D['pk.promoOk'] = ['Code appliqué : −{n} %', 'Code applied: −{n}%'];
D['pk.promoKo'] = ['Ce code n’est pas valide', 'This code is not valid'];
D['pk.total'] = ['Total à payer', 'Total to pay'];
D['pk.go'] = ['Payer · {plan}', 'Pay · {plan}'];
D['pk.renew'] = ['Renouveler · {plan}', 'Renew · {plan}'];
D['pk.local'] = ['Paiements locaux et internationaux', 'Local and international payments'];
D['pk.intl'] = ['Paiements internationaux', 'International payments'];
D['pk.note'] = ['Sans renouvellement automatique.', 'No automatic renewal.'];
D['pk.payee'] = ['Paiement encaissé par MonWe Infinity LLC, éditeur de loveinfinity.', 'Payment collected by MonWe Infinity LLC, publisher of loveinfinity.'];
D['ab.trust1'] = ['Sans prélèvement automatique', 'No auto-renewal'];
D['ab.trust2'] = ['Mobile Money & Carte', 'Mobile Money & Card'];
D['ab.trust3'] = ['Jours restants cumulés', 'Remaining days kept'];
D['pk.popular'] = ['Le plus choisi', 'Most popular'];
D['pk.fromDev'] = ['dès {amount} / mois', 'from {amount} / month'];
D['pk.upgrade'] = ['Passer à {plan}', 'Upgrade to {plan}'];
D['pk.promoToggle'] = ['J’ai un code promo', 'I have a promo code'];
D['pk.savedAmount'] = ['−{amount} économisés', '{amount} saved'];
D['pk.keepDays'] = ['Tes jours restants sont conservés et ajoutés à la nouvelle durée.', 'Your remaining days are kept and added to the new duration.'];
D['pk.essTag'] = ['Pour matcher sans limite', 'Match without limits'];
D['pk.premTag'] = ['Visibilité & avantages VIP', 'VIP visibility & perks'];
D['pk.e1'] = ['Likes illimités', 'Unlimited likes'];
D['pk.e2'] = ['Filtres avancés', 'Advanced filters'];
D['pk.e3'] = ['Annuler un swipe', 'Undo a swipe'];
D['pk.e4'] = ['5 stories & qui les a vues', '5 stories & viewers'];
D['pk.p1'] = ['Voir qui t’a liké', 'See who liked you'];
D['pk.p2'] = ['1 Boost / semaine', '1 Boost / week'];
D['pk.p3'] = ['Thèmes exclusifs & badge', 'Exclusive themes & badge'];
D['pk.p4'] = ['Modifier / supprimer tes messages', 'Edit / delete messages'];
D['pk.p5'] = ['10 stories & vue anonyme', '10 stories & anonymous view'];
D['pk.p6'] = ['Tous les avantages Essentiel', 'Everything in Essential'];
D['nav.vip'] = ['VIP', 'VIP'];
D['vip.title'] = ['Sélection VIP', 'VIP selection'];
D['vip.intro'] = ['Les profils les plus fiables : identité vérifiée et membres Premium, choisis pour toi.', 'The most trusted profiles: ID-verified and Premium members, picked for you.'];
D['vip.tag'] = ['VIP', 'VIP'];
D['vip.locked'] = ['Verrouillé', 'Locked'];
D['vip.tapUnlock'] = ['Appuie pour déverrouiller', 'Tap to unlock'];
D['vip.idOk'] = ['Identité vérifiée', 'ID verified'];
D['vip.banner.1'] = ['1 profil VIP t’attend', '1 VIP profile is waiting for you'];
D['vip.banner.n'] = ['{n} profils VIP t’attendent', '{n} VIP profiles are waiting for you'];
D['vip.bannerP'] = ['Passe Premium pour voir leurs photos et les liker en un geste.', 'Go Premium to see their photos and like them in one tap.'];
D['vip.unlock'] = ['Déverrouiller avec Premium', 'Unlock with Premium'];
D['vip.emptyT'] = ['Pas de profil VIP pour le moment', 'No VIP profile right now'];
D['vip.emptyCta'] = ['Découvrir des profils', 'Discover profiles'];
D['vip.emptyPrem'] = ['Voir ce qu’apporte Premium', 'See what Premium offers'];
D['vip.emptyP'] = ['De nouveaux profils vérifiés arrivent chaque jour. Reviens bientôt.', 'New verified profiles arrive every day. Come back soon.'];
D['likes.keepSwiping'] = ['Continuer à découvrir', 'Keep discovering'];
D['c.or'] = ['ou', 'or'];
D['off.sub'] = ['Une question ? Aide, sécurité et signalement', 'A question? Help, safety and reporting'];
D['off.verified'] = ['Compte officiel', 'Official account'];
D['me.missing'] = ['Pour atteindre 100 % :', 'To reach 100%:'];
D['me.m.photos'] = ['Ajoute {n} photo(s) de plus', 'Add {n} more photo(s)'];
D['me.m.bio'] = ['Écris ta présentation', 'Write your bio'];
D['me.m.job'] = ['Indique ton métier', 'Add your job'];
D['me.m.workStatus'] = ['Indique ta situation professionnelle', 'Add your work status'];
D['me.m.height'] = ['Indique ta taille', 'Add your height'];
D['me.m.studies'] = ['Indique tes études', 'Add your studies'];
D['me.m.langs'] = ['Ajoute tes langues', 'Add your languages'];
D['me.m.interests'] = ['Choisis au moins 3 centres d’intérêt', 'Pick at least 3 interests'];
D['me.m.verify'] = ['Fais vérifier ton identité', 'Get your ID verified'];
D['pile.undo'] = ['Revenir au profil précédent', 'Go back to the previous profile'];
D['pile.undoLock'] = ['Retour en arrière (Essentiel)', 'Go back (Essential)'];
D['pile.undoErr'] = ['Impossible de revenir en arrière.', 'Can’t go back.'];
D['pile.undoMatch'] = ['C’est déjà un match : impossible d’annuler.', 'It’s already a match: can’t undo.'];
D['pile.boost'] = ['Boost', 'Boost'];
D['pile.boostWait'] = ['Boost utilisé', 'Boost used'];
D['pile.boostOn'] = ['Boost jusqu’à {time}', 'Boost until {time}'];

// Tutoriel d'accueil
D['tu.skip'] = ['Passer', 'Skip'];
D['tu.next'] = ['Suivant', 'Next'];
D['tu.start'] = ['Commencer', 'Get started'];
D['tu.step'] = ['Étape {n} sur {total}', 'Step {n} of {total}'];
D['tu.1t'] = ['Bienvenue sur loveinfinity', 'Welcome to loveinfinity'];
D['tu.1p'] = ['Ici, tous les profils sont vérifiés. Je te montre les fonctions en une minute : touche Suivant.', 'All profiles here are verified. Let me show you the features in a minute: tap Next.'];
D['tu.6t'] = ['Ta sécurité', 'Your safety'];
D['tu.6p'] = ['Quelques règles simples pour rencontrer en confiance.', 'A few simple rules to meet with confidence.'];
D['tu.6a'] = ['N’envoie jamais d’argent, de crypto ni de carte cadeau, même pour une urgence.', 'Never send money, crypto or gift cards, even for an emergency.'];
D['tu.6b'] = ['Ne partage ni mot de passe, ni code reçu par SMS, ni photo de tes documents.', 'Never share a password, an SMS code or a photo of your documents.'];
D['tu.6c'] = ['Pour un premier rendez-vous : un lieu public, et préviens un proche.', 'For a first date: a public place, and tell someone close to you.'];
D['tu.6d'] = ['Un comportement suspect ? Signale ou bloque depuis la conversation.', 'Suspicious behaviour? Report or block from the conversation.'];
D['tu.redo'] = ['Revoir le tutoriel', 'Replay the tutorial'];

// Guide « Découvrir l'app » (feuille bienvenue + parcours en 8 étapes, carte « Ton parcours » de /moi)
D['guide.title'] = ['Découvrir l’app avec {name}', 'Discover the app with {name}'];
D['guide.sub'] = ['Voici les six endroits à connaître, et les huit étapes qui débloquent tout le reste. Chaque étape faite est cochée.', 'Here are the six places to know, and the eight steps that unlock everything else. Each step you complete is checked off.'];
D['guide.progress'] = ['{n} sur {total} étapes faites', '{n} of {total} steps done'];
D['guide.mapT'] = ['L’app en six cartes', 'The app in six cards'];
D['guide.stepsT'] = ['Ton parcours', 'Your journey'];
D['guide.next'] = ['C’est la prochaine', 'This is next'];
D['guide.go'] = ['Aller', 'Go'];
D['guide.close'] = ['Fermer', 'Close'];
D['guide.later'] = ['Plus tard', 'Later'];
D['guide.done'] = ['Continuer', 'Continue'];
D['guide.continue'] = ['Reprendre le guide', 'Resume the guide'];
D['guide.reopen'] = ['Revoir le guide', 'Replay the guide'];
D['guide.c.discover.t'] = ['Découvrir', 'Discover'];
D['guide.c.discover.p'] = ['Les profils à rencontrer : like ou passe, 5 likes offerts par jour.', 'Profiles to meet: like or pass, 5 free likes a day.'];
D['guide.c.fil.t'] = ['Le Fil', 'The Feed'];
D['guide.c.fil.p'] = ['Stories de 24 h et posts : on te découvre, et on t’envoie des cadeaux.', '24 h stories and posts: people discover you, and send you gifts.'];
D['guide.c.likes.t'] = ['Likes', 'Likes'];
D['guide.c.likes.p'] = ['Qui t’a liké, et les cadeaux d’attention que tu reçois.', 'Who liked you, and the attention gifts you receive.'];
D['guide.c.msgs.t'] = ['Messages', 'Messages'];
D['guide.c.msgs.p'] = ['Tes matchs et tes conversations. Un cadeau met ton message en avant.', 'Your matches and conversations. A gift puts your message first.'];
D['guide.c.me.t'] = ['Portefeuille', 'Wallet'];
D['guide.c.me.p'] = ['Recharge par Mobile Money, solde, cadeaux reçus et retraits dès 10 000 FCFA.', 'Top up via Mobile Money, balance, gifts received and withdrawals from 10,000 FCFA.'];
D['guide.c.amb.t'] = ['Ambassadeur', 'Ambassador'];
D['guide.c.amb.p'] = ['50 FCFA par inscription vérifiée et 5 % sur le premier abonnement de tes filleuls.', '50 FCFA per verified signup and 5 % on your referrals’ first subscription.'];
D['guide.s.profil.t'] = ['Complète ton profil', 'Complete your profile'];
D['guide.s.profil.p'] = ['3 photos et une bio : les profils complets sont les plus vus.', '3 photos and a bio: complete profiles get seen most.'];
D['guide.s.certifie.t'] = ['Certifie ton identité', 'Certify your identity'];
D['guide.s.certifie.p'] = ['Pièce d’identité : badge « Certifié », visibilité prioritaire et 7 jours d’Essentiel offerts. Requis pour retirer tes gains.', 'ID document: « Certified » badge, priority visibility and 7 free days of Essential. Required to withdraw your earnings.'];
D['guide.s.like.t'] = ['Like ton premier profil', 'Like your first profile'];
D['guide.s.like.p'] = ['Si c’est réciproque, la conversation s’ouvre.', 'If it’s mutual, the conversation opens.'];
D['guide.s.story.t'] = ['Publie une story ou un post', 'Post a story or a post'];
D['guide.s.story.p'] = ['Le Fil, c’est là que les membres te découvrent.', 'The Feed is where members discover you.'];
D['guide.s.message.t'] = ['Écris à un match', 'Message a match'];
D['guide.s.message.p'] = ['Un mot suffit pour lancer la conversation.', 'A few words are enough to start the conversation.'];
D['guide.s.cadeau.t'] = ['Offre ton premier cadeau', 'Send your first gift'];
D['guide.s.cadeau.p'] = ['Dès 50 FCFA : un cadeau met en avant, il n’achète rien.', 'From 50 FCFA: a gift puts you first, it buys nothing.'];
D['guide.s.amb.t'] = ['Candidate au programme ambassadeur', 'Apply to the ambassador programme'];
D['guide.s.amb.p'] = ['50 FCFA par inscription vérifiée, 5 % sur le premier abonnement de tes filleuls.', '50 FCFA per verified signup, 5 % on your referrals’ first subscription.'];
D['guide.s.abo.t'] = ['Passe Premium', 'Go Premium'];
D['guide.s.abo.p'] = ['Likes illimités, profil mis en avant et vois qui t’a liké. Sans prélèvement automatique.', 'Unlimited likes, a boosted profile and see who liked you. No automatic withdrawal.'];

// Mises en garde dans les conversations
D['ch.tipT'] = ['Reste prudent·e', 'Stay careful'];
D['ch.tipP'] = ['N’envoie jamais d’argent ni de codes reçus par SMS, et ne clique pas sur des liens inconnus. Pour un rendez-vous, choisis un lieu public.', 'Never send money or SMS codes, and don’t click unknown links. For a date, choose a public place.'];
D['ch.tipMore'] = ['Conseils de sécurité', 'Safety tips'];
D['ch.tipOk'] = ['J’ai compris', 'Got it'];

// Invitations à s'abonner
D['up.likesT'] = ['Tu as utilisé tes likes du jour', 'You’ve used today’s likes'];
D['up.likesP'] = ['Passe à Essentiel pour liker sans limite et continuer à rencontrer tout de suite.', 'Go Essential to like without limits and keep meeting people right now.'];
D['up.cardT'] = ['Rencontre plus vite avec un abonnement', 'Meet people faster with a subscription'];
D['up.freeA'] = ['Essentiel : likes illimités, filtres avancés, retour en arrière.', 'Essential: unlimited likes, advanced filters, go back.'];
D['up.freeB'] = ['Premium : vois qui t’a liké et passe en tête de la découverte.', 'Premium: see who liked you and get to the top of discovery.'];
D['up.from'] = ['À partir de {prix} FCFA / mois', 'From {prix} FCFA / month'];
D['up.essT'] = ['Passe Premium pour te démarquer', 'Go Premium to stand out'];
D['up.essA'] = ['Vois qui t’a liké et like en retour pour matcher tout de suite.', 'See who liked you and like back to match right away.'];
D['up.essB'] = ['Boost chaque semaine : ton profil en tête de la découverte.', 'Weekly boost: your profile at the top of discovery.'];
D['up.cta'] = ['Voir les offres', 'See plans'];
D['up.later'] = ['Plus tard', 'Later'];
D['up.revenir'] = ['Revenir demain', 'Come back tomorrow'];
D['up.demain'] = ['Tes 5 likes gratuits reviennent demain.', 'Your 5 free likes come back tomorrow.'];
D['up.fil'] = ['Publier sur le Fil', 'Post on the Feed'];
D['up.filP'] = ['Gratuit : 3 posts actifs à la fois, visibles 7 jours. Sans toucher à tes likes.', 'Free: 3 active posts at a time, visible for 7 days. Your likes stay untouched.'];
D['up.tip'] = ['Essentiel : likes illimités', 'Essential: unlimited likes'];

D['tu.sStoriesT'] = ['Les stories', 'Stories'];
D['tu.sStoriesP'] = ['Photo, vidéo de 60 s ou texte qui dure 24 h. Touche une story pour la regarder, le + pour publier la tienne.', 'A photo, 60 s video or text that lasts 24 h. Tap a story to watch it, the + to post yours.'];
D['tu.sFiltresT'] = ['Les filtres', 'Filters'];
D['tu.sFiltresP'] = ['Affine par âge, pays, ville et intention. Les filtres avancés (taille, études, religion…) sont inclus dans Essentiel et Premium.', 'Refine by age, country, city and intention. Advanced filters (height, studies, religion…) are included in Essential and Premium.'];
D['tu.sBoostT'] = ['Le boost', 'Boost'];
D['tu.sBoostP'] = ['Ton profil passe en tête de la découverte pendant 30 minutes, une fois par semaine. Réservé à Premium.', 'Your profile goes to the top of discovery for 30 minutes, once a week. Premium only.'];
D['tu.sCarteT'] = ['Les profils', 'Profiles'];
D['tu.sCarteP'] = ['Touche la photo pour voir le profil complet, ou les côtés de la photo pour passer à la suivante. Tu peux aussi glisser la carte.', 'Tap the photo to see the full profile, or the sides to go to the next photo. You can also swipe the card.'];
D['tu.sActionsT'] = ['Tes actions', 'Your actions'];
D['tu.sActionsP'] = ['La croix passe, la bulle écrit un message, le cœur like. La flèche annule ton dernier choix (Essentiel et Premium).', 'The cross passes, the bubble writes a message, the heart likes. The arrow undoes your last choice (Essential and Premium).'];
D['tu.sResteT'] = ['Tes likes du jour', 'Your likes today'];
D['tu.sResteP'] = ['En gratuit, tu as 5 likes par jour. Avec Essentiel ou Premium, ils sont illimités.', 'On the free plan you get 5 likes a day. With Essential or Premium they are unlimited.'];
D['tu.sLikesT'] = ['Likes', 'Likes'];
D['tu.sLikesP'] = ['Les personnes qui t’ont liké. Avec Premium, tu vois qui c’est et tu peux liker en retour pour matcher tout de suite.', 'The people who liked you. With Premium you see who they are and can like back to match right away.'];
D['tu.sVipT'] = ['VIP', 'VIP'];
D['tu.sVipP'] = ['Une sélection de profils très vérifiés. Avec Premium, tu ouvres leur fiche complète.', 'A selection of highly verified profiles. With Premium you open their full profile.'];
D['tu.sMatchsT'] = ['Messages', 'Messages'];
D['tu.sMatchsP'] = ['Tes matchs et tes conversations. Une pastille t’indique les messages non lus.', 'Your matches and conversations. A badge shows unread messages.'];
D['tu.sMoiT'] = ['Ton profil', 'Your profile'];
D['tu.sMoiP'] = ['Ta photo principale, tes infos et tes badges. Un profil complet reçoit plus de likes. L’abonnement et les réglages sont dans Moi.', 'Your main photo, details and badges. A complete profile gets more likes. Subscription and settings are under Me.'];
D['tu.sFilBasculeT'] = ['Le Fil', 'The Feed'];
D['tu.sFilBasculeP'] = ['Découvrir, ce sont les cartes. Le Fil, ce sont les photos et vidéos des membres. Touche Fil pour l’ouvrir.', 'Discover is the cards. The Feed is members’ photos and videos. Tap Feed to open it.'];
D['tu.sFilT'] = ['Ton Fil', 'Your feed'];
D['tu.sFilP'] = ['Fais défiler les posts du haut vers le bas. Un geste pour aimer, un autre pour écrire.', 'Scroll posts top to bottom. One tap to like, one to write.'];
D['tu.clic'] = ['Touche l’élément en surbrillance pour y aller.', 'Tap the highlighted item to go there.'];

// Sorties (rendez-vous)
D['so.btn'] = ['Proposer une sortie', 'Suggest an outing'];
D['so.title'] = ['Proposer une sortie', 'Suggest an outing'];
D['so.hint'] = ['Choisis un lieu public et fréquenté. Tu pourras partager les détails avec un proche une fois la sortie acceptée.', 'Pick a busy public place. You can share the details with someone close to you once the outing is accepted.'];
D['so.type.cafe'] = ['Café', 'Coffee'];
D['so.type.restaurant'] = ['Restaurant', 'Restaurant'];
D['so.type.bar'] = ['Bar', 'Bar'];
D['so.type.balade'] = ['Balade', 'Walk'];
D['so.type.evenement'] = ['Événement', 'Event'];
D['so.type.autre'] = ['Autre', 'Other'];
D['so.kind'] = ['Type de sortie', 'Type of outing'];
D['so.place'] = ['Lieu', 'Place'];
D['so.placePh'] = ['Ex. : Café du coin, Cocody', 'E.g. The corner café, Cocody'];
D['so.when'] = ['Quand', 'When'];
D['so.note'] = ['Un mot (facultatif)', 'A note (optional)'];
D['so.notePh'] = ['Ex. : j’ai deux invitations pour le concert de samedi', 'E.g. I have two invitations for Saturday’s concert'];
D['so.send'] = ['Envoyer la proposition', 'Send the suggestion'];
D['so.accept'] = ['Accepter', 'Accept'];
D['so.decline'] = ['Refuser', 'Decline'];
D['so.cancel'] = ['Annuler la sortie', 'Cancel the outing'];
D['so.pendingMe'] = ['En attente de {name}', 'Waiting for {name}'];
D['so.pendingThem'] = ['{name} te propose une sortie', '{name} suggests an outing'];
D['so.accepted'] = ['Sortie confirmée', 'Outing confirmed'];
D['so.share'] = ['Prévenir un proche', 'Tell someone close'];
D['so.shareMsg'] = ['Bonjour, je retrouve {name} (profil vérifié sur loveinfinity) le {date} à {time} : {lieu}. Je te donne des nouvelles après.', 'Hi, I’m meeting {name} (verified profile on loveinfinity) on {date} at {time}: {lieu}. I’ll message you afterwards.'];
D['so.checkT'] = ['Comment s’est passé ton rendez-vous ?', 'How did your date go?'];
D['so.checkOk'] = ['Tout va bien', 'All good'];
D['so.checkHelp'] = ['J’ai besoin d’aide', 'I need help'];
D['so.okThanks'] = ['Merci pour ta réponse, content que tout se soit bien passé.', 'Thanks for letting us know, glad it went well.'];
D['so.helpT'] = ['Mets-toi en sécurité', 'Get to safety'];
D['so.helpP'] = ['Rends-toi dans un lieu fréquenté, appelle un proche ou les secours de ton pays. Tu peux bloquer ou signaler la personne depuis le menu de la conversation.', 'Move to a busy place, call someone you trust or your local emergency services. You can block or report the person from the conversation menu.'];
D['so.ended'] = ['Sortie passée', 'Past outing'];
D['e.soDate'] = ['Choisis une date au moins 30 minutes à l’avance.', 'Pick a date at least 30 minutes ahead.'];
D['e.soDup'] = ['Une proposition est déjà en attente dans cette conversation.', 'A suggestion is already pending in this conversation.'];
D['e.soData'] = ['Vérifie le type, le lieu (3 à 120 caractères) et la date.', 'Check the type, the place (3 to 120 characters) and the date.'];
D['e.soDone'] = ['Cette sortie n’est plus modifiable.', 'This outing can no longer be changed.'];
D['so.autoProposed'] = ['📅 Sortie proposée', '📅 Outing suggested'];
D['so.autoAccepted'] = ['📅 Sortie acceptée', '📅 Outing accepted'];
D['so.autoDeclined'] = ['📅 Sortie refusée', '📅 Outing declined'];
D['so.autoCancelled'] = ['📅 Sortie annulée', '📅 Outing cancelled'];

// Traduction des messages
D['tr.btn'] = ['Traduire', 'Translate'];
D['tr.hide'] = ['Masquer la traduction', 'Hide translation'];
D['tr.loading'] = ['Traduction…', 'Translating…'];
D['tr.same'] = ['Ce message est déjà dans ta langue.', 'This message is already in your language.'];
D['tr.err'] = ['Traduction indisponible pour le moment.', 'Translation unavailable right now.'];

// Fil vertical
D['nav.feed'] = ['Fil', 'Feed'];
D['fil.del'] = ['Supprimer (touche encore pour confirmer)', 'Delete (tap again to confirm)'];
D['fil.post'] = ['Publier sur le Fil', 'Post to the feed'];
D['fil.postShort'] = ['Publier', 'Post'];
D['fil.postTitle'] = ['Publier sur le Fil', 'Post to the feed'];
// Bouton « Partager » du Fil : lien d'invitation personnel + pitch de l'app (partage natif, sinon lien copié)
D['fil.share'] = ['Partager', 'Share'];
D['fil.shareText'] = ['Du vrai. Et ça rapporte. — Des profils vérifiés un par un, pas de faux comptes ; 80 % des cadeaux reçus vont sur ton portefeuille, retirables en Mobile Money. Rejoins-moi sur loveinfinity :', 'Real people. And it pays. — Profiles verified one by one, no fake accounts; 80 % of the gifts you receive land in your wallet, withdrawable via Mobile Money. Join me on loveinfinity:'];
D['fil.shareCopied'] = ['Lien d’invitation copié : colle-le où tu veux.', 'Invite link copied: paste it anywhere.'];
D['fil.postHint'] = ['Photo ou vidéo de 60 secondes max (au-delà, on publie les 60 premières), visible 7 jours sur le Fil (contrairement à une story de 24 h).', 'Photo or video up to 60 seconds (beyond that, the first 60 are posted), visible for 7 days on the feed (unlike a 24-hour story).'];
D['fil.postFile'] = ['▣ Choisir une photo ou une vidéo', '▣ Choose a photo or video'];
D['fil.postCaption'] = ['Légende (facultatif, 150 caractères)', 'Caption (optional, 150 characters)'];
D['fil.postPublish'] = ['Publier', 'Post'];
D['fil.postErr'] = ['Publication impossible. Réessaie.', 'Could not post. Please try again.'];
D['fil.postLimit'] = ['Limite de posts atteinte (3 actifs, 10 en Premium). Supprime-en un ou attends son expiration.', 'Post limit reached (3 active, 10 with Premium). Delete one or wait for it to expire.'];
D['fil.postContact'] = ['Pas de numéro, lien ou identifiant dans la légende.', 'No phone number, link or handle in the caption.'];
D['fil.now'] = ['À l’instant', 'Just now'];
D['fil.ago'] = ['Il y a {h} h', '{h} h ago'];
D['fil.id'] = ['Identité vérifiée', 'Identity verified'];
D['fil.selfie'] = ['Selfie vérifié', 'Selfie verified'];
D['fil.write'] = ['Écrire', 'Write'];
D['fil.like'] = ['Liker', 'Like'];
D['fil.liked'] = ['Like envoyé à {name}. Vous pourrez vous écrire si c’est réciproque.', 'Like sent to {name}. You can chat if it’s mutual.'];
D['fil.open'] = ['Ouvrir', 'Open'];
D['fil.mute'] = ['Couper le son', 'Mute'];
D['fil.unmute'] = ['Activer le son', 'Unmute'];
D['fil.report'] = ['Signaler', 'Report'];
D['fil.reportTitle'] = ['Signaler {name}', 'Report {name}'];
D['fil.reportNote'] = ['La personne est aussi bloquée pour toi. Notre équipe examine chaque signalement.', 'This person is also blocked for you. Our team reviews every report.'];
D['fil.reported'] = ['Merci, signalement envoyé.', 'Thanks, report sent.'];
D['fil.reportErr'] = ['Signalement impossible pour le moment.', 'Can’t send the report right now.'];
D['fil.cancel'] = ['Annuler', 'Cancel'];
D['fil.r.contenu'] = ['Contenu inapproprié', 'Inappropriate content'];
D['fil.r.harc'] = ['Harcèlement', 'Harassment'];
D['fil.r.faux'] = ['Faux profil', 'Fake profile'];
D['fil.r.arnaque'] = ['Arnaque', 'Scam'];
D['fil.r.mineur'] = ['Personne mineure', 'Underage person'];
D['fil.sponsored'] = ['Sponsorisé', 'Sponsored'];
D['fil.emptyTitle'] = ['Le fil est vide pour l’instant', 'The feed is empty for now'];
D['fil.emptyText'] = ['Les publications et stories des membres vérifiés s’affichent ici en plein écran. Partage une photo, une courte vidéo ou une pensée pour lancer le mouvement.', 'Posts and stories from verified members show up here in full screen. Share a photo, a short video or a thought to start the momentum.'];
D['fil.emptyCta'] = ['Publier maintenant', 'Post now'];
D['fil.emptyExplore'] = ['Explorer les profils', 'Explore profiles'];
D['fil.tagVerif'] = ['Membres vérifiés', 'Verified members'];
D['fil.tagMedia'] = ['Photo & vidéo · 7 j', 'Photo & video · 7 d'];
D['fil.tagTexte'] = ['Pensée · 24 h', 'Thought · 24 h'];
D['fil.tabMedia'] = ['Photo / Vidéo', 'Photo / Video'];
D['fil.tabTexte'] = ['Pensée · 24 h', 'Thought · 24 h'];
D['fil.changeFile'] = ['Changer le média', 'Change media'];
D['fil.dropTitle'] = ['Choisir une photo ou une vidéo', 'Choose a photo or video'];
D['fil.dropSub'] = ['JPEG, PNG, WebP ou vidéo jusqu’à 60 s', 'JPEG, PNG, WebP or video up to 60 s'];
D['fil.textHint'] = ['Écris une phrase ou une humeur (visible 24 h, sans numéro ni lien).', 'Write a thought or mood (visible 24 h, no phone number or link).'];
D['fil.textPh'] = ['Ce soir à Abidjan, une pensée, une envie de sortie…', 'Tonight in Abidjan, a thought, an outing idea…'];
D['fil.bgLabel'] = ['Couleur de fond', 'Background colour'];
D['fil.noteSent'] = ['Message et like envoyés à {name}.', 'Message and like sent to {name}.'];
D['fil.confirmDel'] = ['Confirmer', 'Confirm'];

D['nt.title'] = ['Notifications', 'Notifications'];
D['nt.on'] = ['Activées sur cet appareil', 'On for this device'];
D['nt.off'] = ['Désactivées', 'Off'];
D['nt.p'] = ['Sois prévenu(e) des nouveaux messages, des likes, des sorties et de ton compte. Jamais le contenu de tes messages.', 'Get alerts for new messages, likes, outings and your account. Never the content of your messages.'];
D['nt.enable'] = ['Activer les notifications', 'Turn on notifications'];
D['nt.disable'] = ['Désactiver sur cet appareil', 'Turn off on this device'];
D['nt.messages'] = ['Nouveaux messages', 'New messages'];
D['nt.likes'] = ['Likes et matchs', 'Likes and matches'];
D['nt.sorties'] = ['Sorties : rappels et vérification de sécurité', 'Outings: reminders and safety check'];
D['nt.compte'] = ['Compte : vérification, abonnement, vues de story', 'Account: verification, subscription, story views'];
D['nt.indispo'] = ['Ton navigateur ne permet pas les notifications ici. Sur iPhone, ajoute d’abord loveinfinity à l’écran d’accueil.', 'Your browser does not allow notifications here. On iPhone, first add loveinfinity to your home screen.'];
D['nt.refuse'] = ['Les notifications sont bloquées dans ton navigateur. Autorise-les dans les réglages du site, puis reviens ici.', 'Notifications are blocked in your browser. Allow them in the site settings, then come back.'];
D['nt.err'] = ['Impossible d’activer les notifications. Réessaie.', 'Could not turn on notifications. Try again.'];
D['ab.done'] = ['Paiement confirmé : ton abonnement {plan} est actif. Merci !', 'Payment confirmed: your {plan} subscription is active. Thank you!'];
D['ab.payfcfa'] = ['Tu paies en FCFA.', 'You pay in FCFA.'];
D['ab.payfcfaN'] = ['Tu paies {n} FCFA.', 'You pay {n} FCFA.'];

// Fiche profil signature (sombre)
D['fiche.commonT'] = ['Points communs avec toi', 'In common with you'];
D['fiche.commonBoth'] = ['Vous aimez tous les deux :', 'You both like:'];
D['fiche.commonLangs'] = ['Langues en commun : {list}', 'Languages in common: {list}'];
D['fiche.boostT'] = ['Mise en avant aujourd’hui', 'Featured today'];
D['fiche.boostP'] = ['Ce profil est en tête de la découverte', 'This profile is at the top of discovery'];
D['fiche.briefT'] = ['En bref', 'In brief'];
D['fiche.lifestyle'] = ['Style de vie', 'Lifestyle'];
D['fiche.firstDate'] = ['Premier rendez-vous', 'First date'];
D['fiche.origin'] = ['Origine', 'Origin'];
D['fiche.music'] = ['Musique', 'Music'];
D['fiche.kids'] = ['Enfants', 'Children'];
D['fiche.religion'] = ['Religion', 'Religion'];
D['fiche.astroT'] = ['Pour le fun : astro', 'Just for fun: astrology'];
D['fiche.interestsShort'] = ['Intérêts', 'Interests'];
D['fiche.favPlaces'] = ['Lieux favoris', 'Favourite places'];
D['fiche.idealT'] = ['Mon idéal', 'My ideal'];
D['fiche.photoN'] = ['Photo {n}', 'Photo {n}'];

D['qp.dimanche'] = ['Un dimanche parfait', 'A perfect Sunday'];
D['qp.rire'] = ['Ce qui me fait rire', 'What makes me laugh'];
D['qp.simple'] = ['Un bonheur simple', 'A simple pleasure'];
D['qp.voyage'] = ['Mon prochain voyage', 'My next trip'];
D['qp.plat'] = ['Mon plat préféré', 'My favourite dish'];
D['qp.qualite'] = ['Ce que j’apprécie chez quelqu’un', 'What I value in someone'];
D['qp.fierte'] = ['Ce dont je suis fier(e)', 'Something I’m proud of'];
D['qp.rdv'] = ['Un premier rendez-vous parfait', 'A perfect first date'];

D['v.Sortir souvent'] = ['Sortir souvent', 'Going out often'];
D['v.Équilibré'] = ['Équilibré', 'Balanced'];
D['v.Casanier(ère)'] = ['Casanier(ère)', 'Homebody'];
D['v.Sport & plein air'] = ['Sport & plein air', 'Sports & outdoors'];
D['v.Créatif & culturel'] = ['Créatif & culturel', 'Creative & cultural'];
D['v.Restaurant'] = ['Restaurant', 'Restaurant'];
D['v.Café'] = ['Café', 'Café'];
D['v.Verre en terrasse'] = ['Verre en terrasse', 'Drinks on a terrace'];
D['v.Balade'] = ['Balade', 'Walk'];
D['v.Activité originale'] = ['Activité originale', 'Fun activity'];
D['v.Plage'] = ['Plage', 'Beach'];
D['v.Rooftop'] = ['Rooftop', 'Rooftop'];
D['v.Parc'] = ['Parc', 'Park'];
D['v.Culture'] = ['Culture', 'Culture'];
D['v.Quartier'] = ['Quartier', 'Neighbourhood'];

D['ed.lifestyle'] = ['Style de vie', 'Lifestyle'];
D['ed.firstDate'] = ['Premier rendez-vous', 'First date'];
D['ed.music'] = ['Musique préférée', 'Favourite music'];
D['ed.musicPh'] = ['Ex. : Rumba, RnB, Afrobeats…', 'E.g. Rumba, RnB, Afrobeats…'];
D['ed.favPlaces'] = ['Lieux favoris', 'Favourite places'];
D['ed.favPlacesP'] = ['Jusqu’à 4 coins que tu aimes (quartier, café, plage…).', 'Up to 4 spots you love (neighbourhood, café, beach…).'];
D['ed.placeNamePh'] = ['Ex. : Plateau, Assinie…', 'E.g. Plateau, Assinie…'];
D['ed.addPlace'] = ['Ajouter un lieu', 'Add a place'];

// Améliorations Likes, Messages & VIP
D['likes.sub'] = ['Celles et ceux qui ont déjà fait le premier pas vers toi.', 'Members who already made the first move toward you.'];
D['likes.all'] = ['Tous', 'All'];
D['likes.withMsg'] = ['Avec message', 'With message'];
D['likes.online'] = ['En ligne', 'Online'];
D['likes.newTag'] = ['Nouveau', 'New'];
D['likes.todayTag'] = ['Aujourd’hui', 'Today'];
D['likes.tapUnlock'] = ['Débloquer avec Premium', 'Unlock with Premium'];
D['likes.viewProfile'] = ['Voir le profil de {name}', 'View {name}’s profile'];
D['likes.bannerNotes.1'] = ['Dont 1 personne qui t’a écrit un mot doux', 'Including 1 person who sent you an intro note'];
D['likes.bannerNotes.n'] = ['Dont {n} personnes qui t’ont écrit un mot doux', 'Including {n} people who sent you an intro note'];
D['likes.noFilter'] = ['Aucun like ne correspond à ce filtre pour l’instant.', 'No likes match this filter right now.'];
D['likes.seeAll'] = ['Voir tous les likes', 'See all likes'];
D['likes.matchBtn'] = ['Écrire maintenant', 'Message now'];
D['likes.tabRecus'] = ['Reçus', 'Received'];
D['likes.tabEnvoyes'] = ['Envoyés', 'Sent'];
D['likes.sentSub'] = ['Les profils que tu as likés. Quand la personne like en retour, c’est un match.', 'Profiles you’ve liked. When they like you back, it’s a match.'];
D['likes.sentMatch'] = ['Match', 'Match'];
D['likes.sentWaiting'] = ['En attente', 'Pending'];
D['likes.sentOn'] = ['Liké {d}', 'Liked {d}'];
D['likes.sentEmptyP'] = ['Tu n’as encore liké personne. Découvre des profils pour faire le premier pas.', 'You haven’t liked anyone yet. Discover profiles to make the first move.'];

D['msgs.sub'] = ['Tes affinités mutuelles et conversations privées.', 'Your mutual matches and private conversations.'];
D['msgs.online'] = ['En ligne', 'Online'];
D['msgs.sayHi'] = ['Brise la glace', 'Say hi'];
D['msgs.startT'] = ['À toi de lancer la discussion !', 'Make the first move!'];
D['msgs.startP'] = ['Appuie sur l’un de tes nouveaux matchs ci-dessus pour envoyer le premier mot.', 'Tap one of your new matches above to send the first message.'];
D['msgs.clear'] = ['Effacer la recherche', 'Clear search'];
D['msgs.helpLink'] = ['Aide & conseils sécurité', 'Help & safety tips'];

D['chat.viewProfile'] = ['Profil', 'Profile'];
D['chat.viewProfileFull'] = ['Voir le profil de {name}', 'View {name}’s profile'];
D['chat.planOuting'] = ['Proposer une sortie avec {name}', 'Suggest an outing with {name}'];
D['chat.iceHint'] = ['Appuie sur une idée pour briser la glace :', 'Tap an icebreaker to start chatting:'];
D['chat.modTitle'] = ['Sécurité & modération', 'Safety & moderation'];

D['vip.badgeTop'] = ['Cercle vérifié', 'Verified circle'];
D['vip.all'] = ['Tous', 'All'];
D['vip.sameCountry'] = ['Dans mon pays', 'In my country'];
D['vip.idFilter'] = ['Identité vérifiée', 'ID verified'];
D['vip.online'] = ['En ligne', 'Online'];
D['vip.liked'] = ['Liké', 'Liked'];
D['vip.verified2'] = ['Profil vérifié', 'Verified profile'];
D['vip.noFilter'] = ['Aucun profil VIP ne correspond à ce filtre.', 'No VIP profile matches this filter.'];
D['vip.seeAll'] = ['Voir toute la sélection', 'See all VIP profiles'];

// ── Innovations Signature : Affinité & Coup de cœur du jour ──
D['aff.title'] = ['Affinité & Projet de vie', 'Affinity & Life plan'];
D['aff.badge'] = ['{n} % d’affinité', '{n}% affinity'];
D['aff.r.intention'] = ['Même projet amoureux', 'Same relationship goal'];
D['aff.r.memeVille'] = ['Même ville', 'Same city'];
D['aff.r.sejourProche'] = ['Bientôt en séjour près de toi', 'Visiting your country soon'];
D['aff.r.racinesCommunes'] = ['Racines communes', 'Shared roots'];
D['aff.r.visionFamille'] = ['Même vision famille', 'Same family vision'];
D['aff.r.interets.1'] = ['1 passion commune', '1 shared passion'];
D['aff.r.interets.n'] = ['{n} passions communes', '{n} shared passions'];
D['aff.r.langues.1'] = ['1 langue en commun', '1 shared language'];
D['aff.r.langues.n'] = ['{n} langues en commun', '{n} shared languages'];
D['aff.r.styleVie'] = ['Même rythme de vie', 'Same lifestyle'];
D['aff.r.verifie'] = ['Identité contrôlée', 'Verified member'];
D['dec.cdc'] = ['Coup de cœur du jour', 'Daily Pick'];
D['dec.cdcSub'] = ['Sélectionné selon vos valeurs & affinités', 'Picked for your shared values & goals'];
D['flt.highAff'] = ['Haute affinité uniquement (80 %+)', 'High affinity only (80%+)'];

// ── La Voix du Profil (15 s) ──
D['voc.title'] = ['Sa voix · 15 s', 'Voice intro · 15s'];
D['voc.editTitle'] = ['La Voix du Profil (15 s)', 'Profile Voice Intro (15s)'];
D['voc.editSub'] = ['Rien ne crée plus vite la confiance qu’une vraie voix chaleureuse. Choisis une question et enregistre jusqu’à 15 secondes.', 'Nothing builds trust faster than a warm, real voice. Pick a prompt and record up to 15 seconds.'];
D['voc.q.sourire'] = ['Ce qui me fait sourire à tous les coups…', 'What makes me smile every single time…'];
D['voc.q.dimanche'] = ['Mon dimanche idéal ressemble à…', 'My ideal Sunday looks like…'];
D['voc.q.recherche'] = ['Ce que je souhaite construire à deux…', 'What I want to build together…'];
D['voc.q.voix'] = ['Un petit mot avec ma vraie voix…', 'A quick hello in my real voice…'];
D['voc.rec'] = ['Enregistrer ma voix (15 s max)', 'Record my voice (15s max)'];
D['voc.stop'] = ['Terminer et publier', 'Finish & publish'];
D['voc.saving'] = ['Publication de ta voix…', 'Publishing your voice…'];
D['voc.saved'] = ['Voix publiée sur ton profil !', 'Voice intro published on your profile!'];
D['voc.delete'] = ['Supprimer ma voix', 'Remove voice intro'];
D['voc.deleted'] = ['Présentation vocale retirée.', 'Voice intro removed.'];
D['voc.micErr'] = ['Autorise l’accès au micro pour enregistrer ta voix.', 'Allow microphone access to record your voice.'];
D['voc.listen'] = ['Écouter sa voix', 'Listen to voice intro'];
D['voc.pause'] = ['Mettre en pause', 'Pause'];

// ── Diaspora, Origines & Prochain séjour ──
D['dia.title'] = ['Racines & Prochain séjour', 'Roots & Upcoming trip'];
D['dia.sub'] = ['Idéal pour la diaspora ou si tu voyages bientôt : indique tes origines et ta prochaine destination.', 'Great for diaspora members or upcoming travel: share your roots and next destination.'];
D['dia.origin'] = ['Pays d’origine / racines (optionnel)', 'Country of origin / roots (optional)'];
D['dia.none'] = ['Non précisé', 'Not specified'];
D['dia.tripCountry'] = ['Prochain séjour dans un pays', 'Upcoming stay in a country'];
D['dia.tripCity'] = ['Ville du séjour', 'Destination city'];
D['dia.tripCityPh'] = ['Ex. Abidjan, Dakar, Paris…', 'E.g. Abidjan, Dakar, Paris…'];
D['dia.tripUntil'] = ['Jusqu’au', 'Until'];
D['dia.rootsBadge'] = ['Racines : {country}', 'Roots: {country}'];
D['dia.tripBadge'] = ['En séjour à {place} jusqu’au {date}', 'Visiting {place} until {date}'];
D['dia.tripBadgeNoDate'] = ['Bientôt de passage à {place}', 'Visiting {place} soon'];
D['dia.locked'] = ['Réservé aux profils certifiés (pièce d’identité validée) : tes racines et ton prochain séjour n’apparaissent que sur un profil Certifié.', 'Reserved for certified profiles (ID document approved): your roots and next trip only show on a Certified profile.'];
D['dia.lockedCta'] = ['Certifier mon profil', 'Certify my profile'];
// Alerte dans une conversation avec un membre non certifié
D['chat.noId'] = ['{name} n’a pas vérifié sa pièce d’identité. N’envoie jamais d’argent et reste prudent(e).', '{name} has not verified an ID document. Never send money and stay careful.'];
D['flt.roots'] = ['Inclure origines & séjours dans ce pays', 'Include roots & upcoming stays in this country'];

// ── Réactions contextuelles (Fiche & Stories) ──
D['react.btn'] = ['Réagir', 'React'];
D['react.voice'] = ['Réagir à sa voix', 'React to voice'];
D['react.quoteBio'] = ['À propos de ta bio : « {txt} » — ', 'About your bio: “{txt}” — '];
D['react.quotePrompt'] = ['Sur « {txt} » : ', 'About “{txt}”: '];
D['react.quoteVoice'] = ['J’ai adoré écouter ta présentation vocale ! ', 'Loved listening to your voice intro! '];
D['st.reactSent'] = ['Réaction envoyée à {name} !', 'Reaction sent to {name}!'];
D['st.reactNote'] = ['A réagi {emoji} à ta story', 'Reacted {emoji} to your story'];

// ── Jeu Brise-Glace à 2 (Chat) ──
D['jeu.btn'] = ['Jeu Brise-glace à 2', '2-Player Icebreaker'];
D['jeu.sheetTitle'] = ['Brise-glace à 2', '2-Player Icebreaker'];
D['jeu.sheetSub'] = ['Choisis une question et écris ta réponse : {name} devra répondre à son tour pour découvrir la tienne !', 'Pick a question and write your answer: {name} must answer too before seeing yours!'];
D['jeu.pickQ'] = ['Choisis une question', 'Choose a question'];
D['jeu.yourAns'] = ['Ta réponse sincère', 'Your honest answer'];
D['jeu.ansPh'] = ['Écris ta réponse ici…', 'Write your answer here…'];
D['jeu.launch'] = ['Lancer le jeu avec {name}', 'Start game with {name}'];
D['jeu.cardTag'] = ['Brise-glace à 2', '2-Player Icebreaker'];
D['jeu.hidden'] = ['Réponse masquée — réponds pour débloquer celle de {name} !', 'Hidden answer — reply to unlock {name}’s answer!'];
D['jeu.wait'] = ['En attente de la réponse de {name}…', 'Waiting for {name}’s answer…'];
D['jeu.unlocked'] = ['Réponses dévoilées', 'Answers revealed'];
D['jeu.replyBtn'] = ['Répondre et dévoiler', 'Answer & reveal'];
D['jeu.sendReply'] = ['Envoyer ma réponse', 'Send my answer'];
D['jeu.me'] = ['Toi', 'You'];
D['jeu.preview'] = ['🎲 Brise-glace à 2', '🎲 2-Player Icebreaker'];
D['jeu.q.rdv'] = ['Ton premier rendez-vous idéal en 5 mots ?', 'Your ideal first date in 5 words?'];
D['jeu.q.plat'] = ['Le plat dont tu ne te lasseras jamais ?', 'The dish you could eat forever?'];
D['jeu.q. voyage'] = ['La destination qui te fait le plus rêver ?', 'Your dream travel destination?'];
D['jeu.q.voyage'] = ['La destination qui te fait le plus rêver ?', 'Your dream travel destination?'];
D['jeu.q.qualite'] = ['La qualité qui te touche le plus chez quelqu’un ?', 'The quality that moves you most in someone?'];
D['jeu.q.dimanche'] = ['Plutôt grasse matinée cocooning ou escapade improvisée ?', 'Cozy slow morning or spontaneous weekend trip?'];

// ── Espace /moi en 2 onglets & Cercle de Confiance (Parrainage) ──
D['par.title'] = ['Cercle de Confiance · +7 jours offerts', 'Circle of Trust · +7 free days'];
D['par.sub'] = ['Invite un(e) ami(e) célibataire sérieux(se) : dès que son selfie est vérifié, vous recevez chacun 7 jours d’Essentiel offerts.', 'Invite a serious single friend: as soon as their selfie is verified, you both get 7 free days of Essential.'];
D['par.codeLabel'] = ['Ton code personnel', 'Your personal code'];
D['par.copy'] = ['Copier le lien', 'Copy link'];
D['par.copied'] = ['Lien copié !', 'Link copied!'];
D['par.share'] = ['Inviter un proche', 'Invite a friend'];
D['par.shareTxt'] = ['Rejoins-moi sur loveinfinity (rencontres sérieuses & profils vérifiés). Avec mon code {code}, on reçoit chacun 7 jours d’Essentiel offerts dès ton profil vérifié :', 'Join me on loveinfinity (serious dating & verified profiles). With my code {code}, we both get 7 free days of Essential once verified:'];
D['par.stats'] = ['{invited} invité(s) · {rewarded} récompense(s) débloquée(s)', '{invited} invited · {rewarded} reward(s) unlocked'];
D['signup.refTag'] = ['Invitation Cercle de Confiance activée ({code}) · +7 j Essentiel dès ton profil vérifié', 'Circle of Trust invite active ({code}) · +7d Essential once verified'];

// ── Relance intelligente match silencieux ──
D['cron.silentSubj'] = ['{name} attend peut-être ton premier mot sur loveinfinity', '{name} might be waiting for your first hello on loveinfinity'];
D['cron.silentBody'] = ['Vous avez matché récemment avec {name}, mais la conversation n’a pas encore commencé. Lance un Brise-glace à 2 en un geste !', 'You matched with {name} recently, and the chat hasn’t started yet. Launch a 2-Player Icebreaker in one tap!'];
D['cron.silentCta'] = ['Écrire à {name}', 'Message {name}'];

// Anniversaires (badge public, carte cadeau /moi, pushes)
D['anniv.badge'] = ['Anniversaire aujourd’hui', 'Birthday today'];
D['anniv.t'] = ['Joyeux anniversaire{name} !', 'Happy birthday{name}!'];
D['anniv.p'] = ['Pour fêter ça, un Boost de 2 h t’est offert : ton profil remonte en tête de Découvrir, et ta pastille 🎂 est affichée aujourd’hui.', 'To celebrate, a 2-hour Boost is offered: your profile goes to the top of Discover, and your 🎂 badge is shown today.'];
D['anniv.go'] = ['Activer mon Boost d’anniversaire', 'Activate my birthday Boost'];
D['anniv.actif'] = ['Boost activé jusqu’à {time}. Profite-en !', 'Boost active until {time}. Enjoy!'];
D['anniv.deja'] = ['Ton Boost d’anniversaire a déjà été utilisé. À l’année prochaine !', 'Your birthday Boost has already been used. See you next year!'];
D['anniv.err'] = ['Impossible d’activer le Boost. Réessaie dans un instant.', 'Could not activate the Boost. Try again in a moment.'];

D['fil.comment'] = ['Commenter', 'Comment'];
D['fil.comments'] = ['Commentaires', 'Comments'];
D['fil.commentPh'] = ['Écris un commentaire gentil…', 'Write a kind comment…'];
D['fil.commentSent'] = ['Commentaire publié.', 'Comment posted.'];
D['fil.commentErr'] = ['Commentaire impossible pour le moment.', 'Can’t post the comment right now.'];
D['fil.commentDel'] = ['Supprimer ce commentaire', 'Delete this comment'];
D['fil.shareTitle'] = ['Découvrez {name} sur Love Infinity', 'Check out {name} on Love Infinity'];
D['fil.gift'] = ['Offrir un cadeau', 'Send a gift'];
D['fil.giftTitle'] = ['Offrir un cadeau à {name}', 'Send {name} a gift'];
D['fil.giftPh'] = ['Message (facultatif, 120 caractères max)', 'Message (optional, up to 120 characters)'];
D['fil.giftPh2'] = ['Tu me fais craquer 😍', 'You make me melt 😍'];
D['fil.giftPh3'] = ['Pour te dire que j’adore tes posts', 'To say I love your posts'];
D['fil.giftNote'] = ['Le prix du cadeau est débité de ton portefeuille. {name} reçoit 80 % du montant, qu’il pourra retirer une fois son identité certifiée.', 'The gift price is debited from your wallet. {name} receives 80% of the amount and can withdraw it once identity-certified.'];
D['fil.giftSend'] = ['Envoyer · {x}', 'Send · {x}'];
D['fil.giftSent'] = ['Cadeau envoyé à {name} !', 'Gift sent to {name}!'];
D['fil.giftErr'] = ['Envoi impossible pour le moment.', 'Can’t send the gift right now.'];
D['fil.giftEmpty'] = ['Aucun cadeau disponible.', 'No gifts available.'];
D['fil.giftFrom'] = ['un cadeau de {name}', 'a gift from {name}'];
D['fil.giftsN'] = ['cadeau', 'gift'];
D['fil.giftsN.1'] = ['{n} cadeau', '{n} gift'];
D['fil.giftsN.n'] = ['{n} cadeaux', '{n} gifts'];
// Cadeau reçu en direct sur le Fil (Realtime) : grand effet sur la publication à l'écran, sinon toast.
D['fil.giftReceivedToast'] = ['{name} t’a envoyé {gift} · +{x}', '{name} sent you {gift} · +{x}'];
D['fil.giftReceivedLine'] = ['{name} t’a envoyé {gift}', '{name} sent you {gift}'];
D['fil.giftReceivedFrom'] = ['de {name}', 'from {name}'];
D['fil.walletNow'] = ['Tes gains : {x}', 'Your earnings: {x}'];
D['fil.someone'] = ['Quelqu’un', 'Someone'];
// Pastille « N nouvelles publications » en haut du Fil.
D['fil.newPosts.1'] = ['1 nouvelle publication', '1 new post'];
D['fiche.kidsN.1'] = ['1 enfant', '1 child'];
D['fiche.kidsN.n'] = ['{n} enfants', '{n} children'];
D['fil.newPosts.n'] = ['{n} nouvelles publications', '{n} new posts'];
D['fil.see'] = ['Voir', 'See'];
// Lot B : onglets du Fil, carte « Aujourd'hui » (sondage express, défi du jour, top de la semaine), Fil vide avec idées.
D['fil.tabs'] = ['Tri du Fil', 'Feed order'];
D['fil.tabPourtoi'] = ['Pour toi', 'For you'];
D['fil.tabPres'] = ['Près de moi', 'Near me'];
D['fil.tabNouveautes'] = ['Nouveautés', 'New faces'];
D['fil.tabNouveautesHint'] = ['Membres inscrits depuis moins de 14 jours', 'Members who joined in the last 14 days'];
D['fil.tabVidePres'] = ['Personne près de toi pour l’instant', 'No one near you yet'];
D['fil.tabVidePresText'] = ['Dès qu’un membre de ta ville ou de ton pays publie, sa publication arrive ici.', 'As soon as a member from your town or country posts, it shows up here.'];
D['fil.tabVideNouveautes'] = ['Aucun nouveau membre ces 14 jours', 'No new members in the last 14 days'];
D['fil.tabVideNouveautesText'] = ['Les nouveaux inscrits apparaissent ici pendant deux semaines.', 'New members show up here for two weeks.'];
D['fil.tabVideCta'] = ['Voir « Pour toi »', 'See “For you”'];
D['fil.emptyIdeas'] = ['Idées pour te lancer', 'Ideas to get started'];
D['fil.emptyIdeasHint'] = ['Touche une idée : la phrase est déjà commencée, tu n’as qu’à la finir.', 'Tap an idea — the sentence is started, just finish it.'];
D['fil.auj'] = ['Aujourd’hui', 'Today'];
D['fil.sondage'] = ['Sondage express', 'Quick poll'];
D['fil.sondageHint'] = ['Un tap pour voter, puis tu vois les résultats.', 'One tap to vote, then you see the results.'];
D['fil.sondageN.1'] = ['{n} réponse', '{n} answer'];
D['fil.sondageN.n'] = ['{n} réponses', '{n} answers'];
D['fil.defi'] = ['Défi du jour', 'Daily challenge'];
D['fil.defiGo'] = ['Participer', 'Join in'];
D['fil.defiHint'] = ['Réponds en une phrase : ça se publie sur ton profil.', 'Answer in one line — it posts to your profile.'];
D['fil.top'] = ['Top de la semaine', 'Top of the week'];
D['fil.topHint'] = ['Parmi les publications affichées : fleurs et cadeaux reçus.', 'Among the posts shown: flowers and gifts received.'];
D['fil.topVide'] = ['Pas encore de fleur cette semaine.', 'No flowers yet this week.'];
D['fil.seePost'] = ['Voir la publication de {name}', 'See {name}’s post'];
// Réactions rapides sur la fleur (appui maintenu + glissé).
D['fil.reactHint'] = ['Appuie sur la fleur et glisse vers un emoji', 'Press the flower and slide to an emoji'];
D['fil.reactSlide'] = ['Glisse vers un emoji', 'Slide to an emoji'];
D['fil.giftNoBalance'] = ['Solde insuffisant. Recharge ton portefeuille pour offrir un cadeau.', 'Not enough balance. Top up your wallet to send a gift.'];
D['fil.giftNoBalance2'] = ['Solde insuffisant pour ce cadeau.', 'Not enough balance for this gift.'];
D['fil.giftOk'] = ['Recharger', 'Top up'];
// Feuille « Recharger » sur place (solde insuffisant) et retour de paiement
D['rc.title'] = ['Recharger mon portefeuille', 'Top up my wallet'];
D['rc.sub'] = ['Choisis un montant : tu passes par GeniusPay (Orange Money, Wave, MTN MoMo, Moov, carte). Ton solde est crédité dès la confirmation, et tu reviens ici pour offrir ton cadeau.', 'Pick an amount: you pay through GeniusPay (Orange Money, Wave, MTN MoMo, Moov, card). Your balance is credited on confirmation, and you come back here to send your gift.'];
D['rc.missing'] = ['Il te manque {x} pour ce cadeau. Recharge par Mobile Money ou par carte : tu reviens ici aussitôt après.', 'You are {x} short for this gift. Top up via Mobile Money or card: you come right back here after.'];
D['rc.short'] = ['Il te manque {x} · Recharger', '{x} short · Top up'];
D['rc.later'] = ['Plus tard', 'Later'];
D['rc.wallet'] = ['Voir mon portefeuille', 'Open my wallet'];
D['pay.backOk'] = ['Paiement confirmé : ton solde est à jour.', 'Payment confirmed: your balance is up to date.'];
D['pay.backKo'] = ['Paiement non abouti : aucun montant n’a été débité.', 'Payment not completed: nothing was charged.'];
D['fil.balance'] = ['Solde : {x}', 'Balance: {x}'];
D['fil.moi'] = ['Moi', 'Me'];
// Like social d'une publication : une fleur (le cœur rouge reste le like dating).
D['fil.likesN'] = ['fleur', 'flower'];
D['fil.likesN.1'] = ['{n} fleur', '{n} flower'];
D['fil.likesN.n'] = ['{n} fleurs', '{n} flowers'];
D['fil.flower'] = ['Offrir une fleur', 'Send a flower'];
D['fil.viewProfile'] = ['Voir le profil de {name}', 'View {name}’s profile'];
// Composeur : format choisi explicitement (post du Fil 7 j / story 24 h) au lieu d'un choix implicite par type de média.
D['fil.destLabel'] = ['Où afficher ?', 'Where to show it?'];
D['fil.dest.fil'] = ['Fil · 7 j', 'Feed · 7 d'];
D['fil.dest.story'] = ['Story · 24 h', 'Story · 24 h'];
D['fil.destSub.fil'] = ['Visible 7 jours dans le Fil, avec légende', 'Visible 7 days in the feed, with a caption'];
D['fil.destSub.story'] = ['Visible 24 h : ton anneau et le Fil', 'Visible 24 h: your ring and the feed'];
D['fil.storyHint'] = ['Photo ou vidéo de 60 secondes max (au-delà, on publie les 60 premières), visible 24 h dans ton anneau et dans le Fil.', 'Photo or video up to 60 seconds (beyond that, the first 60 are posted), visible 24 h in your ring and in the feed.'];
D['fil.delShort'] = ['Supprimer', 'Delete'];
// Mes publications (/moi/publications) : stories 24 h et posts du Fil 7 j, avec leurs statistiques.
D['pub.title'] = ['Mes publications', 'My posts'];
D['pub.summary'] = ['Synthèse de mes publications', 'Summary of my posts'];
D['pub.posts'] = ['Publications', 'Posts'];
D['pub.views'] = ['Vues', 'Views'];
D['pub.flowers'] = ['Fleurs', 'Flowers'];
D['pub.comments'] = ['Commentaires', 'Comments'];
D['pub.gifts'] = ['Cadeaux', 'Gifts'];
D['pub.received'] = ['FCFA reçus', 'FCFA received'];
D['pub.receivedN'] = ['{x} reçus sur cette publication', '{x} received on this post'];
D['pub.all'] = ['Tout', 'All'];
D['pub.story'] = ['Stories', 'Stories'];
D['pub.fil'] = ['Fil', 'Feed'];
D['pub.badge.story'] = ['Story · 24 h', 'Story · 24 h'];
D['pub.badge.fil'] = ['Fil · 7 j', 'Feed · 7 d'];
D['pub.expires'] = ['Expire {x}', 'Expires {x}'];
D['pub.left.h'] = ['dans {n} h', 'in {n} h'];
D['pub.left.d'] = ['dans {n} j', 'in {n} d'];
D['pub.empty'] = ['Aucune publication active. Publie une story ou un post sur le Fil.', 'No active post. Publish a story or a feed post.'];
D['pub.emptyFilter'] = ['Rien dans cette catégorie pour l’instant.', 'Nothing in this category for now.'];
D['pub.see'] = ['Voir sur le Fil', 'View on the feed'];
D['fil.tooFast'] = ['Doucement, tu commentes trop vite. Réessaie dans un instant.', 'Easy — you are commenting too quickly. Try again in a moment.'];
D['fil.commentNone'] = ['Aucun commentaire pour l’instant. Sois la première personne à réagir.', 'No comments yet. Be the first to react.'];
D['fil.reportCommentTitle'] = ['Signaler le commentaire de {name}', 'Report {name}’s comment'];
D['fil.giftLimit'] = ['Limite quotidienne de cadeaux atteinte. Réessaie demain.', 'Daily gift limit reached. Try again tomorrow.'];
D['fil.tier.petit'] = ['Petites attentions', 'Little touches'];
D['fil.tier.moyen'] = ['Beaux gestes', 'Lovely gestures'];
D['fil.tier.grand'] = ['Grands gestes', 'Grand gestures'];
D['fil.tier.xl'] = ['Exceptionnels', 'Exceptional'];
D['fil.tier.prestige'] = ['Prestige', 'Prestige'];
D['fil.tiers'] = ['Catégories de cadeaux', 'Gift categories'];
D['fil.giftVerif'] = ['Les cadeaux Prestige sont réservés aux profils certifiés (pièce d’identité validée).', 'Prestige gifts are for verified profiles (ID checked).'];
D['fil.giftLocked'] = ['Certifié requis', 'Verified only'];
D['fil.giftVerifCta'] = ['Vérifier mon profil', 'Verify my profile'];
D['fil.quotaReste.1'] = ['Sur 24 h : encore 1 cadeau · {x}', 'Over 24 h: 1 gift · {x} left'];
D['fil.quotaReste.n'] = ['Sur 24 h : encore {n} cadeaux · {x}', 'Over 24 h: {n} gifts · {x} left'];
D['fil.quotaNbFull'] = ['Limite atteinte : {n} cadeaux sur 24 h. Réessaie plus tard.', 'Limit reached: {n} gifts over 24 h. Try again later.'];
D['fil.quotaXofFull'] = ['Plafond atteint : {x} sur 24 h. Réessaie plus tard.', 'Cap reached: {x} over 24 h. Try again later.'];

// Portefeuille (cadeaux, recharges, retraits)
D['me.wallet'] = ['Mon portefeuille', 'My wallet'];
D['pw.title'] = ['Mon portefeuille', 'My wallet'];
D['pw.balance'] = ['Solde disponible', 'Available balance'];
D['pw.creditsShort'] = ['Crédits', 'Credits'];
D['pw.gainsShort'] = ['Gains (cadeaux)', 'Earnings (gifts)'];
D['pw.walletGains'] = ['Portefeuille Gains', 'Earnings wallet'];
D['pw.creditsHint'] = ['Pour offrir des cadeaux', 'To send gifts'];
D['pw.gainsHint'] = ['Cadeaux reçus (80 %) · retirable par Mobile Money', 'Gifts received (80 %) · withdrawable via Mobile Money'];
D['pw.gainsHintPending'] = ['Retrait en cours : {x}', 'Withdrawal in progress: {x}'];
D['pw.available'] = ['Disponibles', 'Available'];
D['pw.underMin'] = ['Encore {x} et tu atteins le minimum de retrait ({min}).', '{x} more and you reach the withdrawal minimum ({min}).'];
D['pw.afterCredits'] = ['Crédits : {x}', 'Credits: {x}'];
D['pw.afterGains'] = ['Gains : {x}', 'Earnings: {x}'];
D['pw.pending'] = ['En attente de retrait', 'Pending withdrawal'];
D['pw.recharged'] = ['Total rechargé', 'Total topped up'];
D['pw.received'] = ['Total reçu (cadeaux)', 'Total received (gifts)'];
D['pw.topup'] = ['Recharger', 'Top up'];
D['pw.topupText'] = ['Choisis un montant : tu passes par GeniusPay (Orange Money, Wave, MTN MoMo, Moov, carte). Ton solde est crédité dès la confirmation du paiement.', 'Pick an amount: you pay through GeniusPay (Orange Money, Wave, MTN MoMo, Moov, card). Your balance is credited once the payment is confirmed.'];
D['pw.topupGo'] = ['Recharger mes crédits', 'Top up my credits'];
D['pw.payVia'] = ['GeniusPay · Orange Money, Wave, MTN MoMo, Moov, carte', 'GeniusPay · Orange Money, Wave, MTN MoMo, Moov, card'];
D['pw.withdraw'] = ['Retirer mes gains', 'Withdraw my earnings'];
D['pw.withdrawRules'] = ['Minimum {min} · versement sous {d} jours après validation · identité certifiée (niveau 3) requise.', 'Minimum {min} · paid within {d} days after approval · certified identity (level 3) required.'];
D['pw.withdrawVerify'] = ['Certifier mon identité', 'Certify my identity'];
D['pw.withdrawVerifyText'] = ['Pour retirer, ton identité doit être certifiée (niveau 3 : pièce d’identité acceptée par l’équipe).', 'To withdraw, your identity must be certified (level 3: ID document accepted by the team).'];
D['pw.amount'] = ['Montant (FCFA)', 'Amount (FCFA)'];
D['pw.method'] = ['Méthode de retrait', 'Withdrawal method'];
D['pw.coords'] = ['Numéro Mobile Money ou adresse du wallet', 'Mobile Money number or wallet address'];
D['pw.coordsPh'] = ['Ex. +225 07 00 00 00 00', 'E.g. +225 07 00 00 00 00'];
D['pw.ask'] = ['Demander le retrait', 'Request withdrawal'];
D['pw.asking'] = ['Envoi…', 'Sending…'];
D['pw.asked'] = ['Retrait demandé. Il sera examiné par l’équipe, puis versé sous {d} jours.', 'Withdrawal requested. The team reviews it, then pays within {d} days.'];
D['pw.pendingOne'] = ['Un retrait est en cours : {x} par {m}, échéance le {date}. Tu ne peux pas en demander un autre avant sa validation.', 'A withdrawal is in progress: {x} via {m}, due on {date}. You can’t request another one before it is processed.'];
D['pw.history'] = ['Historique', 'History'];
// Portefeuille en deux compartiments
D['pw.creditsT'] = ['Mes recharges', 'My top-ups'];
D['pw.creditsP'] = ['L’argent que tu mets sur ton compte pour offrir des cadeaux.', 'The money you add to your account to send gifts.'];
D['pw.gainsT'] = ['Mes gains', 'My earnings'];
D['pw.gainsP'] = ['80 % de chaque cadeau reçu arrive ici (jamais dans tes crédits). Retirable par Mobile Money, une fois ton identité certifiée.', '80 % of every gift you receive lands here (never in your credits). Withdrawable via Mobile Money once your identity is certified.'];
D['pw.withdrawable'] = ['Retirable', 'Withdrawable'];
D['pw.lastRecharges'] = ['Dernières recharges', 'Recent top-ups'];
D['pw.lastRetraits'] = ['Derniers retraits', 'Recent withdrawals'];
D['pw.none'] = ['Aucune pour l’instant.', 'None yet.'];
D['pw.offer'] = ['Ce que tu peux offrir', 'What you can send'];
D['pw.giftsReceived'] = ['Derniers cadeaux reçus', 'Latest gifts received'];
D['pw.giftsReceivedEmpty'] = ['Dès qu’on t’envoie un cadeau, il apparaît ici — et 80 % de sa valeur arrive sur ton portefeuille Gains.', 'As soon as someone sends you a gift, it shows up here — and 80 % of its value lands in your earnings wallet.'];
D['pw.rs.pending'] = ['En cours', 'Pending'];
D['pw.rs.paid'] = ['Crédité', 'Credited'];
D['pw.rs.failed'] = ['Échoué', 'Failed'];
D['pw.rs.cancelled'] = ['Annulé', 'Cancelled'];
D['pw.rs.expired'] = ['Expiré', 'Expired'];
D['pw.f.tout'] = ['Tout', 'All'];
D['pw.f.recharge'] = ['Recharges', 'Top-ups'];
D['pw.f.cadeau'] = ['Cadeaux', 'Gifts'];
D['pw.f.retrait'] = ['Retraits', 'Withdrawals'];
D['pw.ambT'] = ['Programme ambassadeur', 'Ambassador programme'];
D['pw.ambDispo'] = ['{x} disponibles à retirer', '{x} available to withdraw'];
D['pw.empty'] = ['Aucun mouvement pour l’instant.', 'No activity yet.'];
D['pw.how'] = ['Comment ça marche : recharge ton portefeuille, offre des cadeaux 🌹 sur le Fil — le destinataire reçoit 80 % du montant sur son portefeuille Gains — et retire tes propres gains une fois ton identité certifiée. Les crédits ne se retirent pas.', 'How it works: top up your wallet, send gifts 🌹 on the feed — the recipient gets 80 % of the price on their earnings wallet — and withdraw your own earnings once your identity is certified. Credits cannot be withdrawn.'];
D['pw.payOk'] = ['Paiement confirmé : ton solde est crédité (quelques secondes au plus).', 'Payment confirmed: your balance is credited (a few seconds at most).'];
D['pw.payKo'] = ['Le paiement n’a pas abouti. Réessaie si tu le souhaites.', 'The payment did not go through. Try again if you wish.'];
D['pw.err.solde_insuffisant'] = ['Gains insuffisants pour ce retrait.', 'Not enough earnings for this withdrawal.'];
D['pw.err.montant_minimum'] = ['Le montant est inférieur au minimum autorisé.', 'The amount is below the minimum.'];
D['pw.err.verification_insuffisante'] = ['Identité non certifiée : niveau 3 requis pour retirer.', 'Identity not certified: level 3 is required to withdraw.'];
D['pw.err.retrait_en_cours'] = ['Un retrait est déjà en attente.', 'A withdrawal is already pending.'];
D['pw.err.coordonnees_invalides'] = ['Numéro ou adresse invalide (5 à 120 caractères).', 'Invalid number or address (5 to 120 characters).'];
D['pw.err.methode_invalide'] = ['Méthode de retrait invalide.', 'Invalid withdrawal method.'];
D['pw.err.compte_inactif'] = ['Cette action nécessite un compte actif.', 'This action requires an active account.'];
D['pw.err.net'] = ['Envoi impossible pour le moment. Réessaie.', 'Could not send right now. Try again.'];
D['pw.t.recharge'] = ['Recharge GeniusPay', 'GeniusPay top-up'];
D['pw.t.cadeau_envoye'] = ['Cadeau envoyé', 'Gift sent'];
D['pw.t.cadeau_recu'] = ['Cadeau reçu', 'Gift received'];
D['pw.t.retrait_demande'] = ['Retrait demandé', 'Withdrawal requested'];
D['pw.t.retrait_annule'] = ['Retrait annulé', 'Withdrawal cancelled'];
D['pw.t.retrait_valide'] = ['Retrait versé', 'Withdrawal paid'];
D['pw.s.en_attente'] = ['En attente de validation', 'Awaiting approval'];
D['pw.s.valide'] = ['Versé', 'Paid'];
D['pw.s.refuse'] = ['Refusé', 'Refused'];
D['pw.refus'] = ['Motif : {m}', 'Reason: {m}'];
// Cadeau d'attention (like accompagné d'un cadeau, Découvrir + file de likes)
D['pile.giftAria'] = ['Offrir un cadeau avec ton like à {name}', 'Send a gift with your like to {name}'];
D['pile.giftTitle'] = ['Un cadeau avec ton like pour {name}', 'A gift with your like for {name}'];
D['pile.giftExplain'] = ['Choisis un sticker : ton like passera en tête de sa file, avec le cadeau en avant. S’il n’est pas ouvert sous 72 h, tu es remboursé à 100 %.', 'Pick a sticker: your like goes to the top of their list, gift first. If it isn’t opened within 72 h, you get 100 % back.'];
D['pile.giftNote'] = ['{name} reçoit 80 % du montant, à retirer par Mobile Money. Un cadeau met ton like en avant, il n’achète rien : la réponse reste libre.', '{name} receives 80 % of the amount, withdrawable via Mobile Money. A gift puts your like forward; it buys nothing: the reply stays free.'];
D['pile.giftCta'] = ['Choisis un cadeau', 'Choose a gift'];
D['pile.giftSend'] = ['Aimer avec ce cadeau · {x}', 'Like with this gift · {x}'];
D['pile.giftDeja'] = ['Tu as déjà offert un cadeau à cette personne ces 7 derniers jours.', 'You already sent this person a gift in the last 7 days.'];
D['pile.giftDejaSwipe'] = ['Tu as déjà réagi à ce profil.', 'You already reacted to this profile.'];
D['likes.bannerGifts.1'] = ['Dont 1 like avec un cadeau, déjà dévoilé', 'Including 1 like with a gift, already revealed'];
D['likes.bannerGifts.n'] = ['Dont {n} likes avec un cadeau, déjà dévoilés', 'Including {n} likes with a gift, already revealed'];
D['likes.giftAria'] = ['Cadeau {name}, {x}', '{name} gift, {x}'];
D['likes.giftNet'] = ['Tu gardes {x}', 'You keep {x}'];
D['likes.respond'] = ['Répondre', 'Reply'];
D['likes.merci'] = ['Merci 🌸', 'Thanks 🌸'];
D['likes.merciFait'] = ['Merci envoyé 🌸', 'Thanks sent 🌸'];
D['likes.merciAria'] = ['Remercier {name} sans liker en retour', 'Thank {name} without liking back'];
D['pw.t.cadeau_rembourse'] = ['Cadeau remboursé (like non ouvert)', 'Gift refunded (like unopened)'];
D['pw.t.cadeau_repris'] = ['Cadeau repris (like non ouvert)', 'Gift clawed back (like unopened)'];
// Cloche de notifications (centre de notifications in-app, en-tête de Messages)
D['notif.bell'] = ['Notifications', 'Notifications'];
D['notif.bellN'] = ['Notifications, {n} non lues', 'Notifications, {n} unread'];
D['notif.title'] = ['Notifications', 'Notifications'];
D['notif.loading'] = ['Chargement…', 'Loading…'];
D['notif.emptyT'] = ['Rien de nouveau pour l’instant', 'Nothing new for now'];
D['notif.emptyP'] = ['Tes matchs qui se connectent, tes messages, tes cadeaux et tes sorties arriveront ici.', 'Your matches coming online, your messages, gifts and outings will show up here.'];
D['notif.now'] = ['à l’instant', 'just now'];
D['notif.minAgo'] = ['il y a {n} min', '{n} min ago'];
// Cadeau offert dans une conversation
D['chat.gift'] = ['Offrir un cadeau', 'Send a gift'];
D['chat.giftExplain'] = ['Choisis un sticker : il apparaît dans votre conversation, avec ton mot si tu en écris un. {name} reçoit 80 % du montant, à retirer par Mobile Money. Un cadeau ne t’achète rien : la réponse reste libre.', 'Pick a sticker: it shows up in your conversation, with your note if you write one. {name} receives 80 % of the amount, withdrawable via Mobile Money. A gift buys you nothing: the reply stays free.'];
D['chat.giftPh2'] = ['Pour te faire sourire 😊', 'To make you smile 😊'];
D['chat.giftPh3'] = ['Une petite attention pour toi 🌸', 'A little something for you 🌸'];

// ───────── Parcours d'inscription : une question à la fois (app/inscription) ─────────
D['fu.step'] = ['Étape {n} sur 6', 'Step {n} of 6'];
D['fu.start'] = ['Commencer', 'Start'];
D['fu.next'] = ['Continuer', 'Continue'];
D['fu.skip'] = ['Passer cette question', 'Skip this question'];
D['fu.resume'] = ['On reprend où tu t’étais arrêté(e).', 'Picking up where you left off.'];
D['fu.restart'] = ['Recommencer', 'Start over'];
D['fu.ans'] = ['ans', 'years'];
D['fu.1.t'] = ['Construisons ton profil, une question à la fois.', 'Let’s build your profile, one question at a time.'];
D['fu.1.p'] = ['Six questions courtes, environ deux minutes.', 'Six short questions, about two minutes.'];
D['fu.1.r1'] = ['Une question par écran, rien d’autre', 'One question per screen, nothing else'];
D['fu.1.r2'] = ['Tu peux t’arrêter et revenir : tes réponses restent sur cet appareil', 'You can stop and come back: your answers stay on this device'];
D['fu.1.r3'] = ['Gratuit, et ton compte n’est créé qu’à la dernière étape', 'Free, and your account is only created at the very last step'];
D['fu.2.t'] = ['Qu’est-ce que tu viens chercher ici ?', 'What are you looking for here?'];
D['fu.2.why'] = ['Ton intention est affichée sur ton profil et sert aux filtres : elle évite les malentendus.', 'Your intention is shown on your profile and used in filters: it avoids misunderstandings.'];
D['fu.2.relation_serieuse'] = ['Construire quelque chose de durable, sans se précipiter.', 'Build something lasting, without rushing.'];
D['fu.2.mariage'] = ['Tu sais où tu vas : le mariage est ton but.', 'You know where you’re going: marriage is the goal.'];
D['fu.2.amitie'] = ['Rencontrer des gens, élargir ton cercle.', 'Meet people, widen your circle.'];
D['fu.2.decouverte'] = ['Pas d’objectif fixé : tu veux voir, discuter, rencontrer.', 'No set goal: you want to see, talk, meet.'];
D['fu.3.t'] = ['Qu’est-ce qui compte le plus chez quelqu’un ?', 'What matters most to you in someone?'];
D['fu.3.why'] = ['Trois choix maximum. Ils disent ce qui compte pour toi, à côté de ton intention.', 'Up to three choices. They say what matters to you, next to your intention.'];
D['fu.3.n'] = ['{n} sur 3', '{n} of 3'];
D['v.serieux'] = ['Du sérieux', 'Seriousness'];
D['v.humour'] = ['De l’humour', 'Humour'];
D['v.famille'] = ['La famille', 'Family'];
D['v.foi'] = ['La foi', 'Faith'];
D['v.voyages'] = ['Les voyages', 'Travel'];
D['v.ambition'] = ['De l’ambition', 'Ambition'];
D['v.douceur'] = ['De la douceur', 'Gentleness'];
D['v.independance'] = ['L’indépendance', 'Independence'];
D['fu.4.t'] = ['Où vis-tu ?', 'Where do you live?'];
D['fu.4.why'] = ['Ta ville apparaît sur ton profil et sert aux recherches. Ton adresse exacte n’est jamais demandée.', 'Your city appears on your profile and is used in searches. Your exact address is never asked.'];
D['fu.5.t'] = ['Toi, et la personne que tu veux rencontrer.', 'You, and the person you want to meet.'];
D['fu.5.why'] = ['Pour ne te montrer que des personnes de l’âge et du genre qui t’intéressent. 18 ans minimum.', 'So we only show you people of the age and gender you’re interested in. 18 or older.'];
D['fu.5.toi'] = ['Toi', 'You'];
D['fu.5.age'] = ['Ton âge', 'Your age'];
D['fu.5.seek'] = ['La personne que tu rencontres', 'The person you’re meeting'];
D['fu.5.ageMin'] = ['Âge minimal', 'Minimum age'];
D['fu.6.t'] = ['Ce qui te fait rire…', 'What makes you laugh…'];
D['fu.6.why'] = ['Une phrase personnelle vaut mieux qu’une liste de centres d’intérêt : elle s’affiche sur ton profil.', 'A personal line beats a list of hobbies: it’s shown on your profile.'];
D['fu.6.ph'] = ['Une situation, un film, un défaut…', 'A situation, a film, a flaw…'];
D['fu.7.t'] = ['Voici ton profil.', 'Here’s your profile.'];
D['fu.7.why'] = ['C’est ce que les membres verront en premier. Il manque ton prénom : c’est le seul nom affiché.', 'This is what members see first. Your first name is missing: it’s the only name shown.'];
D['fu.7.prenom'] = ['Ton prénom', 'Your first name'];
D['fu.7.photo'] = ['Photo à venir', 'Photo to come'];
D['fu.7.suite'] = ['Voici ce qui t’attend une fois inscrit(e).', 'Here’s what awaits once you’re signed up.'];
D['fu.7.illus'] = ['Aperçu illustratif', 'Illustrative preview'];
D['fu.7.city'] = ['Des membres vérifiés de {ville} partagent ton intention.', 'Verified members in {ville} share your intention.'];
D['fu.7.country'] = ['Des membres vérifiés en {pays} partagent ton intention.', 'Verified members in {pays} share your intention.'];
D['fu.7.f1p'] = ['Des personnes près de chez toi, avec l’âge, la ville et l’intention que tu as choisis. Un like de chaque côté ouvre la conversation.', 'People near you, with the age, city and intention you chose. A like on both sides opens the conversation.'];
D['fu.7.f2t'] = ['Des profils vérifiés une par une', 'Profiles verified one by one'];
D['fu.7.f2p'] = ['Photos, vidéo selfie ou pièce d’identité : chaque profil est contrôlé par une personne de l’équipe.', 'Photos, a selfie video or an ID: every profile is checked by a person on our team.'];
D['fu.7.f3t'] = ['Un fil, pour voir qui est la personne', 'A feed, to see who someone is'];
D['fu.7.f3p'] = ['Des publications courtes : on découvre la personne avant de liker.', 'Short posts: you get to know the person before liking.'];
D['fu.7.f4t'] = ['Un cadeau met en avant, il n’achète rien', 'A gift highlights, it buys nothing'];
D['fu.7.f4p'] = ['Offrir un cadeau met un profil en avant pendant un temps. Il n’achète ni réponse, ni rencontre.', 'Sending a gift puts a profile forward for a while. It buys neither a reply nor a date.'];
D['fu.7.lock'] = ['Ces fonctions s’ouvrent dès que ton profil est vérifié par l’équipe.', 'These open as soon as your profile is verified by the team.'];
D['fu.8.t'] = ['Où t’envoyer ton code ?', 'Where should we send your code?'];
D['fu.8.why'] = ['Ton email sert à confirmer ton compte, puis à le retrouver. Il ne s’affiche jamais sur ton profil.', 'Your email confirms your account, then lets you get back to it. It’s never shown on your profile.'];
D['fu.8.progress'] = ['Ta progression est gardée sur cet appareil : tu reprendras où tu t’es arrêté(e).', 'Your progress is kept on this device: you’ll pick up where you left off.'];
D['fu.9.t'] = ['Dernière étape : ton accès.', 'Last step: your access.'];
D['fu.9.why'] = ['Un mot de passe de 8 caractères minimum, avec une lettre et un chiffre.', 'A password of at least 8 characters, with a letter and a number.'];
D['fu.9.show'] = ['Afficher le mot de passe', 'Show password'];
D['fu.9.hide'] = ['Masquer le mot de passe', 'Hide password'];
D['fu.9.have'] = ['Déjà inscrit(e) ?', 'Already signed up?'];
D['fu.9.login'] = ['Se connecter', 'Log in'];

// ───────── « Ouvre ta boîte mail » : vérification en temps réel (components/AttenteConfirmation) ─────────
D['ce.wait'] = ['Dès que tu ouvres le lien, cette page avance toute seule.', 'As soon as you open the link, this page moves on by itself.'];
D['ce.checking'] = ['On vérifie…', 'Checking…'];
D['ce.checked'] = ['C’est confirmé. On ouvre ton espace…', 'Confirmed. Opening your space…'];
D['ce.checkedManually'] = ['J’ai ouvert le lien', 'I opened the link'];
D['ce.notYet'] = ['Pas encore confirmé. Si le lien s’est ouvert dans une autre application, reviens ici après.', 'Not confirmed yet. If the link opened in another app, come back here afterwards.'];

// ───────── Tableau de bord d'accueil : la checklist (app/accueil) ─────────
D['ac.t'] = ['Bienvenue, {p} !', 'Welcome, {p}!'];
D['ac.t0'] = ['Bienvenue.', 'Welcome.'];
D['ac.p'] = ['Quatre étapes pour être prêt(e). Aucune n’est longue, et tu peux revenir ici à tout moment.', 'Four steps to be ready. None is long, and you can come back here any time.'];
D['ac.progress'] = ['{n} sur 4', '{n} of 4'];
D['ac.1.t'] = ['Vérifie ton numéro', 'Verify your number'];
D['ac.1.p'] = ['Un numéro ne peut servir qu’à un seul compte. Aucun SMS n’est envoyé, et il ne s’affiche jamais.', 'A number can only be used for one account. No SMS is sent, and it’s never shown.'];
D['ac.2.t'] = ['Complète ton profil', 'Complete your profile'];
D['ac.2.p'] = ['Tes réponses de l’inscription sont enregistrées. Ajoute ton nom (privé), ta situation et ta présentation.', 'Your sign-up answers are saved. Add your last name (private), your situation and your introduction.'];
D['ac.3.t'] = ['Fais vérifier ton profil', 'Get your profile verified'];
D['ac.3.p'] = ['Deux photos, puis une courte vidéo selfie : vérifiées par une personne de l’équipe. C’est ce qui rassure tout le monde ici.', 'Two photos, then a short selfie video: checked by a person on our team. It’s what reassures everyone here.'];
D['ac.3.cours'] = ['Vérification en cours', 'Verification in progress'];
D['ac.4.t'] = ['Envoyer ton premier like', 'Send your first like'];
D['ac.4.p'] = ['Les profils vérifiés près de chez toi t’attendent.', 'Verified profiles near you are waiting.'];
D['ac.done.t'] = ['Tu es prêt(e) !', 'You’re all set!'];
D['ac.done.p'] = ['Ton profil est vérifié et ton premier like est envoyé. La suite se vit dans l’application.', 'Your profile is verified and your first like is sent. The rest happens in the app.'];
D['ac.applied'] = ['Tes réponses de l’inscription ont été ajoutées à ton profil.', 'Your sign-up answers were added to your profile.'];
D['ac.review'] = ['Revoir', 'Review'];
D['fu.4.pick'] = ['Choisis ton pays', 'Choose your country'];
D['fu.9.edit'] = ['Modifier', 'Change'];
D['ac.after'] = ['Après la vérification', 'After verification'];
