# Spécification MVP Front-End - Juna QResto

Status: ready-for-agent

---

## Problem Statement

Dans un restaurant, la prise de commande manuelle, la transmission des tickets vers la cuisine, le suivi des ajouts en cours de repas (boissons, desserts, plats supplémentaires) et l'encaissement en fin de repas créent des temps d'attente, des erreurs de saisie et une perte de visibilité entre la salle, la cuisine et la caisse. Les clients doivent attendre un serveur pour consulter la carte, commander une tournée supplémentaire ou demander l'addition, tandis que le personnel manque d'une vue temps réel fiable sur l'état de chaque table et sur les encaissements de la journée.

Côté produit, le back-end étant développé en parallèle, l'équipe front-end doit pouvoir construire, valider et démontrer l'intégralité de l'expérience web Juna QResto (avec synchronisation temps réel et paiement Mobile Money via FeexPay) sans attendre la documentation finale des routes API, tout en garantissant un branchement API propre par la suite et un respect strict de l'identité visuelle Juna.

---

## Solution

**Juna QResto** est une application 100 % Web (React, TypeScript) composée de 4 espaces complémentaires dans une même base applicative :

1. **Espace Client (Web mobile, sans compte)** : le client scanne le code QR posé sur sa table, consulte le menu en ligne sans page de détail produit, ajoute ses articles en un clic et envoie une ou plusieurs tournées en cuisine. Toutes les tournées s'accumulent sur une **Note** unique partagée au niveau de la table, puis le client choisit un pourboire optionnel et règle en une seule fois via **Mobile Money (FeexPay)** ou en demandant à **payer en caisse**, avant de consulter et imprimer son **Reçu numérique**.
2. **Espace Cuisine (Web tablette / écran dédié)** : le personnel cuisine reçoit les tournées en temps réel avec signal visuel et bip sonore optionnel, lit les quantités et la note éventuelle du client, et fait avancer chaque commande en un tap (`Nouvelle` → `En préparation` → `Prête`).
3. **Espace Caisse / Serveur (Web tablette / PC caisse)** : l'équipe en salle suit en temps réel la grille de toutes les tables (`Libre`, `En cours`, `Addition demandée`, `Payée`), marque les commandes `Servie`, annule/refuse les anomalies avec confirmation, valide les encaissements en caisse (`Espèces` / `TPE`) et libère manuellement chaque table une fois débarrassée.
4. **Espace Administration (Gérant)** : le propriétaire dispose de tous les droits Cuisine et Caisse/Serveur, plus le CRUD complet du menu (catégories, plats, photos, bascule `Disponible` / `Épuisé` en un clic), la gestion des tables avec génération/impression en lot des codes QR aux couleurs Juna, la gestion des comptes du personnel et le suivi des encaissements du jour.

Toute la persistance et la synchronisation temps réel sont isolées derrière une couche de services abstraite alimentée en mode mock par un stockage local et un canal temps réel inter-onglets, permettant de tester tout le parcours de bout en bout dans le navigateur et de brancher ensuite le vrai back-end sans modifier les écrans.

---

## User Stories

### Espace Client - Accès & Navigation Menu

1. En tant que **Client**, je veux ouvrir directement le menu de ma table en scannant son code QR via l'URL canonique du restaurant et de la table, afin de commander sans inscription ni téléchargement.
2. En tant que **Client** (ou testeur), je veux pouvoir accéder au menu via l'URL courte de confort d'une table lorsqu'un restaurant par défaut est configuré, afin d'ouvrir rapidement une table de test.
3. En tant que **Client**, je veux voir clairement dans l'en-tête le logo officiel Juna, le nom **Juna QResto**, le nom du restaurant et mon numéro de table, afin d'être certain d'être sur la bonne table.
4. En tant que **Client**, je veux voir un état d'erreur clair avec une action corrective si le restaurant ou la table demandée n'existe pas, afin de comprendre quoi faire.
5. En tant que **Client**, je veux naviguer rapidement entre les catégories du menu (ex. Plats, Boissons, Desserts) via des pilules cliquables, afin de trouver mes articles sans effort.
6. En tant que **Client**, je veux voir sur mobile des cartes produits compactes en ligne avec une miniature photo 4:3 à gauche, le nom (sur 2 lignes max sans débordement), la description courte et le prix en FCFA (formaté avec espace comme séparateur de milliers et en couleur accent orange), afin de parcourir plusieurs plats d'un coup sans ouvrir de page de détail.
7. En tant que **Client**, je veux voir les articles marqués `Épuisé` toujours visibles mais grisés avec le badge explicite « Épuisé » et le bouton d'ajout désactivé, afin de savoir immédiatement ce qui n'est plus disponible.
8. En tant que **Client**, je veux que toute bascule `Disponible` / `Épuisé` effectuée par le Gérant se reflète en temps réel sur mon écran sans recharger la page, afin d'éviter de commander un plat en rupture.

