# loveinfinity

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
### Envoi de cadeau instantané, recharge sur place, devise d'affichage (migration 0064)

**Instantané partout.** Catalogue des cadeaux et solde sont partagés entre Découvrir, le Fil et les conversations (`lib/portefeuilleClient.ts` : une seule lecture par onglet, mémoire 10 min, solde ajusté après chaque cadeau ou recharge) et préchargés à l'ouverture des écrans : la feuille cadeau s'ouvre pleine. **Découvrir** : la feuille se referme et la carte s'envole tout de suite, la pile avance sans attendre le serveur (`agir(..., immediat)`), le like + débit partent en parallèle (`aimer_avec_cadeau`, atomique) ; si la base refuse, la carte revient (sauf si le membre a déjà agi sur la suivante) et l'erreur s'affiche ; « annuler » attend le swipe en route avant d'appeler `annuler_swipe`. **Fil** : le sticker s'affiche sous la publication (identifiant provisoire) et l'effet joue immédiatement, `envoyer_cadeau` tourne en parallèle, l'identifiant réel remplace le provisoire (le push a besoin du vrai) ; en cas de refus le sticker disparaît, le solde est restauré et la feuille se rouvre avec l'explication. **Conversation** : la bulle-cadeau « en envoi » apparaît aussitôt (`etat: 'envoi'`), puis la bulle réelle la remplace (dédoublonnée par id, Realtime compris) ; en cas de refus rien n'a été débité, la bulle disparaît et la feuille se rouvre.

**Solde insuffisant → recharge sur place.** Dès que le cadeau choisi dépasse le solde connu, le bouton « Envoyer » devient **« Recharger »** (et la ligne de solde affiche « Il te manque {x} · Recharger ») ; si le serveur refuse quand même (`solde_insuffisant`), l'alerte propose la même action. `components/FeuilleRecharge.tsx` : mêmes montants que le portefeuille (liste serveur `MONTANTS_RECHARGE`, presélection = plus petit montant qui couvre le manque), même paiement GeniusPay, via `POST /api/paiement/creer { type: 'recharge', montant, retour }` — `retour` est un chemin membre autorisé (`/decouvrir`, `/fil`, `/likes`, `/matchs/<id>`, `/vip…`) vers lequel GeniusPay ramène le membre (`?paiement=ok|echec`) ; `PaiementRetourApp` (racine) affiche un bandeau de confirmation et rafraîchit le solde connu. Le bouton d'envoi n'est jamais désactivé sur solde bas : le serveur décide toujours.

**Devise d'affichage (XOF, EUR, USD).** `profiles.devise` (défaut `XOF`, contrainte de valeur) + RPC `definir_devise(p_devise)` (membre connecté, seulement sa ligne ; anon sans privilège). Réglage « Devise d'affichage » dans `/moi/parametres` (`ReglageDevise`) ; `DeviseApp` (racine) applique la devise du profil à l'appareil à l'ouverture de session (le sélecteur des pages publiques reste local au visiteur). Tous les montants membre passent par `useMontant()` / `<Montant>` (feuille cadeau, grille des cadeaux, Fil, Likes, Mes publications, portefeuille, solde de /moi) : « 1 234 FCFA », « 1,88 € », « 2,09 $ ». **Le FCFA reste la référence et la monnaie de paiement** : les montants payés (recharge, retrait) restent affichés en FCFA, les autres sont signalés comme indicatifs hors XOF. Pas de système de crédits : le portefeuille reste en FCFA. `LangRacine` (racine) donne enfin la bonne langue aux composants montés hors pages (guide, présence).

Tests (transaction annulée) : `supabase/tests/devise_profil.test.sql`.

### Opportunités et guide « Découvrir l'app » (migration 0063)

