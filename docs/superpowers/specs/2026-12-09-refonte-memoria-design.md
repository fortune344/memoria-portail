# Mémoria — refonte pour la finale du Hackathon IFT

Date : 2026-12-09. Statut : à valider.

Ce document décrit ce qu'on construit d'ici au dépôt (15/12/2026, 23 h 59 UTC) et la préparation de la finale (19/12/2026, 8 h GMT, à l'Institut français du Togo). Il part de l'application existante (Next.js 16, Better Auth, Drizzle, Neon/PGlite) : rien n'est supprimé, tout est réorganisé, et quelques fonctions sont ajoutées.

Les décisions prises par Claude, sans validation explicite de l'utilisateur, sont marquées **[choix Claude]**.

---

## 1. Intention

L'Institut français du Togo travaille avec les communautés tech de Lomé, mais n'en garde aucune trace structurée :
- pas de registre des communautés et des référents ;
- pas d'historique centralisé des événements ;
- des conventions sur papier, sans suivi des échéances ;
- aucun moyen de sortir vite un bilan chiffré.

L'affiche officielle résume le besoin en une phrase : **« un système d'archivage et de documentation des événements et communautés partenaires »**, avec un **bonus « Notion + IA »**.

Notre angle : un registre ne vaut que si on le remplit, et un bilan ne vaut que si on peut croire ses chiffres. Mémoria rend donc la saisie simple, rend les chiffres vérifiables, et range la mémoire de l'Institut dans Notion pour qu'il la consulte et la partage.

Le fil conducteur, qui organise l'application comme la vidéo, est **la vie d'un événement** :

```
Annonce  →  Jour J : présence par QR  →  Compte rendu  →  Bilan et archive Notion
```

## 2. Faits sur le hackathon

Sources : le JSON public `https://hackathon.lesprosdelatech.com/api/challenges/hack-ift`, relu le 2026-12-09, et l'affiche officielle.

**Calendrier**

| Étape | Date |
|---|---|
| Dépôt | 15/12/2026, 23 h 59 UTC. Un seul dépôt, modifiable. |
| Finale (présentation en direct à l'Institut) | Samedi 19/12/2026, 8 h GMT |

**Grille** : 5 critères à 20 points, de même poids.

| Critère | Ce que le jury regarde |
|---|---|
| Pertinence du problème | Diagnostic et réalité du besoin |
| Qualité de la solution | Réponse technique et ergonomie |
| Utilisation de l'IA | Pertinence et maîtrise des modèles |
| Réalisation technique | Qualité du code et architecture |
| Présentation & Pitch | Clarté de la démo et synthèse |

S'y ajoute le bonus « Notion + IA » annoncé sur l'affiche.

**Contraintes de l'énoncé**
- Interface entièrement en français, sobre, mobile d'abord, adaptée aux connexions modestes.
- Trois rôles : Admin Institut, Responsable communauté, Visiteur public (optionnel).
- Étanchéité totale du registre des conventions.
- Journalisation des actions sensibles.
- Conformité au RGPD et à la loi togolaise n° 2019-014 : minimisation des données et consentement explicite.

**Livrables**
- URL déployée, avec un compte de test par rôle.
- Dépôt GitHub public, avec README et procédure de déploiement.
- Guide rapide pour les administrateurs, envoyé comme fichier.
- Vidéo de 3 à 5 minutes, accessible par un lien public.

## 3. Objectifs, non-objectifs, anti-objectifs

**Objectifs**
1. Couvrir les quatre besoins de l'énoncé, avec des écrans ordonnés et une identité visuelle soignée.
2. Faire de **Notion + IA** un vrai point fort : Mémoria alimente automatiquement un espace Notion qui sert d'archive.
3. Des chiffres d'impact **mesurés**, grâce à la présence par QR, et un bilan où chaque chiffre mène à sa source.
4. Tous les parcours de connexion et tous les états d'écran (vide, chargement, erreur, sans IA) traités.
5. Une démo qui tient en direct le 19.

**Non-objectifs** (écartés faute de temps, voir § 5) : saisie depuis WhatsApp, photo de feuille d'émargement, reprise de l'historique, mode hors ligne, journal chaîné, taux de retour des participants, synchronisation de Notion vers Mémoria.

**Anti-objectifs** (ce qui ferait échouer le projet, même s'il fonctionne)
- Une fonction qui ne marche **que** si l'IA répond. L'IA accélère, elle ne bloque jamais.
- Des conventions ou des données de référents qui partent vers Notion ou vers l'IA côté responsable.
- Une démo qui casse en direct (clé absente, quota épuisé, réseau lent).
- Une identité qui imite celle de l'Institut français : charte, Marianne, logo. Nous utilisons notre propre identité.

## 4. Contraintes techniques

- On garde la stack existante. L'énoncé la recommande (Next.js, Neon, Vercel, Better Auth). Avant d'écrire du code Next.js, lire `node_modules/next/dist/docs/` (voir AGENTS.md).
- Tout doit rester **gratuit** : offres gratuites de Vercel, Neon, Notion et Google AI Studio (Gemini). Claude n'est utilisé que si une clé existe.
- On vérifie la documentation à jour (Context7) avant d'utiliser l'API d'une bibliothèque.
- Pas de commit ni de push sans l'accord de l'utilisateur.

## 5. Approches envisagées

| Approche | Ce qu'elle donne | Décision |
|---|---|---|
| A. Polir l'existant | Rapide, mais l'application ressemble à celles des autres équipes et garde des pages « éparpillées ». | Rejetée par l'utilisateur. |
| B. Tout repenser autour de l'IA : WhatsApp, photo de feuille, import d'historique, hors ligne | Original, mais trop long pour 6 jours et dépendant de l'IA. | Rejetée par l'utilisateur : « pas trop compliqué », « on ne peut pas tout miser sur l'IA ». |
| **C. Réorganiser autour de la vie d'un événement** | Ajouts ciblés (QR, bilan traçable, engagements de convention, parcours de connexion), Notion + IA au centre, IA toujours facultative. | **Retenue.** |

## 6. Décisions de l'utilisateur

- Le projet doit se distinguer visuellement, sur les idées **et** dans le process.
- Le logo est le **logo A, « le fil »** : une ligne continue dessine un M, et ses nœuds colorés représentent des événements.
- La direction visuelle de la maquette n'a pas été contestée.
  - Fichier : `docs/maquette/memoria-maquette.html`, 16 écrans, avec un bouton pour basculer en vue mobile.
  - Captures : `docs/maquette/captures/`, préfixe `d-` pour l'ordinateur, `m-` pour le mobile.
  - La maquette fait **référence pour les mises en page**. Le présent document l'emporte en cas d'écart, par exemple pour la fiche événement en 3 onglets, qui est postérieure à la maquette.
- La **présence par QR** est validée.
- On garde l'ensemble de l'existant, **Notion compris**. Notion est un bonus officiel.
- Le projet doit rester simple et ne pas reposer sur l'IA.
- Seules des solutions gratuites sont utilisées.

## 7. Identité et système visuel

**Couleurs**, reprises de la maquette :

| Rôle | Jeton | Valeur |
|---|---|---|
| Fond | `--paper` | `#f7f5f0` |
| Texte | `--ink`, `--ink-2`, `--ink-3` | `#15150f`, `#5a5a52`, `#8c8c82` |
| Filets | `--line` | `#e6e3dc` |
| Accent | `--accent` | `#1d3f8f` |
| États | `good`, `warn`, `crit` | `#1b7f3b`, `#9a5b00`, `#b3261e` |

Les communautés gardent leurs couleurs propres.

**Typographie**
- Titres : Instrument Serif, auto-hébergée et restreinte aux caractères utilisés **[choix Claude]**.
- Texte courant : la police du système, pour rester léger.

**Logo**

```svg
<svg viewBox="0 0 60 40"><path d="M6 34V9l12 14L30 9l12 14L54 9v25" fill="none" stroke="#15150f" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="6" cy="9" r="3.2" fill="#257de0"/><circle cx="18" cy="23" r="3.2" fill="#f47230"/><circle cx="30" cy="9" r="3.2" fill="#00b894"/><circle cx="42" cy="23" r="3.2" fill="#ee7fac"/><circle cx="54" cy="9" r="3.2" fill="#f2a600"/></svg>
```

- Version petite taille (favicon, barre mobile) : trait de 5, et seulement 3 nœuds de rayon 5, en (6,9) bleu, (30,9) vert et (54,9) jaune.
- Le mot « Mémoria » est écrit en Instrument Serif.

**Règles de mise en page**
- 5 à 9 éléments par écran.
- Un seul chiffre dominant par vue.
- Chaque indicateur est comparé à la période précédente.
- Les filtres sont repliés par défaut.
- Cibles tactiles d'au moins 44 px, contraste AA.
- Les champs de date sont affichés en français, quelle que soit la langue du navigateur : composant de saisie maison ou format forcé **[choix Claude, à vérifier]**.

## 8. Architecture de l'information

**Navigation latérale** (ordinateur)

| Groupe | Entrées |
|---|---|
| Aujourd'hui | Badge avec le nombre d'actions à faire |
| Registre | Communautés, Événements, Conventions (admin) |
| Pilotage | Impact & bilans, Assistant |
| Administration (admin) | Comptes, Journal, Notion |
| Bas de colonne | Utilisateur, puis « Mon compte » et « Se déconnecter » |

**Barre du bas sur mobile** (5 entrées au plus)
- Admin : Aujourd'hui, Événements, Communautés, Conventions, Plus.
- Responsable : Aujourd'hui, Événements, Ma communauté, Bilans, Plus.

**Routes**
- On garde les routes existantes.
- Ajouts :
  - `/p/[jeton]` : présence ;
  - `/espace/evenements/[id]/jour-j` : QR en plein écran ;
  - `/espace/notion` : branchement Notion, admin ;
  - `/api/conventions/[id]/agenda.ics` : admin, audité.

## 9. Écrans et parcours

### 9.1 Côté public

| Écran | Contenu |
|---|---|
| Accueil `/` | Nouvelle identité. Chiffres publics avec la mention « mesuré » ou « déclaré », fil de mémoire, agenda des prochains événements publics, communautés, accès à la vitrine. |
| Profil d'une communauté | Présentation, prochains événements et événements passés publics. Aucune donnée de référent. |
| Vitrine 3D | Inchangée. Seule la page d'entrée est restylée. |
| Confidentialité | Ajout d'un paragraphe sur la présence anonyme par QR. |
| Présence `/p/[jeton]` | Voir § 10. |

### 9.2 Connexion et comptes

| Situation | Comportement |
|---|---|
| Identifiants faux | « E-mail ou mot de passe incorrect. » Pas d'indication sur l'existence du compte. |
| Trop de tentatives | « Trop d'essais. Réessayez dans une minute. » La limite existe déjà : 30 par minute. |
| Compte désactivé | La connexion est refusée avec « Ce compte est désactivé. Contactez l'administrateur de l'Institut. » Le blocage se fait **au moment de la connexion**, pas seulement à la page suivante (point d'accroche Better Auth à vérifier avec Context7). |
| Session expirée (8 h) | Redirection vers `/connexion?raison=expiree&suite=<chemin>`, puis retour à la page demandée après connexion. Le chemin doit être interne au site ; sinon, retour à `/espace`. |
| Première connexion avec un mot de passe temporaire | Nouveau champ `mustChangePassword` sur l'utilisateur. Tant qu'il est vrai, toute page de l'espace redirige vers « Mon compte » en mode « Choisissez votre mot de passe ». Il passe à faux après le changement. |
| Déconnexion | Retour à la connexion avec « Vous êtes déconnecté. » |
| Accès refusé | Réponse 404 et journalisation, comme aujourd'hui. |
| Mode démo (`SEED_DEMO=true`) | Trois boutons « Entrer comme Admin / Responsable LJC / Responsable TechSœurs » remplissent le formulaire **[choix Claude]**. Utile au jury comme en finale. Les comptes de démo n'ont pas `mustChangePassword`. |
| Protection de la démo (`SEED_DEMO=true`) **[choix Claude]** | Les 3 comptes de démo ne peuvent être ni désactivés, ni réinitialisés, ni changer de mot de passe : message « Compte de démonstration protégé ». Les autres données restent modifiables. Une remise à zéro de la démo a lieu chaque nuit, par une tâche planifiée Vercel Cron appelant une route protégée par un secret (offre gratuite à vérifier). Le jury évalue jusqu'au 19/01/2027. |

**Comptes (admin)**
- Liste : nom, rôle, communauté, état, dernière connexion (déduite du journal `auth.login` ou des sessions).
- Actions : créer (mot de passe temporaire affiché une fois, `mustChangePassword` mis à vrai), désactiver ou réactiver (la désactivation révoque les sessions), générer un nouveau mot de passe temporaire.
- L'admin ne peut ni se désactiver lui-même ni retirer le dernier admin.

### 9.3 « Aujourd'hui » (remplace le tableau de bord)

**Bloc 1 : « À traiter »**
- Les actions sont triées par urgence. Chacune affiche sa raison, depuis quand elle attend, et un bouton.
- Un responsable ne voit que les actions de sa communauté et jamais celles des conventions.

| Action | Condition | Visible par |
|---|---|---|
| Convention expirée sans suite | — | Admin |
| Préavis à donner | Dans 30 jours ou moins (règle existante de `convention-state.ts`) | Admin |
| Événement passé à clôturer | Encore « planifié » après sa date | Tous |
| Compte rendu manquant | Événement réalisé depuis plus de 3 jours | Tous |
| Conservation d'un référent qui expire | Dans moins de 30 jours | Tous |
| Archivage Notion en échec | — | Admin |

**Bloc 2 : « Vue d'ensemble »**
- Un chiffre dominant : participants du trimestre, comparés au trimestre précédent.
- Trois indicateurs secondaires : part de jeunes de 15 à 35 ans, part de femmes, part de chiffres mesurés.
- Les événements à venir.

**État vide** : si rien n'est à traiter, l'écran affiche « Rien à traiter. Prochain événement : … ».

### 9.4 Communautés et référents
- Liste en cartes : couleur, nombre d'événements, dernier événement, statut.
- Fiche : on garde l'existant (référents, consentement, conservation 2 ans, suppression journalisée) avec le nouveau style.
- Une alerte signale une conservation qui arrive à échéance.

### 9.5 Événements

**Liste**
- Groupée par mois, avec l'en-tête du mois qui reste visible au défilement.
- 30 événements par page.
- Filtres repliés : communauté, format, statut, période.
- Bouton « Exporter » : CSV, Markdown, Notion.

**Fiche en 3 onglets**

| Onglet | Contenu |
|---|---|
| **Avant** | Titre, format, date, heures de début et de fin, lieu, public ou non. Bouton « Imprimer l'affiche QR ». |
| **Jour J** | Ouvrir ou fermer la présence. Ouvrir le QR en plein écran (page `jour-j`, à projeter) avec un compteur qui se met à jour toutes les 10 secondes. Saisie manuelle des chiffres si le QR n'a pas servi. |
| **Après** | Compte rendu écrit, ou dicté puis rédigé par l'IA (existant). Chiffres mesurés et déclarés côte à côte. Statut « réalisé ». État de l'archivage Notion. |

**Création** : un formulaire court (titre, communauté, format, date, lieu). Le reste se complète sur la fiche.

**Corrections**
- Le bouton « Enregistrer » flottant ne doit plus cacher de champ.
- Les actions de modification et de suppression vérifient les droits **avant** de lire la base.

### 9.6 Conventions (admin uniquement)
- On garde tout l'existant : registre, préavis, frise, lecture des PDF par l'IA, fichiers audités.
- Nouveau champ `commitmentEventsPerYear` (entier, facultatif), par exemple 4 événements par an.
  - La fiche et la liste affichent « 3 réalisés sur 4 cette année », où l'année court à partir de la date anniversaire de `startsOn`.
  - Seuls comptent les événements réalisés de la communauté.
- La lecture du PDF par l'IA peut proposer ce chiffre.
- Bouton « Ajouter à mon agenda » : télécharge un fichier `.ics` qui contient l'échéance de préavis et la date de fin.
  - Le fichier ne contient ni montant ni données personnelles.
  - Le téléchargement est journalisé.
- La protection reste la même, avec `requireAdmin` dans chaque fonction.

### 9.7 Impact et bilans
- **Période** : mois, trimestre, année ou dates libres. L'admin peut aussi filtrer par communauté ; un responsable est limité à la sienne.
- **Chiffres** :
  - événements réalisés ;
  - participants ;
  - jeunes de 15 à 35 ans (nombre et part) ;
  - femmes (nombre et part) ;
  - heures de formation : participants × durée, quand l'heure de fin est connue ;
  - nombre de communautés actives.
  - Chaque chiffre est comparé à la période précédente.
- **Traçabilité** : chaque chiffre est un lien vers la liste des événements filtrée qui le compose.
- **Fiabilité** : la mention « X % des participants comptés sont mesurés par QR ».
- **Texte du bilan** : rédigé **sans IA**, à partir d'un modèle et des données. L'IA, facultative, l'adapte à 3 publics (existant).
- **Vérification des chiffres de l'IA** : chaque nombre du texte généré est extrait et comparé aux chiffres de la période.
  - Un nombre retrouvé est marqué en vert.
  - Un nombre inconnu est surligné en rouge, avec le message « à vérifier ».
- **Sorties** :
  - impression ou PDF, avec une feuille de style d'impression soignée ;
  - Markdown ;
  - « Envoyer vers Notion ».

### 9.8 Assistant IA
- Gardé, avec 4 questions suggérées.
- Sans clé configurée, un message clair s'affiche : « L'assistant n'est pas configuré sur cette instance. Les bilans et exports fonctionnent sans lui. »

### 9.9 Journal d'audit (admin)
- Les entrées sont des phrases lisibles, à partir du champ `summary` existant : qui, quoi, quand.
- Filtres : type d'action, personne, période.
- Encadré « À surveiller » sur les 7 derniers jours :
  - accès refusés ;
  - au moins 5 échecs de connexion en 15 minutes sur un même e-mail ;
  - exports ;
  - téléchargements de fichiers de convention.

### 9.10 États communs à tous les écrans
- **Vide** : un message et une action.
- **Chargement** : squelettes de la page.
- **Erreur** : message en français et bouton « Réessayer ».
- **IA indisponible** : le repli s'affiche, accompagné de la mention « rédigé sans IA ».
- **Action destructive** : une confirmation est demandée.

## 10. Présence par QR

**Pourquoi** : remplacer les chiffres « déclarés de tête » par des chiffres **mesurés**, sans collecter aucune donnée personnelle.

**Données**
- Nouvelle table `event_checkins` : `id`, `eventId`, `createdAt`, `ageBand`, `gender`.
  - Tranches d'âge : `moins_15`, `15_24`, `25_35`, `plus_35`.
  - Genre : `femme`, `homme`, `nsp` (« ne se prononce pas »).
- Aucun nom, aucune adresse IP, aucun identifiant n'est stocké.

**Ouverture** **[choix Claude]**
- Nouveaux champs sur `events` : `checkinToken` (aléatoire, unique, d'au moins 16 caractères), `checkinOpenedAt` et `checkinClosedAt`.
- Le jeton est créé à la première ouverture.
- **Ouverture automatique** : de 2 heures avant le début jusqu'à 4 heures après la fin (ou après le début s'il n'y a pas d'heure de fin).
- **Ouverture manuelle** : un admin ou le responsable de la communauté peut ouvrir la présence à tout moment avec « Ouvrir la présence ». Elle reste alors ouverte jusqu'à sa fermeture manuelle, ou au plus 12 heures. C'est ce qui permet la démo sur scène le 19.
- La fermeture manuelle peut être annulée en rouvrant.
- « Régénérer le QR » crée un nouveau jeton et rend l'ancien QR invalide.

**Page `/p/[jeton]`**
- Elle est servie par un gestionnaire de route qui renvoie du **HTML brut sans JavaScript**, avec un formulaire POST **[choix Claude]**. Objectif : moins de 15 Ko, pour les téléphones modestes. La mesure est publiée dans le README.
- Contenu : le titre de l'événement, deux questions en gros boutons, puis « Merci, votre présence est comptée ».
- Une bande « Données anonymes » renvoie à la page de confidentialité.

**Anti-doublon**
- Un cookie par événement, de 12 heures, refuse un second envoi depuis le même téléphone.
- Ce n'est pas infaillible, et on l'assume : les chiffres sont étiquetés « mesurés », et le responsable peut toujours corriger les chiffres déclarés.

**Règles de calcul** **[choix Claude]**
- Jeunes = tranches `15_24` + `25_35`. Femmes = `femme`.
- Pour chaque événement, on retient **le plus grand des deux totaux**, mesuré ou déclaré. Le mesuré est un plancher : des participants peuvent ne pas avoir scanné.
  - **Mesuré retenu** : jeunes et femmes viennent des présences. La source est « mesuré ».
  - **Déclaré retenu** : jeunes et femmes viennent des chiffres déclarés. La source est « déclaré (dont N mesurés) ».
  - Exemple : 60 déclarés et 25 scans. Le bilan compte 60, avec la mention « déclaré (dont 25 mesurés) ».
- La ligne de fiabilité devient « X % des participants comptés sont mesurés par QR » :

  X = somme des présences mesurées ÷ somme des totaux retenus.

- Pas de nouvelle colonne : la source se calcule.
- La même fonction de calcul sert partout : accueil public, « Aujourd'hui », bilan, Notion. Elle est testée unitairement.

**QR**
- Généré côté serveur en SVG avec une bibliothèque gratuite, à choisir et vérifier avec Context7.
- Il figure sur l'affiche imprimable et sur l'écran Jour J.

**Journal** : ouverture, fermeture et régénération du jeton sont journalisées. Les présences individuelles ne le sont pas.

## 11. Notion + IA (bonus officiel)

**Principe** : Mémoria est la source sûre (rôles, conventions étanches, RGPD). Notion est **l'archive consultable et partageable** de l'Institut. L'IA rédige les comptes rendus et les bilans qui y sont archivés.

**API** : version actuelle `Notion-Version: 2026-12-01`.
- Création d'une base : `POST /v1/databases` avec `initial_data_source.properties`.
- Création d'une page dans une base : parent `data_source_id`.
- Création d'une page depuis du Markdown : `markdown` et `markdown_version: "v2"`, ce qui supprime la limite des 100 blocs.
- Limite : 3 requêtes par seconde en moyenne, avec reprise sur le délai `Retry-After` quand l'API répond 429.
- Tout cela est à **vérifier en réel** dès qu'un jeton est disponible : le code actuel (version 2022-06-28) n'a jamais été testé contre l'API.

**Branchement (`/espace/notion`, admin)**
1. Prérequis : `NOTION_TOKEN` (intégration interne gratuite) et `NOTION_PARENT_PAGE_ID` (page partagée avec l'intégration), dans les variables d'environnement.
2. Le bouton « Préparer l'espace Notion » crée sous la page parente :
   - la base « Communautés » : Nom, Statut, Thèmes, Quartier, Lien public ;
   - la base « Événements » : Nom, Date, Communauté (relation), Format, Statut, Participants, Jeunes, Femmes, Source des chiffres (Mesuré / Déclaré), Lien Mémoria ;
   - la page « Bilans ».
   Les identifiants sont enregistrés dans une nouvelle table `settings` (clé, valeur). Il n'y a plus de base à créer à la main.
3. L'écran affiche l'état (connecté ou non, dernière synchronisation, erreurs) et un bouton « Tout synchroniser ».

**Archivage**
- Champs `notionPageId` et `notionSyncedAt` sur `events` et `communities`. Une page déjà créée est **mise à jour, jamais dupliquée**.
- Un événement passé à « réalisé » avec un compte rendu est archivé automatiquement, après l'enregistrement, sans bloquer l'utilisateur.
  - Le contenu de la page est le compte rendu, souvent rédigé avec l'IA, d'où « Notion + IA ».
  - En cas d'échec, l'état « à réessayer » apparaît sur la fiche et dans « Aujourd'hui ».
- Un bilan s'envoie en un clic sous la forme d'une page dans « Bilans ».

**Ce qui ne part jamais vers Notion** : les conventions, les référents et leurs coordonnées, le journal, les comptes. C'est une phrase du pitch et du README.

**Périmètre de synchronisation** **[choix Claude]**
- L'espace Notion est l'archive **interne** de l'Institut. On ne le publie **pas** sur le web.
- On synchronise :
  - toutes les communautés, sauf les archivées ;
  - tous les événements, sauf les annulés, avec une propriété « Public » (oui ou non) ;
  - les bilans.
- Un événement supprimé, ou passé à « annulé », voit sa page Notion envoyée à la corbeille (`in_trash`).
- Une communauté archivée garde sa page, avec le statut « archivée ».

**Sans jeton** : les exports CSV et Markdown restent disponibles pour un import manuel dans Notion (existant).

**Démo** : l'utilisateur crée un espace Notion gratuit. Le jury voit Notion dans la vidéo, dans des captures du README, et en direct le 19.

## 12. IA

| Usage | Repli sans IA |
|---|---|
| Notes ou dictée → compte rendu | Le texte saisi est gardé tel quel et mis en forme. |
| PDF ou photo de convention → pré-remplissage, avec l'engagement annuel | Saisie manuelle. |
| Bilan adapté à 3 publics | Texte du modèle. |
| Assistant | Message « non configuré ». |

**Fournisseurs**
- Claude d'abord, s'il y a une `ANTHROPIC_API_KEY`.
- Sinon Gemini, si une `GEMINI_API_KEY` gratuite (Google AI Studio) existe. Modèle et API à vérifier avec Context7.
- Sinon le repli déterministe.
- L'en-tête `X-Memoria-AI` indique `claude`, `gemini` ou `repli`.
- **Le site en ligne et la finale tourneront sur Gemini** : l'utilisateur n'a pas de budget et aucune clé Claude n'est configurée. Gemini doit donc couvrir **les 4 usages à égalité**, y compris l'extraction structurée validée par Zod et le flux en continu. Le jeu de tests d'extraction tourne sur Gemini. Claude reste branché pour qui aurait une clé **[choix Claude]**.

**Conventions et offre gratuite de l'IA** **[choix Claude]**
- Les conditions de l'offre gratuite de Gemini peuvent autoriser Google à réutiliser les contenus envoyés. C'est à vérifier dans les conditions en vigueur et à citer dans `IA.md`.
- Envoyer une convention à l'IA est donc une décision explicite. Un réglage admin, « Autoriser l'envoi des conventions à l'IA », est **désactivé par défaut** et assorti d'un avertissement.
- Ce réglage est :
  - **activé** sur l'instance de démonstration, où les conventions sont fictives ;
  - **désactivé** pour une mise en service réelle.
- Tant que le réglage est désactivé :
  - le scan de convention propose la saisie manuelle ;
  - l'assistant de l'admin ne reçoit pas les conventions dans son contexte.

  C'est un argument de « maîtrise » pour le pitch.

**Maîtrise des modèles** (ce que montre le pitch)
- Sorties structurées validées par Zod.
- Chiffres du bilan vérifiés automatiquement.
- Aucune donnée personnelle envoyée à l'IA.
- Repli systématique.
- Un petit jeu de tests sur 3 conventions fictives, pour mesurer la justesse de l'extraction, avec les résultats dans le README.

## 13. Sécurité et données personnelles

On garde l'existant (5 couches de contrôle, 404 et journal pour tout accès refusé, en-têtes de sécurité, sessions de 8 h, mots de passe hachés). On y ajoute :
- vérification des droits avant toute lecture dans les 3 actions concernées ;
- fiabilisation du verrou de migration : le verrou et sa libération doivent passer par la même connexion ;
- **matrice d'accès testée** : chaque rôle × chaque page et API, lancée automatiquement à chaque modification, avec le résultat publié dans le README ;
- présence par QR anonyme, sans IP ni identifiant.

## 14. Changements de schéma (une migration Drizzle)

| Table | Changement |
|---|---|
| `user` | `must_change_password` (booléen, faux par défaut ; déclaré dans les champs additionnels de Better Auth avec `input: false`) |
| `events` | `checkin_token` (unique, nullable), `checkin_opened_at`, `checkin_closed_at`, `notion_page_id`, `notion_synced_at` |
| `communities` | `notion_page_id`, `notion_synced_at` |
| `conventions` | `commitment_events_per_year` (entier, nullable) |
| Nouvelle `event_checkins` | `id`, `event_id` (référence, suppression en cascade), `age_band`, `gender`, `created_at` ; index sur `event_id` |
| Nouvelle `settings` | `key` (clé primaire), `value`, `updated_at` |

Les données de démo ajoutent des présences QR à environ un tiers des événements passés, pour que la part de chiffres mesurés soit réaliste.

## 15. Process et livrables

**Historique Git** : un commit par fonctionnalité, avec des messages clairs. Le dépôt n'a aujourd'hui qu'un seul commit ; la suite raconte le travail.

**Vérification automatique (GitHub Actions)** : à chaque push,
- vérification des types ;
- tests unitaires ;
- build ;
- matrice d'accès sur un serveur lancé avec PGlite ;
- contrôle du poids de la page de présence.

**Mise en ligne** : Neon et Vercel, dès le 13 pour un premier dépôt.

**Documents**
- README mis à jour : Notion + IA, QR, matrice d'accès, poids, IA.
- Guide administrateur (`docs/guide-administrateur.md`), à exporter en PDF pour le dépôt : il couvre le branchement Notion.
- Document `IA.md` : outils utilisés et parties générées ou écrites à la main. La section du formulaire a disparu, mais le critère reste noté.
- Script de la vidéo : on suit un atelier de l'annonce jusqu'à Notion.

**Finale du 19** : support de présentation et démo de secours (captures et vidéo), au cas où le réseau de la salle lâcherait.

## 16. Calendrier

| Jour | Contenu |
|---|---|
| 10/12 | Identité, nouvelle structure, « Aujourd'hui », migration de schéma |
| 11/12 | Événements (liste et fiche en 3 temps), présence par QR |
| 12/12 | Bilan traçable, conventions et engagements, Notion |
| 13/12 | Parcours de connexion, comptes, journal, mise en ligne, **premier dépôt** |
| 14/12 | Matrice d'accès, vérification automatique, README, guide, `IA.md` |
| 15/12 | Vidéo, mise à jour du dépôt avant 23 h 59 UTC |
| 16 au 18/12 | Support de présentation, répétition, démo de secours |

**Ordre de repli si le temps manque** (on retire dans cet ordre)
1. Base « Communautés » dans Notion.
2. Engagement annuel des conventions.
3. Encadré « À surveiller ».
4. Questions suggérées de l'assistant.

Le QR, le bilan traçable, Notion, les parcours de connexion et la mise en ligne ne sont pas négociables.

## 17. Ce qui revient à l'utilisateur
- Comptes GitHub, Vercel et Neon, reliés à GitHub.
- Un espace Notion gratuit, une intégration interne (jeton) et une page parente partagée avec elle.
- Une clé Gemini gratuite (Google AI Studio), dans un fichier `.env` local, puis dans Vercel. Aucune clé Claude payante n'est nécessaire.
- L'accord pour les commits et le push.
- Le tournage de la vidéo (voix) et la présentation du 19.

## 18. Laissé au constructeur
- Découpage en composants, noms internes, organisation des requêtes.
- Choix de la bibliothèque QR et de la solution pour les champs de date en français, après vérification.
- Détails de l'affiche QR imprimable.
- Formulation exacte des messages, dans le ton du document : phrases courtes, vouvoiement dans l'interface.
