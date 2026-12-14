# **Cahier des Charges : Juna QResto**

Spécifications fonctionnelles, techniques et visuelles du MVP

# **1\. Présentation & Positionnement**

* **Nom du produit :** Juna QResto, produit web autonome de l'écosystème Juna.  
* **Format technique :** Application 100 % Web (React), conçue en mobile-first pour l'espace client et en responsive (tablette / desktop) pour l'espace restaurateur.  
* **Objectif :** Permettre aux clients d'un restaurant de scanner un code QR posé sur leur table depuis leur téléphone, consulter le menu, envoyer une ou plusieurs commandes en cuisine, puis régler leur addition en une seule fois à la fin du repas (Mobile Money ou caisse), sans inscription ni téléchargement.  
* **Priorité produit :** Vitesse d'exécution, réactivité temps réel entre la salle, la cuisine et la caisse, et fidélité stricte à la charte graphique Juna.

# **2\. Acteurs & Matrice des Rôles**

La plateforme distingue 4 profils (1 parcours public sans compte \+ 3 rôles authentifiés côté restaurant) :

| Profil | Support cible | Authentification | Responsabilités principales |
| :---- | :---- | :---- | :---- |
| **Client** | Web mobile (navigateur après scan QR) | Aucune | Consulter le menu, commander en plusieurs tournées, suivre sa note, choisir un pourboire, payer via Mobile Money ou demander l'addition en caisse, consulter son reçu. |
| **Cuisine** | Web tablette / écran dédié | Compte dédié (rôle Cuisine) | Recevoir les commandes en temps réel, lire le détail par table, faire avancer le statut de préparation (Nouvelle → En préparation → Prête). |
| **Caisse / Serveur** | Web tablette / PC caisse | Compte dédié (rôle Caisse/Serveur) | Suivre l'état de toutes les tables en temps réel, marquer les commandes Servie, recevoir les appels d'addition, encaisser en caisse, annuler/refuser une commande, libérer manuellement une table une fois débarrassée. |
| **Gérant / Admin** | Web desktop / tablette | Compte propriétaire | Tous les droits Caisse/Cuisine \+ CRUD complet du menu (catégories, plats, photos, prix, disponibilité), gestion des tables et impression des QR codes, gestion des comptes du personnel, suivi des encaissements. |

# **3\. Spécifications Fonctionnelles**

## **3.1 Espace Client (Web mobile  sans inscription)**

* **Accès par scan QR :** Le QR code ouvre directement une URL dédiée identifiant le restaurant et la table (ex. `/r/{slug-restaurant}/t/{numero-table}`). L'en-tête affiche clairement le logo Juna, le nom du restaurant et le numéro de la table.  
* **Consultation du menu :**  
  * Navigation rapide par catégories (ex. Plats, Boissons, Desserts, configurables par chaque restaurant).  
  * Fiche produit : photo (format 4:3), nom, description courte, prix en FCFA formaté avec espace comme séparateur de milliers (ex. `3 500 FCFA`).  
  * Les articles marqués « Épuisé » par le restaurant restent visibles mais grisés avec le bouton d'ajout désactivé.  
* **Panier & Commandes en plusieurs tournées :**  
  * Sélecteur de quantité (`-` / `+`) accessible directement sur les plats et dans le panier.  
  * Barre fixe en bas d'écran résumant le nombre d'articles et le coût total du panier en cours.  
  * Envoi en cuisine : la commande s'ajoute à la note ouverte de la table. Le client peut recommander plus tard (boissons, desserts, plats supplémentaires) sans avoir à effectuer un paiement à chaque commande : tout s'additionne sur une note unique réglée à la fin.  
