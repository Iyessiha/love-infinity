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