### Espace Client - Panier & Commandes en plusieurs tournées

9. En tant que **Client**, je veux ajouter un plat au panier en un clic grâce au bouton « Ajouter » qui se transforme immédiatement en sélecteur de quantité (`-` / `+`) sur la carte, afin de composer ma commande très rapidement.
10. En tant que **Client**, je veux voir une barre fixe en bas d'écran résumant le nombre d'articles et le montant total en FCFA de mon panier en cours, afin de garder le contrôle sur ma commande.
11. En tant que **Client**, je veux que mon panier brouillon soit sauvegardé localement par restaurant et par table, afin de ne rien perdre si mon navigateur se recharge accidentellement.
12. En tant que **Client**, je veux ouvrir mon panier (en feuille venant du bas sur mobile, modale centrée sur desktop), ajuster les quantités ou supprimer un article, et saisir une note courte optionnelle pour la cuisine (ex. « Sans piment »), afin de préciser ma demande avant l'envoi.
13. En tant que **Client**, je veux envoyer mon panier en cuisine en un clic (« Envoyer en cuisine ») afin de créer une **Tournée** ajoutée à la **Note** ouverte de ma table, puis voir mon panier vidé et une confirmation affichée.
14. En tant que **Client**, je veux pouvoir envoyer plusieurs tournées successives (ex. plats puis boissons puis desserts) sans payer à chaque fois, afin que tout s'additionne sur une note unique réglée à la fin du repas.
15. En tant que **Client** partageant une table avec d'autres convives, je veux que mon panier brouillon reste privé sur mon téléphone tout en partageant la même **Note** ouverte au niveau de la table, afin que chacun puisse ajouter des tournées à l'addition commune.

### Espace Client - Suivi de la note, Pourboire, Paiement & Reçu

16. En tant que **Client**, je veux consulter l'écran « Ma note » affichant le détail de toutes les tournées envoyées sur la table, leur statut temps réel (`Nouvelle`, `En préparation`, `Prête`, `Servie`, `Annulée`) et le total cumulé en FCFA (hors tournées annulées), afin de suivre mon repas et mon addition.
17. En tant que **Client**, je veux choisir un pourboire optionnel (`Aucun`, `5 %`, `10 %` ou un montant libre en FCFA) sur ma note, afin de voir le total final recalculé instantanément avant de payer.
18. En tant que **Client**, je veux régler la totalité de ma note par **Mobile Money via FeexPay** en sélectionnant mon opérateur (**MTN MoMo**, **Moov Money**, **Celtiis Cash**) et en saisissant mon numéro béninois (`+229` suivi de 10 chiffres), afin de payer directement depuis ma table.
19. En tant que **Client**, je veux voir une erreur de validation claire sous le champ si mon numéro de téléphone `+229` est invalide, afin de le corriger avant de lancer le paiement.
20. En tant que **Client**, je veux voir un écran d'attente de confirmation sur téléphone pendant le traitement FeexPay, et un message d'erreur clair avec bouton « Réessayer » si le paiement échoue ou expire, afin de ne pas rester bloqué.
21. En tant que **Client** (en mode mock), je veux disposer d'un panneau discret de simulation dans l'écran d'attente FeexPay (Simuler succès, Simuler échec, Simuler expiration), afin de pouvoir tester tous les cas de paiement sans API réelle.
22. En tant que **Client**, je veux pouvoir cliquer sur **« Payer en caisse »** afin de notifier instantanément l'espace Caisse / Serveur (`Addition demandée`) et voir la confirmation qu'un serveur arrive à ma table.
23. En tant que **Client** ayant demandé à payer en caisse, je veux pouvoir encore changer d'avis pour payer par FeexPay ou renvoyer une tournée (ce qui repasse la table en `En cours`) tant que la table n'est pas `Payée`, afin de ne pas être bloqué si je change d'avis.
24. En tant que **Client**, je veux basculer automatiquement en temps réel sur mon **Reçu numérique** dès que ma note est payée (que ce soit via FeexPay ou validé en caisse par le serveur), avec la référence, le restaurant, la table, le détail des articles, le pourboire, le canal de paiement, l'heure et le montant total.
25. En tant que **Client**, je veux pouvoir imprimer ou enregistrer mon reçu numérique en PDF grâce à un bouton dédié, afin d'en garder une trace.
26. En tant que **Client**, je veux que mon reçu reste consultable dans mon onglet (avec un bouton « Retour au menu ») même après que le serveur a cliqué sur « Libérer la table », afin qu'il ne disparaisse pas brutalement.
27. En tant que **Client** scannant ou consultant une table déjà au statut `Payée` (non encore libérée), je veux voir un message clair bloquant l'envoi de nouvelles commandes jusqu'à libération de la table par le serveur, afin d'éviter de mélanger deux sessions clients.

