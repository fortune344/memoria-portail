# Mémoria — Portail des communautés de l'Institut français du Togo

Mémoria est le portail des communautés tech partenaires de l'Institut français du Togo (Lomé). Il :

- centralise les communautés et leurs référents ;
- historise chaque événement (dates, participants, comptes rendus) ;
- suit les conventions signées et leurs échéances ;
- mesure l'impact sur la jeunesse.

Il comprend aussi une **vitrine publique en 3D** où chaque événement devient une affiche et chaque participant un point de lumière.

Projet réalisé pour le **Hackathon IFT 2026** (Les Pros de la Tech × Notion Fest), défi « Portail des Communautés ».

---

## Sommaire

1. [Ce que fait le portail](#ce-que-fait-le-portail)
2. [Comptes de démonstration](#comptes-de-démonstration)
3. [Démarrage local](#démarrage-local)
4. [Déploiement (Neon + Vercel)](#déploiement-neon--vercel)
5. [Variables d'environnement](#variables-denvironnement)
6. [Architecture](#architecture)
7. [Sécurité, rôles et données personnelles](#sécurité-rôles-et-données-personnelles)
8. [Intelligence artificielle](#intelligence-artificielle)
9. [Notion](#notion)
10. [Tests](#tests)
11. [Documentation complémentaire](#documentation-complémentaire)

---

## Ce que fait le portail

| Besoin du cahier des charges | Dans Mémoria |
|---|---|
| Centraliser les communautés et leurs référents | Fiche communauté (thèmes, quartier, statut actif / en veille / archivée) et référents avec consentement tracé. |
| Historiser les événements | Date, lieu, format, participants (total, jeunes 15–35 ans, femmes) et compte rendu en Markdown. Le compte rendu peut être dicté à la voix ou rédigé par l'IA à partir de notes. |
| Suivre les conventions et leurs échéances | Registre réservé à l'admin : préavis calculé, alertes, frise des échéances, scan IA d'une convention signée (PDF ou photo) qui pré-remplit le formulaire. |
| Mesurer l'impact sur la jeunesse | Tableau de bord, page Impact filtrable, bilans rédigés par l'IA pour trois publics (rapport interne, synthèse, partenaires) et exports CSV / Markdown / Notion. |
| Rôles stricts | Admin Institut, Responsable communauté, visiteur public. |
| Journalisation des actions sensibles | Journal d'audit en ajout seul : connexions, échecs, accès refusés, créations, modifications, consultations de conventions. |
| Interface française, sobre, mobile, légère | Navigation mobile dédiée, aucune police externe, graphiques en SVG natif. La 3D n'est chargée qu'à la demande. |

### Pages

**Côté public**
- `/` : accueil avec les chiffres publics, le « fil de mémoire » (une barre par événement), l'agenda et les communautés.
- `/communautes/[slug]` : profil public d'une communauté.
- `/vitrine` : vitrine 3D, avec deux vues :
  - « Spirale du temps » : les affiches enroulées sur une hélice chronologique ;
  - « La foule » : un point par participant, avec quatre dispositions (nébuleuse, total, jeunesse, par communauté).
- `/confidentialite` : politique de protection des données.

**Espace de gestion** (`/espace`, connexion requise)
- Tableau de bord.
- Communautés, événements, impact et assistant IA.
- Réservé à l'admin : conventions, journal et comptes.
- « Mon compte » : changement du mot de passe.

---

## Comptes de démonstration

Créés automatiquement au premier démarrage si la base est vide (sauf si `SEED_DEMO=false`).

| Rôle | E-mail | Mot de passe | Périmètre |
|---|---|---|---|
| Admin Institut | `admin@memoria.demo` | `Admin-IFT-2026` | Tout, y compris le registre des conventions, le journal et les comptes |
| Responsable communauté | `responsable@memoria.demo` | `Commu-IFT-2026` | Lomé JS Collective uniquement |
| Responsable communauté | `techsoeurs@memoria.demo` | `Commu-IFT-2026` | TechSœurs Togo uniquement |
| Visiteur public | (aucun compte) | | Pages publiques et vitrine 3D |

Les communautés, référents et événements de démonstration sont **fictifs**.

---

## Démarrage local

Prérequis : Node.js 20 ou plus récent.

```bash
npm install
```

```bash
npm run dev
```

Ouvrir http://localhost:3000. Sans `DATABASE_URL`, une base PostgreSQL embarquée (PGlite) est créée dans `.data/pglite` et remplie avec la démonstration : aucune installation de base n'est nécessaire.

Commandes utiles :

| Commande | Effet |
|---|---|
| `npm run db:migrate` | Applique les migrations (et charge la démo si la base est vide). |
| `npm run db:seed` | Charge la démo dans une base sans comptes. |
| `npm run db:reset` | Efface et recharge la démo. Sur PostgreSQL, il faut `CONFIRM_RESET=oui`. |
| `npm run admin:create -- email "Nom"` | Crée un compte Admin Institut (mot de passe temporaire affiché une fois). |
| `npm run db:generate` | Génère une migration après modification de `db/schema.ts`. |
| `npm test` | Tests unitaires. |
| `npm run test:e2e` | Test de cloisonnement des rôles, sur un serveur lancé (`BASE_URL`). |
| `npm run build` | Build de production. |

---

## Déploiement (Neon + Vercel)

1. **Base Neon.** Créer un projet sur neon.tech (région Europe, la plus proche de Lomé), puis copier la chaîne de connexion **poolée** (`…-pooler…/neondb?sslmode=require`).
2. **Dépôt.** Pousser ce dépôt sur GitHub.
3. **Projet Vercel.** Dans « Add New → Project », importer le dépôt. Le framework Next.js est détecté et aucune commande n'est à modifier.
4. **Variables d'environnement** (Production et Preview) :
   - `DATABASE_URL` : la chaîne Neon ;
   - `BETTER_AUTH_SECRET` : générer la valeur avec `openssl rand -base64 32` ;
   - `BETTER_AUTH_URL` : l'URL finale, par exemple `https://memoria-ift.vercel.app` ;
   - `SEED_DEMO` : `true` pour la démonstration du jury, `false` pour une mise en service réelle ;
   - facultatif : `ANTHROPIC_API_KEY` et les variables `NOTION_*`.
5. **Déployer.** Au premier appel, l'application :
   - applique elle-même les migrations du dossier `drizzle/`, sous verrou PostgreSQL, ce qui protège des déploiements concurrents ;
   - charge ensuite la démonstration si `SEED_DEMO=true`.

   Pour migrer à la main : `DATABASE_URL=… npm run db:migrate`.
6. **Vérifier.**
   - Se connecter avec les trois comptes.
   - Lancer le test de cloisonnement : `BASE_URL=https://… npm run test:e2e`.

> Sans `DATABASE_URL` sur Vercel, l'application démarre quand même, mais sur une base en mémoire propre à chaque instance : c'est utile pour un aperçu, pas pour la production.

**Mise en service réelle :**
1. Mettre `SEED_DEMO=false`.
2. Créer le premier administrateur :

   ```bash
   DATABASE_URL=… npm run admin:create -- prenom.nom@domaine.org "Prénom Nom"
   ```

   Le mot de passe temporaire s'affiche une seule fois.
3. À la première connexion, l'administrateur change son mot de passe dans « Mon compte » (clic sur son nom).

---

## Variables d'environnement

Voir `.env.example`.

| Variable | Obligatoire | Rôle |
|---|---|---|
| `DATABASE_URL` | en production | PostgreSQL (Neon). Absente : PGlite local. |
| `BETTER_AUTH_SECRET` | en production | Signature des sessions. |
| `BETTER_AUTH_URL` | recommandé | URL publique (sinon déduite de `VERCEL_URL`). |
| `SEED_DEMO` | non | `false` pour ne jamais charger la démonstration. |
| `ANTHROPIC_API_KEY` | non | Active l'IA (sinon replis déterministes). |
| `NOTION_TOKEN` | non | Jeton de l'intégration Notion interne. |
| `NOTION_PARENT_PAGE_ID` | non | Page où créer les bilans. |
| `NOTION_DATABASE_ID` | non | Base Notion qui reçoit les événements. |

---

## Architecture

```
app/
  (public)/            pages publiques : accueil, profils de communautés, confidentialité
  vitrine/             vitrine 3D (plein écran)
  connexion/           connexion
  espace/              espace de gestion (protégé)
    conventions/       registre réservé à l'admin (layout de garde + contrôle dans chaque fonction)
  api/
    auth/              Better Auth
    ia/                compte-rendu, bilan, assistant, convention (IA)
    export/            CSV / Markdown / Notion
    conventions/fichier/  téléchargement audité des scans
components/            interface (graphiques SVG, formulaires, navigation)
  vitrine/             moteur three.js (chargé à la demande), affiches génératives
db/schema.ts           schéma Drizzle (PostgreSQL)
drizzle/               migrations SQL
lib/
  db.ts                Neon (postgres-js) ou PGlite, migrations automatiques
  auth.ts              Better Auth (e-mail + mot de passe, sans inscription libre)
  authz.ts             gardes : requireUser, requireAdmin, requireCommunityAccess, audit
  permissions.ts       règles d'accès pures (testées)
  conventions.ts       accès au registre (requireAdmin dans chaque fonction)
  convention-state.ts  calcul des échéances (testé)
  data.ts              requêtes (communautés, événements, statistiques)
  ai.ts                client Claude : streaming, extraction structurée, replis
  notion.ts            API Notion
proxy.ts               redirection des visiteurs non connectés hors de /espace
scripts/               migrate, seed, reset
tests/                 tests unitaires (Vitest) et test de cloisonnement (Playwright)
```

**Stack :** Next.js 16 (App Router, Server Actions), TypeScript, Tailwind CSS 4, Drizzle ORM, PostgreSQL (Neon) / PGlite, Better Auth, SDK Anthropic, three.js (vitrine seulement).

**Légèreté.**
- Les pages de gestion n'embarquent aucune bibliothèque de graphiques : tout est en SVG.
- three.js (environ 140 Ko compressés) n'est téléchargé que sur `/vitrine`, et seulement après un clic. Le démarrage n'est automatique que sur une connexion 4G sans « économiseur de données ».
- Sur un appareil sans WebGL, ou si la mémoire graphique est saturée, la vitrine bascule sur une **version légère** (affiches en vignettes).

---

## Sécurité, rôles et données personnelles

**Défense en profondeur.**
1. `proxy.ts` redirige vers `/connexion` toute visite de `/espace` sans cookie de session.
2. Chaque page appelle `requireUser()` ou `requireAdmin()`, qui relisent l'utilisateur en base et vérifient qu'il est actif.
3. Chaque fonction du registre des conventions (`lib/conventions.ts`) appelle `requireAdmin()`. Le contrôle ne repose jamais sur l'interface seule.
4. Chaque API passe par `apiGuard()` : réponse 401 pour un anonyme, 403 hors périmètre.
5. Un non-admin qui vise une ressource réservée reçoit une **404**, ce qui ne révèle pas son existence. La tentative est **journalisée** (`access.denied`).

**Étanchéité du registre des conventions.**
- Le registre n'apparaît ni dans la navigation, ni dans les exports, ni dans le contexte de l'assistant IA d'un responsable.
- Les scans sont servis par une route auditée, en `Cache-Control: no-store`.

**Comptes.**
- Pas d'inscription libre : seuls les admins créent les comptes, avec un mot de passe temporaire affiché une seule fois. Chacun le change ensuite dans « Mon compte », ce qui ferme ses autres sessions.
- Mots de passe de 10 caractères minimum, hachés (scrypt).
- Sessions de 8 h et limitation du débit des tentatives de connexion.
- La désactivation d'un compte révoque immédiatement ses sessions.

**Journal d'audit.**
- En ajout seul : aucune interface ne permet de le modifier.
- Adresse IP tronquée.

**Protection des données (RGPD et loi togolaise n° 2019-014).**
- **Minimisation :**
  - les participants ne sont enregistrés que sous forme d'**effectifs agrégés**, jamais de listes nominatives ;
  - les coordonnées des référents ne sont jamais publiques ni envoyées à l'IA.
- **Consentement :** l'ajout d'un référent exige une case de consentement et sa source, puis enregistre la date.
- **Conservation :** 2 ans pour les référents, date affichée dans l'interface.
- **Droit à l'effacement :** suppression d'un référent en un clic, journalisée.
- Politique publique : `/confidentialite`.

En-têtes de sécurité : `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`.

---

## Intelligence artificielle

Les fonctions IA utilisent l'API Claude d'Anthropic (`lib/ai.ts`) avec le streaming, l'extraction structurée (schéma Zod) et un repli serveur en cas de refus. **Chaque fonction a un repli sans IA**, de sorte que le portail reste utilisable sans clé ni connexion.

| Fonction | Où | Ce qu'elle fait |
|---|---|---|
| Compte rendu | Formulaire d'événement | Transforme des notes ou une dictée vocale en compte rendu structuré (Markdown). |
| Bilan d'impact | Page Impact | Rédige un bilan à partir des chiffres de la période, pour trois publics. Un responsable est limité à sa communauté. |
| Assistant | Espace de gestion | Répond aux questions sur les données visibles par l'utilisateur. Le contexte d'un responsable exclut les conventions. |
| Scan de convention | Nouvelle convention (admin) | Lit un PDF ou une photo de convention signée et pré-remplit le formulaire. Les champs remplis par l'IA sont surlignés pour relecture. |

L'en-tête de réponse `X-Memoria-AI: ia|repli` indique si l'IA ou le repli a répondu.

---

## Notion

- **Sans configuration :**
  - les événements s'exportent en **CSV**, importable comme base Notion ;
  - les événements et les bilans s'exportent en **Markdown**, à coller dans une page.
- **Avec `NOTION_TOKEN`**, l'admin peut :
  - pousser les événements de la période dans une base Notion (`NOTION_DATABASE_ID`), dont les propriétés sont Nom, Date, Communauté, Format, Statut, Participants, Jeunes et Femmes ;
  - créer une page de bilan (`NOTION_PARENT_PAGE_ID`).

---

## Tests

```bash
npm test
```

Les tests unitaires couvrent :
- les échéances des conventions ;
- le rendu Markdown, qui doit échapper le HTML (protection contre le XSS) ;
- les règles de rôles et la troncature des adresses IP.

```bash
BASE_URL=http://localhost:3000 npm run test:e2e
```

Ce test de bout en bout se connecte en responsable et vérifie que conventions, journal, comptes, autres communautés, API IA, export Notion et fichiers sont bien refusés. Il nécessite Playwright (`npm i -D playwright` puis `npx playwright install chromium`).

---

## Documentation complémentaire

- [Guide administrateur](docs/guide-administrateur.md)
- [Script de la vidéo de démonstration](docs/script-video.md)
