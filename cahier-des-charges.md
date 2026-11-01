# QRésto - Cahier des charges fonctionnel

Version 0.1 - 1er novembre 2026

## 1. Contexte et objectif

- QRésto permet au client d'un restaurant de scanner un QR code posé sur sa table, de commander depuis son téléphone et de payer à la fin en Mobile Money ou en caisse.
- Cible : restaurants, maquis et bars au Bénin, puis en Afrique de l'Ouest francophone.
- Objectifs :
  - réduire l'attente pour commander et pour payer ;
  - éviter les erreurs de commande et de caisse ;
  - donner au restaurateur une vue des tables et des encaissements en temps réel.
- Base de départ : le prototype `QRésto.html` (vues Client, Restaurateur et Codes QR).

## 2. Acteurs

- **Client** : il scanne, commande et paie. Il n'a pas de compte et ne télécharge pas d'application.
- **Serveur** : il voit les commandes et les demandes d'addition, et encaisse en espèces.
- **Cuisine / bar** : reçoit les commandes à préparer et les marque prêtes.
- **Gérant (restaurateur)** : gère le menu, les tables, le personnel, les QR et consulte les encaissements.
- **Administrateur plateforme** : gère les restaurants inscrits, les abonnements et le support.

## 3. Périmètre

### Inclus dans la V1

- Menu en ligne accessible par QR, une URL par table.
- Commandes multiples sur une même note de table.
- Paiement Mobile Money via un agrégateur, paiement en caisse.
- Tableau de bord restaurateur : tables, commandes, menu, encaissements.
- Génération et impression des QR codes.
- Plusieurs restaurants sur la même plateforme (multi-tenant).

### Hors V1

- Livraison et vente à emporter.
- Réservation de table.
- Programme de fidélité.
- Gestion de stock détaillée (seul le statut « épuisé » est géré).
- Application mobile native (V1 en web responsive).

## 4. Fonctionnalités client

### 4.1 Accès

- Le client scanne le QR et arrive sur `https://<domaine>/r/<slug-restaurant>/t/<numéro-table>`.
- Le menu s'affiche sans création de compte ni installation.
- Si le lien ne correspond à aucune table active, un message clair s'affiche.
- La page doit s'afficher en moins de 3 s sur une connexion 3G.

### 4.2 Menu

- Le menu est classé par catégories (ex. Plats, Boissons, Desserts), que l'on parcourt avec des onglets.
- Chaque article affiche : nom, description facultative, prix en FCFA, photo facultative.
- Un article épuisé reste affiché, grisé et impossible à commander.
- Langue : français. D'autres langues pourront s'ajouter plus tard.

### 4.3 Panier et commande

- Le client ajoute ou retire des articles et règle les quantités avec + et -.
- Il peut ajouter une note libre par article, par exemple « sans piment ».
- Le sous-total se met à jour en direct.
- Le bouton « Envoyer en cuisine » crée une commande rattachée à la note de la table.
- Le client peut envoyer plusieurs commandes successives sur la même note.
- Un message confirme l'envoi, puis le statut de chaque commande reste visible : Reçue, En préparation, Prête, Servie.
- Si un article est passé épuisé entre-temps, l'envoi est bloqué et le client est prévenu.

### 4.4 Note et appel

- Le client consulte sa note : liste des commandes, détail des articles, sous-total.
- Un bouton « Appeler le serveur » prévient le personnel.
- Plusieurs téléphones peuvent commander sur la même table et voient la même note.

### 4.5 Paiement

- Pourboire au choix : aucun, 5 %, 10 % ou montant libre.
- **Mobile Money** :
  - le client choisit son opérateur : MTN MoMo, Moov Money ou Celtiis Cash ;
  - il saisit son numéro au format béninois à 10 chiffres (01 XX XX XX XX), qui est vérifié ;
  - une demande de paiement est envoyée par l'agrégateur, et le client la valide avec son code secret sur son téléphone ;
  - un écran d'attente s'affiche, avec un bouton Annuler et une expiration au bout de 2 min ;
  - en cas d'échec ou d'expiration, le motif s'affiche et le client peut réessayer.
- **Caisse** : le client demande l'addition, et le serveur est prévenu.
- Paiement partagé (V1.1) : chaque convive règle sa part ou une partie du montant.

### 4.6 Reçu

- Le reçu affiche : référence, restaurant, table, moyen de paiement, heure, détail et total.
- Le client peut recevoir le reçu par SMS ou WhatsApp, s'il le souhaite.
- Une fois la note soldée, il n'est plus possible de commander sur cette note. Une nouvelle commande ouvre une nouvelle note.

## 5. Fonctionnalités restaurateur

### 5.1 Connexion et rôles

- Connexion par numéro de téléphone avec code OTP, ou par e-mail et mot de passe.
- Rôles :
  - **Gérant** : accès complet ;
  - **Serveur** : tables, commandes et encaissement ;
  - **Cuisine** : écran des commandes seulement.
- Le gérant invite son personnel et peut révoquer un accès.

### 5.2 Vue des tables

- Les tables sont présentées en grille, chacune avec son statut : Libre, En cours, Addition demandée, Payée.
- Chaque table affiche son montant en cours.
- Une alerte visuelle et sonore signale une nouvelle commande, un appel serveur ou une demande d'addition.
- Le détail d'une table montre ses commandes, leurs statuts, le total et ses paiements.
- Le personnel peut :
  - marquer la table payée en caisse, en précisant espèces ou autre ;
  - libérer la table, ce qui clôt la note et remet la table à Libre.
