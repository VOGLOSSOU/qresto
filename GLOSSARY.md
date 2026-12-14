# Glossaire du domaine - Juna QResto

Ce glossaire définit le vocabulaire canonique de **Juna QResto** (produit web autonome de l'écosystème Juna). Utiliser ces termes de manière cohérente dans les specs, le code, les types, les tests et l'interface utilisateur.

> **Règles éditoriales Juna :** français simple, direct et accueillant ; verbes d'action ; devise **FCFA** toujours explicite avec espace comme séparateur de milliers (ex. `3 500 FCFA`) ; pas de tiret long dans l'interface (utiliser `-` ou `:`).
> **Termes interdits :** ne jamais utiliser « QRésto » (nom du wireframe d'ergonomie uniquement) ni citer d'autres agrégateurs que **FeexPay** (pas de FedaPay, KKiaPay ou CinetPay).

---

## 1. Acteurs & Rôles

| Terme canonique | Code rôle | Description |
| :--- | :--- | :--- |
| **Client** | *(public, sans compte)* | Convive installé à une table qui scanne le QR code, consulte le menu, envoie des tournées, suit sa note et règle son addition. |
| **Cuisine** | `kitchen` | Membre du personnel en cuisine (écran dédié / tablette) qui reçoit les tournées en temps réel et fait avancer leur préparation (`Nouvelle` → `En préparation` → `Prête`). |
| **Caisse / Serveur** | `staff` | Membre du personnel en salle ou à la caisse qui suit l'état des tables, marque les tournées `Servie`, gère les annulations, encaisse en caisse et libère les tables. |
| **Gérant / Admin** | `admin` | Propriétaire ou responsable du restaurant. Dispose de tous les droits `Cuisine` et `Caisse / Serveur`, plus le CRUD menu, la gestion des tables/QR codes, la gestion du personnel et le suivi des encaissements. |

---

## 2. Entités métier

- **Restaurant** (`Restaurant`) : établissement identifié par un `slug` unique (ex. `chez-awa`) présent dans l'URL des QR codes (`/r/:slug/t/:tableNumber`).
- **Table** (`Table`) : table physique du restaurant identifiée par son numéro (`tableNumber`, ex. `12`) et son QR code dédié. Porte un **statut de table** en temps réel.
- **Session de table** (`TableSession`) : cycle d'occupation d'une table depuis la première tournée envoyée jusqu'à sa libération manuelle par le serveur. Regroupe toutes les tournées non annulées en une **note unique** partagée entre tous les convives de la table.
- **Catégorie** (`Category`) : regroupement ordonné de plats dans le menu d'un restaurant (ex. `Plats`, `Boissons`, `Desserts`).
- **Plat** (`Dish`) : article du menu composé d'une photo (format 4:3), d'un nom, d'une description courte, d'un prix en FCFA et d'un état de disponibilité (`Disponible` ou `Épuisé`).
- **Panier** (`Cart`) : brouillon local au téléphone du client (persisté en `localStorage` par restaurant + table) contenant les articles sélectionnés avant l'action « Envoyer en cuisine », ainsi qu'une note optionnelle pour la cuisine.
- **Tournée** (ou **Commande**, `Order`) : lot d'articles envoyé en cuisine depuis le panier client. Plusieurs tournées peuvent s'accumuler sur une même **Note** au fil du repas.
- **Note** (ou **Addition**, `Bill`) : récapitulatif cumulé de toutes les tournées actives d'une **Session de table**, affiché dans l'écran « Ma note » et réglé en une seule fois à la fin du repas.
- **Pourboire** (`Tip`) : supplément optionnel choisi par le client au moment du paiement (`Aucun`, `5 %`, `10 %` ou montant libre en FCFA).
- **Paiement** (`Payment`) : règlement de la totalité de la note (plus pourboire éventuel), effectué soit via **Mobile Money (FeexPay)**, soit **en caisse** (`Espèces` ou `TPE`).
- **Reçu numérique** (`Receipt`) : preuve de paiement affichée côté client dès le règlement (FeexPay ou caisse), contenant référence, restaurant, table, détail des articles, pourboire, canal, heure et montant total. Imprimable / exportable en PDF (`@media print`).
- **Compte personnel** (`StaffAccount`) : compte authentifié (email + mot de passe) créé et administré par le Gérant, associé au rôle `kitchen` ou `staff`.

---

## 3. Statuts métier

### 3.1 Statuts de Table (`TableStatus`)

| Libellé UI | Code | Signification |
| :--- | :--- | :--- |
| **Libre** | `free` | Aucune note ouverte. Prête à accueillir de nouveaux clients. |
| **En cours** | `occupied` | Au moins une tournée active est ouverte sur la table. |
| **Addition demandée** | `bill_requested` | Le client a demandé à payer en caisse. Alerte visuelle prioritaire côté Caisse / Serveur. |
| **Payée** | `paid` | Note réglée (Mobile Money ou Caisse). Nouvelles commandes bloquées en attendant l'action manuelle « Libérer la table ». |

### 3.2 Statuts de Tournée / Commande (`OrderStatus`)

| Libellé UI | Code | Token couleur Juna | Transition suivante |
| :--- | :--- | :--- | :--- |
| **Nouvelle** | `pending` | `status-pending` (`#9E9E9E`) | Cuisine : « Lancer la préparation » → `preparing` |
| **En préparation** | `preparing` | `status-preparing` (`#F57C00`) | Cuisine : « Commande prête » → `ready` |
| **Prête** | `ready` | `status-ready` (`#388E3C`) | Caisse / Serveur : « Marquer servie » → `completed` |
| **Servie** | `completed` | `status-completed` (`#1A5C2A`) | État final de service |
| **Annulée** | `cancelled` | `status-cancelled` (`#D32F2F`) | État final (refusée/annulée par Caisse/Gérant, déduite de la note) |

---

## 4. Canaux & Opérateurs de paiement

- **FeexPay** : unique agrégateur Mobile Money utilisé par Juna QResto (même canal que Juna Eats). Opérateurs supportés au Bénin (`+229`, 10 chiffres) : **MTN MoMo**, **Moov Money**, **Celtiis Cash**.
- **Caisse** : règlement physique validé par le personnel via « Marquer payée (caisse) » avec indication du moyen (`Espèces` ou `TPE`).
