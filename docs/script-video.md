# Script de la vidéo de démonstration (≈ 4 min 30)

**Format.** Capture d'écran en 1080p avec voix off, en français. Deux fenêtres sont prêtes à l'avance :
- un navigateur ordinaire connecté en **admin** ;
- une fenêtre privée prévue pour le **responsable**.

Le téléphone (ou le mode mobile du navigateur) sert pour les plans 6 et 9.

**Préparation.**
- Base de démonstration fraîche (`npm run db:reset`) et clé IA configurée.
- Un PDF ou une photo de convention fictive sur le bureau.
- Fermer les notifications.

**Grille d'évaluation visée.**
- Pertinence : plans 1 et 2.
- Qualité de la solution : plans 3 à 6.
- Usage de l'IA : plans 4, 5, 7 et 8.
- Réalisation technique : plans 6, 9 et 10.
- Pitch : plans 1 et 11.

---

### 1. Le problème — 0:00 → 0:25
**Écran :** page d'accueil publique, le « fil de mémoire » s'anime.

> À l'Institut français du Togo, des dizaines de communautés tech organisent chaque année ateliers, meetups et hackathons. Mais l'information est éparpillée dans des tableurs, des groupes WhatsApp et des conventions papier. Impossible de répondre simplement à « combien de jeunes avons-nous touchés cette année ? ».
>
> Voici Mémoria : la mémoire vivante des communautés de Lomé.

### 2. La vitrine 3D — 0:25 → 0:55
**Écran :** clic sur « Explorer la vitrine 3D ». Défiler dans la spirale, ouvrir une affiche, puis passer à « La foule ».

> Chaque événement public devient une affiche, enroulée sur une spirale du temps. On remonte deux ans d'activité d'un geste.
>
> Et chaque point lumineux, c'est une personne venue à l'Institut. *(clic « Total »)* 6 727 personnes. *(clic « Jeunesse »)* 80 % ont entre 15 et 35 ans : l'impact jeunesse, rendu visible.
>
> Cette 3D ne se charge qu'à la demande. Sur une connexion lente, une version légère prend le relais.

### 3. Le tableau de bord admin — 0:55 → 1:20
**Écran :** connexion en admin. Tableau de bord : alertes de conventions, comptes rendus manquants, chiffre-clé, part de jeunes et de femmes.

> Côté gestion, l'administrateur de l'Institut voit d'un coup d'œil ce qui demande son attention : une convention arrive à échéance, deux comptes rendus manquent. Les chiffres d'impact sont calculés en direct.

### 4. Un événement, dicté — 1:20 → 2:00
**Écran :** Événements → Nouvel événement. Remplir les effectifs. Appuyer sur le micro et dicter deux phrases. Cliquer sur « Rédiger le compte rendu » : le texte arrive en streaming.

> Après un atelier, le responsable saisit les effectifs (participants, jeunes, femmes), puis dicte ses notes à la voix. L'IA en tire un compte rendu structuré, qu'il relit et corrige.
>
> Aucune liste nominative n'est enregistrée : seulement des effectifs. C'est la minimisation exigée par la loi togolaise de 2019 et le RGPD.

### 5. Une convention, scannée — 2:00 → 2:40
**Écran :** Conventions → frise des échéances. Nouvelle convention → « Prendre une photo ou choisir un fichier » → le PDF. Les champs se remplissent, surlignés en violet.

> Le registre des conventions, réservé aux administrateurs. On photographie une convention signée : l'IA lit le document et remplit la référence, les dates, le préavis, le montant et les engagements de chaque partie. Les champs remplis par l'IA sont surlignés : on vérifie, on enregistre.
>
> Le portail calcule lui-même la date limite de préavis et alerte avant l'échéance.

### 6. L'étanchéité des rôles — 2:40 → 3:10
**Écran :** fenêtre privée, connexion en responsable de Lomé JS Collective. Menu réduit. Taper `/espace/conventions` dans l'adresse : page introuvable. Revenir en admin, puis Journal : la tentative apparaît.

> Un responsable de communauté ne voit que sa communauté. Le registre des conventions n'existe tout simplement pas pour lui : même en tapant l'adresse, il obtient une page introuvable.
>
> Côté admin, le journal d'audit a enregistré la tentative. Chaque action sensible y est tracée, avec une adresse IP tronquée.

### 7. Le bilan en une minute — 3:10 → 3:40
**Écran :** Impact & bilans → « Année ». Graphiques. Choisir « Note aux partenaires » → « Rédiger le bilan » (streaming) → « Envoyer vers Notion » ou « Imprimer / PDF ».

> Fin d'année : il faut un bilan pour la direction et les partenaires. On choisit la période, le public visé, et l'IA rédige le bilan à partir des chiffres réels de la période, sans en inventer. Il part ensuite dans Notion, en PDF ou en tableur.

### 8. L'assistant — 3:40 → 3:55
**Écran :** Assistant IA. Question : « Quelle communauté a touché le plus de jeunes cette année ? »

> Et pour toutes les autres questions, l'assistant répond à partir des données du portail, dans la limite de ce que la personne connectée a le droit de voir.

### 9. Mobile — 3:55 → 4:10
**Écran :** le même portail sur téléphone : navigation du bas, fiche événement, dictée.

> Tout fonctionne sur téléphone, avec une interface légère, pensée pour les connexions modestes.

### 10. Sous le capot — 4:10 → 4:20
**Écran :** README sur GitHub (schéma d'architecture), puis terminal avec `npm test` et `npm run test:e2e` au vert.

> Côté technique :
> - Next.js et TypeScript ;
> - PostgreSQL sur Neon ;
> - authentification Better Auth ;
> - IA Claude, avec un repli sans IA pour chaque fonction ;
> - des tests automatisés qui vérifient le cloisonnement des rôles ;
> - déployé sur Vercel.

### 11. Conclusion — 4:20 → 4:30
**Écran :** retour à la vitrine 3D, vue « Par communauté », logo Mémoria.

> Mémoria : chaque événement archivé, chaque convention suivie, chaque jeune compté. La mémoire des communautés de Lomé, enfin réunie.

---

**Comptes à montrer à l'écran.**
- `admin@memoria.demo` / `Admin-IFT-2026`
- `responsable@memoria.demo` / `Commu-IFT-2026`