* **Suivi de la note & Paiement à la fin du repas :**  
  * Écran « Ma note » affichant le détail de toutes les tournées envoyées sur la table et le coût total cumulé.  
  * Sélecteur de pourboire optionnel (ex. Aucun, 5 %, 10 % ou montant libre).  
  * **Option A : Mobile Money (via FeexPay) :** Paiement traité via l'agrégateur FeexPay (même canal que Juna Eats). Sélection de l'opérateur (MTN MoMo, Moov Money, Celtiis Cash), saisie du numéro (`+229`), écran d'attente de confirmation sur téléphone, puis affichage du reçu numérique (référence, restaurant, table, détail des articles, heure, montant total).  
  * **Option B : Payer en caisse :** Bouton dédié qui notifie instantanément l'espace Caisse/Serveur (« Addition demandée ») et informe le client qu'un serveur arrive à sa table.

## **3.2 Espace Cuisine (Écran temps réel)**

* **File des commandes actives :** Mise à jour automatique en temps réel sans rechargement manuel, triée par ordre chronologique d'arrivée, avec signal visuel (et sonore optionnel) à l'arrivée d'une nouvelle commande.  
* **Affichage lisible à distance :** Numéro de commande, numéro de table mis en évidence, heure d'envoi, liste des articles et quantités.  
* **Validation en un clic (ergonomie tactile) :** De grands boutons adaptés aux écrans tactiles permettent au cuisinier de faire avancer chaque commande en un seul tap :  
  * Statut `Nouvelle` → bouton « Lancer la préparation » → statut `En préparation`.  
  * Statut `En préparation` → bouton « Commande prête » → statut `Prête` (notifie immédiatement les serveurs).

## **3.3 Espace Caisse & Serveur (Gestion de salle temps réel)**

