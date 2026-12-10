# Guide administrateur de Mémoria

Ce guide s'adresse à l'équipe de l'Institut français du Togo qui administre Mémoria (rôle « Admin Institut »). Il ne demande aucune connaissance technique. Chaque tâche tient sur une page : où aller, quoi faire, bon à savoir.

Version du 10 décembre 2026. Les captures viennent de la version de démonstration : les communautés, personnes et conventions qu'on y voit sont fictives.

**Les tâches**

1. Se connecter
2. Commencer la journée : « Aujourd'hui »
3. Créer un événement et compter la présence par QR
4. Rédiger le compte rendu
5. Produire un bilan
6. Suivre les conventions et leurs échéances
7. Brancher Notion
8. Gérer les comptes
9. Lire le journal

**Qui voit quoi**

| | Admin Institut | Responsable communauté |
|---|---|---|
| Communautés, événements, bilans | Toutes les communautés | Sa communauté seulement |
| Conventions | Oui | Non (page « introuvable ») |
| Comptes, journal, intégrations | Oui | Non |

Un responsable qui tente d'ouvrir une page réservée obtient une page « introuvable », et la tentative est inscrite au journal.

**Trois règles à garder en tête**

- Aucun nom de participant n'est jamais enregistré : seulement des effectifs, et une tranche d'âge et un genre par présence QR.
- N'écrivez pas de nom de personne dans les notes et les comptes rendus : ce texte peut être envoyé à un service d'intelligence artificielle.
- Les coordonnées d'un référent ne s'enregistrent qu'avec son consentement ; elles sont gardées 2 ans, et « Aujourd'hui » vous prévient de l'échéance.

## 1. Se connecter

**Où :** sur le portail public, bouton « Espace de gestion » en haut à droite. Ou directement l'adresse du portail suivie de `/connexion`.

