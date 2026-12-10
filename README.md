# Mémoria, portail des communautés de l'Institut français du Togo

Mémoria est le registre des communautés tech partenaires de l'Institut français du Togo, à Lomé. Il :

- centralise les communautés et leurs référents, avec consentement tracé ;
- suit chaque événement de bout en bout : annonce, présence comptée par QR le jour J, compte rendu, bilan ;
- tient le registre confidentiel des conventions et de leurs échéances ;
- produit des bilans d'impact dont chaque chiffre renvoie à sa source ;
- range cette mémoire dans un espace Notion, que l'Institut peut consulter et partager.

Projet réalisé pour le hackathon « Portail des Communautés » de l'Institut français du Togo (Les Pros de la Tech × Notion Fest), dont l'affiche annonce un bonus « Notion + IA ».

![Écran « Aujourd'hui » d'un administrateur](docs/captures/bureau-aujourdhui-admin.png)

---

## Sommaire

1. [Ce que fait le portail](#ce-que-fait-le-portail)
2. [Notion + IA](#notion--ia)
3. [Présence par QR](#présence-par-qr)
4. [Bilan traçable](#bilan-traçable)
5. [Captures](#captures)
6. [Comptes de démonstration](#comptes-de-démonstration)
7. [Démarrage local](#démarrage-local)
8. [Variables d'environnement](#variables-denvironnement)
9. [Déploiement (Neon et Vercel)](#déploiement-neon-et-vercel)
10. [Matrice d'accès et tests](#matrice-daccès-et-tests)
11. [Sécurité, rôles et données personnelles](#sécurité-rôles-et-données-personnelles)
12. [Architecture](#architecture)
13. [Ce qui a été vérifié, et ce qui ne l'a pas été](#ce-qui-a-été-vérifié-et-ce-qui-ne-la-pas-été)
14. [Documentation complémentaire](#documentation-complémentaire)

---

## Ce que fait le portail

| Besoin de l'énoncé | Dans Mémoria |
|---|---|
| Centraliser les communautés et leurs référents | Fiche communauté (thèmes, quartier, statut actif, en veille ou archivé) et référents avec consentement, source du consentement et conservation de 2 ans. |
| Historiser les événements | Fiche en trois onglets : « Avant » (annonce), « Jour J » (présence par QR ou saisie des chiffres), « Après » (chiffres retenus et compte rendu, dicté ou écrit). |
| Suivre les conventions et leurs échéances | Registre réservé aux admins : date limite de préavis, alertes, frise, engagement annuel (« 7 réalisés sur 12 cette année »), échéances exportables en agenda (`.ics`), lecture assistée d'une convention scannée. |
| Mesurer l'impact sur la jeunesse | Participants, jeunes de 15 à 35 ans, femmes, heures de formation, part des chiffres mesurés par QR, chacun comparé à la période précédente et relié à la liste des événements qui le composent. |
| Rôles stricts | Admin Institut, Responsable communauté (sa communauté seulement), visiteur public. |
| Journalisation des actions sensibles | Journal en phrases lisibles, avec filtres et un encadré « À surveiller » sur 7 jours. |
| Interface française, sobre, mobile, légère | Navigation du bas sur mobile ; page de pointage sans JavaScript de 2 à 3 Ko ; vitrine 3D chargée seulement à la demande. |

### Pages

**Côté public**
- `/` : accueil, chiffres publics (dont la part comptée par QR), « fil de mémoire », agenda, communautés.
- `/communautes/[slug]` : profil public d'une communauté, sans aucune donnée de référent.
- `/vitrine` : vitrine 3D (spirale du temps, « La foule »), avec une version légère sans WebGL.
- `/confidentialite` : protection des données, dont la présence anonyme par QR.
- `/p/[jeton]` : page de pointage ouverte par le QR.

**Espace de gestion** (`/espace`, connexion requise)
- « Aujourd'hui » : ce qui attend une décision, trié par urgence, puis une vue d'ensemble.
- Registre : Communautés (« Ma communauté » pour un responsable), Événements, Conventions (admin).
- Pilotage : Impact & bilans, Assistant.
- Administration (admin) : Comptes, Journal, Intégrations (Notion et IA).
- « Mon compte » : changement du mot de passe.

---

## Notion + IA

Mémoria reste la source sûre : rôles, conventions étanches, données personnelles. Notion devient l'archive consultable et partageable de l'Institut. L'IA rédige ce qui y est archivé ; elle est facultative et n'invente aucun chiffre.

**La chaîne, pour un événement :**
1. Le responsable dicte ou tape ses notes dans l'onglet « Après » ; l'IA en tire un brouillon de compte rendu, qu'il relit puis enregistre.
2. Dès qu'un événement « réalisé » a un compte rendu, sa fiche part dans la base Notion « Événements », après la réponse à l'utilisateur et sans le faire attendre. Chaque modification ultérieure met la même page à jour ; un événement annulé ou supprimé envoie sa page à la corbeille de Notion.
3. En fin de période, le bilan (rédigé sans IA, éventuellement adapté par l'IA avec vérification des nombres) part dans Notion en un clic, comme page sous « Bilans d'impact ».
4. En cas d'échec, la fiche affiche « À réessayer » avec un bouton, et la tâche apparaît dans « Aujourd'hui ».

**Brancher Notion** (une fois, par un admin ; pas à pas dans le [guide administrateur](docs/guide-administrateur.md)) :
1. Créer une connexion interne Notion, méthode « API token », et partager avec elle une page parente.
2. Renseigner `NOTION_TOKEN` et `NOTION_PARENT_PAGE_ID` chez l'hébergeur, puis redéployer.
3. Menu « Intégrations », bouton « Préparer l'espace Notion ». Mémoria crée sous la page parente :
   - la base « Communautés — Mémoria » : Nom, Statut, Thèmes, Quartier, Lien public ;
   - la base « Événements — Mémoria » : Nom, Date, Communauté (relation), Format, Statut, Participants, Jeunes, Femmes, Source des chiffres (Mesuré ou Déclaré), Public, Lien Mémoria ;
   - la page « Bilans d'impact — Mémoria ».

   Les identifiants sont gardés dans la table `settings`. Relancer la préparation ne crée que ce qui manque. Il n'y a plus de base à créer à la main.
4. « Tout synchroniser » rattrape l'existant sans créer de doublon.

**Ce qui part dans Notion :** nom, statut, thèmes, quartier et lien public des communautés (pas de lien pour une communauté archivée) ; titre, date, format, statut, chiffres retenus avec leur origine, visibilité et compte rendu des événements réalisés dont le compte rendu est enregistré (un événement annulé est mis à la corbeille) ; les bilans envoyés.

**Ce qui n'y va jamais :** les conventions et leurs montants, les référents et leurs coordonnées, l'adresse de contact des communautés, le journal, les comptes. Les requêtes vers Notion sont construites champ par champ (`lib/notion.ts`), et un test vérifie qu'aucun corps de requête ne contient de convention, de montant, d'e-mail ni de téléphone (`tests/notion.test.ts`).

**Détails techniques :** API Notion version `2026-12-01` ; sur une réponse 429, attente du délai `Retry-After` (60 s au plus), 3 tentatives en tout.

**Sans Notion**, la liste des événements s'exporte en CSV (importable comme base Notion) et en Markdown, et le bilan en Markdown ou en PDF.

**IA.** Fournisseurs, repli, données envoyées et jamais envoyées, réglage des conventions et conditions de l'offre gratuite de Gemini : voir [IA.md](IA.md).

---

## Présence par QR

Le but : remplacer des chiffres « déclarés de tête » par des chiffres mesurés, sans collecter de donnée personnelle.

**Déroulé**
- Onglet « Jour J » de la fiche : la présence s'ouvre d'elle-même de 2 h avant le début à 4 h après la fin (ou après le début s'il n'y a pas de fin). « Ouvrir la présence » l'ouvre à tout moment, pour 12 h au plus ; « Fermer la présence » et « Rouvrir la présence » s'en chargent ensuite.
- « Projeter le QR » affiche le QR en plein écran avec un compteur mis à jour toutes les 10 secondes ; « Imprimer l'affiche » donne une affiche avec le même QR.
- « Régénérer le QR » rend l'ancien QR inutilisable, affiches imprimées comprises, après confirmation.
- Ouverture, fermeture et régénération sont journalisées ; les présences individuelles ne le sont pas.

**La page de pointage** (`app/p/[token]/route.ts`, `lib/checkin.ts`)
- HTML brut, CSS en ligne, **aucun JavaScript**, formulaire en POST : elle s'affiche sur les téléphones modestes et les réseaux lents.
- Deux questions : l'âge (moins de 15 ans, 15 à 24, 25 à 35, plus de 35) et le genre (une femme, un homme, je préfère ne pas le dire), puis « Merci, votre présence est comptée. »
- Aucun nom, aucune adresse IP, aucun identifiant : une ligne par présence avec une tranche d'âge et un genre.
- Un cookie de 12 h par événement refuse un second envoi depuis le même téléphone. Ce n'est pas infaillible, et c'est assumé : les chiffres sont étiquetés « mesurés », et les chiffres déclarés restent modifiables.

**Poids mesuré le 10/12/2026**

| État de la page | Octets (non compressés) | Comment |
|---|---|---|
| « La présence n'est pas encore ouverte » | 2 206 | Servie par le serveur, mesurée par la matrice d'accès (`npm run test:e2e`) |
| Formulaire (deux questions) | 2 783 | Rendu de `checkinPage()` appelé directement avec le titre de l'événement de démonstration |
| « Merci, votre présence est comptée » | 2 116 | Idem |

La limite fixée est de 15 000 octets ; la matrice d'accès échoue si elle est dépassée. La matrice mesure l'état servi au moment du test : le 10/12/2026, l'événement de démonstration n'était pas encore ouvert. Compressée par le serveur (gzip), la page servie pesait 1 086 octets.

**Règles de calcul** (`lib/impact.ts`)
- Jeunes = tranches 15 à 24 et 25 à 35 ; femmes = « une femme ».
- Pour chaque événement, Mémoria retient le plus grand des deux totaux, mesuré par QR ou déclaré : le QR est un plancher, certains participants ne scannent pas. La source retenue s'affiche (« mesuré » ou « déclaré · N mesurés »).
- La ligne de fiabilité donne la part des participants comptés qui sont mesurés par QR.

---

## Bilan traçable

Menu « Impact & bilans ».

- **Période :** ce mois, ce trimestre, l'année en cours, l'année précédente, 12 mois, ou des dates libres. Un admin peut filtrer par communauté ; un responsable est limité à la sienne.
- **Chiffres :** participants, événements réalisés, communautés actives, jeunes de 15 à 35 ans, femmes, heures de formation (participants × durée, quand l'heure de fin est connue), part mesurée par QR. Chacun est comparé à la période précédente de même durée.
- **Traçabilité :** chaque chiffre est un lien vers la liste des événements qui le composent.
- **Texte du bilan :** rédigé sans IA à partir des chiffres (`lib/bilan.ts`). « Adapter avec l'IA » le réécrit pour trois publics ; chaque nombre de la réponse est alors comparé aux chiffres de la base, en vert s'il est retrouvé, en rouge « à vérifier » sinon. L'envoi vers Notion reste bloqué tant qu'un nombre est en rouge. Règles et limites de cette vérification : [IA.md, § 5](IA.md#5-la-vérification-des-nombres-dun-bilan-rédigé-par-lia).
- **Sorties :** copier, Markdown, « Imprimer / PDF » (feuille de style d'impression), « Envoyer vers Notion » (admin).

Le jour de la rédaction (10/12/2026), pour l'année 2026 de la base de démonstration : 3 102 participants, 63 événements réalisés, 80 % de jeunes, 31 % de femmes, 28 % mesurés par QR (capture ci-dessous). Ces chiffres viennent de données fictives.

---

## Captures

Prises le 10/12/2026 sur la base de démonstration (données fictives), avec Playwright, en 1440 × 900 (bureau) et 390 × 844 (mobile).

| | |
|---|---|
| ![Accueil public](docs/captures/bureau-accueil-public.png) Accueil public | ![Profil public d'une communauté](docs/captures/bureau-communaute-publique.png) Profil public d'une communauté |
| ![Connexion](docs/captures/bureau-connexion.png) Connexion, avec les comptes de test | ![Aujourd'hui](docs/captures/bureau-aujourdhui-admin.png) « Aujourd'hui » (admin) |
| ![Onglet Jour J](docs/captures/bureau-evenement-jour-j.png) Fiche événement, onglet « Jour J » | ![QR projeté](docs/captures/bureau-projection-qr.png) QR projeté (présence pas encore ouverte, QR atténué) |
| ![Onglet Après](docs/captures/bureau-evenement-apres.png) Onglet « Après » : chiffres retenus et compte rendu | ![Impact et bilans](docs/captures/bureau-impact.png) Impact & bilans, bilan rédigé sans IA |
| ![Convention](docs/captures/bureau-convention.png) Convention : engagement annuel, « Ajouter à mon agenda » | ![Journal](docs/captures/bureau-journal.png) Journal et encadré « À surveiller » |
| ![Intégrations](docs/captures/bureau-integrations.png) Intégrations : Notion non branché, réglage des conventions | ![Comptes](docs/captures/bureau-comptes.png) Comptes |

Mobile :

| | | |
|---|---|---|
| ![Page de pointage](docs/captures/mobile-pointage-formulaire.png) | ![Aujourd'hui, responsable](docs/captures/mobile-aujourdhui-responsable.png) | ![Accueil public mobile](docs/captures/mobile-accueil-public.png) |
| Page de pointage (formulaire, rendu de `checkinPage()`) | « Aujourd'hui » d'un responsable | Accueil public |

Toutes les captures sont dans [`docs/captures/`](docs/captures/).

---

## Comptes de démonstration

Créés au premier démarrage si la base est vide, sauf si `SEED_DEMO=false`. La page de connexion les affiche dans l'encadré « Comptes de test pour le jury » ; un clic remplit le formulaire.

| Rôle | E-mail | Mot de passe | Périmètre |
|---|---|---|---|
| Admin Institut | `admin@memoria.demo` | `Admin-IFT-2026` | Tout, y compris conventions, journal, comptes et intégrations |
| Responsable communauté | `responsable@memoria.demo` | `Commu-IFT-2026` | Lomé JS Collective uniquement |
| Responsable communauté | `techsoeurs@memoria.demo` | `Commu-IFT-2026` | TechSœurs Togo uniquement |
| Visiteur public | (aucun compte) | | Pages publiques et vitrine 3D |

- Les communautés, personnes, événements et conventions de démonstration sont **fictifs** ; un bandeau le rappelle sur chaque page.
- Les trois comptes sont protégés tant que la démonstration est active : ni désactivation, ni nouveau mot de passe, ni changement de mot de passe (« Compte de démonstration protégé. »).
- Sur l'instance en ligne, la démonstration est remise à zéro chaque nuit (voir [Tâche nocturne](#tâche-nocturne-vercel-cron)).
- L'événement « Meetup de fin d'année : la mémoire de la communauté » (19/12/2026) a un QR stable, `/p/demo-finale-ljc-2026`, prévu pour la démonstration de la finale.

---

## Démarrage local

Prérequis : **Node.js 22** (exigé par `@google/genai` 3.9, `node >=22`, et par Vitest 5, `^22.12.0` ; l'intégration continue utilise Node 22).

```bash
npm install
npm run dev
```

Ouvrir http://localhost:3000. Sans `DATABASE_URL`, une base PostgreSQL embarquée (PGlite) est créée dans `.data/pglite` et remplie avec la démonstration : aucune base à installer. PGlite n'accepte qu'un processus à la fois : arrêter le serveur avant `npm run db:reset`.

| Commande | Effet |
|---|---|
| `npm run dev` | Serveur de développement. |
| `npm run build` puis `npm start` | Build et serveur de production. |
| `npm run typecheck` | Vérification des types. |
| `npm test` | Tests unitaires (Vitest). |
| `npm run test:e2e` | Matrice d'accès par rôle, contre un serveur lancé (`BASE_URL`, par défaut http://localhost:3000). Node seul, sans navigateur. |
| `npm run eval:ia` | Banc d'essai de la lecture des conventions par l'IA (voir [IA.md](IA.md)). |
| `npm run db:migrate` | Applique les migrations (et charge la démonstration si la base est vide). |
| `npm run db:seed` | Charge la démonstration dans une base sans comptes. |
| `npm run db:reset` | Efface tout et recharge la démonstration. Sur PostgreSQL, il faut `CONFIRM_RESET=oui`. |
| `npm run admin:create -- email "Prénom Nom"` | Crée un compte Admin Institut ; le mot de passe provisoire s'affiche une fois. |
| `npm run db:generate` | Génère une migration après modification de `db/schema.ts`. |

---

## Variables d'environnement

Modèle commenté : [`.env.example`](.env.example).

| Variable | Obligatoire | Rôle |
|---|---|---|
| `DATABASE_URL` | en production | PostgreSQL (Neon), chaîne mutualisée. Absente : PGlite (fichier local, ou en mémoire sur Vercel). |
| `DATABASE_URL_UNPOOLED` | non | Chaîne directe, utilisée de préférence pour les migrations (verrou sur une seule session). Renseignée par l'intégration Neon de Vercel. |
| `BETTER_AUTH_SECRET` | en production | Signature des sessions : `openssl rand -base64 32`. Absente, un secret de démonstration est utilisé et un avertissement est écrit dans les journaux de Vercel. |
| `BETTER_AUTH_URL` | recommandé | URL publique du portail (sinon déduite de `VERCEL_URL`). Sert aussi d'adresse dans les QR. |
| `PUBLIC_URL` | non | Adresse à mettre dans les QR, si elle diffère de `BETTER_AUTH_URL`. |
| `SEED_DEMO` | non | `true` par défaut : charge la démonstration dans une base vide et autorise la remise à zéro nocturne. `false` pour une mise en service réelle. |
| `CRON_SECRET` | pour la démo en ligne | Secret partagé avec Vercel Cron pour `/api/cron/reset-demo` : `openssl rand -base64 32`. Absent, la route répond 401 et n'efface rien. |
| `GEMINI_API_KEY` | non | Active l'IA avec Gemini (offre gratuite de Google AI Studio). |
| `GEMINI_MODEL` | non | Modèle Gemini ; par défaut `gemini-3-flash-preview`. |
| `ANTHROPIC_API_KEY` | non | Active l'IA avec Claude, prioritaire sur Gemini (API payante). |
| `NOTION_TOKEN` | non | Jeton (« API token ») d'une connexion interne Notion. |
| `NOTION_PARENT_PAGE_ID` | non | Page Notion partagée avec cette connexion, sous laquelle Mémoria crée ses bases. |
| `CONFIRM_RESET` | non | `oui` pour autoriser `npm run db:reset` sur PostgreSQL. |

Sans aucune clé d'IA ni Notion, tout fonctionne : bilans rédigés sans IA, exports CSV et Markdown.

---

## Déploiement (Neon et Vercel)

Le projet vise des offres gratuites, relues le 10/12/2026 : Vercel Hobby (« The Hobby plan is free »), Neon Free (0 $ par mois, 1 Go de stockage par projet) et l'offre gratuite de l'API Gemini. Notion demande un espace où l'on peut créer une connexion interne (il faut en être propriétaire).

1. **Base Neon.** Deux possibilités :
   - installer l'intégration Neon depuis Vercel : elle renseigne `DATABASE_URL` (« Pooled connection string ») et `DATABASE_URL_UNPOOLED` (« Direct connection string ») d'après la documentation de Neon (mise à jour le 04/12/2026, relue le 10/12/2026) ;
   - ou créer un projet sur neon.tech et copier la chaîne de connexion mutualisée (`…-pooler…/neondb?sslmode=require`) dans `DATABASE_URL`.

   Choisir la région la plus proche des utilisateurs parmi celles proposées.
2. **Dépôt.** Pousser le dépôt sur GitHub.
3. **Projet Vercel.** Importer le dépôt ; Next.js est détecté, aucune commande n'est à changer.
4. **Variables d'environnement** (Production et Preview) : `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` (par exemple `https://memoria-ift.vercel.app`), `SEED_DEMO`, et selon le besoin `CRON_SECRET`, `GEMINI_API_KEY`, `NOTION_TOKEN`, `NOTION_PARENT_PAGE_ID`.
5. **Déployer.** Au premier appel, l'application :
   - applique les migrations du dossier `drizzle/` sous verrou PostgreSQL (`pg_advisory_lock`), pris et rendu sur une même connexion directe, ce qui protège des démarrages concurrents ;
   - charge la démonstration si la base est vide et que `SEED_DEMO` ne vaut pas `false`.

   Pour migrer à la main : `DATABASE_URL=… npm run db:migrate`.
6. **Vérifier.** Se connecter avec les trois comptes, puis lancer la matrice d'accès contre l'URL publique : `BASE_URL=https://… npm run test:e2e`.

> Sans `DATABASE_URL` sur Vercel, l'application démarre sur une base en mémoire propre à chaque instance : utile pour un aperçu, pas pour la production.

### Tâche nocturne (Vercel Cron)

`vercel.json` déclare une tâche : `GET /api/cron/reset-demo`, chaque jour à `0 3 * * *`.

- **Ce qu'elle fait** (`app/api/cron/reset-demo/route.ts`) : vide toutes les tables (journal, réglages et comptes compris), recharge la démonstration et inscrit « Démonstration remise à zéro (tâche nocturne) » au journal. Le jury retrouve ainsi chaque matin des données propres et des comptes intacts.
- **Protection :** Vercel envoie `Authorization: Bearer <CRON_SECRET>`. Sans `CRON_SECRET`, ou avec un autre secret, la route répond 401 et n'efface rien. Avec `SEED_DEMO=false`, elle répond 403 : une instance réelle n'est jamais remise à zéro.
- **Ce que dit Vercel** (documentation relue le 10/12/2026) : le fuseau des tâches est toujours UTC, soit 3 h à Lomé ; sur l'offre Hobby, une tâche ne peut tourner qu'une fois par jour et peut partir à n'importe quel moment de l'heure prévue (« Per-hour (±59 min) ») ; les tâches ne tournent que sur le déploiement de production ; Vercel présente désormais les Cron Jobs comme une fonction « legacy » appelée à migrer vers « Schedules ».
- **Effet sur Notion :** la remise à zéro efface aussi les identifiants de l'espace Notion rangés dans `settings`. Sur l'instance de démonstration, il faut donc préparer de nouveau l'espace Notion après chaque nuit, ce qui crée de nouvelles bases à côté des anciennes.

> **Mise en service réelle : mettre `SEED_DEMO=false` et ne pas définir `CRON_SECRET`.** Les deux garde-fous sont indépendants ; l'un suffit, les deux sont plus sûrs.

### Mise en service réelle

1. Mettre `SEED_DEMO=false`, ne pas définir `CRON_SECRET`.
2. Créer le premier administrateur :

   ```bash
   DATABASE_URL=… npm run admin:create -- prenom.nom@domaine.org "Prénom Nom"
   ```

   Le mot de passe provisoire s'affiche une seule fois. Ce script ne force pas le changement à la première connexion : l'administrateur le change lui-même dans « Mon compte ». Les comptes créés ensuite depuis l'écran « Comptes » doivent, eux, choisir leur mot de passe dès la première connexion.
3. Dans « Intégrations », laisser l'envoi des conventions à l'IA désactivé (c'est la valeur par défaut d'une base sans démonstration), sauf décision contraire de l'Institut (voir [IA.md, § 4](IA.md#4-le-réglage--conventions-et-ia--et-pourquoi-il-existe)).

---

## Matrice d'accès et tests

### Matrice d'accès

`tests/access-matrix.e2e.mjs` appelle chaque route en anonyme, en responsable (Lomé JS Collective) et en admin, contre un serveur lancé, et sort en erreur si une case diffère de l'attendu. Résultat du 10/12/2026 (`BASE_URL=http://localhost:3000 npm run test:e2e`, serveur de production sur la base de démonstration) :

| Route | Anonyme | Responsable | Admin |
|---|---|---|---|
| `/espace` | ✓ 307 → connexion | ✓ 200 | ✓ 200 |
| `/espace/conventions` | ✓ 307 → connexion | ✓ 404 | ✓ 200 |
| `/espace/journal` | ✓ 307 → connexion | ✓ 404 | ✓ 200 |
| `/espace/comptes` | ✓ 307 → connexion | ✓ 404 | ✓ 200 |
| `/espace/notion` | ✓ 307 → connexion | ✓ 404 | ✓ 200 |
| `/espace/communautes/c-tst` | ✓ 307 → connexion | ✓ 404 | ✓ 200 |
| POST `/api/ia/convention` | ✓ 401 | ✓ 403 | — |
| `/api/conventions/cv-1/agenda` | ✓ 401 | ✓ 403 | ✓ 200 |
| POST `/api/export/notion` | ✓ 401 | ✓ 403 | ✓ 503 |
| `/api/presence/e-039` | ✓ 401 | ✓ 404 | ✓ 200 |
| `/api/conventions/fichier/cv-1` | ✓ 401 | ✓ 403 | — |
| `/api/export/evenements` | ✓ 401 | ✓ 200 | ✓ 200 |
| POST `/api/auth/sign-in/email` | ✓ 404 | — | — |
| POST `/api/auth/change-password` | — | ✓ 404 | — |
| POST `/api/auth/update-user` | — | ✓ 404 | — |
| `/p/demo-finale-ljc-2026` | ✓ 200 | — | — |
| `/p/jeton-inconnu` | ✓ 404 | — | — |

✓ Export d'un responsable : aucune ligne d'une autre communauté.
✓ Compte rendu IA pour une autre communauté : 403.
✓ Page de pointage QR : 2 206 octets (limite 15 000).

Matrice conforme.

Lecture : un responsable reçoit une page 404 sur ce qui ne le concerne pas, ce qui ne révèle pas l'existence de la ressource, et la tentative est journalisée. `c-tst` est TechSœurs Togo, `e-039` un de ses événements. L'export Notion de l'admin répond 503 parce que Notion n'est pas branché sur ce poste. Les routes `/api/auth/*` n'existent pas : la connexion et le changement de mot de passe passent uniquement par les formulaires de Mémoria, qui appliquent la limite d'essais et le journal. « — » : case non testée.

### Tests unitaires

`npx vitest run`, le 10/12/2026 : **32 fichiers, 227 tests réussis**. Ils couvrent entre autres les règles d'accès, la présence par QR (fenêtres d'ouverture, route, agrégation), le calcul des chiffres retenus, le bilan et la vérification des nombres, les échéances et engagements des conventions, l'agenda `.ics`, Notion (avec des réponses simulées), le choix du fournisseur d'IA et son repli, les comptes, la limite de connexion et le journal.

### Intégration continue

`.github/workflows/ci.yml`, à chaque push et pull request : `npm ci`, vérification des types, tests unitaires, base de démonstration, build, démarrage du serveur, puis matrice d'accès, dont le tableau est publié dans le résumé du job.

---

## Sécurité, rôles et données personnelles

**Contrôle d'accès en profondeur**
1. `proxy.ts` redirige vers `/connexion` toute visite de `/espace` sans cookie de session.
2. Chaque page appelle `requireUser()` ou `requireAdmin()`, qui relisent l'utilisateur en base et vérifient qu'il est actif.
3. Chaque fonction du registre des conventions (`lib/conventions.ts`) appelle `requireAdmin()` ; le contrôle ne repose jamais sur l'interface seule.
4. Chaque API passe par `apiGuard()` : 401 pour un anonyme, 403 hors périmètre (404 pour un événement hors périmètre, comme pour les pages).
5. Un non-admin qui vise une ressource réservée reçoit une page 404 ; la tentative est journalisée (`access.denied`).

**Étanchéité du registre des conventions :** absent de la navigation d'un responsable, des exports, de Notion et du contexte de son assistant. Les scans sont servis par une route auditée en `Cache-Control: no-store`. L'agenda `.ics` ne contient que la date limite de préavis (avec un rappel 7 jours avant) et la date de fin, sans montant ni donnée personnelle ; son téléchargement est journalisé.

**Comptes et connexion**
- Pas d'inscription libre : les admins créent les comptes, avec un mot de passe provisoire affiché une seule fois ; la personne choisit le sien à la première connexion, et l'espace reste fermé tant que ce n'est pas fait.
- Mots de passe de 10 caractères au moins, hachés par Better Auth ; changer son mot de passe ferme les autres sessions.
- Sessions de 8 h. Une session expirée renvoie à la connexion, puis à la page demandée (chemin interne uniquement).
- La connexion passe uniquement par le formulaire `/connexion`, qui inscrit au journal chaque connexion réussie et chaque échec. Better Auth est appelé côté serveur ; ses routes HTTP (`/api/auth/*`) ne sont pas exposées, et la matrice d'accès vérifie que `/api/auth/sign-in/email`, `/api/auth/change-password` et `/api/auth/update-user` répondent 404.
- Après 5 échecs en 10 minutes pour un même e-mail, la connexion est refusée (« Trop de tentatives échouées sur ce compte. Réessayez dans quelques minutes. »). Les comptes de démonstration, dont les mots de passe sont affichés sur la page de connexion, ne sont jamais bloqués : sinon n'importe qui pourrait en fermer l'accès au jury.
- Un compte désactivé est refusé au formulaire de connexion (« Ce compte est désactivé. Contactez l'administrateur de l'Institut. ») et sur chaque page ; la désactivation ferme ses sessions. Un admin ne peut ni se désactiver lui-même ni désactiver le dernier admin actif.

**Journal d'audit :** en ajout seul (aucune interface ne le modifie), adresses IP tronquées, phrases lisibles, filtres par type d'action, personne et période. L'encadré « À surveiller » relève sur 7 jours les accès refusés, les rafales d'au moins 5 échecs de connexion en 15 minutes sur un même e-mail, les exports, les téléchargements de documents de convention et les agendas exportés. Sur l'instance de démonstration, la remise à zéro nocturne vide aussi le journal.

**Protection des données (RGPD et loi togolaise n° 2019-014)**
- **Minimisation :** les participants ne sont comptés qu'en effectifs agrégés, jamais en listes nominatives ; la présence par QR n'enregistre ni nom, ni adresse IP, ni identifiant.
- **Consentement :** l'ajout d'un référent exige une case de consentement et sa source, puis enregistre la date.
- **Conservation :** 2 ans pour les coordonnées des référents ; « Aujourd'hui » signale les durées échues ou qui arrivent à échéance dans 30 jours.
- **Effacement :** suppression d'un référent en un clic, journalisée.
- Les coordonnées des référents ne sont jamais publiées, ni envoyées à l'IA, ni à Notion.
- Politique publique : `/confidentialite`.

**En-têtes HTTP :** `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (caméra et micro réservés au site, géolocalisation coupée).

---

## Architecture

```
app/
  (public)/                   accueil, profils de communautés, confidentialité
  vitrine/                    vitrine 3D (plein écran)
  connexion/                  connexion
  p/[token]/                  page de pointage par QR (HTML brut, sans JavaScript)
  espace/                     espace de gestion (protégé)
    evenements/[id]/          fiche en 3 onglets, jour-j (QR projeté), affiche
    conventions/              registre réservé à l'admin (garde de layout + contrôle dans chaque fonction)
    notion/                   page « Intégrations » : Notion et réglage IA
  api/
    ia/                       compte-rendu, bilan, assistant, convention
    presence/[id]/            compteur en direct de l'écran Jour J
    conventions/[id]/agenda/  échéances en .ics (admin, journalisé)
    conventions/fichier/      téléchargement audité des scans
    export/                   CSV, Markdown, Notion
    cron/reset-demo/          remise à zéro nocturne de la démonstration
components/                   interface (graphiques SVG, formulaires, navigation, dictée)
  vitrine/                    moteur three.js (chargé à la demande), affiches génératives
db/schema.ts                  schéma Drizzle (PostgreSQL)
drizzle/                      migrations SQL
lib/
  db.ts                       Neon (postgres.js) ou PGlite, migrations automatiques sous verrou
  auth.ts                     Better Auth (e-mail et mot de passe, sans inscription libre)
  authz.ts, permissions.ts    gardes et règles d'accès (testées)
  checkin.ts, qr.ts           présence par QR : fenêtres, page HTML, QR en SVG
  impact.ts, data.ts          chiffres retenus (mesuré ou déclaré), statistiques
  bilan.ts, reports.ts        bilan sans IA, vérification des nombres
  conventions.ts, convention-state.ts, convention-extras.ts   registre, échéances, engagements, .ics
  todo.ts, todo-data.ts       tâches de « Aujourd'hui »
  audit-view.ts               phrases du journal, encadré « À surveiller »
  ai.ts, ai/                  façade IA, Gemini, Claude, banc d'essai
  notion.ts, settings.ts      archive Notion (API 2026-12-01), réglages de l'instance
  seed.ts, demo.ts            démonstration et comptes protégés
proxy.ts                      redirection des visiteurs non connectés hors de /espace
scripts/                      migrate, seed, reset, create-admin, eval-extraction
tests/                        tests unitaires (Vitest) et matrice d'accès (Node)
vercel.json                   tâche nocturne (Vercel Cron)
.github/workflows/ci.yml      vérification automatique
```

**Stack** (versions installées) : Next.js 16.5 (App Router, Server Actions), React 19, TypeScript, Tailwind CSS 4, Drizzle ORM 0.45, PostgreSQL (Neon) ou PGlite 0.6, Better Auth 1.7, Zod 4, `@google/genai` 3.9, `@anthropic-ai/sdk` 1.19, `qrcode` 1.5, three.js 0.187 (vitrine seulement), Vitest 5.

**Légèreté**
- Les pages de gestion n'embarquent aucune bibliothèque de graphiques : tout est en SVG.
- La page de pointage pèse moins de 3 Ko, sans JavaScript.
- three.js n'est téléchargé que sur `/vitrine`, après un clic ; le démarrage n'est automatique que sur une connexion 4G sans « économiseur de données » et sans préférence pour les animations réduites. Sans WebGL, la vitrine passe à une version légère (affiches en vignettes).

---

## Ce qui a été vérifié, et ce qui ne l'a pas été

**Vérifié le 10/12/2026**
- Tests unitaires : 32 fichiers, 227 tests réussis.
- Matrice d'accès contre le serveur de production local : conforme (tableau ci-dessus).
- Poids de la page de pointage : voir [Présence par QR](#présence-par-qr).
- Captures prises sur l'application lancée.
- Documentation externe relue ce jour-là : conditions et tarifs de l'API Gemini, documentation Vercel Cron, intégration Neon pour Vercel, connexions internes Notion.

**Pas vérifié en réel**
- **Notion :** les appels sont testés avec des réponses simulées. Contre l'API réelle, seul le chemin d'échec (jeton refusé, 401) a été essayé ; la création des bases et l'archivage n'ont pas encore été observés dans un vrai espace Notion.
- **IA :** Gemini et Claude n'ont été essayés qu'en échec (clé refusée ou absente). `npm run eval:ia` n'a produit aucun score faute de clé ([IA.md, § 6](IA.md#6-banc-dessai-de-la-lecture-des-conventions-npm-run-evalia)).
- **Déploiement Vercel et Neon, et la tâche nocturne :** décrits d'après le code et la documentation officielle, pas encore observés sur une instance en ligne au moment de la rédaction.

---

## Documentation complémentaire

- [IA.md](IA.md) : fournisseurs, données envoyées, réglage des conventions, vérification des nombres, outils d'IA utilisés pour construire le projet.
- [Guide administrateur](docs/guide-administrateur.md), aussi en [PDF](docs/guide-administrateur.pdf).
- [Script de la vidéo de démonstration](docs/script-video.md).
- [Maquette](docs/maquette/memoria-maquette.html) et [document de conception](docs/superpowers/specs/2026-12-09-refonte-memoria-design.md).
