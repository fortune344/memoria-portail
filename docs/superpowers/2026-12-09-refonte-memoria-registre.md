# SDD ledger — plan: docs/superpowers/plans/2026-12-09-refonte-memoria.md
Spec: docs/superpowers/specs/2026-12-09-refonte-memoria-design.md
Setup: Ruling: branche refonte dans le dépôt, sans worktree — node_modules et .data sont locaux, un worktree imposerait une réinstallation — coût si faux : aucun, la branche isole déjà le travail
Pre-flight: T3→T4/T5/T6/T8/T13 (Retained, delta, getStatsCompared) — cohérent
Pre-flight: T2→T5 (events.notionError) — cohérent
Pre-flight: T2→T10/T11 (settings ai.conventions_allowed) — l'interrupteur vit sur /espace/notion, construit en T11 : Ruling: T10 expose conventionsAiAllowed + action setConventionsAi, T11 affiche l'interrupteur — la page n'existe qu'en T11 — coût si faux : nul
Pre-flight: T12→T14 (auth.failed entityId = e-mail) — cohérent
Pre-flight: T2/T7/T9→T15 (jeton démo, routes presence/agenda) — cohérent
Task 1: complete (commits f6777a7..f0cab03, tests: npx vitest run → 15/15)
Task 2: Ruling: verrou de migration sur une connexion dédiée max:1 (DATABASE_URL_UNPOOLED sinon DATABASE_URL), sans test automatisé — aucun serveur PostgreSQL dans les tests, branche PGlite inchangée ; à vérifier au déploiement Neon — coût si faux : migrations concurrentes au premier démarrage
Task 2: Ruling: présences de démo générées par un générateur distinct (graine 4242) — les événements existants restent identiques — coût : nul
Task 2: complete (commits f0cab03..b932943, tests: npx vitest run → 20/20)
Task 3: Ruling: listCommunities, getEvent et tous les affichages/exports existants basculés sur retained dès cette tâche (au-delà des fichiers listés) — le document exige une seule règle de comptage partout — coût si faux : nul
Task 3: complete (commits b932943..c9ce7bc, tests: npx vitest run → 32/32)
Task 4: Ruling: jetons Tailwind existants conservés (plane, ink, line…) mais remappés sur la palette du document — toutes les pages héritent du style sans réécriture — coût si faux : nul
Task 4: Ruling: ExportMenu prend un emplacement « extra » (ReactNode) au lieu de { notion: { action } } — l'action Notion n'existe qu'en T11 — coût : nul
Task 4: Ruling: badge « À traiter » de la navigation à 0 jusqu'à T5 (listTodos) — coût : nul
Task 4: complete (commits c9ce7bc..b209418, tests: npx vitest run → 37/37)
Task 5: Ruling: listTodos dans lib/todo-data.ts (et non lib/todo.ts) — garde les règles pures testables sans base — coût : nul
Task 5: Ruling: au-delà de 2 comptes rendus manquants / événements à clôturer, une seule ligne regroupée renvoyant à la liste filtrée — l'écran resterait illisible avec 19 lignes — coût si faux : un clic de plus
Task 5: Ruling: vue d'ensemble = 3 mois glissants vs les 3 mois précédents ; badge du menu = nombre de lignes regroupées (todosForRequest, mémorisé par requête) — coût : nul
Task 5: complete (commits b209418..f382f7d, tests: npx vitest run → 50/50)
Task 6: Ruling: chaque onglet possède ses données — /modifier = informations (Avant), saveCounts = chiffres (Jour J, passe à « réalisé »), saveReport = compte rendu (Après) ; le formulaire unique d'origine est éclaté — évite de réécrire chiffres et compte rendu à chaque modification d'info — coût si faux : un écran de plus pour tout modifier d'un coup
Task 6: Ruling: un événement créé est toujours « planifié », même à date passée ; il apparaît alors « à clôturer » dans Aujourd'hui — un seul chemin pour saisir les chiffres (Jour J) — coût : un clic de plus pour archiver un événement passé
Task 6: Ruling: filtres d'URL factorisés (filtersFromParams) et réutilisés par l'export ; « annee » remplacé par du/au — l'export reproduit exactement l'écran — coût : anciens liens ?annee= ignorés
Task 6: Ruling: la tâche regroupée « N comptes rendus manquants » renvoie à la liste filtrée sur la même période (du/au) — la liste affiche exactement N ; la puce de la liste compte tout l'historique — coût : nul
Task 6: Ruling: entrée Notion de l'ExportMenu reportée à T11 (l'action de synchronisation n'existe pas encore) — coût : nul
Task 6: Ruling: page fiche et /modifier appliquent aussi « communauté lue d'abord, accès vérifié, puis lecture complète » (au-delà des 3 actions du brief) — même règle partout — coût : une requête de plus
Task 6: complete (commits f382f7d..50bafe5, tests: npx vitest run → 63/63 ; parcours navigateur resp+admin 10/10)
Task 7: Ruling: bouton « Créer le QR (sans ouvrir) » = regenerateCheckinToken quand aucun jeton n'existe — l'affiche doit pouvoir s'imprimer avant le jour J alors que le document dit « jeton créé à la première ouverture » — coût si faux : nul, l'ouverture reste manuelle ou automatique
Task 7: Ruling: openCheckin conserve un jeton existant (un QR imprimé reste valable) ; seul « Régénérer » l'invalide — coût : nul
Task 7: Ruling: événement annulé = présence fermée (eventCheckinState) — un QR d'événement annulé ne doit pas compter — coût : nul
Task 7: Ruling: /api/presence/[id] répond 404 pour inconnu ET hors périmètre (apiGuard répondait 403) — même règle « inconnu = refus » qu'en T6 — coût : nul
Task 7: Ruling: POST /p sur présence non ouverte → 409 (page « fermée »/« pas encore ») ; la protection anti-abus se limite au cookie, comme le document l'assume (chiffres étiquetés « mesurés », corrigeables) — coût si faux : gonflement possible des présences par envois scriptés
Task 7: Ruling: requireEventAccess ajouté à lib/authz (fiche, modifier, jour-j, affiche) — coût : nul
Task 7: mesure : page de présence 2 745 octets (Playwright, sans JavaScript) ; compteur 0 → 1 en 6,2 s ; affiche = 1 page A4
Task 7: complete (commits 50bafe5..5b2d248, tests: npx vitest run → 81/81 ; parcours QR navigateur 6/6)
Task 8: Ruling: nombres « connus » = knownNumbers(faits) ∪ nombres du détail factsMarkdown — l'IA peut citer un chiffre du détail par communauté/format sans être signalée à tort — si faux : un nombre du détail mal repris passerait vert (il reste vrai pour la base).
Task 8: Ruling: le prompt IA interdit tout nombre absent du bilan de référence ou des faits ; repli = bilan déterministe — un texte sans IA est toujours disponible — si faux : un texte IA plus pauvre.
Task 8: Ruling: bouton « Revenir au texte sans IA » après adaptation — l'utilisateur garde la main — coût nul.
Task 8: Ruling: bornes d'âge (15, 24, 25, 35) et 0–10, années 1990–2100 tenues pour connues — évite des faux rouges sur « 15 à 35 ans » — si faux : un « 10 » inventé passe vert.
Task 8: Ruling: graphiques (Fréquentation, Public touché, Par format) et colonne de droite masqués à l'impression ; indicateurs sur 4 colonnes, bilan sans cadre qui coule (classe print-flow) — PDF Impact = 2 pages A4 lisibles — si faux : il faudrait un export PDF dédié.
Task 8: Ruling: KPI « Heures de formation » + nouveau KPI « Mesurés par QR » remplacent la ligne de fiabilité (gardée en phrase d'aide) — grille pleine 4×2 sur ordinateur — coût nul.
Task 8: Ruling: export Notion du bilan laissé tel quel (câblage complet en T11) — T11 réécrit Notion.
Task 8: note: le cache disque de Turbopack (.next/dev) a servi un CSS périmé (classes print:* absentes) même après redémarrage ; supprimer .next/dev l'a régénéré. À refaire si une capture ne reflète pas une nouvelle classe.
Task 8: complete (commits 5b2d248..c7b1df1, tests: npx vitest run → 95/95)
Task 9: Ruling: la date de référence de l'engagement est ramenée dans la durée de la convention (expirée → sa dernière année ; à venir → sa première) — « cette année » n'a pas de sens hors convention — si faux : une convention expirée afficherait 0 sur N trompeur.
Task 9: Ruling: prise d'effet un 29 février → anniversaire le 28 février les années non bissextiles — évite le report au 1er mars — coût nul.
Task 9: Ruling: ajout de commitmentPace (tenu / rythme / retard, prorata du temps écoulé arrondi bas) non prévu au brief — la jauge seule ne dit pas si 7 sur 12 est grave en décembre — si faux : un libellé de plus à retirer.
Task 9: Ruling: « done » = événements au statut « réalisé » de la communauté signataire dans la période — même règle que l'Impact — si faux : un événement passé non clôturé n'est pas compté (le pousse à clôturer).
Task 9: Ruling: le .ics ajoute un rappel (VALARM) 7 jours avant la date limite de préavis et TRANSP:TRANSPARENT — c'est le but d'un ajout à l'agenda — si faux : un rappel à supprimer à la main.
Task 9: Ruling: bouton « Ajouter à mon agenda » masqué pour les conventions résiliées ou expirées — plus d'échéance utile — coût nul.
Task 9: Ruling: test de route ajouté (401/403/404/200 + journal) au-delà du brief ; écrit après la route, donc vérifié par mutation (garde admin retirée → le test 403 échoue, puis restaurée).
Task 9: Ruling: titre de la carte « À décider » (sans « ce mois-ci ») — une convention expirée depuis longtemps y figure aussi — coût nul.
Task 9: complete (commits c7b1df1..676782f, tests: npx vitest run → 113/113)
Task 10: Ruling: modèle Gemini par défaut gemini-3-flash-preview (recommandé par le SDK, offre gratuite confirmée par le guide Gemini 3 ; les Pro n'en ont pas), surchargeable par GEMINI_MODEL — si faux : changer une variable d'environnement.
Task 10: Ruling: SDK Gemini limité à 2 essais et 90 s (défaut : 5 essais, attentes jusqu'à 60 s) — une interface en direct ne peut pas attendre — si faux : un échec de plus sur un 429 passager.
Task 10: Ruling: streamText garde `effort` (Claude : output_config.effort ; Gemini : thinkingLevel) en plus de la signature du brief ; Claude met en cache le 1er message d'une conversation à plusieurs tours (comportement d'avant, contexte de l'assistant) — si faux : coût sans effet.
Task 10: Ruling: toGeminiSchema retire $schema et les bornes d'entier sûr, écrit type:[X,"null"] en anyOf — mots-clés limités à la liste de la doc responseJsonSchema ; test qui le vérifie — si faux : 400 de Gemini à la première extraction réelle (non vérifié en réel).
Task 10: Ruling: Gemini répond 400 API_KEY_INVALID à une clé invalide (constaté en réel avec une fausse clé) → annoncé « clé API refusée » ; extractConvention n'expose jamais le JSON brut — test RED→GREEN.
Task 10: Ruling: l'interrupteur « conventions et IA » est une action serveur testée (setConventionsAi) ; son bouton sera posé dans la page Intégrations de la tâche 11 (la page n'existe pas encore). L'encart « Lecture par l'IA désactivée » du formulaire n'est vérifié qu'en code, à capturer en T11.
Task 10: Ruling: avertissement « IA gratuite (Gemini) : Google peut conserver et faire relire le document » au moment du scan, et mention dans /confidentialite — conditions officielles de l'API Gemini (contenus non payants réutilisés, relecture humaine, ne pas envoyer d'information confidentielle) — si faux : un avertissement de trop.
Task 10: Ruling: le seed garde ai.conventions_allowed = "true" (conventions fictives de démo) — l'admin réel décide dans Intégrations.
Task 10: Ruling: le compte rendu n'est marqué reportByAi que si l'en-tête vaut claude|gemini (avant : aussi en repli) — correction d'un marquage inexact.
Task 10: Ruling: banc d'essai en texte (pas de PDF) : extractConvention accepte text/plain, la route reste limitée aux photos et PDF ; lancement avec --conditions=react-server pour l'import server-only.
Task 10: note: NON VÉRIFIÉ EN RÉEL — aucune clé Gemini ni Claude disponible : flux Gemini, extraction Gemini et npm run eval:ia n'ont tourné qu'avec une fausse clé (erreur lisible constatée). À refaire dès qu'une clé gratuite est fournie.
Task 10: complete (commits 676782f..80cd919, tests: npx vitest run → 133/133)
Task 11: Ruling: archivage automatique aussi après saveCounts et saveReport (pas seulement updateEvent) — le compte rendu s'enregistre dans saveReport, sinon la règle « réalisé + compte rendu » ne se déclencherait presque jamais — coût si faux : quelques appels Notion de plus.
Task 11: Ruling: syncAll archive le même ensemble que la règle automatique (réalisé avec compte rendu, ou déjà archivé), pas tous les événements — l'archive Notion = événements documentés — coût si faux : un réalisé sans compte rendu n'apparaît pas dans Notion avant d'être documenté.
Task 11: Ruling: création d'une page d'événement en deux appels (POST propriétés, puis PATCH /markdown replace_content) — seules formes documentées pour un parent data_source_id ; le markdown dans le POST n'est documenté qu'avec un parent page_id (utilisé pour les bilans) — coût si faux : un appel de plus par création.
Task 11: Ruling: 429 seulement est réessayé (pas 529) ; 400 dont le message parle d'archive/corbeille est traité comme 404 (page recréée) — page mise à la corbeille à la main dans Notion — coût si faux : une page recréée à tort.
Task 11: Ruling: événement annulé → page à la corbeille et notionPageId effacé (repassé en réalisé, une nouvelle page est créée) ; deleteEvent supprime même si la corbeille Notion échoue, l'échec est écrit dans le journal — ne pas bloquer une suppression pour un service tiers — coût si faux : une page orpheline à retirer à la main.
Task 11: Ruling: « Envoyer vers Notion » du bilan désactivé tant que des chiffres de l'IA sont en rouge, et pendant l'envoi (pas de double page) — coût si faux : un clic de plus.
Task 11: Ruling: une communauté n'est mise à jour automatiquement que si elle est déjà dans Notion ; sinon elle part avec « Tout synchroniser » ou avec le premier événement archivé de cette communauté — coût si faux : aucun (rattrapé par syncAll).
Task 11: Ruling: tests des actions (syncAllAction, garde admin, retryEventArchive, hook updateCommunity) écrits après le code ; chacun vérifié par mutation temporaire (4/4 échouent, fichiers restaurés) — coût si faux : aucun.
Task 11: note: vérifié en réel avec l'API Notion et un faux jeton : 401 réel → « Jeton Notion invalide » affiché sur la page Intégrations (état « À préparer »). Notion contrôle le jeton avant la version : version 2026-12-01, création des bases, relation, Markdown v2, corbeille = NON VÉRIFIÉS EN RÉEL (pas de jeton). Doc Context7 consultée pour chaque forme de requête.
Task 11: note: la base PGlite locale (.data/pglite, ignorée par git, données de démo fictives) a été abîmée par un arrêt forcé du serveur de dev ; mise de côté sous .data/pglite-abime-2026-12-10, base recréée et réensemencée au démarrage.
Task 11: note: README mentionne encore NOTION_DATABASE_ID → à réécrire en tâche 16 (.env.example déjà corrigé).
Task 11: complete (commits 80cd919..5566e87, tests: npx vitest run → 151/151)
Task 12: Ruling: la première connexion est imposée dans requireUser (en-tête x-memoria-path posé par proxy.ts), pas seulement dans le layout — le layout ne se réexécute pas à chaque navigation client — coût si faux : une page qui n'appelle pas requireUser échapperait au passage obligé (toutes les pages /espace l'appellent).
Task 12: Ruling: après le premier changement de mot de passe, retour à /espace?bienvenue=1 avec un message ; un changement ordinaire revient à /espace/compte?modifie=1 — coût si faux : aucun.
Task 12: Ruling: les comptes de démonstration (si SEED_DEMO ≠ false) portent un badge « démo protégée » à la place des boutons ; désactivation, nouveau mot de passe et changement de mot de passe refusés côté serveur — le jury doit toujours trouver les identifiants affichés — coût si faux : en production, mettre SEED_DEMO=false lève la protection.
Task 12: Ruling: resetDemo vide aussi la table settings (état Notion et interrupteur IA reviennent à zéro chaque nuit) — démo identique chaque matin — coût si faux : refaire « Préparer Notion » après chaque remise à zéro.
Task 12: Ruling: DemoBanner lit process.env.SEED_DEMO directement (pas d'import de lib/demo) pour ne pas embarquer le seed dans le paquet client — coût si faux : aucun.
Task 12: Ruling: limite d'essais de connexion ajoutée (hors brief) : 5 échecs auth.failed pour un même e-mail en 10 minutes → refus sans vérifier le mot de passe. Constat vérifié dans node_modules/better-auth/dist/api/index.mjs : la limite de Better Auth n'est appliquée que dans onRequest du routeur HTTP, que auth.api.signInEmail (appelé par la Server Action) contourne ; la branche « TOO_MANY_REQUESTS » de login ne pouvait donc jamais se déclencher (supprimée). Fenêtre fixe, par e-mail, comptée dans audit_log — coût si faux : quelqu'un peut bloquer un compte 10 minutes en tapant de faux mots de passe sur son e-mail ; pas de limite par adresse IP.
Task 12: Ruling: message d'échec « E-mail ou mot de passe incorrect. La tentative est inscrite au journal. » comme la maquette (vrai : auth.failed est journalisé) — coût si faux : aucun.
Task 12: Ruling: cartes « Comptes de test (jury) » fournies par demoLoginCards() côté serveur (mots de passe lus dans DEMO_ACCOUNTS, vide si SEED_DEMO=false), le composant client n'importe que le type ; un clic remplit les champs et place le focus sur « Se connecter » sans soumettre — coût si faux : aucun.
Task 12: Ruling: tests de lib/redirects, lib/demo, requireUser, listAccounts, reset-demo et fmtRelativeDay en partie écrits après le code ; vérifiés par mutation (requireUser expirée, seuil >= → >) — coût si faux : aucun.
Task 12: note: parcours réel Playwright (scratchpad shots/flow-t12.mjs) 21/21 : /espace/impact sans session → /connexion?suite=%2Fespace%2Fimpact → retour à Impact ; jeton invalide → ?raison=expiree&suite=… → retour à la page avec ses paramètres ; création de compte, provisoire affiché une fois ; première connexion bloquée sur /espace/compte?premiere=1 sans navigation ; /espace?bienvenue=1 ; déconnexion → message ; 5 échecs puis blocage au 6e ; mobile 390 px sans débordement. Le mot de passe provisoire se coupait sur 3 lignes → corrigé (nowrap), revérifié bureau + mobile. Base locale remise à zéro après (db:reset).
Task 12: complete (commits 5566e87..f7a3bac, tests: npx vitest run → 188/188)
Task 13: Ruling: listCommunities({ publicOnly }) ne compte plus que les événements publics (nombre, participants, dernier événement) — avant, les cartes publiques incluaient les événements privés : fuite d'existence et totaux incohérents avec le bandeau (17 au lieu de 16 dans le test) ; test public-data RED→GREEN — coût si faux : aucun (l'espace de gestion compte toujours tout).
Task 13: Ruling: generateMetadata du profil public ne met plus le nom d'une communauté non publiée ou archivée dans le titre de la page 404 — coût si faux : aucun.
Task 13: Ruling: renewReferentConsent exige la case « nouveau consentement » et une source (≥ 3 caractères), contrôle d'accès avant validation (identifiant inconnu = refus), conservation = aujourd'hui + 2 ans, journal referent.renew — coût si faux : aucun.
Task 13: Ruling: retentionState() factorisé dans lib/todo.ts et réutilisé par retentionTodos (échue si date passée, bientôt si ≤ 30 jours) — même règle sur la fiche et dans « À traiter » — coût si faux : aucun.
Task 13: Ruling: seed — dates de consentement relatives au jour de la remise à zéro, échéance = consentement + 2 ans (avant : consentement janv. 2025 et échéance figée au 31/01/2028, incohérent avec la règle des 2 ans) ; Dédé Akakpo (TechSœurs) échue depuis 38 jours, Ama Kpodar (Lomé JS) dans 19 jours, pour que le jury voie l'alerte et la prolongation — coût si faux : deux rappels « conservation » de plus dans « À traiter ».
Task 13: Ruling: coordonnées des référents masquées sur la fiche (« afi@… · +228 9… »), détail au clic (<details>) — projection en salle — coût si faux : un clic de plus.
Task 13: Ruling: fiche selon d-communaute.png sans le fil de mémoire (absent de la maquette ; l'historique le remplace) ; tuile « Convention » pour l'admin, « Événements réalisés » pour le responsable (conventions réservées à l'admin) — coût si faux : aucun.
Task 13: Ruling: React 19 remet un formulaire à ses valeurs par défaut après chaque action : la saisie disparaissait après une erreur (vérifié en réel : champ vide). RenewConsentForm en état contrôlé ; ReferentForm relit state.fields en defaultValue — revérifié en réel (saisie conservée) — coût si faux : aucun.
Task 13: Ruling: Badge gagne une option wrap (texte long qui passe à la ligne) : la source du consentement faisait déborder la fiche (601 px en mobile, 1476 px en bureau) et l'état de convention était coupé en mobile — coût si faux : aucun.
Task 13: Ruling: écran d'entrée de la vitrine modifié dans components/vitrine/Vitrine.tsx (c'est là qu'il vit ; le brief ne citait que app/vitrine/page.tsx) : logo, titres en serif ; engine.ts non touché (diff vide) — coût si faux : aucun.
Task 13: Ruling: CommunityForm non modifié : il indique déjà que l'e-mail de contact est public et que les référents ne le sont jamais — coût si faux : aucun.
Task 13: Ruling: tests de conventionSummary/currentConvention, retentionState, renewReferentConsent, seed et listCommunities écrits avant le code (RED vu) ; contrôle d'accès de renewReferentConsent vérifié par mutation — coût si faux : aucun.
Task 13: note: poids (build de production, next start, gzip) : accueil 19 704 → 17 688 octets (plafond +20 % = 23 644) ; profil 9 569 → 10 273 ; confidentialité 5 732 → 6 118 ; vitrine 10 008 → 10 230. Moteur 3D mesuré à 138 238 octets gzip : « environ 140 Ko » exact.
Task 13: note: parcours réel (shots/flow-t13.mjs) : rappel d'Ama Kpodar dans « À traiter » → refus sans la case → prolongation → nouvelle source et échéance 10/12/2028 → rappel disparu ; profils publics Lomé JS et TechSœurs sans aucun nom, e-mail ni téléphone de référent. Captures bureau + mobile : accueil, profil, confidentialité, vitrine (entrée sous 3G simulée, version légère, en marche), liste et fiches. Base locale remise à zéro après.
Task 13: note: avertissement de build « Better Auth Base URL is not set » → documenter BETTER_AUTH_URL au déploiement (tâche 16).
Task 13: complete (commits f7a3bac..81abaf7, tests: npx vitest run → 202/202)
Task 14: complete (commits 81abaf7..5e382db, tests: npx vitest run → 218/218)
Task 14: Ruling: accès refusé journalisé sans la requête, dédoublonné par requête (React cache) — layout + page appelaient requireAdmin deux fois — coût si faux : une visite légitime en double reste visible au journal
Task 14: Ruling: seed auth.failed aligné sur le vrai format (entityId = e-mail) — sinon le filtre par personne et les rafales ignoraient la ligne de démo — coût : aucun
Task 14: Ruling: watchItems nomme les cibles (communauté, événement) — lisibilité pour l’admin — coût : une requête de plus par affichage
Final: minor (deferred): IP locale ::1 affichée « ::1:: » (troncature IPv6), sans effet derrière Vercel
Design: Ruling: refonte visuelle hors plan, demandée par l’utilisateur le 10/12 (vue publique jugée peu moderne, tics IA) — police unique, palette froide, accueil refait — coût si faux : retour au style précédent par revert du commit
Task 15: complete (commits 43d3cf7..78826c0, tests: npx vitest run → 221/221 ; matrice e2e sur build de prod → conforme)
Task 15: Ruling: pas de app/espace/loading.tsx — un loading.js lance le streaming et fige le statut à 200 (doc Next, loading.md « Status codes ») : les pages refusées renverraient 200 au lieu de 404 — coût : pas de squelette pendant le chargement serveur
Task 15: Ruling: /api/presence hors périmètre accepte 403 ou 404 (404 servi : ne révèle pas l’existence de l’événement) — coût : aucun
Task 15: Ruling: la matrice affiche tout le tableau puis sort en code 1 (au lieu de s’arrêter au premier écart) — tableau complet utile dans le résumé CI — coût : aucun
Final: minor (deferred): build local : « PGlite failed to initialize » pendant la génération statique en parallèle (non bloquant, absent avec Postgres)
Final: fixed Better Auth HTTP routes bypass guards (route deleted) — access-matrix rows POST /api/auth/* 404 RED→GREEN, suite 227/227
Final: fixed event title leaked in generateMetadata — tests/event-metadata.test.ts RED→GREEN, suite 227/227
Final: fixed form selects/fields reset after a validation error — tests/accounts.test.ts (createUser fields) RED→GREEN + browser check (EventForm, CreateUserForm), suite 227/227
Final: fixed AI fallback labelled with provider — tests/ai-provider.test.ts (repli before first chunk) RED→GREEN, suite 227/227
Final: fixed years 1990–2100 flagged as unverified numbers — tests/bilan.test.ts RED→GREEN, suite 227/227
Final: fixed demo accounts lockable by failed logins (re-graded Minor→Important) — tests/accounts.test.ts RED→GREEN, suite 227/227
Final: minor (deferred): safeNext lets %2e%2e through
Final: minor (deferred): natural session expiry shows no « expirée » message
Final: minor (deferred): concurrent Notion archives can create duplicates
Final: minor (deferred): a manually closed check-in blocks auto-open
Final: minor (deferred): true numbers quoted from report excerpts can turn red in the bilan
Final: minor (deferred): public events of an archived community still listed on home
Final: minor (deferred): AI failure mid-stream after text started stays labelled AI
Final: minor (deferred): IPv6 ::1 displayed as « ::1:: » in the journal
Task 16: complete (commits 78826c0..bd83076, tests: npx vitest run →    Duration  27.99s (import 86%, tests 13%))
Final: fixed compressed IPv6 / IPv4-mapped addresses badly truncated in the journal (« ::1:: ») — tests/permissions.test.ts RED→GREEN, suite 229/229
Final: fixed em dashes in generated bilan text — tests/bilan.test.ts RED→GREEN, suite 229/229 ; same copy change in journal sentences, .ics summaries, Notion names, export, check-in page (tests updated)
Final: Ruling: tabular digits (tnum) removed from dates, times, IPs and notice-period cells — Schibsted Grotesk widens punctuation in tabular mode (« 10 déc . 2026 , 07:53 ») — cost if wrong: date columns not digit-aligned
