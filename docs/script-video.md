# Script de la vidéo de démonstration

Durée visée : 4 min 35 environ. Capture d'écran en 1080p, voix off en français. On suit un atelier de Lomé JS Collective, de son annonce à son bilan, puis on montre ce qu'un responsable de communauté ne peut pas voir.

## Avant de filmer

**L'instance**
- Filmer sur l'instance déployée (Vercel), pas en local : les téléphones doivent pouvoir ouvrir l'adresse du QR. `PUBLIC_URL` (ou `BETTER_AUTH_URL`) doit être l'adresse publique en `https://`.
- La démonstration est remise à zéro chaque nuit à 3 h (UTC, soit l'heure de Lomé). Préparer et filmer le même jour.
- **IA.** Une clé `GEMINI_API_KEY` doit être configurée pour les plans 5 et 7. **Notion.** `NOTION_TOKEN` et `NOTION_PARENT_PAGE_ID` doivent être renseignés, puis « Préparer l'espace Notion » cliqué le jour même (la remise à zéro efface ce réglage ; chaque nouvelle préparation crée de nouvelles bases dans Notion).
- **À ce jour, ces deux chemins n'ont été essayés qu'en échec (clé absente ou refusée), jamais avec de vraies clés.** Faire une répétition complète avant le tournage. Si l'un ne fonctionne pas, utiliser la variante indiquée sous le plan concerné.

**Les données**
- Créer la veille ou le matin un événement dans Lomé JS Collective : titre « Atelier Git pour débuter », format Atelier, lieu « Salle de conférence », date du jour, début une heure après l'heure prévue du tournage. Onglet « Avant », « Modifier » : cocher « Afficher sur le portail public » et écrire un résumé d'une phrase. La présence s'ouvrira d'elle-même 2 heures avant le début : inutile de l'ouvrir à la main.
- Imprimer l'affiche (bouton « Imprimer l'affiche ») et la poser à côté de l'écran.

**Le matériel**
- Une fenêtre de navigateur connectée en admin (`admin@memoria.demo` / `Admin-IFT-2026`).
- Une fenêtre privée pour le responsable (`responsable@memoria.demo` / `Commu-IFT-2026`).
- Chrome ou Edge pour la dictée, avec micro autorisé.
- Trois téléphones avec données mobiles, filmés de près ou dupliqués à l'écran.
- Un logiciel d'agenda ouvert (Outlook, Calendrier de Windows ou autre) pour le fichier `.ics`.
- Notifications coupées.

---

## Plan 1. Ouverture (0:00 à 0:20)

**À l'écran :** accueil du portail public. Défilement lent jusqu'à l'agenda.

**Voix off :**
> À Lomé, les communautés tech organisent ateliers, meetups et hackathons à l'Institut français. Mais qui est venu ? Combien de jeunes, combien de femmes ? Et où en sont les conventions ? Mémoria garde la mémoire de chaque événement. Suivons un atelier, du début à la fin.

## Plan 2. L'annonce (0:20 à 0:40)

**À l'écran :** sur l'accueil public, le bloc « Prochain rendez-vous » montre l'« Atelier Git pour débuter ». Clic : page publique de Lomé JS Collective, section « À venir ». Puis, côté gestion, la fiche de l'événement, onglet « Avant », case « Afficher sur le portail public » cochée.

**Voix off :**
> L'atelier est créé dans l'espace de gestion. Une case à cocher, et il est annoncé sur le portail public, avec la page de la communauté. Aucune liste d'inscrits : Mémoria ne garde le nom d'aucun participant.

## Plan 3. L'affiche et le QR (0:40 à 1:00)

**À l'écran :** onglet « Jour J ». La présence est déjà ouverte. Clic sur « Imprimer l'affiche » : aperçu de l'affiche avec le QR. Retour, clic sur « Projeter le QR » : le QR en plein écran, avec le compteur à 0.

**Voix off :**
> Le jour J, la présence s'ouvre toute seule deux heures avant le début. Le même QR est sur l'affiche à l'entrée et sur le vidéoprojecteur.

## Plan 4. Les scans en direct (1:00 à 1:45)

