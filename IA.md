# L'intelligence artificielle dans Mémoria

Document rédigé le 10 décembre 2026. Chaque affirmation renvoie au code (chemin de fichier), à une commande lancée ce jour-là, ou à une page officielle avec sa date de consultation. Ce qui n'a pas pu être vérifié est signalé comme tel.

En une phrase : l'IA rédige (comptes rendus, versions d'un bilan, réponses de l'assistant, pré-remplissage d'une convention) ; elle ne calcule aucun chiffre et aucune fonction ne dépend d'elle. Sans clé d'IA, Mémoria fonctionne entièrement.

## Sommaire

1. [Fournisseurs et choix automatique](#1-fournisseurs-et-choix-automatique)
2. [Les quatre usages et leur repli sans IA](#2-les-quatre-usages-et-leur-repli-sans-ia)
3. [Ce qui est envoyé à l'IA, et ce qui ne l'est jamais](#3-ce-qui-est-envoyé-à-lia-et-ce-qui-ne-lest-jamais)
4. [Le réglage « Conventions et IA », et pourquoi il existe](#4-le-réglage--conventions-et-ia--et-pourquoi-il-existe)
5. [La vérification des nombres d'un bilan rédigé par l'IA](#5-la-vérification-des-nombres-dun-bilan-rédigé-par-lia)
6. [Banc d'essai de la lecture des conventions (`npm run eval:ia`)](#6-banc-dessai-de-la-lecture-des-conventions-npm-run-evalia)
7. [Ce qui a été vérifié, et ce qui ne l'a pas été](#7-ce-qui-a-été-vérifié-et-ce-qui-ne-la-pas-été)
8. [Les outils d'IA utilisés pour construire Mémoria](#8-les-outils-dia-utilisés-pour-construire-mémoria)

---

## 1. Fournisseurs et choix automatique

Les appelants n'importent aucun SDK : tout passe par une façade unique, `lib/ai.ts`.

| Fichier | Rôle |
|---|---|
| `lib/ai/provider.ts` | Choix du fournisseur, consignes communes, schéma Zod de lecture d'une convention |
| `lib/ai/gemini.ts` | Gemini (SDK `@google/genai` 3.9.0) |
| `lib/ai/claude.ts` | Claude (SDK `@anthropic-ai/sdk` 1.19.0) |
| `lib/ai.ts` | Flux de texte, lecture de convention, messages d'erreur lisibles, repli |

**Ordre de choix** (`aiProvider()` dans `lib/ai/provider.ts`) :

1. `ANTHROPIC_API_KEY` présente : Claude, modèle `claude-opus-5-5` (constante `CLAUDE_MODEL`).
2. Sinon, `GEMINI_API_KEY` présente : Gemini, modèle `GEMINI_MODEL`, par défaut `gemini-3-flash-preview`.
3. Sinon : le repli sans IA.

Chaque réponse des routes d'IA porte l'en-tête `X-Memoria-AI` (`claude`, `gemini` ou `repli`). La page « Intégrations » de l'espace de gestion affiche le fournisseur actif.

**Pourquoi Gemini par défaut.** L'instance en ligne et la démonstration de la finale sont prévues sur Gemini, faute de budget : l'API Claude n'a pas d'offre gratuite (« The Claude API has no free tier », page de tarifs d'Anthropic, consultée le 10/12/2026). Claude reste branché pour qui dispose d'une clé.

**Le modèle Gemini par défaut**, d'après les pages de Google consultées le 10/12/2026 :
- `gemini-3-flash-preview` a une offre gratuite (« Free of charge » en entrée et en sortie) sur la [page des tarifs](https://ai.google.dev/gemini-api/docs/pricing), qui le présente désormais comme « Our legacy Flash model » ;
- la [page des abandons de modèles](https://ai.google.dev/gemini-api/docs/deprecations) n'annonce pas de date d'arrêt pour ce modèle (« No shutdown date announced ») et recommande `gemini-3.6-flash` en remplacement ;
- changer de modèle se fait par `GEMINI_MODEL`, sans toucher au code. Aucun autre modèle n'a été essayé avec Mémoria.

**Réglages d'appel** (lecture du code) :
- Gemini : délai de 90 secondes et 2 tentatives au plus (`httpOptions`), niveau de réflexion bas ou moyen selon l'usage, sortie JSON contrainte par un schéma (`responseJsonSchema`) pour la lecture d'une convention, puis validée par Zod.
- Claude : flux de texte, sortie structurée validée par Zod, mise en cache du contexte de l'assistant dans une conversation à plusieurs tours, et une option bêta d'Anthropic (`server-side-fallback-2026-07-01`) déclarée dans le code. Ce chemin n'a jamais été appelé avec une vraie clé (voir § 7).

## 2. Les quatre usages et leur repli sans IA

| Usage | Route | Ce que fait l'IA | Repli sans IA |
|---|---|---|---|
| Compte rendu d'un événement | `app/api/ia/compte-rendu/route.ts` | Transforme des notes (tapées ou dictées) en compte rendu Markdown en 4 sections : « Déroulé », « Participation », « Points marquants », « Suites à donner ». 150 à 300 mots, chiffres déclarés repris tels quels, aucune personne nommée. | Les notes sont découpées en phrases et rangées dans les mêmes sections, avec la mention « Mis en forme automatiquement (IA non configurée) : relisez et complétez. » |
| Bilan d'une période | `app/api/ia/bilan/route.ts` | Réécrit le bilan pour un public : « Rapport d'activité », « Synthèse 1 page » ou « Note aux partenaires ». | Le texte de référence, rédigé sans IA à partir des chiffres (`lib/bilan.ts`). C'est aussi le texte affiché par défaut. |
| Assistant | `app/api/ia/assistant/route.ts` | Répond aux questions sur l'archive, dans le périmètre du rôle connecté. | Recherche par mots-clés dans les événements, avec la mention que l'assistant n'est pas configuré. La page affiche : « L'assistant n'est pas configuré sur cette instance. Les bilans et exports fonctionnent sans lui. » |
| Lecture d'une convention papier (admin) | `app/api/ia/convention/route.ts` | Lit une photo ou un PDF (JPEG, PNG, WebP ou PDF, 8 Mo au plus) et propose 15 champs, une confiance et des avertissements. Les champs remplis sont surlignés en violet pour relecture. | Saisie manuelle du formulaire. |

**Panne en cours de rédaction.** Si le fournisseur échoue pendant un flux, Mémoria garde le texte déjà reçu, ajoute « L'IA est momentanément indisponible : » suivi d'une raison courte (clé API refusée, quota atteint, erreur du service, service injoignable), puis le texte de repli (`streamText` dans `lib/ai.ts`, testé dans `tests/ai-provider.test.ts`). L'en-tête `X-Memoria-AI` n'est posé qu'une fois connu le premier fragment (`textResponse`) : si le fournisseur échoue avant d'avoir écrit, il vaut `repli` et le texte est annoncé « rédigé sans IA » ; s'il a déjà écrit, il nomme le fournisseur (tests « nomme le fournisseur quand il a réellement écrit » et « annonce le repli quand le fournisseur échoue avant d'avoir écrit »). Une erreur de lecture de convention est rendue en une phrase, jamais avec le JSON brut du fournisseur.

**Qui peut appeler l'IA.** Les quatre routes exigent une session (`apiGuard`) : aucune page publique ni la page de pointage par QR n'appellent l'IA. La route du compte rendu vérifie l'accès à la communauté visée (un responsable reçoit 403 pour une autre communauté, voir la matrice d'accès du README). La lecture de convention est réservée aux admins. Chaque appel est inscrit au journal (`ai.report`, `ai.bilan`, `ai.ask` avec les 120 premiers caractères de la question, `ai.convention_scan`).

Ce point compte aussi pour les conditions de Google, qui exigent 18 ans pour utiliser l'API et interdisent un service « directed towards or is likely to be accessed by individuals under the age of 18 » (conditions additionnelles de l'API Gemini, section « Age Requirements », consultées le 10/12/2026). Dans Mémoria, l'IA n'est accessible qu'aux comptes de l'équipe de l'Institut et des responsables de communauté ; la page de pointage, ouverte à tous les participants, n'en utilise pas.

## 3. Ce qui est envoyé à l'IA, et ce qui ne l'est jamais

Relevé fait le 10/12/2026 dans le code des quatre routes.

| Usage | Données transmises |
|---|---|
| Compte rendu | Titre, communauté, format, date, lieu et chiffres déclarés de l'événement ; les notes de l'organisateur, telles quelles. |
| Bilan | Le texte de référence et les « faits détaillés » de la période (`lib/reports.ts` : chiffres par communauté et par format, mois le plus fréquenté, titres, communautés, dates et participants des 5 événements les plus suivis) ; les 600 premiers caractères des comptes rendus des événements réalisés de la période (40 au plus). |
| Assistant | Communautés du périmètre (nom, sigle, thèmes, quartier, statut, année de création) ; événements du périmètre (date, titre, communauté, format, statut, lieu, chiffres retenus, 220 premiers caractères du compte rendu) ; la conversation (20 messages au plus). Pour un admin, et seulement si le réglage du § 4 l'autorise : les conventions (référence, communauté, dates, état, préavis, reconduction, montant, engagement annuel, objet). |
| Lecture de convention | Le fichier entier que l'admin choisit, et seulement si le réglage du § 4 l'autorise. |

**Jamais envoyé** (aucune de ces données n'est lue par les quatre routes) :
- les référents des communautés : nom, e-mail, téléphone, consentement ;
- l'adresse de contact des communautés ;
- les comptes utilisateurs et leurs e-mails ;
- le journal d'audit ;
- les présences individuelles par QR (seuls des totaux agrégés existent dans les chiffres retenus) ;
- les conventions, pour un responsable, en toutes circonstances ; pour un admin, quand le réglage est désactivé.

**Limites, dites franchement.**
- Les notes, les comptes rendus et les questions sont du texte libre. Mémoria ne les filtre pas : si quelqu'un y écrit un nom, ce nom part au fournisseur. Les consignes demandent à l'IA de ne nommer personne dans ce qu'elle écrit, ce qui ne protège que la sortie.
- Une convention scannée peut contenir les noms des signataires. Le formulaire ne demande que leur fonction, mais le document entier est transmis.
- **La dictée n'est pas l'IA de Mémoria.** Le bouton micro utilise la reconnaissance vocale du navigateur (Web Speech API, `components/Dictation.tsx`). Selon MDN (page « Using the Web Speech API », modifiée le 16/11/2026, consultée le 10/12/2026) : « Depending on the browser, your audio might be sent to a server-based recognition service ». Mémoria ne demande pas la reconnaissance sur l'appareil (`processLocally` n'est pas utilisé) : le commentaire du composant, « Tout reste dans le navigateur », est donc inexact pour les navigateurs qui passent par un service en ligne.

## 4. Le réglage « Conventions et IA », et pourquoi il existe

**Où.** Espace de gestion, menu « Intégrations » (`/espace/notion`), carte « Intelligence artificielle », encadré « Conventions et IA : autorisé » ou « désactivé », avec le bouton « Autoriser pour les conventions » ou « Désactiver pour les conventions ». Réservé aux admins.

**Comment.** La valeur est rangée dans la table `settings`, clé `ai.conventions_allowed` (`lib/settings.ts`, `lib/actions/settings.ts`). Chaque changement est inscrit au journal sous l'action `settings.ai_conventions`. Un responsable ne peut pas le modifier (`tests/ai-conventions-setting.test.ts`).

**Valeur par défaut.** L'envoi n'est autorisé que si la valeur vaut exactement `true` (`conventionsAiAllowed()` dans `lib/ai.ts`). Une instance réelle, créée sans données de démonstration, démarre donc avec l'envoi désactivé. Les données de démonstration l'activent (`lib/seed.ts`), parce que leurs conventions sont fictives.

**Effet quand il est désactivé.**
- La route de lecture répond 409 : « Lecture par l'IA désactivée : saisissez la convention. » La page « Nouvelle convention » propose la saisie manuelle.
- L'assistant d'un admin ne reçoit aucune convention dans son contexte.

**Pourquoi.** Les conventions portent des montants et des engagements que l'Institut peut juger confidentiels, et Mémoria tourne a priori sur l'offre gratuite de Gemini. Les conditions additionnelles de l'API Gemini (« Gemini API Additional Terms of Service », en vigueur depuis le 23 mars 2026 ; l'adresse https://ai.google.dev/gemini-api/terms redirige vers https://aistudio.google.com/docs/terms ; page relue le 10/12/2026) disent, section « Unpaid Services », paragraphe « How Google Uses Your Data » :

> When you use Unpaid Services, including, for example, Google AI Studio and the unpaid quota on Gemini API, Google uses the content you submit to the Services and any generated responses to provide, improve, and develop Google products and services and machine learning technologies, including Google's enterprise features, products, and services, consistent with our Privacy Policy. To help with quality and improve our products, human reviewers may read, annotate, and process your API input and output. [...] **Do not submit sensitive, confidential, or personal information to the Unpaid Services.**

Traduction : sur l'offre gratuite, Google utilise les contenus envoyés et les réponses produites pour fournir, améliorer et développer ses produits ; des personnes peuvent lire, annoter et traiter les entrées et les sorties ; il ne faut pas y envoyer d'informations sensibles, confidentielles ou personnelles.

Pour l'offre payante, la même page dit au contraire : « Google doesn't use your prompts [...] or responses to improve our products ». La page des tarifs résume la différence par la ligne « Used to improve our products » : « Yes » pour l'offre gratuite, « No » pour l'offre payante.

Les mêmes conditions prévoient une exception : dans l'Espace économique européen, en Suisse et au Royaume-Uni, les règles de l'offre payante s'appliquent même à l'usage gratuit. Le Togo n'en fait pas partie. Cette lecture des conditions n'est pas un avis juridique.

**Ce que nous en tirons.**
- Les conventions : envoi désactivé par défaut, activé seulement sur l'instance de démonstration où elles sont fictives.
- Les autres données envoyées (titres d'événements, chiffres agrégés, comptes rendus, questions) relèvent des mêmes conditions. Elles ne contiennent pas de données personnelles tant que personne n'en saisit dans le texte libre : c'est la consigne donnée dans le guide administrateur.
- Mémoria ne distingue pas une clé Gemini gratuite d'une clé payante : l'avertissement de la page « Intégrations » s'affiche dès que Gemini est le fournisseur actif.

## 5. La vérification des nombres d'un bilan rédigé par l'IA

Code : `lib/bilan.ts` (fonctions pures) et `components/BilanGenerator.tsx`. Tests : `tests/bilan.test.ts`.

**Le texte de référence est écrit sans IA.** `bilanMarkdown()` rédige le bilan à partir des seuls chiffres : synthèse, indicateurs comparés à la période précédente de même durée, communautés les plus actives, fiabilité (« X % des participants comptés sont mesurés par QR »). Un test vérifie que chaque nombre de ce texte est lui-même vérifiable (aucun « à vérifier »). C'est le texte affiché par défaut, avec la mention « rédigé sans IA, à partir des chiffres ».

**Ce que reçoit l'IA quand on clique sur « Adapter avec l'IA ».** Le texte de référence, les faits détaillés et des extraits de comptes rendus, avec cette consigne : « n'écris AUCUN nombre qui ne figure pas tel quel dans « Bilan de référence » ou « Faits détaillés » (pas de moyenne, de total ou de pourcentage recalculé). Chaque nombre de ta réponse sera vérifié automatiquement contre la base. »

**Ce que fait Mémoria de la réponse.**
1. La liste des nombres connus est calculée côté serveur (`bilanContext()`) : valeurs de la période et de la période précédente, parts arrondies, écarts, moyenne par événement, chiffres des communautés les plus actives, nombres de la période et des faits détaillés.
2. Une fois le texte reçu, chaque nombre est extrait, au format français compris (espaces de milliers, y compris insécables, et virgule décimale), puis comparé à cette liste.
3. Un nombre retrouvé est surligné en vert ; un nombre inconnu en rouge, avec l'infobulle « à vérifier ». Le badge indique « rédigé par l'IA · chiffres vérifiés » ou « rédigé par l'IA · N chiffres à vérifier ».
4. Tant qu'un nombre est en rouge, le bouton « Envoyer vers Notion » est désactivé (« Corrigez d'abord les chiffres en rouge »). « Revenir au texte sans IA » restaure le texte de référence.

**Règles d'acceptation** (`isOk()` dans `lib/bilan.ts`) :
- les entiers de 0 à 10 sont toujours acceptés ;
- les années de 1990 à 2100 aussi ;
- 15, 24, 25 et 35 (bornes des tranches d'âge) sont connus ;
- un pourcentage est comparé à l'arrondi entier des parts connues (« 58,4 % » passe si 58 est connu).

**Limites.**
- La vérification porte sur la présence d'un nombre, pas sur son sens : un nombre juste placé au mauvais endroit (le nombre de femmes présenté comme celui des jeunes) passe en vert. La relecture humaine reste nécessaire.
- Les petits nombres (0 à 10) ne sont jamais signalés, et un nombre écrit en lettres (« douze ») n'est pas lu.
- Les nombres tirés des extraits de comptes rendus ne figurent pas dans la liste : s'ils sont repris, ils sortent en rouge. C'est volontairement prudent.
- Le texte du bilan ne se modifie pas dans Mémoria (il est affiché, pas éditable). Malgré l'infobulle « Corrigez d'abord les chiffres en rouge », un nombre rouge ne s'efface qu'en relançant « Adapter avec l'IA » ou en revenant au texte sans IA. Seul l'envoi vers Notion est bloqué : « Copier », « Markdown » et « Imprimer / PDF » restent possibles avec des nombres rouges, et le surlignage n'est pas conservé dans le texte copié ou téléchargé.
- Panne avant le premier mot : le texte est annoncé « rédigé sans IA » et n'est pas surligné (voir § 2). Panne après un début de réponse (lecture du code) : le badge reste « rédigé par l'IA », et le texte mêle le début écrit par l'IA, la mention d'indisponibilité et le texte sans IA. Les nombres sont alors tous vérifiés, mais un code d'erreur cité dans la raison (par exemple « erreur du service (503) ») peut sortir en rouge.

## 6. Banc d'essai de la lecture des conventions (`npm run eval:ia`)

**Ce que mesure le banc** (`scripts/eval-extraction.ts`, `lib/ai/eval.ts`) :
- 3 conventions fictives : `tests/fixtures/conventions/a-datalab.md`, `b-mobile.md`, `c-pixel.md`, chacune avec sa sortie attendue (`*.attendu.json`) ;
- 15 champs notés par convention, 45 en tout. Dates, nombres, modalité de reconduction, référence et valeurs vides sont comparés exactement ; les textes libres, par mots-clés (sans tenir compte de la casse ni des accents). La confiance et les avertissements ne sont pas notés ;
- les conventions sont transmises en texte, et non en image ou en PDF : le banc mesure l'extraction des champs, pas la lecture d'un scan.

La notation elle-même est testée sans IA (`tests/ai-eval.test.ts`).

**Résultat le 10/12/2026.** Aucune clé d'IA n'est configurée sur le poste de développement (ni variable d'environnement, ni fichier `.env` ou `.env.local`). La commande affiche exactement :

```
> memoria-portail@1.0.0 eval:ia
> tsx --conditions=react-server scripts/eval-extraction.ts

Aucune clé d'IA (GEMINI_API_KEY ou ANTHROPIC_API_KEY) : rien à évaluer.
```

et se termine avec le code 0. **Aucun score n'a donc été mesuré, et aucun n'est publié.**

Pour obtenir un score : placer `GEMINI_API_KEY=…` dans `.env.local`, puis lancer `npm run eval:ia`. Le script affiche un tableau (convention, champs justes sur 15, champs faux avec la valeur lue, durée) et un total sur 45.

## 7. Ce qui a été vérifié, et ce qui ne l'a pas été

**Vérifié le 10/12/2026.**
- `npx vitest run` : 32 fichiers, 227 tests réussis. Ils couvrent le choix du fournisseur, le repli, les messages d'erreur, l'adaptation du schéma pour Gemini, l'en-tête `X-Memoria-AI` (`tests/ai-provider.test.ts`), le réglage des conventions (`tests/ai-conventions-setting.test.ts`), la vérification des nombres (`tests/bilan.test.ts`) et la notation du banc (`tests/ai-eval.test.ts`). Les fournisseurs y sont simulés : aucun appel réseau.
- Matrice d'accès contre le serveur lancé (`BASE_URL=http://localhost:3000 npm run test:e2e`) : lecture de convention refusée à un anonyme (401) et à un responsable (403) ; compte rendu demandé par un responsable pour une autre communauté refusé (403).
- `npm run eval:ia` : sortie reproduite au § 6.
- Conditions de Google, tarifs et abandons de modèles Gemini, tarifs d'Anthropic, page MDN sur la dictée : pages relues le 10/12/2026, citées plus haut.

**Pas vérifié.**
- Les chemins Gemini et Claude n'ont été essayés en réel que sur le chemin d'échec : clé refusée (401) ou absente. Aucun appel avec une clé valide n'a abouti à ce jour. La qualité des textes, la justesse de la lecture des conventions, les délais et les quotas réels ne sont donc pas mesurés.
- Le comportement des navigateurs pour la dictée (en ligne ou sur l'appareil) n'a pas été observé ; seule la documentation a été lue.

## 8. Les outils d'IA utilisés pour construire Mémoria

**Outil.** Mémoria a été construite avec Claude Code, l'agent de programmation d'Anthropic en ligne de commande, avec le modèle Claude Opus 5.5. Les 17 commits de l'historique Git (relevé `git log` du 10/12/2026) portent tous la mention `Co-Authored-By: Claude Opus 5.5`.

**Produit par l'IA, sous la direction du porteur du projet :**
- le code de l'application, les migrations et les tests ;
- la maquette HTML (`docs/maquette/`), le document de conception et le plan de travail (`docs/superpowers/`) ;
- ce document, le README, le guide administrateur, le script de la vidéo et les captures d'écran (prises par des scripts Playwright écrits par l'agent).

**Apporté par le porteur du projet :**
- le choix du sujet et de l'approche (le document de conception, § 5 et § 6, consigne les approches écartées et les décisions : réorganiser autour de la vie d'un événement, présence par QR, garder Notion, ne pas faire dépendre l'application de l'IA, outils gratuits uniquement) ;
- le choix du logo parmi les propositions ;
- la relecture et la validation de chaque étape, l'accord pour chaque commit ;
- ce qui lui revient d'après le document de conception (§ 17) : les comptes GitHub, Vercel, Neon et Notion, la clé Gemini, la voix de la vidéo et la présentation en finale.

Les décisions prises par l'IA sans validation explicite sont marquées « [choix Claude] » dans `docs/superpowers/specs/2026-12-09-refonte-memoria-design.md`. L'historique Git ne permet pas de distinguer, ligne par ligne, ce qui aurait été retouché à la main : nous ne revendiquons donc aucune partie du code comme écrite à la main.

**Pendant le fonctionnement**, les seules IA appelées par Mémoria sont celles décrites au § 1 (Gemini ou Claude), et seulement si une clé est configurée.
