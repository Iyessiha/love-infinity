# Love Infinity

Application de rencontres vérifiées, lancée d'abord à Abidjan. « Ici, tout le monde est vrai. »

Pile : Next.js (PWA), Supabase (authentification, base, stockage), Vercel.

## Démarrer

```bash
cp .env.example .env.local   # puis remplir les clés (voir ci-dessous)
npm install
npm run dev
```

Variables : `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (serveur seulement, jamais dans le navigateur), `HASH_SECRET` (longue chaîne aléatoire), `NEXT_PUBLIC_SITE_URL`, et `NEXT_PUBLIC_TURNSTILE_SITE_KEY` pour le CAPTCHA.

## Réglages Supabase à faire dans le tableau de bord

- Authentication > Providers > Email : confirmation d'email activée.
- Authentication > Attack Protection : activer le CAPTCHA (Cloudflare Turnstile) avec la clé secrète.
- Authentication > URL Configuration : ajouter `<NEXT_PUBLIC_SITE_URL>/auth/callback` aux URL de redirection.
- Authentication > Providers > Phone : laisser désactivé (aucun SMS).

## Base de données

Les migrations sont dans `supabase/migrations`. La première (`0001_socle.sql`) crée les profils, la liste des emails jetables, les numéros uniques, les tentatives d'inscription et la liste d'attente.

## Cadeaux virtuels (migrations 0057 à 0060)

Les cadeaux offerts sur le Fil sont des stickers 3D (WebP détourés) servis depuis `public/cadeaux/<code>-640.webp` (sélecteur, effet d'envoi) et `<code>-192.webp` (pastilles sur les publications, historique du portefeuille, push, admin). Le `code` de `cadeaux_catalogue` est la clé ; sans visuel, l'emoji de repli de `lib/cadeaux.ts` s'affiche. Pour ajouter un visuel : déposer le PNG source (fond blanc, sujet centré) dans `design/cadeaux/src/` (dossier ignoré par Git), puis `node scripts/cadeaux-images.mjs <code>` — détourage par flood-fill, recadrage carré, export 640 et 192 px.
Les prix sont des multiples de 50 FCFA (50 à 50 000). Le sélecteur classe les cadeaux par valeur en quatre paliers (`lib/cadeaux.ts` : petit < 1 000, moyen, grand ≥ 5 000, exceptionnel ≥ 20 000) ; les tuiles des paliers grand et exceptionnel sont animées, et l'ampleur de l'effet d'envoi suit le palier.

### Cadeau d'attention (migration 0061)

Depuis Découvrir, le bouton 🎁 de la pile ouvre la même grille de stickers (`components/SelecteurCadeau.tsx`, partagée avec le Fil) : le like part **avec** un cadeau et un mot facultatif (≤ 120, filtre anti-contact). Un seul appel, `/api/cadeau/aimer` → RPC atomique `aimer_avec_cadeau(p_pour, p_cadeau, p_message)` : le swipe déclenche les triggers de `0003` (compte actif, compatibilité, blocage, 5 likes/jour, match) puis `envoyer_cadeau(…, 'profil', p_pour, …)` débite le portefeuille ; si le cadeau est refusé (solde, plafond, déjà envoyé…), le like est annulé. Règles : un seul cadeau par profil et par 7 jours glissants (`cadeau_deja_envoye`), en plus des 5 cadeaux / 50 000 FCFA par jour.
Côté destinataire, `likes_recus()` renvoie le cadeau (le plus récent non remboursé) et classe les likes **avec cadeau en tête** (prix décroissant), puis avec mot, puis les autres. La carte reçoit un anneau doré tant que le cadeau est « en avant » (`DUREE_MISE_EN_AVANT` : 24 h / 72 h / 7 j selon le palier) et la pastille du sticker ; elle est **révélée même sans Premium** (c'est la promesse faite à l'envoyeur). Trois actions libres : Répondre (= like en retour, match si réciproque, via `/api/swipe`), **Merci 🌸** (`/api/cadeau/merci` → `remercier_cadeau`, push `likes` à l'envoyeur vers `/profil/<id>`, aucun match), Passer. Un cadeau achète de la visibilité, jamais une réponse.
**Vue garantie** : ouvrir `/likes` appelle `marquer_cadeaux_profil_vus()` ; un cadeau d'attention non vu après `cadeau_vue_delai_h` (72 h) est remboursé à 100 % par le cron quotidien `/api/cron/remboursements` (`rembourser_cadeaux_profil_non_vus` : donneur +prix, destinataire −net, plateforme −part ; rien n'est repris si le destinataire a déjà retiré). Écritures `cadeau_rembourse` / `cadeau_repris` dans l'historique du portefeuille. Tests : section 8 de `supabase/tests/cadeaux.test.sql`.

### Cloche de notifications, « ton match est en ligne », cadeau en conversation (migration 0062)

**Cloche.** Tout ce qui est poussé (`lib/push.ts` → `pousser()`) est d'abord **journalisé** dans `notifications` (titre, corps, lien, catégorie `messages` / `likes` / `sorties` / `compte`, clé de dédoublonnage), même si le membre n'a aucun abonnement push — la cloche 🔔 de l'en-tête de Messages (`components/ClocheNotifs.tsx`) affiche cette liste : badge de non lus (`notifications_non_lues`), ouvrir = tout marquer lu (`notifications_marquer_lues`), chaque entrée ouvre sa page (conversation, likes, profil…). RPC en lecture : `notifications_liste(p_limit)` (30 max par ouverture, RLS `notifications_lecture_perso`). Le service worker prévient les pages ouvertes à chaque push reçu (`postMessage {type:'li-notif'}`), la cloche se rafraîchit aussi au retour de focus et chaque minute ; le cron horaire purge le journal de plus de 30 jours (`purger_notifications`). Les pushes marketing (réactivation J+3 / J+7) et les relances d'inscription restent envoyés mais **hors cloche** (`{ cloche: false }`), réservée à l'essentiel. Les catégories désactivées dans les réglages (`notif_prefs`) ne sont ni poussées ni journalisées.
**Tiroir du téléphone.** Les notifications passent par le Web Push déjà en place (`push_abonnements`, clés VAPID, `public/sw.js` → `showNotification`, pastille sur l'icône) : elles arrivent dans le centre de notifications du système, app en arrière-plan **ou fermée**. Sur iPhone, Web Push n'existe que pour une PWA **ajoutée à l'écran d'accueil** (iOS 16.4+), d'où l'invite `InviteNotifs` après un match ; sur Android, Chrome affiche les pushes dès l'autorisation accordée.
**« Ton match est en ligne, va lui écrire ».** À l'ouverture d'une session membre (`PresenceApp`, une fois par onglet), `POST /api/presence/en-ligne` appelle la RPC `matchs_a_prevenir_en_ligne()` : elle note mon passage (`profiles.annonce_en_ligne_le`), ne fait rien si je masque ma présence, et renvoie au plus 20 matchs actifs (non bloqués) qui **ne m'ont pas écrit depuis 24 h** — au plus une annonce par membre et par 24 h. Chacun reçoit un push `messages` « <prénom> est en ligne, va lui écrire 💬 » avec l'URL de la conversation (clé `enligne:<match>:<jour>`, donc un seul par jour et par conversation), journalisé dans la cloche. Le contenu des messages n'est jamais transmis.
**Cadeau en conversation.** Le bouton 🎁 de l'en-tête du chat ouvre la même feuille que le Fil (`FeuilleCadeau`, `contexte="chat"` : pastilles adaptées, pas de promesse de mise en avant). `envoyer_cadeau(…, 'match', <match_id>, …)` vérifie que le match relie bien les deux membres, puis **débite et écrit le message-cadeau dans la même transaction** (`messages.cadeau_id`, corps = le mot ou 🎁) ; mêmes garde-fous (solde, 5 / 50 000 FCFA par jour, anti-contact, blocage). Le message s'affiche en bulle dorée avec le sticker du catalogue (résolu côté client via `cadeaux` → `cadeaux_catalogue`, RLS participants), arrive par Realtime comme un message, remonte dans `mes_matchs()` (« dernier message 🎁 »), et le destinataire reçoit un push `messages` « T'a offert un cadeau dans votre conversation 🎁 » via `/api/notif/chat` (`kind: 'cadeau'`, clé `cadeaumsg:<id>`, jamais le mot). Pas de vue garantie ni de remboursement ici (c'est un échange direct) ; le cadeau figure normalement dans le portefeuille du destinataire. Tests : section 9 de `supabase/tests/cadeaux.test.sql`.

## Fil, stories et profils

Le Fil (`/fil`) et les stories partagent les mêmes publications. Deux « likes » coexistent : le like social d'une publication est une **fleur** (RPC `interagir_post`), le like **dating** — cœur rouge, double-tap sur le Fil, bouton cœur de Découvrir et des stories — passe par `/api/swipe` et peut créer un match. L'avatar et le nom de l'auteur ouvrent sa fiche en lecture seule (`/profil/<id>`, `components/FicheMembre.tsx`) : même visibilité que le Fil (compte vérifié niveau ≥ 2, non suspendu, aucun blocage d'un côté ou de l'autre), signalement possible. Le solde du portefeuille est rappelé dans le sélecteur de cadeaux et sur la page « Moi » ; la recharge se fait sur `/moi/portefeuille`.
Les stories (24 h, anneau du rail) et les posts du Fil (7 j) sont deux formats de la même table `stories` (`destination`) ; le composeur « + » du Fil propose le choix explicitement (`ajouter_story` ou `ajouter_post_fil`). L'auteur voit ses statistiques dans le Fil (👁 vues, fleurs, commentaires, cadeaux) et sur **Mes publications** (`/moi/publications`) : synthèse, filtre Stories/Fil, expiration, vues (prénoms pour les abonnés), cadeaux reçus et FCFA, suppression, ouverture sur le Fil (`/fil?p=<id>`).

## Parcours construit

Accueil, inscription (email et mot de passe choisi, CAPTCHA, piège à robots, limite par IP), confirmation d'email, numéro de téléphone (pays au choix, unique, sans SMS). Le profil en trois étapes, la vérification et l'abonnement suivent.

## Vérification et administration

Trois niveaux : photos (1), selfie vidéo avec geste tiré au hasard par la base (2), pièce d'identité recto/verso (3). Les fichiers de vérification sont dans un bucket privé, lisibles seulement par l'administrateur, et supprimés dès la décision. Les photos de profil sont conservées.

Messagerie : réservée aux matchs. Il faut un compte actif et au moins le niveau 2 (selfie vidéo) pour écrire, 20 messages par minute au maximum. Chaque conversation permet de bloquer ou de signaler ; les signalements sont lus par les administrateurs sur `/admin/signalements`.

Pour te donner les droits d'administrateur, après ta première inscription, exécute dans l'éditeur SQL de Supabase :

```sql
insert into public.admins (user_id)
select id from auth.users where email = 'TON_EMAIL';
```

Après connexion, un administrateur arrive automatiquement sur `/admin` (tableau de bord : vérifications en attente, membres, lien vers le tableau de chiffres si `NEXT_PUBLIC_ADMIN_DASHBOARD_URL` est renseigné). La page de traitement des vérifications est `/admin/verifications`. Elle répond « introuvable » à tout utilisateur qui n'est pas administrateur.

## Paiement (GeniusPay)

1. Dans le tableau de bord GeniusPay, crée des clés **sandbox** et renseigne `GENIUSPAY_API_KEY` et `GENIUSPAY_API_SECRET`.
2. Déclare le webhook `<SITE>/api/paiement/webhook` (événements `payment.*`), copie le secret `whsec_…` dans `GENIUSPAY_WEBHOOK_SECRET` (il n'est affiché qu'une fois).
3. Teste un achat en sandbox, puis remplace par les clés `live`.
Les prix sont dans la table `plans` (modifiables sans redéployer). L'abonnement s'active uniquement par le webhook signé, après vérification du montant.
