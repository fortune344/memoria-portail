# Guide administrateur — Mémoria

Ce guide s'adresse à l'équipe de l'Institut français du Togo qui administre le portail (rôle **Admin Institut**). Il n'exige aucune connaissance technique.

---

## 1. Se connecter

1. Ouvrir le portail et cliquer sur **Espace de gestion** (en haut à droite), ou aller directement sur `/connexion`.
2. Saisir votre e-mail et votre mot de passe.
3. À la **première connexion**, cliquer sur votre nom (en bas du menu à gauche ; sur mobile, en haut à droite), puis **Changer mon mot de passe**. Le changement ferme vos autres sessions ouvertes.

La session dure 8 heures. Après 30 tentatives de connexion en une minute, le portail fait patienter.

---

## 2. Les rôles

| | Admin Institut | Responsable communauté | Visiteur public |
|---|---|---|---|
| Voir et modifier toutes les communautés | ✔ | Sa communauté seulement | Profil public seulement |
| Événements et comptes rendus | ✔ | Ceux de sa communauté | Événements publics, sans compte rendu |
| Impact et bilans IA | Toutes communautés | Sa communauté | Chiffres publics |
| **Registre des conventions** | ✔ | ✖ (page introuvable) | ✖ |
| Journal d'audit | ✔ | ✖ | ✖ |
| Gestion des comptes | ✔ | ✖ | ✖ |

Un responsable qui tente d'ouvrir une page réservée obtient une page « introuvable », et la tentative est inscrite au journal.

---

## 3. Gérer les communautés

**Menu : Communautés.**

- **Ajouter** une communauté : nom, sigle, description, thèmes séparés par des virgules, quartier, année de création, site web.
- **Statut** (modifiable par un admin uniquement) :
  - *Active* ;
  - *En veille* : plus d'activité récente ;
  - *Archivée* : la communauté disparaît des pages publiques.
- **Visible sur le portail public** : décocher pour retirer la communauté du site public sans la supprimer.

### Référents et données personnelles

Sur la fiche d'une communauté, rubrique **Référents** :

1. Saisir le nom, la fonction, l'e-mail et le téléphone.
2. **Cocher la case de consentement** et indiquer **comment** il a été recueilli (par exemple « formulaire signé le 12/12 »). Sans consentement, l'enregistrement est refusé.
3. La date de consentement et la date de fin de conservation (2 ans) sont enregistrées et affichées.

Les coordonnées des référents ne sont **jamais** publiées sur le site public, ni transmises à l'intelligence artificielle.

**Droit à l'effacement.** Si un référent le demande, le supprimer depuis la fiche : la suppression est immédiate et journalisée.

---

## 4. Événements et comptes rendus

**Menu : Événements.**

1. **Nouvel événement** :
   - communauté ;
   - titre, format (atelier, meetup, formation, hackathon, conférence, autre) ;
   - date et heure, lieu, statut (planifié, réalisé, annulé) ;
   - « Afficher sur le portail public » : à cocher pour l'agenda et la vitrine, avec un court « Résumé public ».
2. **Participation** : nombre total de participants, dont jeunes de 15 à 35 ans, dont femmes. Le portail refuse un nombre de jeunes ou de femmes supérieur au total.
   > On n'enregistre **que des effectifs**, jamais de listes nominatives de participants.
3. **Compte rendu** :
   - appuyer sur le **micro** pour dicter vos notes (navigateurs Chrome, Edge ou Safari), ou les taper ;
   - cliquer sur **Rédiger le compte rendu** : l'IA met en forme un compte rendu structuré à partir de vos notes et des chiffres ;
   - **relire et corriger** avant d'enregistrer. Le compte rendu reste modifiable.

Le tableau de bord signale les **comptes rendus manquants** des événements réalisés.

**Filtres et export.** La liste des événements se filtre par communauté, format, statut, période et mots-clés. Le lien **Export CSV / Notion** télécharge la liste filtrée.

---

## 5. Registre des conventions (confidentiel)

**Menu : Conventions.** Accessible aux seuls admins. Chaque consultation d'une convention est inscrite au journal.

### Enregistrer une convention signée

1. **Nouvelle convention**.
2. Rubrique **Saisie assistée par IA** : **Prendre une photo ou choisir un fichier** (PDF, JPEG, PNG ou WebP ; 8 Mo maximum).
3. L'IA lit le document et remplit le formulaire : référence, communauté, objet, dates, préavis, montant, engagements des deux parties et signataires.
4. Les champs remplis par l'IA sont **surlignés en violet** : vérifiez chacun d'eux avant d'enregistrer.
5. Le scan est conservé avec la convention et se télécharge depuis sa fiche.

### Comprendre les échéances

