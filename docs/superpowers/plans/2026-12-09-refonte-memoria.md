# Refonte Mémoria — plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Livrer la refonte complète de Mémoria décrite dans le document d'architecture, prête au dépôt du 15/12/2026 et à la finale du 19/12/2026 :
- identité et structure ;
- « Aujourd'hui » ;
- événements en 3 temps ;
- présence par QR ;
- bilan traçable ;
- conventions avec engagements ;
- Notion + IA ;
- parcours de connexion ;
- matrice d'accès, vérification automatique et documents.

**Architecture:**
- On garde l'application Next.js 16 existante : App Router, Server Actions, Better Auth, Drizzle, Neon ou PGlite.
- Les règles métier nouvelles vivent dans de petits modules purs de `lib/`, testés avec Vitest : comptage, présence, tâches, bilan, conventions, redirections, journal.
- Les pages et les actions ne font qu'appeler ces modules.
- Fournisseurs d'IA et Notion sont isolés derrière une interface unique, avec un repli systématique.

**Tech Stack:**
- Next.js 16.5 (avec `proxy.ts`), React 19, TypeScript, Tailwind CSS 4.
- Drizzle 0.45, Better Auth 1.7, Zod 4, Vitest.
- Ajouts : `@google/genai` (Gemini), `qrcode` (SVG). Versions à vérifier avec Context7 au moment de l'installation.

**Spec:** `docs/superpowers/specs/2026-12-09-refonte-memoria-design.md`. Maquette : `docs/maquette/memoria-maquette.html` et `docs/maquette/captures/`.

## Global Constraints

- **Next.js** : lire le guide concerné dans `node_modules/next/dist/docs/` avant d'écrire du code qui l'utilise (AGENTS.md). Le middleware s'appelle `proxy.ts`.
- **Context7** : vérifier la documentation avant d'utiliser l'API d'une bibliothèque (Better Auth, Drizzle, Notion, `@google/genai`, `qrcode`, Vercel Cron).
- **Langue** : interface entièrement en français, en vouvoiement, avec des phrases courtes. Code et noms internes en anglais, comme dans l'existant.
- **Gratuit uniquement** : aucune dépendance ni aucun service payant.
- **Sans IA** : aucune fonction ne doit dépendre de l'IA. Chaque usage a un repli déterministe.
- **Données exclues de Notion et de l'IA côté responsable** : conventions, référents, journal, comptes. Aucune donnée personnelle n'est envoyée à l'IA.
- **Couleurs**, à prendre dans les jetons CSS, jamais en hexadécimal dans les composants :

  | Jeton | Valeur |
  |---|---|
  | `--paper` | `#f7f5f0` |
  | `--ink` | `#15150f` |
  | `--ink-2` | `#5a5a52` |
  | `--ink-3` | `#8c8c82` |
  | `--line` | `#e6e3dc` |
  | `--accent` | `#1d3f8f` |
  | `--good` | `#1b7f3b` |
  | `--warn` | `#9a5b00` |
  | `--crit` | `#b3261e` |