### Authentification & Contrôle d'accès Staff

28. En tant que **Membre du personnel**, je veux être redirigé de la racine `/` vers la page de connexion `/login` si je ne suis pas authentifié (sans voir de faux message « Session expirée »), afin de m'identifier proprement.
29. En tant que **Membre du personnel**, je veux me connecter avec mon email et mon mot de passe et être redirigé automatiquement vers l'espace de mon rôle (`Cuisine` → `/cuisine`, `Caisse / Serveur` → `/salle`, `Gérant` → `/admin`), afin d'accéder immédiatement à mon poste de travail.
30. En tant que **Testeur** (en mode mock uniquement), je veux disposer sur `/login` de boutons discrets de pré-remplissage des identifiants démo pour les 3 rôles, afin de tester rapidement chaque profil sans contourner la page de connexion.
31. En tant que **Membre du personnel**, je veux être bloqué et redirigé vers mon espace autorisé si j'essaie d'accéder à un espace hors de mes permissions, afin de respecter la séparation des rôles.
32. En tant que **Gérant**, je veux pouvoir naviguer librement entre l'espace Admin, l'espace Cuisine et l'espace Caisse / Serveur depuis la navigation, afin de superviser tout le restaurant.
33. En tant que **Membre du personnel**, je veux pouvoir me déconnecter à tout moment pour revenir à l'écran `/login`.

### Espace Cuisine

34. En tant que **Cuisinier**, je veux voir la file des tournées actives mise à jour en temps réel sans rechargement manuel, triée par ordre chronologique d'arrivée, afin de préparer les commandes dans le bon ordre.
35. En tant que **Cuisinier**, je veux voir clairement à distance sur chaque ticket : le numéro de commande, le numéro de table mis en évidence, l'heure d'envoi, la liste des articles avec quantités, et en surbrillance la note éventuelle du client pour la cuisine, afin d'éviter toute erreur de préparation.
36. En tant que **Cuisinier**, je veux recevoir un signal visuel à l'arrivée d'une nouvelle commande et pouvoir activer ou couper un bip sonore discret (généré sans fichier externe) via un bouton dédié dans l'en-tête, afin de ne manquer aucune tournée.
37. En tant que **Cuisinier**, je veux faire avancer chaque commande en un seul tap sur de grands boutons tactiles : « Lancer la préparation » (`Nouvelle` → `En préparation`) puis « Commande prête » (`En préparation` → `Prête`), afin de travailler efficacement sur tablette.
38. En tant que **Cuisinier**, je veux voir les commandes `Prêtes` regroupées dans une section/colonne dédiée (« Prêtes - en attente de service ») jusqu'à ce que la salle les marque `Servie`, afin de suivre ce qui attend encore au passe-plat.
39. En tant que **Cuisinier**, je veux qu'une commande annulée par la salle disparaisse immédiatement de ma file active en temps réel, afin de ne pas préparer un plat annulé.

### Espace Caisse & Serveur (Gestion de salle)