**Chaque membre sait ce qu'il peut saisir.** La RPC `opportunites_candidates(p_limite)` (service role uniquement) renvoie, pour chaque membre actif (compte actif, non en pause, créé depuis plus d'une heure), **la première action qu'il n'a jamais faite**, dans cet ordre : compléter son profil (3 photos + bio) → premier like → première story/post → première recharge → premier cadeau → candidature ambassadeur → premier filleul → certification (pièce d'identité) → abonnement. Chaque opportunité n'est proposée **qu'une fois** (clé `opp:<type>:<membre>` dans `notif_envoyees`, écrite par `pousser()`), et un membre ne reçoit **au plus une opportunité par 24 h**. Le cron horaire `/api/cron/notifications` les envoie une fois par jour (passage de 10 h UTC, heure d'Abidjan) : push `compte` + entrée dans la cloche, avec le lien direct vers la page concernée (`lib/opportunites.ts` : textes FR/EN `OPPORTUNITES` + `envoyerOpportunites()`, lots de 8 en parallèle, catégories désactivées dans `notif_prefs` respectées). Les membres déjà inscrits comme les futurs membres sont couverts (compte actif créé depuis plus d'une heure). **Envoi immédiat** : `/admin/notifications` (menu Communauté → Notifications) affiche les membres qui ont une opportunité à recevoir maintenant (par type), le journal des 7 derniers jours, et un bouton « Envoyer maintenant » (action serveur `envoyerMaintenant`, réservé aux admins) qui déclenche le même envoi pour tous — mêmes garde-fous : jamais deux fois la même opportunité, une par membre et par 24 h. Les textes reprennent les termes réels du programme (50 FCFA par inscription vérifiée + 5 % pour l'ambassadeur, 7 jours d'Essentiel par filleul vérifié, 80 % des cadeaux au destinataire, retrait dès 10 000 FCFA, certification requise pour retirer) — jamais de promesse de réponse, un cadeau « met en avant, il n'achète rien ».

**Guide de découverte.** `mon_parcours()` (authentifié) renvoie l'état du membre (`prenom`, `actif`, `tuto_vu`, `guide_vu`, et pour chaque étape : `profil`, `photos`, `verifie`, `certifie`, `like`, `match`, `message`, `story`, `recharge`, `cadeau_envoye`, `cadeau_recu`, `ambassadeur`, `ambassadeur_actif`, `parrainage`, `abo`). `components/GuideApp.tsx` (monté dans `app/layout.tsx` avec `PresenceApp`) affiche une feuille « Découvrir l'app avec <prénom> » : **l'app en six cartes** (Découvrir, Fil, Likes, Messages, Portefeuille, Ambassadeur — ce qu'on y trouve et ce que ça rapporte) et **le parcours en huit étapes**, cochées en direct depuis la base, la prochaine mise en avant avec un bouton « C'est la prochaine ». Il s'ouvre tout seul **une seule fois**, sur les pages hub (`/decouvrir`, `/fil`, `/likes`, `/matchs`, `/moi`, `/vip`, `/abonnement`), quand le tutoriel de swipe est vu et que le guide ne l'est pas (`tuto_vu && !guide_vu`) ; le fermer appelle `guide_termine()` (→ `profiles.guide_vu`). Il se rouvre à tout moment depuis la carte **« Ton parcours »** de `/moi` (progression + bouton), qui émet l'événement fenêtre `li-guide`. Textes `guide.*` dans `lib/dict.ts`, styles `.guide-*` dans `app/membre.css`. Tests (transaction annulée) : `supabase/tests/parcours_opportunites.test.sql`.


## Fil, stories et profils

Le Fil (`/fil`) et les stories partagent les mêmes publications. Deux « likes » coexistent : le like social d'une publication est une **fleur** (RPC `interagir_post`), le like **dating** — cœur rouge, double-tap sur le Fil, bouton cœur de Découvrir et des stories — passe par `/api/swipe` et peut créer un match. L'avatar et le nom de l'auteur ouvrent sa fiche en lecture seule (`/profil/<id>`, `components/FicheMembre.tsx`) : même visibilité que le Fil (compte vérifié niveau ≥ 2, non suspendu, aucun blocage d'un côté ou de l'autre), signalement possible. Le solde du portefeuille est rappelé dans le sélecteur de cadeaux et sur la page « Moi » ; la recharge se fait sur `/moi/portefeuille`.
Les stories (24 h, anneau du rail) et les posts du Fil (7 j) sont deux formats de la même table `stories` (`destination`) ; le composeur « + » du Fil propose le choix explicitement (`ajouter_story` ou `ajouter_post_fil`). L'auteur voit ses statistiques dans le Fil (👁 vues, fleurs, commentaires, cadeaux) et sur **Mes publications** (`/moi/publications`) : synthèse, filtre Stories/Fil, expiration, vues (prénoms pour les abonnés), cadeaux reçus et FCFA, suppression, ouverture sur le Fil (`/fil?p=<id>`).