1. Saisissez votre adresse e-mail et votre mot de passe, puis cliquez sur « Se connecter ».
2. **Première connexion.** Mémoria ouvre la page « Choisissez votre mot de passe ». Saisissez le mot de passe provisoire reçu de l'Institut, puis deux fois le vôtre (10 caractères au moins), et « Enregistrer et entrer ».
3. **Changer de mot de passe plus tard.** Cliquez sur votre nom en bas du menu à gauche (sur téléphone : « Admin », en haut à droite). Dans « Changer mon mot de passe », saisissez l'actuel puis deux fois le nouveau, et « Enregistrer ». Vos autres sessions ouvertes sont fermées.
4. **Sortir.** « Se déconnecter », en bas du menu (sur téléphone, l'icône en haut à droite).

| Message affiché | Ce qu'il faut faire |
|---|---|
| « E-mail ou mot de passe incorrect. La tentative est inscrite au journal. » | Vérifiez la saisie. |
| « Trop de tentatives échouées sur ce compte. Réessayez dans quelques minutes. » | 5 échecs en 10 minutes bloquent le compte. Attendez 10 minutes ; si le mot de passe est oublié, demandez-en un nouveau à un admin. |
| « Ce compte est désactivé. Contactez l'administrateur de l'Institut. » | Un admin doit le réactiver. |
| « Votre session a expiré. Reconnectez-vous. » | Une session dure 8 heures. Après reconnexion, vous revenez sur la page où vous étiez. |

**Mot de passe oublié :** un admin vous en génère un nouveau, provisoire (tâche 8).

**Version de démonstration :** l'encadré « Comptes de test pour le jury » remplit le formulaire d'un clic. Ces comptes ne sont jamais bloqués par les échecs, puisque leurs mots de passe sont publics.

![Page de connexion](captures/bureau-connexion.png)

## 2. Commencer la journée : « Aujourd'hui »

**Où :** c'est la première page après la connexion, et l'entrée « Aujourd'hui » du menu. Le chiffre à côté indique le nombre de choses à traiter.

**« À traiter »**, trié par urgence. Chaque ligne dit pourquoi elle est là et propose un bouton.

| Ligne | Quand elle apparaît | Bouton |
|---|---|---|
| Convention expirée | La date de fin est passée | « Ouvrir » |
| Échéance de convention | Le préavis approche, ou sa date limite est dépassée | « Décider » |
| Événement à clôturer | Encore « planifié » 12 heures après son début | « Clôturer » |
| Compte rendu manquant | Réalisé depuis plus de 3 jours, sans compte rendu | « Rédiger » |
| Archivage Notion en échec | L'envoi vers Notion n'a pas abouti | « Réessayer » |
| Conservation des coordonnées | Les coordonnées d'un référent arrivent à échéance (30 jours ou moins) ou sont échues | « Voir » |

Au-delà de deux comptes rendus manquants, ou de deux événements à clôturer, une seule ligne les regroupe, avec « Voir la liste ».

**Plus bas :**
- « Agenda » : les prochains événements, et « Tout l'agenda ».
- « Vue d'ensemble · 3 derniers mois » : participants, part de jeunes de 15 à 35 ans, part de femmes, part mesurée par QR, chacun comparé à la période précédente.
- « Le fil de mémoire » : les 12 derniers mois d'un coup d'œil.

**Bon à savoir**
- Le bouton « + Nouvel événement » est en haut à droite.
- Un responsable ne voit que les tâches de sa communauté, jamais celles des conventions ni les échecs d'archivage Notion.
- Quand tout est fait, la carte affiche « Rien à traiter ».

![Écran « Aujourd'hui »](captures/bureau-aujourdhui-admin.png)

## 3. Créer un événement et compter la présence par QR

**Créer l'événement**
1. « + Nouvel événement » (depuis « Aujourd'hui » ou « Événements »).
2. Renseignez le titre, la communauté, le format, la date, l'heure, la durée et le lieu, puis « Créer l'événement ». Le reste se complète sur la fiche.
3. Pour l'annoncer sur le portail public : onglet « Avant », « Modifier », cochez « Afficher sur le portail public » et écrivez un « Résumé public ».

**Le jour J** (onglet « Jour J » de la fiche)

4. La présence s'ouvre d'elle-même 2 heures avant le début et se ferme 4 heures après la fin. Pour l'ouvrir plus tôt : « Ouvrir la présence » (elle reste ouverte jusqu'à « Fermer la présence », 12 heures au plus).
5. « Projeter le QR » affiche le QR en plein écran, à passer au vidéoprojecteur ; le compteur se met à jour toutes les 10 secondes. « Quitter la projection » pour revenir. « Imprimer l'affiche » donne une affiche avec le même QR, à poser à l'entrée.
6. Les participants scannent le QR, répondent à deux questions (leur tranche d'âge et leur genre), puis touchent « Je suis présent·e ». Sans appareil photo, l'adresse à taper est écrite sur l'écran projeté.

**Après l'événement**

7. Si le QR n'a pas servi, ou pas pour tout le monde : dans « Saisie manuelle des chiffres », entrez le total, les jeunes de 15 à 35 ans et les femmes, puis « Enregistrer les chiffres ». L'événement passe à « Réalisé ». Si seul le QR a servi, enregistrez quand même (les chiffres peuvent rester à 0) : le total mesuré l'emporte.

**Bon à savoir**
- Mémoria retient pour chaque événement le plus grand des deux totaux, mesuré par QR ou déclaré.
- Aucun nom, aucune adresse IP : une tranche d'âge et un genre par présence.
- Un même téléphone ne compte qu'une fois en 12 heures, tant qu'il garde le même navigateur.
- « Régénérer le QR » rend l'ancien inutilisable, y compris sur les affiches déjà imprimées. Mémoria demande confirmation.

![Onglet « Jour J »](captures/bureau-evenement-jour-j.png)

## 4. Rédiger le compte rendu

**Où :** fiche de l'événement, onglet « Après ». Ou bouton « Rédiger » dans « Aujourd'hui ».

1. Dans l'encadré « Dictez, l'IA rédige », appuyez sur le micro et racontez l'événement comme à un collègue. Vous pouvez aussi taper vos notes en vrac.
2. Cliquez sur « Rédiger le compte rendu ». Un brouillon apparaît dans le champ « Compte rendu », en quatre parties : Déroulé, Participation, Points marquants, Suites à donner.
3. Relisez, corrigez, puis « Enregistrer le compte rendu ».

**Bon à savoir**
- **Ne citez aucun nom de personne** dans vos notes : elles sont envoyées telles quelles au service d'IA. Parlez de fonctions (« la formatrice », « le président de l'association »).
- La dictée utilise la reconnaissance vocale de votre navigateur. Selon le navigateur, le son peut passer par un service en ligne. Si elle n'est pas disponible, Mémoria l'indique : tapez vos notes.
- Sans IA configurée, Mémoria range simplement vos notes dans les quatre parties, avec la mention « Rédigé sans IA (assistant non configuré) ».
- Le champ accepte une mise en forme simple (Markdown) : `## Déroulé` pour un titre, `- ` en début de ligne pour une puce.
- En haut de l'onglet, les chiffres retenus et leur origine (mesuré par QR ou déclaré). « Corriger les chiffres déclarés » ramène à l'onglet « Jour J ».
- **Archivage Notion.** Si Notion est branché (tâche 7), un événement réalisé part dans Notion dès que son compte rendu est enregistré. La carte « Archivage Notion » indique « Archivé dans Notion le… », ou « À réessayer » avec le bouton « Réessayer l'archivage ».

![Onglet « Après »](captures/bureau-evenement-apres.png)

## 5. Produire un bilan

**Où :** menu « Impact & bilans » (sur téléphone : « Bilans »).

1. **Choisissez la période :** « Ce mois », « Ce trimestre », l'année en cours, l'année précédente ou « 12 mois ». Pour des dates libres ou une seule communauté : « Période et périmètre ».
2. **Lisez les chiffres :** participants, événements réalisés, communautés actives, jeunes de 15 à 35 ans, femmes, heures de formation, part mesurée par QR. Chacun est comparé à la période précédente de même durée. **Cliquez sur un chiffre** pour voir la liste des événements qui le composent.
3. **Le texte est déjà prêt :** « Bilan de la période » est rédigé sans IA, à partir des chiffres.
4. **Pour un public précis :** choisissez « Rapport d'activité », « Synthèse 1 page » ou « Note aux partenaires », puis « Adapter avec l'IA ».
5. **Vérifiez les nombres.** Chaque nombre du texte de l'IA est comparé aux chiffres de la base : en vert s'il est retrouvé, en rouge « à vérifier » sinon. Le texte ne se modifie pas dans Mémoria : en cas de rouge, relancez « Adapter avec l'IA », cliquez sur « Revenir au texte sans IA », ou copiez le texte et corrigez-le avant de le diffuser.
6. **Diffusez :** « Copier », « Markdown », « Imprimer / PDF », ou « Envoyer vers Notion » (visible une fois Notion branché, et bloqué tant qu'un nombre est en rouge). Le texte copié ou téléchargé ne garde pas les couleurs : vérifiez avant.

**Bon à savoir**
- La vérification dit si un nombre existe dans la base, pas s'il est au bon endroit : relisez toujours avant de diffuser.
- « Mesurés par QR » indique la part des participants comptés à l'entrée ; le reste est déclaré par les organisateurs.
- Heures de formation = participants × durée, quand l'heure de fin est connue.
- Un responsable ne voit que le bilan de sa communauté.

![Impact et bilans](captures/bureau-impact.png)

## 6. Suivre les conventions et leurs échéances

**Où :** menu « Conventions ». Réservé aux admins ; chaque consultation est inscrite au journal.

**Lire la page**
- « À décider » : les conventions expirées ou dont le préavis approche.
- « Frise des échéances » : toutes les périodes ; les hachures marquent le préavis.
- États : « En cours », « Échéance proche », « Expirée », « Résiliée », « À venir ».
- La date limite de préavis est la date de fin moins le préavis.

**Enregistrer une convention**
1. « + Nouvelle convention ».
2. Saisissez-la. Si l'envoi des conventions à l'IA est autorisé (menu « Intégrations »), vous pouvez aussi photographier la convention signée ou choisir son PDF (8 Mo au plus) : les champs proposés par l'IA sont surlignés en violet, vérifiez chacun d'eux.
3. « Enregistrer la convention ».

**Engagement annuel.** Si la convention prévoit un nombre d'événements par an, la fiche affiche par exemple « 7 réalisés sur 12 cette année » : les événements réalisés de la communauté, d'une date anniversaire de la prise d'effet à la suivante. « Voir les événements comptés » ouvre la liste.

**Ajouter les échéances à votre agenda**
1. Ouvrez la convention, puis « Ajouter à mon agenda ».
2. Un fichier `.ics` se télécharge ; ouvrez-le avec votre logiciel d'agenda. Il contient deux dates : la date limite de préavis (avec un rappel 7 jours avant) et la date de fin.
3. Le fichier ne contient ni montant ni donnée personnelle. Le téléchargement est inscrit au journal.

**Bon à savoir :** l'envoi des conventions à l'IA est désactivé par défaut sur une installation réelle. Avec l'offre gratuite de Gemini, Google peut réutiliser les contenus envoyés et les faire relire par des personnes : ne l'autorisez que pour des conventions sans information confidentielle.

![Fiche d'une convention](captures/bureau-convention.png)

## 7. Brancher Notion

À faire une fois. Il faut un **propriétaire de l'espace Notion**, un admin de Mémoria et la personne qui gère l'hébergement (Vercel). Étapes vérifiées dans la documentation de Notion le 10/12/2026.

**Dans Notion**
1. Ouvrez le portail développeur de Notion : `app.notion.com/developers/connections`.
2. Onglet « Developer connections », « New connection ». Nommez-la « Mémoria », choisissez la méthode « API token », puis « Create connection ».
3. Onglet « Configuration » : copiez l'« API token ». Laissez la connexion lire, modifier et insérer du contenu.
4. Créez une page « Mémoria — Archive ». Menu `•••` en haut à droite, « Connections », « + Add connection », choisissez « Mémoria » et confirmez. Sans ce partage, la connexion n'a accès à aucune page.
5. Copiez l'identifiant de la page : les 32 caractères à la fin de son lien.

**Chez l'hébergeur**

6. Dans Vercel, Settings, puis Environment Variables : `NOTION_TOKEN` reçoit le jeton, `NOTION_PARENT_PAGE_ID` l'identifiant de la page. Redéployez.

**Dans Mémoria**

7. Menu « Intégrations » : la carte « Archive Notion » affiche « À préparer ». Cliquez sur « Préparer l'espace Notion ». Mémoria crée sous votre page deux bases, « Communautés — Mémoria » et « Événements — Mémoria », et une page « Bilans d'impact — Mémoria ». La carte passe à « Branché ».
8. « Tout synchroniser » envoie l'existant (une minute environ), sans créer de doublon.

**Ce qui part dans Notion :** les communautés (nom, statut, thèmes, quartier, lien public), les événements réalisés dont le compte rendu est enregistré (titre, date, format, statut, chiffres et leur origine, compte rendu) et les bilans que vous y envoyez.

**Ce qui n'y va jamais :** conventions et montants, référents et coordonnées, adresse de contact des communautés, journal, comptes.

**Bon à savoir**
- Le jeton est un secret : ne l'envoyez pas par e-mail. S'il a fuité, prévenez tout de suite le propriétaire de l'espace Notion : il retire l'accès de l'ancienne connexion à la page et en crée une nouvelle, dont le jeton remplace `NOTION_TOKEN`.
- Sur la version de démonstration, la remise à zéro de chaque nuit oblige à préparer de nouveau l'espace Notion.

![Page « Intégrations »](captures/bureau-integrations.png)

## 8. Gérer les comptes

**Où :** menu « Comptes » (admins). Il n'y a pas d'inscription libre : c'est ici que naissent tous les comptes.

**Créer un compte**
1. « + Nouveau compte ».
2. Nom, e-mail, rôle : « Responsable communauté » (choisissez alors sa communauté) ou « Admin Institut ». Puis « Créer le compte ».
3. Un mot de passe provisoire s'affiche **une seule fois**. Transmettez-le par un canal sûr, de vive voix de préférence. La personne choisit le sien à sa première connexion.

**Mot de passe oublié :** « Nouveau mot de passe » sur la ligne de la personne. Un nouveau mot de passe provisoire s'affiche, à changer à la connexion.

**Départ d'une personne :** « Désactiver » coupe l'accès immédiatement et ferme toutes ses sessions. « Réactiver » le rétablit.

**Ce que Mémoria refuse**
- Vous désactiver vous-même, ou désactiver le dernier admin actif.
- Deux comptes avec le même e-mail.
- Un responsable sans communauté.
- Toucher aux comptes de démonstration (« Compte de démonstration protégé. »).

**Bonnes pratiques**
- Un compte par personne, jamais de compte partagé.
- Le moins d'admins possible.
- Désactivez le compte dès qu'un responsable quitte sa communauté.

La colonne « Dernière connexion » est lue dans le journal. Toutes les actions sur les comptes y sont inscrites.

![Page « Comptes »](captures/bureau-comptes.png)

## 9. Lire le journal

**Où :** menu « Journal » (admins). Le journal ne fait que s'allonger : personne ne peut le modifier ni l'effacer depuis le portail.

**1. L'encadré « À surveiller »** résume les 7 derniers jours :
- les accès refusés, par personne, avec ce qu'elle a tenté d'ouvrir ;
- les séries d'au moins 5 échecs de connexion en 15 minutes sur un même e-mail (avec « limitation déclenchée » si le blocage a joué) ;
- les exports de données ;
- les documents de convention téléchargés ;
- les agendas d'échéances exportés.

« Voir » ouvre les entrées concernées. Quand il n'y a rien : « Rien à signaler ».

**2. Les filtres**
- Filtres rapides : « 30 jours », « Tout », « Accès refusés », « Connexions », « Conventions ».
- « Filtres » : choisissez une action, une personne et une période, puis « Appliquer ». « Effacer » revient à la vue d'origine.

**3. Chaque ligne** donne la date, l'action, une phrase qui dit ce qui s'est passé, son auteur (nom, e-mail, rôle) et une adresse IP tronquée.

**Que faire si…**
- **Un responsable cumule les accès refusés :** il cherche sans doute une page qui ne le concerne pas ; parlez-lui, ou vérifiez sa communauté dans « Comptes ».
- **Des échecs de connexion en série sur un compte :** prévenez la personne, générez-lui un nouveau mot de passe, et désactivez le compte en cas de doute.
- **Des exports ou téléchargements inhabituels :** vérifiez avec la personne qu'ils étaient prévus.

Sur la version de démonstration, le journal est vidé chaque nuit avec le reste des données.

![Journal d'audit](captures/bureau-journal.png)