40. En tant que **Caisse / Serveur**, je veux voir en temps réel la grille de toutes les tables du restaurant avec leur badge de statut (`Libre`, `En cours`, `Addition demandée`, `Payée`) et le montant en cours en FCFA, afin de piloter la salle d'un coup d'œil.
41. En tant que **Caisse / Serveur**, je veux que les tables au statut `Addition demandée` et les tables ayant une commande `Prête` ressortent visuellement de façon prioritaire, afin d'intervenir immédiatement.
42. En tant que **Caisse / Serveur**, je veux ouvrir le détail d'une table pour consulter l'historique complet de ses tournées (y compris les tournées annulées) et leur statut en cuisine, afin de répondre aux clients.
43. En tant que **Caisse / Serveur**, je veux cliquer sur « Marquer servie » sur une tournée `Prête` pour la passer en `Servie`, afin de mettre à jour le suivi client et libérer le passe-plat cuisine.
44. En tant que **Caisse / Serveur**, je veux pouvoir cliquer sur « Annuler / Refuser » sur toute tournée non payée (`Nouvelle`, `En préparation` ou `Prête`), confirmer dans une modale (avec motif court optionnel), afin de corriger une erreur de saisie ou une fausse commande et de la déduire immédiatement de la note.
45. En tant que **Caisse / Serveur**, je veux pouvoir cliquer sur « Marquer payée (caisse) » sur une table `En cours` ou `Addition demandée` en choisissant le mode (`Espèces` ou `TPE`), afin de valider un encaissement physique et de déclencher le reçu client.
46. En tant que **Caisse / Serveur**, je veux cliquer manuellement sur « Libérer la table » sur une table `Payée` (avec confirmation) une fois les clients partis et la table débarrassée, afin de la remettre à `Libre` pour que les prochains clients repartent sur une note vierge.

### Espace Administration (Gérant)