- On ne peut pas libérer une table tant que sa note n'est pas soldée, sauf si un gérant le force en indiquant un motif.

### 5.3 Écran cuisine / bar

- Les commandes s'affichent par ordre d'arrivée, avec la table, l'heure et les notes des articles.
- Le personnel fait avancer chaque commande : Reçue, puis En préparation, puis Prête.
- Le serveur marque ensuite la commande Servie.
- Filtre par poste, par exemple cuisine ou bar, selon la catégorie de l'article.

### 5.4 Gestion du menu

- Le gérant peut créer, modifier, supprimer et réordonner les catégories et les articles.
- Pour chaque article, il peut ajouter une photo, changer le prix et le passer de Disponible à Épuisé en un clic.
- Un article épuisé disparaît de la commande côté client en temps réel.

### 5.5 Tables et QR codes

- Le gérant définit le nombre de tables et peut les nommer, par exemple « Terrasse 3 ».
- Les QR codes sont générés automatiquement, un par table.
- Ils s'exportent en PDF imprimable, en lot ou à l'unité, avec le nom du restaurant et le numéro de table.
- Le gérant peut régénérer le QR d'une table, ce qui désactive l'ancien lien.

### 5.6 Encaissements et rapports

- Le tableau de bord du jour affiche :
  - le montant encaissé en Mobile Money ;
  - le montant encaissé en caisse ;
  - le reste à encaisser ;
  - le nombre de tables servies.
- L'historique des paiements se filtre par date, moyen de paiement et table.
- Rapports : chiffre d'affaires par jour, articles les plus vendus, pourboires.
- Export CSV.
- Le restaurant voit le suivi des reversements faits par l'agrégateur.

### 5.7 Paramètres du restaurant

- Le gérant renseigne le nom, le logo, l'adresse et les horaires d'ouverture.
- Le slug est généré à partir du nom.
- Il choisit les moyens de paiement acceptés et active ou désactive le pourboire.
- Il peut suspendre les commandes en ligne, par exemple quand la cuisine est fermée.

## 6. Administration plateforme

- Créer, valider et suspendre des restaurants.
- Gérer les abonnements et commissions (modèle à définir, voir §10).
- Voir les transactions de tous les restaurants et gérer les litiges.
- Support : se connecter en lecture seule sur le compte d'un restaurant.

## 7. Règles de gestion

- **RG1** : le prix d'un article est enregistré au moment de la commande. Changer le prix ensuite ne modifie pas les notes déjà ouvertes.
- **RG2** : une note est rattachée à une table. Elle s'ouvre à la première commande et se clôt quand la table est libérée.
- **RG3** : une note est soldée quand la somme de ses paiements est au moins égale à son total.
- **RG4** : un paiement Mobile Money n'est validé qu'à réception de la confirmation de l'agrégateur, par webhook signé. Un simple retour du navigateur ne suffit pas.
- **RG5** : le pourboire est arrondi à 5 FCFA. Il est enregistré à part du chiffre d'affaires.
- **RG6** : les montants sont des entiers en FCFA, sans décimales.
- **RG7** : un paiement en caisse est enregistré comme tel. Il ne compte jamais dans le montant encaissé en Mobile Money.
- **RG8** : chaque commande reçoit un numéro unique et croissant par restaurant.
- **RG9** : toute action sensible (annulation, remise, libération forcée) est enregistrée avec son auteur et l'heure.

## 8. Notifications

- Restaurateur : nouvelle commande, appel serveur, demande d'addition, paiement reçu. Ces alertes arrivent en temps réel sur le tableau de bord.
- Client : changement de statut d'une commande, confirmation de paiement, reçu par SMS ou WhatsApp s'il l'a demandé.

## 9. Exigences non fonctionnelles

- **Mobile d'abord** : interface pensée pour un smartphone d'entrée de gamme. Le tableau de bord doit aussi fonctionner sur tablette et PC.
- **Performance** : la page menu fait moins de 300 Ko au premier chargement, hors photos optimisées.
- **Temps réel** : les mises à jour arrivent en moins de 2 s (WebSocket ou SSE).
- **Connexion instable** : le panier est conservé en local, et l'envoi est retenté automatiquement.
- **Sécurité** :
  - HTTPS partout ;
  - signature des webhooks vérifiée ;
  - nombre de requêtes limité sur les commandes et les paiements ;
  - un lien de table ne permet pas d'accéder aux autres tables.
- **Données personnelles** : conformité avec la loi béninoise (APDP). Seul le numéro de téléphone du client est collecté, et uniquement pour le paiement et le reçu.
- **Disponibilité** : 99,5 % visé pendant les heures de service.
- **Accessibilité** : bon contraste, zones tactiles d'au moins 44 px, mode sombre.

## 10. Questions ouvertes

- Modèle économique : abonnement mensuel, commission par transaction, ou les deux ?
- Agrégateur de paiement : FedaPay, KKiaPay ou CinetPay ? Il faut comparer les frais, les opérateurs couverts et les délais de reversement.
- Envoi du reçu : SMS, WhatsApp ou les deux ? Quel fournisseur, et à quel coût ?
- Remises et offres (happy hour, gratuités) : à prévoir dès la V1 ?
- Facture normalisée DGI (e-MECeF) : est-elle obligatoire pour les restaurants ciblés ?
- Nom de domaine définitif et marque.

## 11. Livrables V1

- Application client web.
- Tableau de bord restaurateur, avec écrans serveur et cuisine.
- Back-office d'administration de la plateforme.
- API et intégration avec un agrégateur Mobile Money.
- Guide de démarrage pour le restaurateur : du menu jusqu'à l'impression des QR.