- **Polices** : Instrument Serif pour les titres, police du système pour le texte.
- **Accessibilité** : cibles tactiles d'au moins 44 px, contraste AA, 5 entrées au plus dans la barre du bas sur mobile.
- **Session** : 8 h. Mot de passe de 10 caractères minimum.
- **Présence par QR** :
  - ouverture automatique de 2 h avant le début à 4 h après la fin (ou après le début s'il n'y a pas d'heure de fin) ;
  - ouverture manuelle valable 12 h ;
  - cookie anti-doublon de 12 h ;
  - page de moins de 15 Ko.
- **Git** : travail sur la branche `refonte`, un commit par tâche. Ne jamais pousser sans l'accord de l'utilisateur.
- **Vérification de fin de tâche** : `npm run typecheck` et `npm test` doivent passer. Pour les écrans, vérifier sur captures, en vue ordinateur et en vue mobile.

## Review Focus

1. **QR mal utilisé** (jeton inconnu, présence fermée ou pas encore ouverte, second envoi depuis le même téléphone, valeur de formulaire hors liste) : une page claire s'affiche et rien n'est compté. → Tâche 7, `tests/checkin-route.test.ts`.
2. **`suite=` hostile après une session expirée** (`//evil.com`, `https://…`, `/connexion`, chemin hors `/espace`) : retour à `/espace`. → Tâche 12, `tests/redirects.test.ts`.
3. **Notion qui répond mal** (429 avec `Retry-After`, jeton invalide en 401, page supprimée à la main donc 404 lors d'une mise à jour) : nouvelle tentative, message clair ou recréation, jamais de doublon. → Tâche 11, `tests/notion.test.ts`.
4. **Événement sans heure de fin, ou dont la fin précède le début** : 0 heure de formation, et une fenêtre de présence calculée sur le début. → Tâches 3 et 7.
5. **Nombres écrits à la française dans le texte de l'IA** (« 1 234 » avec espace insécable, « 45 % », « 12,5 ») : ils sont bien reconnus lors de la vérification. → Tâche 8, `tests/bilan.test.ts`.

---

### Task 1: Branche de travail et socle versionné

**Files:**
- Modify: `.gitignore` (vérifier que `.data/`, `.env*` sauf `.env.example`, `tsconfig.tsbuildinfo` et `.next/` sont ignorés)

- [ ] **Step 1:** `git checkout -b refonte`
- [ ] **Step 2:** Vérifier le point de départ : `npm run typecheck && npm test`. Attendu : 0 erreur, 15 tests réussis.
- [ ] **Step 3:** Commit :
  ```bash
  git add .gitignore docs/superpowers docs/maquette package-lock.json
  git commit -m "docs: architecture de la refonte, plan et maquette"
  ```

### Task 2: Schéma, réglages et données de démo

**Files:**
- Modify: `db/schema.ts`, `lib/auth.ts` (champ additionnel), `lib/seed.ts`
- Create: `lib/settings.ts`, la migration `drizzle/0001_*.sql` (générée)
- Test: `tests/seed-shape.test.ts`

**Interfaces:**
- **Produces, schéma :**

  | Table | Colonnes ajoutées ou créées |
  |---|---|
  | `user` | `mustChangePassword` (booléen, faux par défaut, déclaré dans `additionalFields` avec `input: false`) |
  | `events` | `checkinToken` (texte, unique, nullable), `checkinOpenedAt`, `checkinClosedAt`, `notionPageId`, `notionSyncedAt`, `notionError` (texte, nullable : message du dernier échec) |
  | `communities` | `notionPageId`, `notionSyncedAt` |
  | `conventions` | `commitmentEventsPerYear` (entier, nullable) |
  | Nouvelle `eventCheckins` (`event_checkins`) | `id` (texte, clé primaire), `eventId` (référence avec suppression en cascade, indexée), `ageBand`, `gender`, `createdAt` |
  | Nouvelle `settings` | `key` (texte, clé primaire), `value` (texte), `updatedAt` |

- **Produces, `lib/settings.ts`** :
  - `getSetting(key: SettingKey): Promise<string | null>`
  - `setSetting(key: SettingKey, value: string | null): Promise<void>`
  - `SettingKey` vaut `"notion.communities_ds" | "notion.events_ds" | "notion.bilans_page" | "notion.last_sync" | "ai.conventions_allowed"`.
- **Produces, données de démo :**
  - environ un tiers des événements réalisés reçoivent des présences, dont certaines avec un total déclaré supérieur au mesuré ;
  - un événement de LJC prévu le 19/12/2026 à 8 h, avec `checkinToken = "demo-finale-ljc-2026"` ;
  - `commitmentEventsPerYear` est renseigné sur au moins 3 conventions ;
  - le réglage `ai.conventions_allowed` vaut `"true"`.

- [ ] **Step 1: Write the failing test** `tests/seed-shape.test.ts`. Il lance `seedDemo` sur une base PGlite en mémoire, après migrations, et vérifie :
  ```ts
  expect(checkinEvents).toBeGreaterThanOrEqual(Math.floor(doneEvents / 4));
  expect(await getSettingFrom(db, "ai.conventions_allowed")).toBe("true");
  expect(finale.checkinToken).toBe("demo-finale-ljc-2026");
  expect(conventionsWithCommitment).toBeGreaterThanOrEqual(3);
  ```
- [ ] **Step 2:** `npx vitest run tests/seed-shape.test.ts`. Attendu : échec (colonnes absentes).
- [ ] **Step 3:** Modifier le schéma, puis `npm run db:generate`. Relire le SQL généré : uniquement des `ALTER TABLE … ADD COLUMN` et des `CREATE TABLE`.
- [ ] **Step 4:** Mettre à jour `seedDemo` et `lib/settings.ts`. Les présences de démo sont tirées avec une graine fixe, pour que la démo soit reproductible.
- [ ] **Step 5:** Fiabiliser le verrou de migration dans `lib/db.ts` :
  - sur PostgreSQL, prendre et relâcher `pg_advisory_lock(424242)` **sur la même connexion réservée** (`sql.reserve()` de postgres-js, à vérifier avec Context7), ou passer à `pg_advisory_xact_lock` dans une transaction ;
  - ne rien changer côté PGlite.
- [ ] **Step 6:** `npx vitest run`. Attendu : tout réussit. Puis `npm run db:reset` en local : la démo se recharge sans erreur.
- [ ] **Step 7:** Commit `feat(db): présence, Notion, engagements et réglages`.

### Task 3: Règles de comptage et d'impact

**Files:**
- Create: `lib/impact.ts`
- Modify: `lib/data.ts` (`getStats`, `listEvents`, et nouvelle `checkinAggregates`)
- Test: `tests/impact.test.ts`

**Interfaces:**
- **Produces, `lib/impact.ts` :**
  ```ts
  export type CheckinAgg = { total: number; youth: number; women: number };
  export type CountSource = "mesure" | "declare";
  export type Retained = { total: number; youth: number; women: number; measured: number; source: CountSource };
  export function retainedCounts(
    d: { participantsTotal: number; participantsYouth: number; participantsWomen: number },
    c?: CheckinAgg,
  ): Retained;
  export function trainingHours(total: number, startsAt: Date, endsAt: Date | null): number; // arrondi à 0,5
  export function previousPeriod(from: Date, to: Date): { from: Date; to: Date };
  export function delta(cur: number, prev: number): { diff: number; pct: number | null };   // pct null si prev = 0
  ```
- **Produces, `lib/data.ts` :**
  - `checkinAggregates(eventIds: string[]): Promise<Map<string, CheckinAgg>>` ;
  - chaque ligne de `listEvents` gagne un champ `retained: Retained` ;
  - `getStats` renvoie en plus `measured`, `measuredShare` (0 à 100), `hours`, et utilise `retained` pour tous ses totaux ;
  - nouvelle `getStatsCompared(opts): Promise<{ cur: Stats; prev: Stats }>`.

- [ ] **Step 1: Write the failing tests** :
  ```ts
  test("déclaré > mesuré : déclaré retenu, dont mesurés", () => {
    expect(retainedCounts({ participantsTotal: 60, participantsYouth: 40, participantsWomen: 20 }, { total: 25, youth: 20, women: 9 }))
      .toEqual({ total: 60, youth: 40, women: 20, measured: 25, source: "declare" });
  });
  test("mesuré ≥ déclaré : mesuré retenu", () => {
    expect(retainedCounts({ participantsTotal: 20, participantsYouth: 5, participantsWomen: 5 }, { total: 25, youth: 20, women: 9 }))
      .toEqual({ total: 25, youth: 20, women: 9, measured: 25, source: "mesure" });
  });
  test("égalité : mesuré retenu", () => {
    expect(retainedCounts({ participantsTotal: 25, participantsYouth: 1, participantsWomen: 1 }, { total: 25, youth: 20, women: 9 }).source).toBe("mesure");
  });
  test("sans présences : déclaré, 0 mesuré", () => {
    expect(retainedCounts({ participantsTotal: 30, participantsYouth: 10, participantsWomen: 12 }))
      .toEqual({ total: 30, youth: 10, women: 12, measured: 0, source: "declare" });
  });
  test("heures : sans fin ou fin avant début → 0", () => {
    expect(trainingHours(10, d("2026-01-01T10:00Z"), null)).toBe(0);
    expect(trainingHours(10, d("2026-01-01T10:00Z"), d("2026-01-01T09:00Z"))).toBe(0);
    expect(trainingHours(10, d("2026-01-01T10:00Z"), d("2026-01-01T12:30Z"))).toBe(25);
  });
  test("période précédente de même durée, juste avant", () => {
    expect(previousPeriod(d("2026-10-01T00:00Z"), d("2026-12-31T23:59:59Z")).to.getTime()).toBe(d("2026-10-01T00:00Z").getTime() - 1);
  });
  test("delta", () => {
    expect(delta(120, 100)).toEqual({ diff: 20, pct: 20 });
    expect(delta(5, 0)).toEqual({ diff: 5, pct: null });
  });
  ```
- [ ] **Step 2:** `npx vitest run tests/impact.test.ts`. Attendu : échec (module absent).
- [ ] **Step 3:** Implémenter `lib/impact.ts`, puis brancher `checkinAggregates` (une seule requête `group by event_id`) dans `listEvents` et `getStats`.
- [ ] **Step 4:** `npx vitest run && npm run typecheck`. Attendu : tout réussit.
- [ ] **Step 5:** Commit `feat(impact): chiffres retenus mesurés/déclarés, heures et comparaison`.

### Task 4: Identité visuelle et structure

**Files:**
- Modify: `app/globals.css`, `app/layout.tsx`, `components/Logo.tsx`, `components/ui.tsx`, `components/Nav.tsx`, `app/espace/layout.tsx`, `app/icon.svg` (favicon : petit logo)
- Create: `components/DateField.tsx`, `lib/dates.ts`, `components/Kpi.tsx`, `components/Tabs.tsx`, `components/Pagination.tsx`, `components/ExportMenu.tsx`
- Test: `tests/dates.test.ts`

**Interfaces:**
- **`Logo` et `LogoMark({ size })`** : SVG du logo A du document (§ 7). En dessous de 24 px, la petite version.
- **Navigation :**
  - `type NavGroup = { label?: string; items: NavItem[] }` ;
  - `SideNav({ groups, todoCount })` ;
  - `BottomNav({ items, more })` : `items` contient au plus 4 entrées, plus une entrée « Plus » qui ouvre un panneau avec `more`.
- **`Kpi({ label, value, delta?, href?, note? })`** :
  - `delta` est le résultat de `delta()` de la tâche 3 ;
  - flèche et couleur `good` ou `crit` ;
  - le texte « vs période précédente » est toujours écrit, pour ne pas dépendre de la seule couleur.
- **`Tabs({ tabs: { key, label, href }[], current })`** : des liens, côté serveur, avec `?onglet=`.
- **`Pagination({ page, pages, hrefFor })`**.
- **`ExportMenu({ csvHref?, mdHref?, notion?: { action } })`**.
- **`lib/dates.ts`** :
  - `parseFrDateTime(date: string, time?: string): Date | null` ;
  - `formatFrDate(d: Date): string`, au format `jj/mm/aaaa` ;
  - Lomé étant en GMT, l'heure locale est l'UTC.
- **`DateField({ name, label, defaultValue?: Date | null, withTime?: boolean, required? })`** : saisie `jj/mm/aaaa` et `hh:mm`, avec un champ caché en ISO pour le formulaire. Remplace tous les `input type="date"` et `datetime-local`.

- [ ] **Step 1: Write the failing test** `tests/dates.test.ts` :
  ```ts
  expect(parseFrDateTime("09/12/2026", "18:30")?.toISOString()).toBe("2026-12-09T18:30:00.000Z");
  expect(parseFrDateTime("31/02/2026")).toBeNull();
  expect(parseFrDateTime("9/12/2026")?.toISOString().slice(0, 10)).toBe("2026-12-09");
  expect(parseFrDateTime("abc")).toBeNull();
  expect(formatFrDate(new Date("2026-01-05T00:00:00Z"))).toBe("05/01/2026");
  ```
- [ ] **Step 2:** `npx vitest run tests/dates.test.ts`. Attendu : échec.
- [ ] **Step 3:** Implémenter `lib/dates.ts` et `DateField`.
- [ ] **Step 4:** Mettre en place les jetons CSS et Instrument Serif via `next/font/google` (auto-hébergée à la compilation ; lire `node_modules/next/dist/docs/` sur les polices).
- [ ] **Step 5:** Refaire le logo, les composants de `ui.tsx` et la navigation groupée de la maquette :
  - groupes : Aujourd'hui (avec badge), Registre, Pilotage, Administration ;
  - utilisateur en bas de colonne.
- [ ] **Step 6:** Barre du bas sur mobile :
  - admin : Aujourd'hui, Événements, Communautés, Conventions, Plus ;
  - responsable : Aujourd'hui, Événements, Ma communauté, Bilans, Plus.
- [ ] **Step 7:** `npx vitest run && npm run typecheck`. Puis `npm run dev`, capturer `/espace` en vue ordinateur (1440 px) et mobile (390 px), et comparer avec `docs/maquette/captures/d-tdb.png` et `m-tdb.png`. Attendu : même structure et mêmes couleurs, sans débordement horizontal.
- [ ] **Step 8:** Commit `feat(ui): identité « le fil », jetons, navigation groupée, champs de date français`.

### Task 5: « Aujourd'hui »

**Files:**
- Create: `lib/todo.ts`
- Modify: `app/espace/page.tsx`, `app/espace/layout.tsx` (badge)
- Test: `tests/todo.test.ts`

**Interfaces:**
- **Produces :**
  ```ts
  export type TodoKind = "convention_expiree" | "preavis" | "a_cloturer" | "cr_manquant" | "conservation" | "notion_echec";
  export type TodoItem = { kind: TodoKind; urgency: number; title: string; reason: string; since: string; href: string; cta: string };
  export function eventTodos(
    evts: { id: string; title: string; status: string; startsAt: Date; report: string | null; notionError: string | null }[],
    now: Date,
  ): TodoItem[];
  export function rankTodos(items: TodoItem[]): TodoItem[];   // urgence décroissante, puis `since` le plus ancien d'abord
  export async function listTodos(u: CurrentUser, now?: Date): Promise<TodoItem[]>;
  ```
- **Ordre d'urgence**, du plus urgent au moins urgent :

  | Type | Urgence |
  |---|---|
  | `convention_expiree` | 100 |
  | `preavis` | 90 |
  | `a_cloturer` | 70 |
  | `cr_manquant` | 60 |
  | `notion_echec` | 50 |
  | `conservation` | 40 |

- **Filtres** :
  - un responsable ne reçoit jamais les deux types `convention_*` ou `preavis`, ni `notion_echec` ;
  - pour un responsable, seuls les événements de sa communauté comptent ;
  - les conventions passent par `conventionAlerts()` (`lib/conventions.ts`), appelée **seulement** si `u.role === "admin"`.

- [ ] **Step 1: Write the failing tests** :
  - un événement « planifié » de la veille produit `a_cloturer` ;
  - un événement « réalisé » il y a 4 jours sans compte rendu produit `cr_manquant`, mais pas à 2 jours ;
  - un événement « réalisé » avec un compte rendu ne produit rien ;
  - un `notionError` non nul produit `notion_echec` ;
  - `rankTodos` place `preavis` avant `cr_manquant`.
- [ ] **Step 2:** `npx vitest run tests/todo.test.ts`. Attendu : échec.
- [ ] **Step 3:** Implémenter `lib/todo.ts`. Le cas `conservation` se déclenche quand `retentionUntil` tombe dans moins de 30 jours.
- [ ] **Step 4:** Écrire la page en 2 blocs :
  - **« À traiter »** : titre, raison, « depuis le … », bouton. Si la liste est vide : « Rien à traiter. Prochain événement : … ».
  - **« Vue d'ensemble »** :
    - un `Kpi` dominant : participants du trimestre comparés au trimestre précédent, via `getStatsCompared` ;
    - 3 `Kpi` secondaires : part de jeunes, part de femmes, part mesurée ;
    - les événements à venir.
  - Badge du nombre de tâches dans la navigation.
- [ ] **Step 5:** Tests, vérification des types, puis captures admin et responsable, comparées à `d-tdb.png` et `d-tdb-resp.png`.
- [ ] **Step 6:** Commit `feat(aujourdhui): tâches classées par urgence et vue d'ensemble comparée`.

### Task 6: Événements — liste, fiche en 3 temps, création

**Files:**
- Modify: `app/espace/evenements/page.tsx`, `app/espace/evenements/[id]/page.tsx`, `app/espace/evenements/nouveau/page.tsx`, `app/espace/evenements/[id]/modifier/page.tsx`, `components/EventForm.tsx`, `lib/actions/events.ts`, `lib/actions/communities.ts`, `lib/data.ts`
- Test: `tests/events-list.test.ts`

**Interfaces:**
- **Consumes :** `Tabs`, `Pagination`, `ExportMenu`, `DateField` (tâche 4) ; `retained` (tâche 3).
- **Produces :**
  - `groupByMonth<T extends { startsAt: Date }>(rows: T[]): { month: string; label: string; rows: T[] }[]` dans `lib/events-view.ts`, où `label` vaut par exemple « décembre 2026 » ;
  - `listEventsPage(f: EventFilters & { page: number; perPage: 30 }): Promise<{ rows: EventRow[]; total: number; pages: number }>` dans `lib/data.ts`.

- [ ] **Step 1: Write the failing test** : `groupByMonth` sur 3 événements répartis sur 2 mois donne 2 groupes, dans l'ordre d'entrée, avec le libellé « décembre 2026 ».
- [ ] **Step 2:** Lancer le test. Attendu : échec.
- [ ] **Step 3:** Implémenter `groupByMonth` et `listEventsPage` (un `count(*)`, puis `limit` et `offset`).
- [ ] **Step 4:** Liste :
  - groupes par mois, avec l'en-tête du mois qui reste visible au défilement ;
  - 30 événements par page ;
  - filtres dans un `<details>` replié ;
  - `ExportMenu` (CSV et Markdown existants ; Notion, admin seulement) ;
  - sur chaque ligne, le chiffre retenu et la pastille « mesuré » ou « déclaré ».
- [ ] **Step 5:** Fiche en 3 onglets (`?onglet=avant|jour-j|apres`, `apres` par défaut si l'événement est passé) :
  - **Avant** : informations de l'événement et lien « Modifier ».
  - **Jour J** : cet onglet est terminé en tâche 7. Pour l'instant, il contient la saisie manuelle des chiffres.
  - **Après** : compte rendu (rendu Markdown existant, plus `Dictation`), chiffres mesurés et déclarés côte à côte, état Notion (fini en tâche 11).
- [ ] **Step 6:** Création courte : titre, communauté, format, date et heure, lieu. Le reste se complète sur la fiche. Puis redirection vers la fiche, onglet « Avant ».
- [ ] **Step 7:** Corriger l'ordre des contrôles dans `updateEvent`, `deleteEvent` et `deleteReferent` :
  - l'identifiant de communauté est lu par une requête minimale ;
  - `requireCommunityAccess` est appelé **avant** toute autre lecture ou écriture ;
  - un identifiant inconnu donne la même réponse qu'un refus (`notFound`).
- [ ] **Step 8:** Le bouton d'enregistrement ne doit plus cacher le champ « Femmes » : barre d'actions dans le flux, en fin de formulaire, et `padding-bottom` suffisant sur mobile.
- [ ] **Step 9:** Tests, vérification des types, puis captures de la liste et des 3 onglets (ordinateur et mobile) comparées à `d-evenements.png`, `d-evenement.png` et `d-nouveau.png`.
- [ ] **Step 10:** Commit `feat(evenements): liste par mois paginée, fiche en 3 temps, création courte`.

### Task 7: Présence par QR

**Files:**
- Create: `lib/checkin.ts`, `app/p/[token]/route.ts`, `app/espace/evenements/[id]/jour-j/page.tsx`, `app/espace/evenements/[id]/affiche/page.tsx`, `app/api/presence/[id]/route.ts`, `components/LiveCount.tsx`
- Modify: `lib/actions/events.ts` (ouvrir, fermer, régénérer), l'onglet Jour J, `app/(public)/confidentialite/page.tsx`
- Test: `tests/checkin.test.ts`, `tests/checkin-route.test.ts`

**Interfaces:**
- **Produces :**
  ```ts
  export const AGE_BANDS = ["moins_15", "15_24", "25_35", "plus_35"] as const;
  export const GENDERS = ["femme", "homme", "nsp"] as const;
  export type CheckinState = "ouverte" | "pas_encore" | "fermee";
  export function checkinState(
    e: { startsAt: Date; endsAt: Date | null; checkinOpenedAt: Date | null; checkinClosedAt: Date | null },
    now: Date,
  ): CheckinState;
  export function aggregateCheckins(rows: { ageBand: string; gender: string }[]): CheckinAgg; // jeunes = 15_24 + 25_35, femmes = femme
  export function newCheckinToken(): string;              // 16 octets aléatoires en base64url (22 caractères)
  export function checkinPage(view: CheckinView): string; // HTML complet, sans JavaScript
  export type CheckinView =
    | { kind: "form"; title: string; token: string }
    | { kind: "merci" | "deja" | "fermee" | "pas_encore" | "inconnu"; title?: string };
  ```
- **Règles de `checkinState`, dans cet ordre :**
  1. `checkinClosedAt` non nul → `fermee`.
  2. `checkinOpenedAt` non nul et maintenant avant `checkinOpenedAt + 12 h` → `ouverte`.
  3. De `startsAt − 2 h` à `(endsAt > startsAt ? endsAt : startsAt) + 4 h` → `ouverte` ; avant → `pas_encore` ; après → `fermee`.
- **Actions serveur**, contrôlées par `requireCommunityAccess` et journalisées :
  - `openCheckin(eventId)` : crée le jeton s'il manque, met `checkinOpenedAt` à maintenant et `checkinClosedAt` à null ;
  - `closeCheckin(eventId)` ;
  - `regenerateCheckinToken(eventId)`.
- **Gestionnaire de route `app/p/[token]/route.ts`** :
  - `GET` : renvoie la page correspondant à l'état ;
  - `POST` (formulaire `application/x-www-form-urlencoded`) : valide `ageBand ∈ AGE_BANDS` et `gender ∈ GENDERS`, sinon renvoie le formulaire avec un statut 400 ;
  - cookie `mp_<eventId>` en `HttpOnly`, `SameSite=Lax`, `Secure` en production, valable 12 h ;
  - si le cookie est présent, la page « deja » s'affiche et rien n'est inséré ;
  - en-têtes `Cache-Control: no-store` et `Content-Type: text/html; charset=utf-8`.
- **`GET /api/presence/[id]`** (`requireCommunityAccess`) renvoie `{ count: number; state: CheckinState }`.

- [ ] **Step 1: Write the failing tests** `tests/checkin.test.ts` :
  - un événement de 18 h à 20 h est `pas_encore` à 15 h 59, `ouverte` à 16 h et à 24 h, `fermee` à 00 h 01 le lendemain ;
  - sans heure de fin, avec un début à 18 h, il est `ouverte` à 21 h 59 et `fermee` à 22 h 01 ;
  - ouvert manuellement 3 jours avant, il est `ouverte` pendant 12 h puis revient à la règle automatique ;
  - fermé manuellement, il est `fermee` même pendant la fenêtre ;
  - `aggregateCheckins` donne `{ total: 4, youth: 2, women: 1 }` pour les tranches `[15_24, 25_35, plus_35, moins_15]`, avec une seule `femme` ;
  - `newCheckinToken()` respecte `/^[A-Za-z0-9_-]{22}$/`.
- [ ] **Step 2: Write the failing tests** `tests/checkin-route.test.ts`. On appelle `GET` et `POST` du gestionnaire avec une base PGlite de démo (à faire `vi.mock` de `@/lib/db` vers une instance en mémoire si nécessaire) :
  - un jeton inconnu donne 404 et la page « inconnu » ;
  - un POST valide insère une ligne, pose le cookie et renvoie « merci » ;
  - un second POST avec le cookie n'insère rien et renvoie « deja » ;
  - `gender=autre` donne 400 et n'insère rien ;
  - une présence fermée renvoie « fermee » sans insertion ;
  - la page du formulaire pèse moins de 15 000 octets (`Buffer.byteLength`).
- [ ] **Step 3:** Lancer les deux fichiers. Attendu : échec.
- [ ] **Step 4:** Implémenter `lib/checkin.ts` et le gestionnaire de route. La page est un HTML minimal avec du CSS en ligne : titre de l'événement, 2 groupes de gros boutons radio, bouton « Je suis présent·e », bande « Données anonymes — en savoir plus » vers `/confidentialite#presence`.
- [ ] **Step 5:** Installer `qrcode` après vérification Context7, et écrire `qrSvg(url: string): Promise<string>` dans `lib/qr.ts`.
- [ ] **Step 6:** Onglet Jour J :
  - état de la présence ;
  - boutons Ouvrir, Fermer et Régénérer (avec confirmation) ;
  - liens « Projeter le QR » vers `jour-j` et « Imprimer l'affiche » vers `affiche` ;
  - saisie manuelle des chiffres.
- [ ] **Step 7:** Page `jour-j` :
  - plein écran, QR grand format, URL courte lisible ;
  - `LiveCount`, composant client qui interroge `/api/presence/[id]` toutes les 10 s et met le compte à jour sans recharger la page.
- [ ] **Step 8:** Page `affiche` : format A4, imprimable, avec titre, date, QR et la mention « Anonyme · 10 secondes ».
- [ ] **Step 9:** Ajouter la section `#presence` à la page de confidentialité : ce qui est collecté (tranche d'âge, genre), ce qui ne l'est pas (nom, adresse IP, identifiant), et le cookie anti-doublon de 12 h.
- [ ] **Step 10:** Tests et vérification des types. Puis, dans `npm run dev`, ouvrir `/p/demo-finale-ljc-2026` en vue mobile, envoyer le formulaire et voir le compteur de `jour-j` augmenter en moins de 10 s.
- [ ] **Step 11:** Commit `feat(presence): QR anonyme, page sans JavaScript, compteur en direct`.

### Task 8: Bilan traçable

**Files:**
- Create: `lib/bilan.ts`
- Modify: `app/espace/impact/page.tsx`, `components/BilanGenerator.tsx`, `lib/reports.ts`, `app/api/ia/bilan/route.ts`, `app/globals.css` (impression)
- Test: `tests/bilan.test.ts`

**Interfaces:**
- **Produces :**
  ```ts
  export type BilanFacts = {
    label: string; scope: string;
    events: number; participants: number; youth: number; women: number; hours: number; communities: number;
    measuredShare: number;
    prev: { events: number; participants: number };
    top: { name: string; participants: number }[];
  };
  export function bilanFacts(cur: Stats, prev: Stats, label: string, scope: string): BilanFacts;
  export function bilanMarkdown(f: BilanFacts): string;                 // texte déterministe, sans IA
  export function knownNumbers(f: BilanFacts): number[];               // chiffres et pourcentages dérivés
  export function extractNumbers(text: string): number[];
  export function verifyNumbers(text: string, known: number[]): { raw: string; value: number; ok: boolean }[];
  ```
- **Règles de `verifyNumbers`** : sont toujours considérés comme justes les entiers de 0 à 10 et les années de 1990 à 2100. Une valeur est juste si elle est dans `known`. Pour les pourcentages, la valeur est comparée à l'arrondi entier de chaque part dans `knownNumbers`.

- [ ] **Step 1: Write the failing tests** :
  ```ts
  expect(extractNumbers("1 234 participants, 45 % de jeunes, 12,5 heures")).toEqual([1234, 45, 12.5]);
  expect(extractNumbers("1 234 et 1 234")).toEqual([1234, 1234]);
  expect(verifyNumbers("312 participants dont 58 % de jeunes en 2026", [312, 58]).every((r) => r.ok)).toBe(true);
  expect(verifyNumbers("400 participants", [312]).find((r) => r.value === 400)?.ok).toBe(false);
  expect(bilanMarkdown(facts)).toContain("312 participants");   // `facts` : fixture du test
  expect(bilanMarkdown(facts)).toContain("mesurés");
  ```
- [ ] **Step 2:** `npx vitest run tests/bilan.test.ts`. Attendu : échec.
- [ ] **Step 3:** Implémenter `lib/bilan.ts`. Le texte suit cet ordre :
  1. un titre ;
  2. un paragraphe de synthèse avec la comparaison à la période précédente ;
  3. une liste d'indicateurs ;
  4. les communautés les plus actives ;
  5. une note de fiabilité : « X % des participants comptés sont mesurés par QR ».
- [ ] **Step 4:** Refaire la page Impact :
  - choix de la période (mois, trimestre, année, dates libres avec `DateField`), plus le filtre par communauté pour l'admin ;
  - 6 `Kpi`, chacun avec `href` vers `/espace/evenements?du=…&au=…&communaute=…&statut=realise` ;
  - la ligne de fiabilité ;
  - le texte de `bilanMarkdown` ;
  - le bouton « Adapter avec l'IA » (3 publics, existant).
- [ ] **Step 5:** Sur la réponse de l'IA, une fois le flux terminé : appeler `verifyNumbers` dans le client. Les nombres justes sont soulignés en vert, les inconnus surlignés en rouge avec « à vérifier ».
  - Pour cela, `knownNumbers` est fourni à la page dans un `data-known`.
  - Le repli sans IA renvoie `bilanMarkdown`.
- [ ] **Step 6:** Préparer l'impression (`@media print`) : navigation masquée, A4, marges de 18 mm, titres en serif. Sorties : bouton « Imprimer / PDF », Markdown, Notion (branché en tâche 11).
- [ ] **Step 7:** Tests, vérification des types, captures comparées à `d-impact.png`, et aperçu avant impression vérifié en capture PDF.
- [ ] **Step 8:** Commit `feat(bilan): chiffres traçables, texte sans IA, vérification des nombres de l'IA`.

### Task 9: Conventions — engagements et agenda

**Files:**
- Modify: `components/ConventionForm.tsx`, `lib/actions/conventions.ts`, `app/espace/conventions/page.tsx`, `app/espace/conventions/[id]/page.tsx`, `lib/conventions.ts`
- Create: `lib/convention-extras.ts`, `app/api/conventions/[id]/agenda/route.ts`
- Test: `tests/convention-extras.test.ts`

**Interfaces:**
- **Produces :**
  ```ts
  export function commitmentProgress(
    c: { startsOn: string; endsOn: string; commitmentEventsPerYear: number | null },
    doneEventDates: string[],
    today: string,
  ): { done: number; target: number; periodStart: string; periodEnd: string } | null;
  // null si l'engagement est nul ; année courante comptée à partir de la date anniversaire de startsOn
  export function conventionIcs(
    c: { id: string; reference: string; title: string; endsOn: string; noticeDays: number },
    communityName: string,
    now: Date,
  ): string;
  ```
- **Contenu de l'`.ics`** : 2 événements sur la journée entière.
  - « Préavis — <référence> » à `endsOn − noticeDays` ;
  - « Fin — <référence> » à `endsOn` ;
  - lignes séparées par CRLF, `UID` en `<id>-preavis@memoria` et `<id>-fin@memoria`, avec `DTSTAMP` ;
  - ni montant ni signataire.
- **Route** : `GET /api/conventions/[id]/agenda`, protégée par `apiGuard({ admin: true })`, journalisée en `convention.agenda`. Réponse en `text/calendar; charset=utf-8` avec `Content-Disposition: attachment`.

- [ ] **Step 1: Write the failing tests** :
  - pour un début au 2025-03-01 et un engagement de 4, consulté le 2026-12-09 : la période va du 2026-03-01 au 2027-02-28, et `done` ne compte que les dates de cette période ;
  - un engagement nul donne `null` ;
  - l'`.ics` contient `BEGIN:VCALENDAR`, 2 `BEGIN:VEVENT`, la date de préavis attendue (`DTSTART;VALUE=DATE:20270101` pour une fin au 2027-03-02 avec 60 jours de préavis), et pas « FCFA ».
- [ ] **Step 2:** Lancer le test. Attendu : échec.
- [ ] **Step 3:** Implémenter le module et la route.
- [ ] **Step 4:** Formulaire :
  - champ « Engagement : nombre d'événements par an » ;
  - `ConventionExtraction` gagne `commitmentEventsPerYear: z.number().int().nullable()` ;
  - les champs remplis par l'IA restent surlignés, comme aujourd'hui.
- [ ] **Step 5:** Affichage :
  - liste et fiche montrent « 3 réalisés sur 4 cette année », avec une jauge ;
  - la fiche a un bouton « Ajouter à mon agenda » ;
  - nouveau style aligné sur `d-conventions.png`, en gardant la frise.
- [ ] **Step 6:** Tests, vérification des types, captures.
- [ ] **Step 7:** Commit `feat(conventions): engagements suivis et échéances en agenda`.

### Task 10: Fournisseurs d'IA (Claude, Gemini, repli)

**Files:**
- Create: `lib/ai/provider.ts`, `lib/ai/claude.ts`, `lib/ai/gemini.ts`, `scripts/eval-extraction.ts`, `tests/fixtures/conventions/*.md` (3 conventions fictives en texte, avec la sortie attendue en JSON)
- Modify: `lib/ai.ts` (devient la façade), `app/api/ia/*/route.ts`, `app/espace/assistant/page.tsx`, `components/Assistant.tsx`, la page « Nouvelle convention »
- Test: `tests/ai-provider.test.ts`

**Interfaces:**
- **Produces, `lib/ai.ts`** (les appelants n'importent plus le SDK Anthropic) :
  ```ts
  export type AiProvider = "claude" | "gemini" | "repli";
  export type ChatMessage = { role: "user" | "assistant"; content: string };
  export function aiProvider(): AiProvider;   // Claude si ANTHROPIC_API_KEY, sinon Gemini si GEMINI_API_KEY, sinon repli
  export function streamText(opts: { system: string; messages: ChatMessage[]; maxTokens?: number; fallbackText: () => string }): ReadableStream<Uint8Array>;
  export function textResponse(stream: ReadableStream<Uint8Array>): Response;   // X-Memoria-AI: claude | gemini | repli
  export async function extractConvention(file: { base64: string; mediaType: string }): Promise<ConventionExtraction>;
  export async function conventionsAiAllowed(): Promise<boolean>;              // réglage ai.conventions_allowed === "true"
  ```
- **Gemini** :
  - SDK `@google/genai`, avec le modèle gratuit le plus capable du moment (à vérifier avec Context7) ;
  - texte en flux ;
  - extraction avec `responseMimeType: "application/json"` et le schéma JSON issu de `z.toJSONSchema(ConventionExtraction)`, puis validation `ConventionExtraction.parse` ;
  - le PDF ou l'image est passé en données encodées dans la requête.

- [ ] **Step 1: Write the failing tests** :
  - `aiProvider()` suit les variables d'environnement (via `vi.stubEnv`) : `repli` sans clé, `gemini` avec la seule clé Gemini, `claude` si les deux sont présentes ;
  - `streamText` en repli restitue exactement `fallbackText()` ;
  - `textResponse` pose `X-Memoria-AI`.
- [ ] **Step 2:** Lancer le test. Attendu : échec.
- [ ] **Step 3:** Déplacer le code Claude dans `lib/ai/claude.ts` sans changer son comportement, puis écrire `lib/ai/gemini.ts` et la façade. Une erreur d'un fournisseur ajoute la mention existante « L'IA est momentanément indisponible… » puis le repli.
- [ ] **Step 4:** Appliquer le réglage sur les conventions :
  - si `conventionsAiAllowed()` est faux, la route `/api/ia/convention` répond 409 avec « Lecture par l'IA désactivée : saisissez la convention. » ;
  - l'assistant admin n'ajoute plus les conventions à son contexte ;
  - la page « Nouvelle convention » remplace la zone de dépôt par un encart d'explication ;
  - interrupteur dans `/espace/notion`, renommée « Intégrations » côté interface (tâche 11), avec un avertissement sur l'offre gratuite.
- [ ] **Step 5:** Assistant :
  - 4 questions suggérées ;
  - si `aiProvider() === "repli"`, le message « L'assistant n'est pas configuré sur cette instance. Les bilans et exports fonctionnent sans lui. », sans zone de saisie.
- [ ] **Step 6:** Script `scripts/eval-extraction.ts` (`npm run eval:ia`) :
  - lance l'extraction sur les 3 conventions fictives, rendues en PDF par `@react-pdf` ou à défaut transmises en texte ;
  - compte les champs justes sur 15 par convention et affiche un tableau ;
  - les résultats vont dans `IA.md` (tâche 16).
  - Si aucune clé n'est disponible, il l'affiche et s'arrête avec le code 0.
- [ ] **Step 7:** Tests et vérification des types. Puis, avec `GEMINI_API_KEY` dans `.env`, un compte rendu en flux et une extraction réelle doivent fonctionner. Sinon, noter « non vérifié en réel » dans le rapport final.
- [ ] **Step 8:** Commit `feat(ia): Gemini gratuit + Claude + repli derrière une façade unique`.

### Task 11: Notion + IA

**Files:**
- Rewrite: `lib/notion.ts`
- Create: `app/espace/notion/page.tsx`, `lib/actions/notion.ts`
- Modify: `lib/actions/events.ts` (archivage après passage à « réalisé » et après suppression), `lib/actions/communities.ts`, `app/api/export/notion/route.ts`, l'onglet « Après » de la fiche, `ExportMenu`
- Test: `tests/notion.test.ts`

**Interfaces:**
- **Produces :**
  ```ts
  export const NOTION_VERSION = "2026-12-01";
  export async function notionStatus(): Promise<{ token: boolean; parent: boolean; prepared: boolean; lastSync: string | null }>;
  export async function notionFetch<T>(method: "GET" | "POST" | "PATCH", path: string, body?: unknown): Promise<T>;
  // 429 : attendre Retry-After (60 s au plus), 3 tentatives ; 401 : NotionError("Jeton Notion invalide") ; autre : NotionError(message)
  export class NotionError extends Error { status: number }
  export async function prepareNotion(): Promise<void>;   // crée les bases Communautés et Événements (relation) et la page Bilans
  export async function syncCommunity(id: string): Promise<void>;
  export async function syncEvent(id: string): Promise<void>;
  export async function syncAll(): Promise<{ communities: number; events: number; errors: number }>;
  export async function createBilanPage(title: string, markdown: string): Promise<{ url: string }>;
  ```
- **Propriétés de la base Événements** : Nom (titre), Date, Communauté (relation vers la source de données Communautés), Format (sélection), Statut (sélection), Participants, Jeunes, Femmes (nombres), Source des chiffres (sélection : Mesuré / Déclaré), Public (case à cocher), Lien Mémoria (URL).
- **Propriétés de la base Communautés** : Nom, Statut, Thèmes, Quartier, Lien public.
- **Comportement de `syncEvent`** :
  - un événement annulé ou supprimé dont la page existe voit sa page envoyée à la corbeille (`in_trash: true`) ;
  - sinon, la page est mise à jour (propriétés et contenu Markdown du compte rendu) si `notionPageId` existe, ou créée dans le cas contraire ;
  - un 404 lors d'une mise à jour entraîne la recréation de la page ;
  - en cas de succès, `notionSyncedAt` est mis à maintenant et `notionError` à null ; en cas d'échec, `notionError` reçoit le message.
  - Le remplacement du contenu Markdown d'une page existante est à vérifier avec Context7 dans la version 2026-12-01. Si aucun point d'API ne le permet, on supprime les blocs enfants puis on ajoute le nouveau contenu.

- [ ] **Step 1: Write the failing tests**, avec `vi.stubGlobal("fetch", …)` :
  - `notionFetch` réessaie après une réponse 429 avec `Retry-After: 1` (minuteurs simulés), puis réussit ;
  - un 401 lève `NotionError` avec le message « Jeton Notion invalide » ;
  - `syncEvent` sur un événement avec `notionPageId` envoie un `PATCH` et pas un `POST` (pas de doublon) ;
  - si ce `PATCH` répond 404, un `POST` suit et le nouvel identifiant est enregistré ;
  - un événement annulé envoie `in_trash: true` ;
  - aucun corps de requête ne contient `obligations`, `amountFcfa`, `email` ou `phone`.
- [ ] **Step 2:** `npx vitest run tests/notion.test.ts`. Attendu : échec.
- [ ] **Step 3:** Implémenter `lib/notion.ts` sur la version 2026-12-01, après vérification Context7 de la création d'une base avec `initial_data_source`, du parent `data_source_id`, et de `markdown` avec `markdown_version: "v2"`.
- [ ] **Step 4:** Archivage automatique :
  - dans `updateEvent`, quand le statut passe à `realise` avec un compte rendu non vide, ou quand l'événement est déjà archivé, appeler `after(() => syncEvent(id))` (vérifier `after` dans la documentation Next) ;
  - `deleteEvent` envoie la page à la corbeille avant de supprimer l'événement.
- [ ] **Step 5:** Page `/espace/notion` (admin, intitulé « Intégrations ») :
  - état du branchement ;
  - procédure en 4 étapes si le jeton manque ;
  - bouton « Préparer l'espace Notion » ;
  - bouton « Tout synchroniser », avec le résultat ;
  - dernières erreurs ;
  - interrupteur IA sur les conventions (tâche 10).
- [ ] **Step 6:** Brancher « Envoyer vers Notion » sur le bilan (tâche 8) et sur l'`ExportMenu` des événements. L'onglet « Après » affiche « Archivé dans Notion le … », « À réessayer » avec un bouton, ou « Notion non branché ».
- [ ] **Step 7:** Tests et vérification des types. Puis, avec `NOTION_TOKEN` et `NOTION_PARENT_PAGE_ID` réels :
  1. préparer l'espace, synchroniser, puis vérifier dans Notion les 2 bases et la relation ;
  2. modifier un événement : la page est mise à jour, sans doublon ;
  3. envoyer un bilan.

  Sans jeton, noter « non vérifié en réel ».
- [ ] **Step 8:** Commit `feat(notion): archive Notion automatique (API 2026-12-01), sans doublon ni donnée sensible`.

### Task 12: Parcours de connexion, comptes et démo protégée

**Files:**
- Create: `lib/redirects.ts`, `lib/demo.ts`, `app/api/cron/reset-demo/route.ts`, `vercel.json`
- Modify: `proxy.ts`, `lib/authz.ts`, `lib/actions/session.ts`, `lib/actions/users.ts`, `app/connexion/page.tsx`, `app/connexion/LoginForm.tsx`, `app/espace/layout.tsx`, `app/espace/compte/page.tsx`, `app/espace/comptes/page.tsx`, `components/UserForms.tsx`, `scripts/reset.ts` (extraire `resetDemo(db)` dans `lib/seed.ts`)
- Test: `tests/redirects.test.ts`, `tests/demo.test.ts`

**Interfaces:**
- **Produces :**
  ```ts
  export function safeNext(p: string | null | undefined): string;   // lib/redirects.ts
  // accepte seulement un chemin qui commence par "/espace" sans "//" ni "\" ; sinon "/espace"
  export function isProtectedDemoAccount(email: string): boolean;   // lib/demo.ts : vrai si SEED_DEMO !== "false" et e-mail dans DEMO_ACCOUNTS
  export async function resetDemo(db: DB): Promise<void>;           // lib/seed.ts : vide les tables métier puis seedDemo
  ```
- **`CurrentUser`** gagne `mustChangePassword: boolean`.
- **`proxy.ts`** : transmet l'en-tête de requête `x-memoria-path` (chemin et paramètres) ; sans cookie, redirige vers `/connexion?suite=<chemin>`.
- **`requireUser()`** : si le cookie est présent mais la session invalide, redirige vers `/connexion?raison=expiree&suite=<x-memoria-path>`.
- **Messages de la page de connexion selon `raison`** :

  | `raison` | Message |
  |---|---|
  | `expiree` | « Votre session a expiré. Reconnectez-vous. » |
  | `deconnecte` | « Vous êtes déconnecté. » |
  | `desactive` | « Ce compte est désactivé. Contactez l'administrateur de l'Institut. » |

- **`login`** :
  - redirige vers `safeNext(suite)` ;
  - un échec est journalisé avec `entityId` = l'e-mail en minuscules, pour la détection des rafales en tâche 14 ;
  - le message « compte désactivé » reste celui ci-dessus.

- [ ] **Step 1: Write the failing tests** `tests/redirects.test.ts` :
  ```ts
  expect(safeNext("/espace/evenements?page=2")).toBe("/espace/evenements?page=2");
  for (const bad of ["//evil.com", "https://evil.com", "/connexion", "/espace\\..", "", null, "/espacex", "javascript:alert(1)"])
    expect(safeNext(bad)).toBe("/espace");
  ```
  Note : `/espacex` doit être refusé. Seuls `/espace` et `/espace/` suivi d'un chemin, ou `/espace?…`, sont acceptés.
- [ ] **Step 2: Write the failing tests** `tests/demo.test.ts` : `isProtectedDemoAccount("admin@memoria.demo")` est vrai par défaut et faux avec `SEED_DEMO=false`. Un e-mail inconnu donne faux.
- [ ] **Step 3:** Lancer les tests. Attendu : échec.
- [ ] **Step 4:** Implémenter `safeNext`, `isProtectedDemoAccount`, le proxy et `requireUser`.
- [ ] **Step 5:** Première connexion :
  - `createUser` et `resetPassword` mettent `mustChangePassword` à vrai ;
  - `changePassword` le remet à faux ;
  - `app/espace/layout.tsx` redirige vers `/espace/compte?premiere=1` toute page de l'espace autre que `/espace/compte` tant qu'il est vrai ;
  - la page « Mon compte » affiche alors « Choisissez votre mot de passe » sans navigation.
- [ ] **Step 6:** Protection de la démo :
  - `toggleUser`, `resetPassword` et `changePassword` refusent un compte de démo protégé, avec « Compte de démonstration protégé. » ;
  - `toggleUser` refuse aussi de désactiver le dernier admin actif, ou soi-même.
- [ ] **Step 7:** Écran « Comptes » :
  - colonne « Dernière connexion » : le plus récent `auth.login` du journal pour chaque utilisateur ;
  - bouton « Réactiver » ;
  - nouveau style aligné sur `d-comptes.png`.
- [ ] **Step 8:** Page de connexion :
  - style de `d-connexion.png` ;
  - si `SEED_DEMO !== "false"`, 3 boutons « Entrer comme … » qui remplissent l'e-mail et le mot de passe, côté client ;
  - `logout` redirige vers `/connexion?raison=deconnecte`.
- [ ] **Step 9:** Remise à zéro nocturne :
  - `GET /api/cron/reset-demo` exige `Authorization: Bearer ${CRON_SECRET}` (convention Vercel Cron, à vérifier) et un `SEED_DEMO` différent de `"false"`, sinon 401 ou 403 ;
  - il appelle `resetDemo(db)` et journalise ;
  - `vercel.json` contient `{"crons":[{"path":"/api/cron/reset-demo","schedule":"0 3 * * *"}]}` ;
  - `scripts/reset.ts` réutilise `resetDemo`.
- [ ] **Step 10:** Tests et vérification des types. Vérifier à la main :
  1. créer un compte, se connecter, être forcé de changer le mot de passe, puis accéder à l'espace ;
  2. supprimer le cookie de session en base, recharger `/espace/impact` : on arrive sur `/connexion?raison=expiree&suite=%2Fespace%2Fimpact`, et on revient sur Impact après connexion ;
  3. essayer de désactiver `admin@memoria.demo` : c'est refusé.
- [ ] **Step 11:** Commit `feat(auth): première connexion, session expirée, retour à la page, démo protégée`.

### Task 13: Communautés, référents et pages publiques

**Files:**
- Modify: `app/espace/communautes/page.tsx`, `app/espace/communautes/[id]/page.tsx`, `components/CommunityForm.tsx`, `components/ReferentForm.tsx`, `app/(public)/layout.tsx`, `app/(public)/page.tsx`, `app/(public)/communautes/[slug]/page.tsx`, `app/(public)/confidentialite/page.tsx`, `app/vitrine/page.tsx` (seulement l'écran d'entrée, pas le moteur)

- [ ] **Step 1:** Communautés :
  - liste en cartes : pastille de couleur, nombre d'événements, dernier événement, statut ;
  - fiche : référents avec une alerte sur la conservation si elle expire dans moins de 30 jours, et l'action « Prolonger après nouveau consentement », qui renouvelle la date et la source puis journalise ;
  - style de `d-communaute.png`.
- [ ] **Step 2:** Accueil public dans le style de `d-accueil.png` :
  - chiffres publics via `getStats({ publicOnly: true })`, avec la mention « dont X % mesurés » ;
  - fil de mémoire ;
  - agenda des 5 prochains événements publics ;
  - communautés ;
  - accès à la vitrine.
- [ ] **Step 3:** Profil public d'une communauté : prochains événements et événements passés publics, sans aucune donnée de référent.
- [ ] **Step 4:** L'écran d'entrée de la vitrine prend la nouvelle identité. Le moteur 3D n'est pas touché.
- [ ] **Step 5:** Vérification des types, puis captures ordinateur et mobile des 4 pages. Vérifier aussi que `curl -s localhost:3000/ | wc -c` ne dépasse pas l'ancien poids (environ 19 Ko compressé) de plus de 20 %.
- [ ] **Step 6:** Commit `feat(public): accueil, profils et vitrine à la nouvelle identité`.

### Task 14: Journal lisible et « À surveiller »

**Files:**
- Create: `lib/audit-view.ts`
- Modify: `app/espace/journal/page.tsx`
- Test: `tests/audit-view.test.ts`

**Interfaces:**
- **Produces :**
  ```ts
  export function auditSentence(r: { actorName: string | null; action: string; summary: string }): string;  // « Afi Mensah — Compte rendu modifié : … »
  export function failedBursts(rows: { entityId: string | null; createdAt: Date }[], now: Date): { email: string; count: number; last: Date }[];
  // au moins 5 échecs auth.failed pour un même entityId dans une fenêtre glissante de 15 min, sur 7 jours
  ```

- [ ] **Step 1: Write the failing tests** :
  - 5 échecs en 14 minutes donnent 1 rafale avec `count: 5` ;
  - 5 échecs étalés sur 20 minutes n'en donnent aucune ;
  - un acteur nul s'affiche « Système ».
- [ ] **Step 2:** Lancer le test. Attendu : échec.
- [ ] **Step 3:** Implémenter le module, puis la page :
  - filtres : action, personne, période ;
  - phrases lisibles ;
  - encadré « À surveiller » sur 7 jours : accès refusés, rafales, exports, téléchargements de fichiers de convention, agendas ;
  - style de `d-journal.png`.
- [ ] **Step 4:** Tests, vérification des types, capture.
- [ ] **Step 5:** Commit `feat(journal): phrases lisibles et encadré À surveiller`.

### Task 15: États communs, matrice d'accès et vérification automatique

**Files:**
- Create: `app/espace/loading.tsx`, `app/espace/error.tsx` (en remplacement de l'actuel s'il est générique), `tests/access-matrix.e2e.mjs`, `.github/workflows/ci.yml`
- Modify: `package.json` (scripts `test:e2e` → matrice, `eval:ia`), `tests/isolation.e2e.mjs` (supprimé, absorbé par la matrice)

**Interfaces:**
- **`tests/access-matrix.e2e.mjs`** : Node seul, sans Playwright.
  - Connexion par `POST ${BASE_URL}/api/auth/sign-in/email` pour récupérer le cookie de chacun des 3 comptes, puis `fetch(..., { redirect: "manual" })` sur chaque route.
  - Il affiche un tableau Markdown (route × anonyme / responsable / admin), et s'arrête avec le code 1 au premier écart.
- **Couverture attendue :**

  | Route | Anonyme | Responsable | Admin |
  |---|---|---|---|
  | `/espace` | 307 vers `/connexion` | 200 | 200 |
  | `/espace/conventions`, `/espace/journal`, `/espace/comptes`, `/espace/notion` | 307 | 404 | 200 |
  | `/espace/communautes/<id TechSœurs>` | 307 | 404 (connecté en LJC) | 200 |
  | `POST /api/ia/convention` | 401 | 403 ou 404 | — |
  | `GET /api/conventions/<id>/agenda` | 401 | 403 | 200 |
  | `POST /api/export/notion` | 401 | 403 | 200 ou 503 |
  | `GET /api/presence/<événement TechSœurs>` | 401 | 403 | 200 |
  | `GET /p/demo-finale-ljc-2026` | 200 | — | — |
  | `GET /p/jeton-inconnu` | 404 | — | — |

  Le corps de la page `/p/demo-finale-ljc-2026` doit peser moins de 15 000 octets.

- [ ] **Step 1:** Écrire les états communs :
  - `loading.tsx` : squelettes de la page ;
  - `error.tsx` : message en français et bouton « Réessayer » ;
  - repli de l'IA : mention « rédigé sans IA » quand `X-Memoria-AI: repli` ;
  - confirmations existantes conservées sur toute action destructive.
- [ ] **Step 2:** Écrire la matrice. La lancer sur `npm run build && npm start` avec PGlite. Attendu : toutes les lignes en ✓.
- [ ] **Step 3:** Écrire `.github/workflows/ci.yml` :
  - Node 22, `npm ci` ;
  - `npm run typecheck`, `npm test`, `npm run build` ;
  - `npm start &`, attente de `/connexion`, puis `npm run test:e2e` ;
  - publication du tableau dans le résumé du job (`$GITHUB_STEP_SUMMARY`).
- [ ] **Step 4:** Commit `test: matrice d'accès par rôle et vérification automatique à chaque push`.

### Task 16: Documents et livrables

**Files:**
- Modify: `README.md`, `docs/guide-administrateur.md`, `docs/script-video.md`, `.env.example`
- Create: `IA.md`, `docs/guide-administrateur.pdf` (généré)

- [ ] **Step 1:** README. Retirer les affirmations qui ne sont plus vraies et ajouter :
  - « Notion + IA » ;
  - la présence par QR, avec son poids mesuré ;
  - le bilan traçable ;
  - le tableau de la matrice d'accès ;
  - les variables `GEMINI_API_KEY`, `CRON_SECRET` et `NOTION_*` ;
  - le déploiement Neon et Vercel mis à jour (Cron compris) ;
  - les captures.
- [ ] **Step 2:** `IA.md` :
  - fournisseurs et repli ;
  - ce qui est envoyé à l'IA et ce qui ne l'est jamais ;
  - le réglage sur les conventions et la raison de son existence, en citant les conditions de l'offre gratuite de Gemini vérifiées le jour de la rédaction ;
  - les résultats de `npm run eval:ia` ;
  - la vérification des nombres ;
  - les outils d'IA utilisés pour construire le projet, et les parties générées ou écrites à la main.
- [ ] **Step 3:** Guide administrateur, en 1 page par tâche :
  - se connecter ;
  - « Aujourd'hui » ;
  - créer un événement et faire la présence QR ;
  - compte rendu ;
  - bilan ;
  - conventions et agenda ;
  - brancher Notion (créer l'intégration, partager la page, préparer l'espace) ;
  - comptes ;
  - journal.

  Puis l'exporter en PDF (impression navigateur d'un rendu HTML), dans `docs/guide-administrateur.pdf`.
- [ ] **Step 4:** Script de la vidéo, de 3 à 5 minutes : on suit un atelier. Annonce, affiche QR, scans en direct, compte rendu dicté, archivage Notion, bilan vérifié, échéance de convention, puis cloisonnement montré en responsable.
- [ ] **Step 5:** Commit `docs: README, IA.md, guide administrateur, script vidéo`.

### Task 17: Vérification finale

- [ ] **Step 1:** `npm run typecheck && npm test && npm run build`. Attendu : 0 erreur, tous les tests réussis, build réussi.
- [ ] **Step 2:** `npm start`, puis `npm run test:e2e`. Attendu : matrice entièrement en ✓.
- [ ] **Step 3:** Captures de tous les écrans (ordinateur et mobile) pour les 3 rôles. Relecture écran par écran, en comparaison avec la maquette :
  - aucun débordement ;
  - aucun texte en anglais ;
  - aucun état vide sans message.
- [ ] **Step 4:** Revue indépendante de la branche entière par un relecteur sur le modèle le plus capable, puis correction des points confirmés.
- [ ] **Step 5:** Commit des corrections, puis rapport à l'utilisateur. Ce qui a été vérifié en réel et ce qui ne l'a pas été (Notion, Gemini, déploiement) y est signalé explicitement.