47. En tant que **Gérant**, je veux créer, renommer, réordonner et supprimer des catégories de menu, afin d'organiser la carte du restaurant.
48. En tant que **Gérant**, je veux créer, modifier et supprimer des plats (nom, description, prix en FCFA, catégorie, téléversement de photo), afin de maintenir mon menu à jour.
49. En tant que **Gérant**, je veux basculer un plat entre `Disponible` et `Épuisé` en un seul clic depuis la liste du menu, avec répercussion instantanée côté client, afin de gérer les ruptures de stock en plein service.
50. En tant que **Gérant**, je veux ajouter, numéroter et supprimer des tables du restaurant (en empêchant la suppression d'une table ayant une session active), afin de refléter la configuration de ma salle.
51. En tant que **Gérant**, je veux voir le code QR généré automatiquement pour chaque table, télécharger un QR code en PNG individuel, et ouvrir une vue d'impression en lot de chevalets prêts à imprimer (logo Juna, « Juna QResto », nom du restaurant, numéro de table, QR code), afin d'équiper mes tables rapidement.
52. En tant que **Gérant**, je veux créer, modifier et activer/désactiver les comptes du personnel (`Cuisine` et `Caisse / Serveur`), afin de contrôler qui accède aux écrans du restaurant.
53. En tant que **Gérant**, je veux consulter le tableau de suivi des encaissements du jour : KPIs (total encaissé du jour, détail Mobile Money vs Caisse, nombre de tables occupées, montant restant à encaisser) et historique détaillé des encaissements du jour (heure, table, canal, montant, pourboire, référence), afin de faire ma clôture de caisse.

### Résilience réseau, Accessibilité & Qualité

54. En tant qu'**Utilisateur** (Client ou Staff), je veux voir des squelettes de chargement sur chaque vue pendant le chargement des données, des états vides explicites et des messages d'erreur guidant l'action suivante, afin de comprendre en permanence l'état de l'application.
55. En tant qu'**Utilisateur**, je veux voir un bandeau discret en haut d'écran avec un bouton « Réessayer » en cas de perte de connexion réseau ou d'erreur de service, afin de reprendre mon action dès le retour du réseau.
56. En tant qu'**Utilisateur**, je veux bénéficier d'une interface accessible (navigation clavier avec focus visible, labels liés aux champs, badges toujours textuels, cibles tactiles >= 44 × 44 px sur mobile, respect de `prefers-reduced-motion`), afin d'utiliser l'application confortablement sur tous les supports.

---

## Implementation Decisions

### 1. Socle technique & Design System Juna (ADR-0001)

- **Stack** : Vite, React 19, TypeScript, React Router, Tailwind CSS v3, Vitest + React Testing Library, gestionnaire `npm`.
- **Tokens & charte** : intégration des variables CSS officielles et des tokens JSON Juna dans la configuration Tailwind v3 (y compris `rounded-lg = 16px`, palette complète `#1A5C2A`, `#F4521E`, `#F7F7F7`, `#FFFFFF`, tokens `status-*`, police *Plus Jakarta Sans* 400/500/600/700, ombres et espacements).
- **Logo** : utilisation exclusive du fichier officiel `juna-logo.png` en `object-fit: contain`, sans altération, avec marge libre >= 1/4 de sa hauteur, accompagné du texte **Juna QResto** affiché séparément.
- **Composants UI partagés** :
  - **Boutons** : variantes `primary`, `secondary`, `outline`, `ghost`, `danger`, `accent`, rayon 16 px, graisse 600, transition 200 ms, état chargement avec spinner, zone tactile minimale 44 × 44 px sur mobile.
  - **Champs** : label lié (`htmlFor`/`id`), hauteur 44 px, rayon 16 px, focus vert, erreur rouge avec message explicatif dessous.
  - **Badges** : forme pilule (12 px, graisse 500), toujours accompagnés d'un libellé explicite.
  - **Toasts** : en haut centré, 3500 ms, fond `#18181B`, texte `#FAFAFA`, rayon 12 px, icône succès `#4ADE80` / erreur `#F87171`.
  - **Modales / Bottom Sheets** : voile noir 40 %, panneau centré sur desktop, feuille venant du bas sur mobile, piège à focus clavier et restitution du focus à la fermeture.
  - **Squelettes, états vides et bandeau réseau** : composants réutilisables sur l'ensemble des vues.
- **Carte plat Client** : aucune page de détail produit ; sur mobile (< 768 px), carte horizontale compacte avec miniature photo 4:3 à gauche, titre (2 lignes max + gestion des mots longs), description courte, prix en `#F4521E` et bouton « Ajouter » qui bascule sur place en sélecteur `- qty +` ; sur tablette/desktop, grille responsive de cartes avec photo 4:3.

### 2. Couche Services isolée & Temps réel Mock (ADR-0002)

- **Séparation stricte** : l'UI communique uniquement via des contrats de services typés par domaine (`authService`, `menuService`, `tableService`, `orderService`, `paymentService`, `staffService`, `realtimeService`). Aucun composant ne dépend directement du stockage mock ni du transport réseau.
- **Sélection d'adaptateur** : commutateur de configuration (`VITE_USE_MOCKS`) permettant de basculer entre l'implémentation mock et la future implémentation API REST/WebSocket sans modifier les pages ni les hooks.
- **Persistance & Synchro Mock** :
  - État initial réaliste pré-rempli (restaurant « Chez Awa », slug `chez-awa`, catégories Plats / Boissons / Desserts, plats avec photos alimentaires 4:3, tables 1 à 12, comptes démo Cuisine / Caisse / Gérant).
  - Persistance dans `localStorage` sous clé versionnée + émission d'événements sur un `BroadcastChannel` dédié (`juna-qresto-realtime`) et écoute de l'événement `storage` en repli pour synchroniser instantanément tous les onglets ouverts.
  - Latence mock réaliste (~150 ms) activée par défaut dans le navigateur et configurable à `0 ms` pour les tests.
- **Upload d'image mock** : `menuService.uploadDishImage(file)` redimensionne et compresse l'image via Canvas en Data URL légère en mode mock, en conservant une signature `File → Promise<string>` compatible avec un futur endpoint `multipart/form-data`.
- **Résilience réseau** : hook global surveillant `navigator.onLine` et les erreurs de service, affichant un bandeau d'état non bloquant avec bouton « Réessayer ».

### 3. Routage & Contrôle d'accès par rôle (ADR-0003)

- **Routes & Layouts séparés** :
  - `/` → redirection vers `/login` (ou l'espace par défaut du rôle connecté). Aucun écran d'accueil démo artificiel.
  - `/login` → formulaire email + mot de passe ; en mode mock uniquement, boutons discrets de pré-remplissage des identifiants démo pour les 3 rôles.
  - `/r/:slug/t/:tableNumber` → Espace Client (layout mobile-first, public).
  - `/table/:tableNumber` → redirection vers `/r/chez-awa/t/:tableNumber` (alias de confort).
  - `/cuisine` → Espace Cuisine (rôles `kitchen`, `admin`).
  - `/salle` → Espace Caisse / Serveur (rôles `staff`, `admin`).
  - `/admin` (et sous-sections Menu, Tables & QR, Personnel, Encaissements) → Espace Administration (rôle `admin`, layout desktop/tablette avec navbar 64 px et sidebar 260 px, max-width 1280 px).
- **Gardes de routes** : redirection vers `/login` si non authentifié (sans afficher « Session expirée » à un visiteur jamais connecté), ou vers l'espace autorisé si le rôle ne correspond pas. Le Gérant dispose dans sa navigation des accès directs vers Cuisine et Caisse / Serveur.

### 4. Logique métier, Machine à états, Paiement FeexPay & Impression (ADR-0004)

- **Panier local vs Note partagée** :
  - Panier brouillon stocké en `localStorage` par `(slug, tableNumber)` avec note optionnelle courte pour la cuisine.
  - Note ouverte stockée côté service au niveau de la `TableSession` active, partagée entre tous les convives de la table.
- **Machine à états Tournée (`Order`)** :
  - `pending` (`Nouvelle`) → `preparing` (`En préparation`) → `ready` (`Prête`) → `completed` (`Servie`).
  - Annulation (`cancelled` / `Annulée`) autorisée par `staff` ou `admin` depuis `pending`, `preparing` ou `ready` (avant paiement), via modale de confirmation avec motif optionnel ; déduction immédiate du total de la note et retrait immédiat de la file active Cuisine.
- **Machine à états Table (`TableSession`)** :
  - `free` (`Libre`) → `occupied` (`En cours`) ↔ `bill_requested` (`Addition demandée`) → `paid` (`Payée`) → `free` (action manuelle « Libérer la table » avec confirmation).
  - Tant que la table n'est pas `paid`, le client peut toujours renvoyer une tournée (repassant `bill_requested` en `occupied`) ou lancer un paiement FeexPay.
  - La Caisse peut encaisser (`Marquer payée (caisse)`) depuis `occupied` ou `bill_requested`, avec choix du mode (`Espèces` ou `TPE`).
  - Dès que la table est `paid`, les nouvelles commandes sont bloquées côté client jusqu'à la libération manuelle.
- **Écran Cuisine** :
  - Présentation chronologique en 3 sections/colonnes (`Nouvelles`, `En préparation`, `Prêtes - en attente de service`). Une commande `Prête` reste visible jusqu'au passage en `Servie` par la salle.
  - Signal visuel + bip sonore optionnel via un utilitaire Web Audio API (toggle muet/actif dans l'en-tête).
- **Composant dédié FeexPay (`FeexPayPayment`)** :
  - Paiement de la totalité de la note uniquement (+ pourboire `Aucun` / `5 %` / `10 %` / montant libre).
  - Sélection opérateur (`MTN MoMo`, `Moov Money`, `Celtiis Cash`) et validation du numéro `+229` à 10 chiffres isolée dans un utilitaire dédié.
  - Écran d'attente de confirmation téléphone avec simulation des issues (`Succès`, `Échec`, `Expiration`) en mode mock.
- **Reçu numérique & QR codes** :
  - Reçu numérique déclenché en temps réel après paiement FeexPay ou Caisse, persisté localement dans l'onglet client après libération de la table (avec bouton « Retour au menu »), et imprimable/exportable PDF via `@media print`.
  - Génération QR côté client (bibliothèque légère `qrcode`), téléchargement PNG individuel, et vue d'impression en lot (`@media print`) en grille de chevalets aux couleurs Juna (logo, « Juna QResto », nom du restaurant, numéro de table, QR code).

---

## Testing Decisions

### Philosophie de test

Les tests vérifient exclusivement le **comportement externe observable par l'utilisateur** (rendu accessible via rôles/labels/textes, interactions clavier/clic, transitions de statuts visibles, montants calculés, mises à jour temps réel entre vues) et jamais les détails d'implémentation internes (états privés, structure interne des hooks, classes CSS utilitaires arbitraires).

### Coutures de test (Testing Seams)

1. **Couture principale unique : la couche `services/` (et `realtimeService`)**
   - Les tests d'intégration montent les vraies pages et routes React dans React Testing Library (`MemoryRouter`) connectées à l'implémentation mock en mémoire (latence `0 ms`, état réinitialisable avant chaque test).
   - Aucun mock de composant interne ni de hook métier.
2. **Tests unitaires purs de logique métier & validateurs**
   - Machine à états (`TableSession` et `Order`, règles d'annulation et transitions autorisées/interdites).
   - Calcul du total de note (exclusion des tournées annulées) et des pourboires (`Aucun`, `5 %`, `10 %`, montant libre).
   - Formatage monétaire FCFA (`3 500 FCFA`) et validation du numéro béninois `+229` (10 chiffres).
3. **Micro-wrappers navigateur (pour les APIs absentes de jsdom)**
   - Impression (`window.print`), bip sonore Cuisine (`Web Audio API`), compression d'image Canvas et génération de Data URL QR code — isolés dans de petits utilitaires remplaçables/espionnables en test sans polluer la logique métier.

### Modules couverts

- **Domaine pur** : transitions de statuts, calcul d'addition/pourboire, formatage FCFA, validation téléphone `+229`.
- **Couche services mock** : CRUD menu/tables/staff, création/progression/annulation de tournées, encaissement FeexPay/Caisse, libération de table, diffusion temps réel des événements.
- **Parcours d'intégration UI** :
  - Parcours Client complet (navigation catégories, plat épuisé désactivé, ajout 1 clic → stepper, persistance panier, envoi multi-tournées, Ma note, pourboire, paiement FeexPay succès/échec/expiration, demande d'addition caisse, reçu persistant après libération, blocage table payée).
  - Authentification & gardes de rôles (redirection `/` → `/login`, accès refusé inter-rôles, navigation Gérant vers Cuisine/Salle, absence de faux « Session expirée »).
  - Parcours Cuisine temps réel (arrivée tournée, passage `Nouvelle` → `En préparation` → `Prête`, disparition après `Servie` ou `Annulée`, toggle bip sonore).
  - Parcours Caisse / Serveur temps réel (grille des tables, alerte `Addition demandée`, `Marquer servie`, annulation avec confirmation et recalcul du total, encaissement `Espèces`/`TPE`, libération manuelle).
  - Parcours Admin (CRUD catégories & plats, bascule `Disponible`/`Épuisé` répercutée, gestion tables + vue QR codes, gestion personnel, KPIs et liste des encaissements du jour).
  - Résilience réseau (bandeau hors-ligne/erreur + action « Réessayer »).

### Prior art

Le dépôt est vierge (aucune suite de tests existante). Le premier ticket d'initialisation posera la configuration Vitest + React Testing Library + `userEvent` + helper de rendu avec `MemoryRouter` et réinitialisation du store mock, qui servira de référence à tous les tickets suivants.

---

## Out of Scope

Les éléments suivants sont explicitement hors périmètre de cette spec MVP front-end :

- Développement du back-end, de la base de données, de l'authentification serveur réelle et des webhooks FeexPay (gérés séparément par l'associé).
- Partage d'addition / paiement partiel par convive (split bill) : le paiement porte uniquement sur la totalité de la note ouverte de la table.
- Compte client, historique client multi-visites, programme de fidélité, favoris ou page de détail produit côté Client.
- Options / suppléments complexes par plat (variantes, tailles, sauces payantes) au-delà de la note courte optionnelle pour la cuisine.
- Thème sombre (la charte Juna est strictement en thème clair).
- Application mobile native (iOS / Android) et mode PWA hors-ligne complet avec file de synchronisation différée.
- Multi-langues (français uniquement pour le MVP) et multi-devises (FCFA uniquement).
- Statistiques analytiques avancées (graphiques multi-mois, export comptable avancé) au-delà du suivi des encaissements du jour.

---

## Further Notes

- **Sources de vérité** : en cas de doute, seuls `docs/cahier-des-charges.md`, `docs/charte-graphique.md`, `docs/design-tokens.json`, `docs/variables.css`, `GLOSSARY.md` et `docs/adr/` font foi. `docs/wireframe-ergonomie-ONLY.pdf` sert exclusivement de référence ergonomique pour le menu client sans page de détail.
- **Rédaction UI** : respecter les verbes d'action directs (« Ajouter », « Envoyer en cuisine », « Lancer la préparation », « Commande prête », « Marquer servie », « Marquer payée (caisse) », « Libérer la table », « Payer en caisse », « Confirmer », « Réessayer ») et éviter tout tiret long dans les textes de l'interface.
- **Préparation au branchement API** : documenter clairement les types TypeScript des payloads/réponses dans la couche services afin de pouvoir les partager directement avec l'associé back-end comme contrat d'interface.