| Statut | Signification |
|---|---|
| **En cours** | La convention court et l'échéance est lointaine. |
| **Échéance proche** | On entre dans la période de préavis (+30 jours de marge) : décider du renouvellement. |
| **Expirée** | La date de fin est passée. |
| **Résiliée** | Une date de résiliation a été saisie. |
| **À venir** | La convention n'a pas encore commencé. |

La **date limite de préavis** est la date de fin moins le préavis (60 jours par défaut). Les conventions en « échéance proche » apparaissent en alerte sur le **tableau de bord**. La **frise** de la page Conventions montre toutes les périodes d'un coup d'œil.

Reconduction : *aucune*, *tacite* (renouvelée sauf dénonciation avant le préavis) ou *expresse* (avenant nécessaire).

---

## 6. Mesurer l'impact

**Menu : Impact & bilans.**

1. Choisir une **période** (année, semestre en cours, dates libres) et, si besoin, une communauté.
2. Lire :
   - les chiffres clés ;
   - la part de jeunes et de femmes ;
   - l'évolution mensuelle ;
   - la répartition par communauté et par format.
3. **Rédiger le bilan** : choisir le type de document, puis l'IA rédige le texte à partir des chiffres et des comptes rendus de la période, sans inventer de chiffres. Trois types sont possibles :
   - *Rapport d'activité* : détaillé ;
   - *Synthèse 1 page* : pour la direction ;
   - *Note aux partenaires* : ton valorisant.
4. Le bilan peut être :
   - **copié** ;
   - **téléchargé** en Markdown ;
   - **imprimé ou enregistré en PDF** ;
   - **envoyé vers Notion** (si Notion est configuré).

### Exports

- **Tableur CSV** : s'ouvre dans Excel, ou s'importe dans Notion comme base de données (Notion → *Importer* → *CSV*).
- **Archive Markdown** : à coller dans une page Notion ou un document Word.
- **Envoyer vers Notion** : nécessite la configuration décrite dans le README.

---

## 7. Assistant

**Menu : Assistant IA.** Posez vos questions en langage courant, par exemple :

- « Quelle communauté a touché le plus de jeunes cette année ? »
- « Quelles conventions arrivent à échéance avant mars ? » (admins uniquement)
- « Résume l'activité de TechSœurs au dernier trimestre. »

L'assistant ne répond qu'à partir des données du portail visibles par la personne connectée. Un responsable n'y voit que sa communauté, et jamais les conventions.

---

## 8. Comptes

**Menu : Comptes.**

- **Nouveau compte** : saisir le nom et l'e-mail, puis le rôle (*Responsable communauté* avec sa communauté, ou *Admin Institut*). Un **mot de passe temporaire** s'affiche **une seule fois** : transmettez-le par un canal sûr et demandez à la personne de le changer dès sa première connexion.
- **Nouveau mot de passe** : génère un nouveau mot de passe temporaire, en cas d'oubli.
- **Désactiver** (puis **Réactiver** si besoin) : coupe l'accès immédiatement et ferme toutes les sessions de la personne. À faire dès qu'un responsable quitte sa communauté.

Bonnes pratiques :
- un compte par personne, jamais de compte partagé ;
- le moins d'admins possible.

---

## 9. Journal d'audit

**Menu : Journal.** Il trace les actions sensibles :

- connexions et échecs de connexion ;
- accès refusés ;
- créations, modifications et suppressions ;
- consultations et téléchargements de conventions ;
- changements de mot de passe ;
- gestion des comptes.

Chaque entrée indique la date, l'auteur, son rôle, l'action et une adresse IP tronquée (minimisation). Le journal ne peut être ni modifié ni effacé depuis le portail. Il se filtre par type d'action et par recherche.

À consulter régulièrement, en particulier en cas d'**accès refusés répétés** ou d'**échecs de connexion en série** sur un même compte.

---

## 10. Protection des données : l'essentiel

Le portail applique le RGPD et la loi togolaise n° 2019-014 relative à la protection des données à caractère personnel.

- **Minimisation** : effectifs agrégés pour les participants ; coordonnées des référents limitées au strict nécessaire.
- **Consentement** des référents, tracé (date et source).
- **Conservation** : 2 ans pour les référents ; revoir les fiches arrivées à échéance.
- **Droits des personnes** (accès, rectification, effacement) : traiter les demandes depuis les fiches, et répondre dans un délai d'un mois.
- **Politique publique** : page « Données personnelles » du site.

---

## 11. Vitrine publique

Le site public présente les chiffres, l'agenda, les communautés et la **vitrine 3D** (`/vitrine`). Seuls les événements et communautés marqués « portail public » y apparaissent, sans aucune donnée personnelle ni aucun compte rendu interne.

Sur une connexion lente, la vitrine propose une **version légère** sans 3D.
