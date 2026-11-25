# ADR-0004 : Cycle de vie des tables, commandes, paiement FeexPay et reçu

- **Statut :** Accepté
- **Date :** 2026-11-25

## Contexte

Le cœur métier de Juna QResto repose sur la commande en plusieurs tournées sur une note unique par table, la coordination temps réel entre Salle et Cuisine, et le règlement unique en fin de repas (FeexPay Mobile Money ou Caisse) suivi d'une libération manuelle de la table.

## Décision

1. **Panier local vs Note partagée :**
   - Le **panier** (brouillon) est local à l'appareil du client (`localStorage` par restaurant + table) et peut inclure une **note courte optionnelle pour la cuisine** (ex. « Sans piment ») attachée à la tournée.
   - La **note ouverte** (« Ma note ») est partagée au niveau de la **table** : plusieurs convives scannant le même QR code voient toutes les tournées envoyées sur cette table et le total cumulé.

2. **Cycle de vie d'une Tournée (`Order`) & annulations :**
   - Transitions nominales : `Nouvelle` (`pending`) → `En préparation` (`preparing`) → `Prête` (`ready`) → `Servie` (`completed`).
   - **Écran Cuisine :** affiche les commandes en colonnes/sections (`Nouvelles`, `En préparation`, et `Prêtes (en attente de service)` qui ne se vide qu'une fois la commande marquée `Servie` par la salle). Signal visuel + bip sonore optionnel généré via **Web Audio API** (bouton muet/actif dans l'en-tête). La note client pour la cuisine est mise en évidence sur le ticket.
   - **Annulation / Refus (Caisse / Serveur ou Gérant) :** autorisée sur toute tournée non payée (`pending`, `preparing` ou `ready`), protégée par une **modale de confirmation** (motif court optionnel). La tournée passe à `Annulée` (`cancelled`), est immédiatement déduite du total de la table, disparaît de la file active en cuisine, mais reste visible en historique avec le badge `Annulée`.

3. **Cycle de vie d'une Table (`TableSession`) & encaissement :**
   - Statuts : `Libre` (`free`) → `En cours` (`occupied`) ↔ `Addition demandée` (`bill_requested`) → `Payée` (`paid`) → `Libre` (libération manuelle).
   - Le client peut demander l'addition en caisse (`bill_requested`). Tant que la table n'est pas `paid`, il peut encore changer d'avis pour régler via FeexPay ou envoyer une nouvelle tournée (ce qui repasse la table en `occupied`).
   - La Caisse peut cliquer sur **« Marquer payée (caisse) »** depuis `occupied` **ou** `bill_requested`, en sélectionnant le mode (`Espèces` ou `TPE`).
   - Dès que la table est `paid`, toute nouvelle commande est bloquée côté client jusqu'à ce que le serveur clique manuellement sur **« Libérer la table »** (remise à zéro pour les clients suivants).

4. **Paiement FeexPay & Pourboire :**
   - Le règlement porte toujours sur la **totalité de la note ouverte** (pas de split par convive dans le MVP).
   - Pourboire optionnel : `Aucun`, `5 %`, `10 %`, ou montant libre en FCFA.
   - Le flux Mobile Money est encapsulé dans un composant dédié **`FeexPayPayment`** (opérateurs MTN MoMo, Moov Money, Celtiis Cash ; validation du numéro béninois `+229` à 10 chiffres isolée dans un helper configurable ; écran d'attente de confirmation téléphone).
   - En mode mock, `FeexPayPayment` expose un panneau discret de simulation (**Simuler succès / Simuler échec / Simuler expiration**) pour tester tous les états.

5. **Reçu numérique & impression QR :**
   - Le reçu numérique s'affiche en temps réel côté client après un paiement **FeexPay** comme après un encaissement validé **en caisse**.
   - Il inclut un bouton **« Imprimer / Enregistrer en PDF »** (`@media print`) et reste persisté localement dans l'onglet client (avec un bouton « Retour au menu ») même après la libération de la table par le serveur.
   - Côté Admin, les QR codes de tables sont générés côté client (`qrcode`), téléchargeables en PNG individuel et imprimables en lot via une vue `@media print` dédiée (logo `juna-logo.png`, « Juna QResto », nom du restaurant, numéro de table, QR code).

## Conséquences

- Les règles d'état sont explicites et sans ambiguïté entre les 4 espaces, ce qui simplifie l'écriture des spécifications, des tests unitaires de la machine à états et le futur contrat API avec le back-end.
- L'encapsulation de FeexPay dans un composant dédié garantit une intégration SDK/API propre dès la réception des identifiants FeexPay.
