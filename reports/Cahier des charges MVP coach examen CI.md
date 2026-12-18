# Cahier des charges — MVP « Coach Examen » (Côte d'Ivoire)

Version 0.1 — 18 décembre 2026
Base : rapport « Soutien scolaire examens Afrique » (même dossier).

---

## 1. Objectif

Vérifier en une session d'examen (juin 2027) que **des parents ivoiriens paient de petits montants en mobile money** pour un coach de révision IA, et que **les élèves progressent** de façon mesurable.

Ce MVP n'est pas le produit final : il doit répondre à 3 questions.

1. Les élèves l'utilisent-ils plusieurs fois par semaine ?
2. Les parents paient-ils (essai gratuit → payant ≥ 5 %) ?
3. Les notes aux examens blancs montent-elles ?

## 2. Périmètre

| Inclus dans le MVP | Exclu (plus tard) |
|---|---|
| BEPC Côte d'Ivoire | BAC, CEPE, autres pays |
| 2 matières : **Mathématiques** et **Français** | Physique-chimie, SVT, anglais… |
| Canal élève : **WhatsApp** | Appli mobile native, Telegram |
| Page web parent légère (lien, sans appli) | Tableau de bord école / marque blanche |
| Paiement Orange Money, MTN MoMo, Moov, Wave via un agrégateur | Carte bancaire, facturation école |
| Console admin web interne | Marketplace de répétiteurs humains |

Pourquoi WhatsApp d'abord : rien à installer, déjà sur tous les téléphones, peu de data. Ses limites (coût par conversation, règles de Meta, peu de contrôle de l'interface) sont compensées par la page web parent, qui porte le suivi et le paiement. Le cœur du moteur reste indépendant du canal, pour pouvoir ajouter une web app ou Telegram ensuite sans tout refaire.

## 3. Utilisateurs

- **Élève** (3e, 14-17 ans) : révise, pose des questions, fait des exercices.
- **Parent** : paie, reçoit le bulletin, veut être rassuré.
- **Admin / enseignant relecteur** : charge et valide les annales, suit les chiffres, gère les incidents.

## 4. Parcours principaux