* **Vue globale des tables :** Grille de toutes les tables du restaurant avec badge de statut et montant en cours :  
  * `Libre`  
  * `En cours` (note ouverte)  
  * `Addition demandée` (alerte visuelle prioritaire)  
  * `Payée` (réglée par Mobile Money ou en caisse, en attente d'être débarrassée)  
* **Détail d'une table :** Historique des tournées, suivi d'avancement en cuisine, bouton « Marquer servie » lorsqu'une commande `Prête` est apportée à table.  
* **Gestion des anomalies  :** Bouton « Annuler / Refuser » sur une commande pour écarter une erreur de saisie ou une fausse commande.  
* **Encaissement & Libération manuelle de la table :**  
  * Bouton « Marquer payée (caisse) » pour valider un règlement hors Mobile Money (espèces, TPE).  
  * Bouton « Libérer la table » (action manuelle) : une fois les clients partis et la table débarrassée, le serveur clique sur ce bouton pour remettre la table à zéro (statut `Libre`), afin que les clients suivants qui scannent le QR code repartent sur une note vierge.

## **3.4 Espace Administration (Gérant)**

* **CRUD complet du Menu :**  
  * Catégories : créer, renommer, réordonner, supprimer.  
  * Plats : créer, modifier, supprimer (nom, description, prix en FCFA, catégorie, téléversement de photo).  
  * Bascule rapide « Disponible » / « Épuisé » en un clic, répercutée instantanément côté client.  
* **Gestion des Tables & Codes QR :**  
  * Ajout, numérotation et suppression des tables.  
  * Génération automatique d'un QR code unique par table avec vue d'impression / export en lot (logo Juna QResto, nom du restaurant, numéro de table).  
* **Gestion du Personnel :** Création, modification et désactivation des comptes Cuisine et Caisse / Serveur.  
* **Suivi des encaissements :** Total encaissé du jour (détail Mobile Money vs Caisse), nombre de tables occupées, montant total restant à encaisser.

# **4\. Identité Visuelle & Charte Graphique (Juna)**

L'interface respecte strictement le kit d'identité visuelle Juna Eats (thème clair, sobriété, hiérarchie lisible).

## **4.1 Logo & Dénomination**

* Utiliser exclusivement le fichier officiel `juna-logo.png`, sans étirement, recadrage, recoloration ni effet.  
* Conserver une marge libre autour du logo d'au moins un quart de sa hauteur.  
* Afficher le nom **Juna QResto** séparément à côté du logo, sans modifier le dessin d'origine.

## **4.2 Palette Officielle (Tokens)**

| Rôle | Token | Code Hex |
| :---- | :---- | :---- |
| Navigation, CTA principaux, liens, sélections | primary | `#1A5C2A` |
| Survol des actions principales | primary-light | `#2E7D40` |
| Vert profond | primary-dark | `#0F3D1A` |
| Surfaces sélectionnées, puces actives | primary-surface | `#EEF5F0` |
| Prix, mises en avant | accent | `#F4521E` |
| Fond de page | background | `#F7F7F7` |
| Cartes, modales, panneaux | surface | `#FFFFFF` |
| Surfaces secondaires / champs désactivés | surface-grey | `#F0F0F0` |
| Texte principal / secondaire / discret | text-primary / secondary / light | `#1A1A1A` / `#6B6B6B` / `#AAAAAA` |
| Bordures / Séparateurs | border / divider | `#E0E0E0` / `#F0F0F0` |
| Feedback (succès / erreur / alerte / info) | success / error / warning / info | `#2E7D32` / `#D32F2F` / `#F9A825` / `#0277BD` |
| Statuts métier (Cuisine & Salle) | status-pending / confirmed / preparing / ready / completed / cancelled | `#9E9E9E` / `#1565C0` / `#F57C00` / `#388E3C` / `#1A5C2A` / `#D32F2F` |

## **4.3 Typographie, Composants & Accessibilité**

* **Police :** Plus Jakarta Sans (graisses 400, 500, 600, 700), repli sans-serif. Échelle de `display-large` (32 px, 700\) à `label-small` (11 px, 500).  
* **Espacements & Rayons :** Grille 4, 8, 12, 16, 24, 32, 48 px ; rayons 8, 12, 16, 24 px et 9999 px pour les pilules.  
* **Boutons :** Rayon 16 px, graisse 600, zone tactile minimale 44 x 44 px sur mobile. Variantes : primary, secondary, outline, ghost, danger, accent.  
* **Cartes produits :** Fond blanc `#FFFFFF`, bordure `#E8ECE6`, photo 4:3 (`object-fit: cover`), titre sur 2 lignes maximum avec gestion propre des mots longs, prix en orange `#F4521E`.  
* **Badges de statut :** Forme pilule (12 px, graisse 500), toujours accompagnés d'un libellé explicite (ne jamais s'appuyer uniquement sur la couleur).  
* **Toasts :** En haut centré, durée 3500 ms, fond `#18181B`, texte `#FAFAFA`, rayon 12 px.  
* **Modales :** Fond blanc, voile noir à 40 %, panneau centré sur desktop et feuille venant du bas (bottom sheet) sur mobile.  
* **Accessibilité & États :** Éviter le petit texte blanc sur `#F4521E` et le gris `#AAAAAA` sur fond blanc pour les informations essentielles. Prévoir sur chaque vue les états chargement (squelettes), vide, erreur avec action corrective et désactivé. Respecter `prefers-reduced-motion`.  
* **Ton éditorial :** Français simple, direct et accueillant, verbes d'action (« Commander », « Envoyer en cuisine », « Confirmer », « Réessayer »), pas de tiret long dans l'interface, devise FCFA toujours visible.

# **5\. Exigences Front-End & Qualité**

* **Temps réel & Fluidité :** Synchronisation instantanée des nouvelles commandes, des changements de statut (Cuisine → Salle), des demandes d'addition et des ruptures de stock sans rechargement manuel.  
* **Responsive vérifié :** Tests sur 360 px, 390 px (mobiles clients), 768 px (tablettes cuisine/salle), 1024 px et 1440 px (admin desktop avec largeur max 1280 px, navbar 64 px, sidebar 260 px).  
* **Résilience réseau :** Sauvegarde locale du panier client (`localStorage`) pour éviter toute perte si le navigateur se recharge, et gestion propre des coupures réseau (bandeau d'état \+ bouton « Réessayer »).