### Vidéos jusqu'à 60 secondes (migration 0065)

Stories (24 h) et posts du Fil (7 j) acceptent des vidéos de **60 s** (`lib/video.ts` : `DUREE_MAX = 60`, `MAX_VIDEO = 50 Mo`). Une vidéo **plus longue** est publiée sur ses 60 premières secondes seulement ; une vidéo **plus lourde que 50 Mo** est ré-encodée entière (≤ 60 s). Dans les deux cas, le découpage se fait dans le navigateur (`rognerVideo` : lecture muette dans un `<video>` hors écran, images dessinées sur un canvas capturé à 30 i/s, son piqué via `captureStream()`, `MediaRecorder` en MP4 H.264/AAC quand l'encodeur le propose sinon WebM ; 720p, ~2 Mb/s, une minute ≈ 15 Mo) avec une progression « Découpage de la vidéo… {p} % » sur le bouton (`st.trimming`). Si le navigateur ne sait pas faire (pas de `MediaRecorder`/`captureStream`), on retombe sur l'erreur `st.errLong` / `st.errBig`. `components/Stories.tsx` (anneau « + ») et `components/PublierFil.tsx` (composeur) passent tous deux par `preparerVideo()`. La migration `0065_clips_50mo.sql` passe le bucket privé `clips` de 12 Mo à 50 Mo (MIME inchangés : mp4, webm, quicktime).

### Portefeuille : deux compartiments (`/moi/portefeuille`)

`components/Portefeuille.tsx` sépare **Mes recharges** (total rechargé, montants rapides, bouton « Recharger mes crédits » → GeniusPay, aperçu du catalogue `cadeaux_catalogue` via le cache de `lib/portefeuilleClient.ts`, dernières recharges de la table `recharges` avec statut) et **Mes gains** (total reçu / retirable, retrait Mobile Money, verrou certification, retrait en cours, résumé ambassadeur, aperçu des derniers cadeaux reçus issus de `portefeuille_mouvements`, derniers retraits), puis un historique filtrable (Tout / Recharges / Cadeaux / Retraits). Les visuels de cadeaux passent par `components/CadeauProtege.tsx` (`VignetteCadeau`) : clic droit, glisser-déposer et appui long (iOS) bloqués — de quoi décourager la copie des stickers, pas l'empêcher (un membre déterminé passe par l'onglet réseau).

## Parcours construit

Accueil, inscription (email et mot de passe choisi, CAPTCHA, piège à robots, limite par IP), confirmation d'email, numéro de téléphone (pays au choix, unique, sans SMS). Le profil en trois étapes, la vérification et l'abonnement suivent.

**Landing (`components/pages/Home.tsx`, `app/landing.css`).** Hero « Du vrai. Et ça rapporte. » : on vient d'abord rencontrer quelqu'un de vrai (profils vérifiés un par un), et si tu plais ça peut rapporter (cadeaux → portefeuille, 80 %, Mobile Money) — un cadeau met en avant, il n'achète rien, jamais de promesse de réponse. Pastille « Nouveau » → `#cadeaux`. La section **« Ici, séduire a de la valeur »** montre le catalogue en aperçu : pastille « 14 cadeaux illustrés, de 50 à 50 000 FCFA » et bandeau des 14 stickers réels de l'app (`public/cadeaux/<code>-192.webp`, mêmes noms et prix que la base) qui défile en boucle (CSS seul, pause au survol, immobile si « réduire les animations »), puis les trois cartes Tu offres / Tu reçois / Rien n'est dû, la transparence 20 % et l'appel à l'inscription.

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