### 4.1 Inscription (élève ou parent)
1. Lien ou QR code (affiche, Facebook, TikTok, ambassadeurs) → ouvre WhatsApp avec un message pré-rempli.
2. Le bot demande : prénom, classe (3e), établissement (facultatif), numéro du parent.
3. Le bot envoie au parent un message de confirmation (consentement, l'élève est mineur).
4. **Diagnostic** : 10 questions par matière → niveau par chapitre.
5. Plan de révision daté jusqu'à l'examen, envoyé à l'élève.

### 4.2 Révision quotidienne
- Rappel du jour à l'heure choisie (ex. 18 h) : « 15 minutes aujourd'hui : fractions ».
- Mini-leçon courte + 3 à 5 exercices tirés des annales.
- L'élève répond en texte ou **envoie une photo** de sa feuille.
- Série de jours (« 7 jours d'affilée ! ») pour créer l'habitude.

### 4.3 Question libre (« J'ai pas compris… »)
- L'IA **guide pas à pas sans donner la réponse directement** (méthode socratique).
- Réponses ancrées dans le programme ivoirien et les annales (pas de hors-programme).
- Si l'IA n'est pas sûre → elle le dit et la question part en file pour l'enseignant relecteur.

### 4.4 Examen blanc
- Un sujet type BEPC toutes les 3-4 semaines, chronométré, corrigé avec barème.
- Note envoyée à l'élève et au parent.

### 4.5 Parent
- **Bulletin chaque dimanche** sur WhatsApp : temps de révision, exercices réussis, points faibles, prochaine étape.
- Lien vers la page web parent : historique, notes d'examens blancs, abonnement, paiement.

### 4.6 Paiement
- Essai gratuit de 7 jours, puis le bot envoie un lien de paiement au parent.
- Paiement mobile money via agrégateur (à choisir : CinetPay, PayDunya, Wave Business ou équivalent — comparer frais et délais de versement).
- Accès coupé en douceur à l'expiration (rappel J-2, J0).

## 5. Offres et prix (à tester)

| Offre | Prix | Contenu |
|---|---|---|
| Essai | Gratuit, 7 jours | Diagnostic + plan + 7 jours de coach |
| Pass semaine | 1 000 FCFA | Tout le coach |
| Mensuel | 3 000 FCFA | Tout le coach + bulletin parent |
| **Pass BEPC** (mars → examen) | 9 000 FCFA | Tout + 3 examens blancs |
| Famille | +50 % | Jusqu'à 3 enfants |

Tester au moins 2 niveaux de prix sur des groupes séparés.

## 6. Fonctions détaillées

### Élève (WhatsApp)
- Commandes simples par menu : `Réviser`, `Question`, `Examen blanc`, `Mon plan`, `Aide`.
- Messages texte, boutons, listes, envoi/réception d'images.
- Lecture de photos de copie (OCR + IA vision) pour corriger un exercice.
- Notes vocales : **hors MVP** (à évaluer).

### Parent (WhatsApp + page web)
- Consentement à l'inscription.
- Bulletin hebdomadaire.
- Page web : connexion par code reçu sur WhatsApp (pas de mot de passe), progression, paiement, résiliation.

### Admin (console web)
- Import des annales (sujets + corrigés) par matière/chapitre ; statut « validé par un enseignant ».
- File des questions signalées par l'IA.
- Tableau de bord : inscrits, actifs/jour, diagnostics finis, conversions, revenus, coût IA + WhatsApp par élève.
- Gestion des abonnements et remboursements.

## 7. Contenu

- 5 dernières années d'annales BEPC CI en maths et français, avec corrigés **relus par 2 enseignants** (rémunérés).
- Découpage par chapitre du programme officiel de 3e.
- Banque de 300 à 500 exercices au lancement.
- Vérifier les droits d'utilisation des sujets officiels et des corrigés tiers avant lancement.

## 8. Architecture technique (proposition)

```
WhatsApp Business Cloud API ──► Webhook (backend)
                                    │
               ┌────────────────────┼────────────────────┐
               ▼                    ▼                    ▼
      Moteur de coaching     Service IA (LLM +      Paiement (agrégateur
      (plan, rappels,        recherche dans les     mobile money,
       séries, quiz)         annales, vision)       webhooks)
               │                    │                    │
               └──────────► Base de données ◄────────────┘
                              (Postgres)
                                    ▲
                 Page web parent + console admin (web)
```

- **Backend** : Node.js/TypeScript ou Python ; Postgres (Supabase possible pour aller vite).
- **IA** : un LLM récent avec recherche dans la base d'annales (RAG) et lecture d'images ; consignes strictes « guider sans donner la réponse ».
- **Tâches planifiées** : rappels quotidiens, bulletins du dimanche, expirations.
- **Moteur indépendant du canal** : une couche « canal » (WhatsApp aujourd'hui, web/Telegram demain).
- Hébergement : un fournisseur cloud standard ; prévoir journaux et alertes.

## 9. Coûts à chiffrer avant de coder

| Poste | À vérifier |
|---|---|
| WhatsApp Business API | Tarif Meta par message/conversation pour la Côte d'Ivoire (rappels = messages « utility/marketing » payants) |
| IA | Coût moyen par élève actif/mois (texte + photos) |
| Mobile money | Commission de l'agrégateur (souvent quelques %) |
| Contenu | Rémunération des enseignants relecteurs |

**Règle** : coût IA + WhatsApp + paiement < 30 % du prix mensuel (≈ 900 FCFA pour 3 000 FCFA). Sinon, réduire les rappels payants ou basculer une partie sur la page web.

## 10. Conformité et sécurité

- Loi ivoirienne sur les données personnelles (2013) et l'autorité de protection (ARTCI) : **vérifier les formalités** (déclaration/autorisation) avant lancement.
- Élèves mineurs : consentement du parent obligatoire, données minimales, pas de publicité ciblée.
- Ne jamais aider à la fraude : refuser de traiter des « sujets qui circulent » pendant la période d'examen.
- Politique de confidentialité et CGU simples, en français.

## 11. Indicateurs de réussite (fin du test)

| Indicateur | Cible |
|---|---|
| Diagnostic terminé / inscrits | ≥ 40 % |
| Élèves actifs ≥ 3 jours/semaine | ≥ 30 % des inscrits |
| Essai → payant | ≥ 5 à 10 % |
| Progression aux examens blancs | +2 points /20 en moyenne |
| Coût variable / revenu | < 30 % |

## 12. Planning (8 à 10 semaines)

| Semaines | Livrables |
|---|---|
| 1-2 | Choix agrégateur paiement + compte WhatsApp Business vérifié ; chiffrage des coûts ; recrutement 2 enseignants ; vérification ARTCI |
| 2-4 | Import et relecture des annales ; moteur de diagnostic et de plan ; bot WhatsApp de base |
| 4-6 | IA tuteur (texte + photo) ; rappels et séries ; examens blancs |
| 6-7 | Paiement mobile money ; page parent ; bulletin du dimanche ; console admin |
| 8 | Test fermé avec 30-50 élèves (1-2 établissements ou un groupe de parents) |
| 9-10 | Corrections, puis lancement public **avant mars 2027** |

## 13. Après le MVP (si les chiffres sont bons)

1. Ajouter le BAC et les autres matières.
2. Option répétiteur humain (séances payantes).
3. Offre écoles / marque blanche (tableau de bord prof, facturation par élève).
4. Autres pays : Sénégal (BFEM/BAC), Cameroun, RDC (Exetat) — même moteur, nouvelles annales.

## 14. Décisions à prendre maintenant

1. Nom et marque du coach.
2. Agrégateur de paiement.
3. Construire soi-même ou partir d'un outil no-code/low-code pour le premier test.
4. Budget de lancement (contenu + IA + marketing local).