**À l'écran :** gros plan sur un téléphone qui scanne le QR projeté. La page s'ouvre : deux questions (tranche d'âge, genre), puis « Je suis présent·e ». Deux autres téléphones font de même. Retour sur l'écran projeté : le compteur passe à 1, puis à 3 (il se met à jour toutes les 10 secondes : couper au montage si besoin).

**Voix off :**
> Chaque participant scanne, répond à deux questions et c'est tout. Pas d'application, pas de compte, pas de nom ni d'adresse IP : une tranche d'âge et un genre. La page fait moins de 3 kilo-octets, sans JavaScript, pour passer sur les connexions les plus faibles. Le compteur suit en direct.

## Plan 5. Le compte rendu dicté (1:45 à 2:25)

**À l'écran :** en bas de l'onglet « Jour J », « Saisie manuelle des chiffres » laissée à 0, clic sur « Enregistrer les chiffres » : l'événement passe à « Réalisé ». Onglet « Après » : les chiffres retenus, avec le badge « mesuré ». Dans « Dictez, l'IA rédige », appui sur le micro, dictée de deux ou trois phrases sans aucun nom (« L'atelier a commencé avec dix minutes de retard. La formatrice a montré les branches et les fusions... »). Clic sur « Rédiger le compte rendu » : le texte arrive en quatre parties. Relecture rapide, clic sur « Enregistrer le compte rendu ».

**Voix off :**
> L'atelier est fini. Les chiffres viennent du QR, sans ressaisie. Pour le compte rendu, on dicte ses notes comme à un collègue, et l'IA les met en forme : déroulé, participation, points marquants, suites à donner. On relit, on enregistre.

**Variante sans clé d'IA :** le texte est rangé dans les quatre parties avec la mention « Rédigé sans IA (assistant non configuré) ». Voix off : « Sans IA, Mémoria range simplement les notes dans les quatre parties. »

## Plan 6. L'archivage Notion (2:25 à 2:45)

**À l'écran :** rechargement de l'onglet « Après » : la carte « Archivage Notion » affiche « Archivé dans Notion le… ». Bascule vers l'onglet Notion : la base « Événements — Mémoria », la ligne de l'atelier avec ses chiffres et son compte rendu.

**Voix off :**
> Dès que le compte rendu est enregistré, l'atelier part dans l'espace Notion de l'Institut : chiffres, origine des chiffres, compte rendu. Les conventions, les coordonnées et le journal n'y vont jamais.

**Variante si Notion n'est pas branché :** couper ce plan et retirer « Envoyer vers Notion » du plan 7 (la vidéo dure alors 4 min 15 environ).

## Plan 7. Le bilan vérifié (2:45 à 3:20)

**À l'écran :** menu « Impact & bilans », période « Ce mois ». Clic sur le chiffre « Participants » : la liste des événements qui le composent, dont l'atelier. Retour. Sous « Bilan de la période », choisir « Note aux partenaires », puis « Adapter avec l'IA ». Le texte s'écrit ; les nombres apparaissent surlignés en vert, et le badge indique « rédigé par l'IA · chiffres vérifiés ». Clic sur « Envoyer vers Notion ».

**Voix off :**
> En fin de période, le bilan est déjà écrit, sans IA, à partir des chiffres. Chaque chiffre est cliquable : on voit les événements qui le composent. L'IA peut l'adapter à un public, ici les partenaires. Et chaque nombre qu'elle écrit est comparé à la base : vert s'il existe, rouge sinon. Tant qu'il reste un rouge, l'envoi vers Notion est bloqué.

**Variante sans clé d'IA :** montrer seulement le texte sans IA et la liste des événements derrière un chiffre. Voix off : « Le bilan est rédigé sans IA, à partir des chiffres, et chaque chiffre renvoie aux événements qui le composent. »

## Plan 8. L'échéance de convention (3:20 à 3:50)

**À l'écran :** menu « Aujourd'hui » : dans « À traiter », la ligne de la convention de Lomé JS Collective, date limite de préavis dépassée, bouton « Décider ». Clic : fiche de la convention, engagement annuel (« … réalisés sur 12 cette année »), qui compte maintenant l'atelier. Clic sur « Ajouter à mon agenda », ouverture du fichier `.ics` dans le logiciel d'agenda : deux dates, la limite de préavis et la fin.

**Voix off :**
> Côté Institut, les conventions sont suivies. Mémoria calcule la date limite de préavis et la signale avant qu'il soit trop tard. La fiche compte les événements réalisés face à l'engagement annuel : l'atelier d'aujourd'hui vient de s'y ajouter. Les deux échéances vont dans l'agenda, sans montant.

## Plan 9. Le cloisonnement (3:50 à 4:20)

**À l'écran :** fenêtre privée, connexion en responsable de Lomé JS Collective. Le menu ne montre que « Aujourd'hui », « Ma communauté », « Événements », « Impact & bilans » et « Assistant ». Saisie de l'adresse `/espace/conventions` dans la barre : page introuvable. Retour à la fenêtre admin, menu « Journal » : l'encadré « À surveiller » montre l'accès refusé, avec le nom du responsable et la page tentée.

**Voix off :**
> Un responsable de communauté gère sa communauté, et seulement elle. Les conventions n'existent pas pour lui : même en tapant l'adresse, la page est introuvable. Et la tentative est inscrite au journal, que l'Institut voit dès sa prochaine visite.

## Plan 10. Conclusion (4:20 à 4:35)

**À l'écran :** retour à l'accueil public, puis la fiche de l'atelier, onglet « Après ».

**Voix off :**
> Une annonce, un QR, une dictée : l'atelier est compté, raconté, archivé, et il nourrit un bilan dont chaque chiffre se vérifie. Mémoria, la mémoire des communautés de Lomé.

---

## Après le tournage

- Les données créées pour la vidéo (l'atelier, les présences, le compte rendu) disparaissent à la remise à zéro de la nuit suivante. Les pages créées dans Notion restent : les supprimer à la main si besoin.
- Avant publication, vérifier qu'aucun nom réel n'apparaît à l'écran ni dans la dictée.
