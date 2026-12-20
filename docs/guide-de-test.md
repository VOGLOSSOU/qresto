# Guide de test - Parcours complet QResto

Ce guide explique comment tester QResto de bout en bout : les écrans vus par le client à table, et les trois espaces du personnel (gérant, cuisine, salle). Des comptes de démonstration existent déjà - vous pouvez vous connecter directement avec les identifiants ci-dessous, sans rien créer.

- **Application en ligne** : https://qresto.junaeats.com
- **Restaurant de démonstration** : Chez Awa (slug `chez-awa`)

## Comptes déjà créés

| Rôle | Email | Mot de passe | Accède à |
|---|---|---|---|
| Gérant (admin) | `admin@chez-awa.test` | `motdepasse123` | Menu, tables, personnel, encaissements |
| Cuisine | `cuisine@chez-awa.test` | `motdepasse123` | Écran cuisine uniquement |
| Salle | `salle@chez-awa.test` | `motdepasse123` | Écran salle uniquement |

Le restaurant "Chez Awa" contient déjà une catégorie ("Plats"), deux plats (Riz au gras, Poulet braisé) et trois tables (1, 2, 3). Avant de commencer un nouveau test, vérifiez dans l'espace gérant (*Tables*) qu'une table est bien **Libre** - la table 1 a pu rester occupée après un test précédent. Les tables 2 et 3 sont disponibles par défaut.

Le client (celui qui s'installe à table) n'a besoin d'aucun compte ni d'aucune inscription : il scanne et commande directement.

## Deux façons de tester

**A. Avec le restaurant de démonstration (le plus rapide)** - utilisez directement les comptes ci-dessus, aucune création nécessaire. C'est le chemin recommandé pour une première prise en main.

**B. En créant votre propre restaurant** - utile pour tester l'inscription elle-même et repartir d'une carte vide :
1. Allez sur https://qresto.junaeats.com et cliquez sur **S'inscrire**.
2. Renseignez le nom du restaurant, votre nom, un email et un mot de passe (6 caractères minimum).
3. Vous êtes automatiquement connecté·e en tant que gérant de ce nouveau restaurant, vide (aucun plat, aucune table). Suivez alors le parcours gérant ci-dessous en commençant par créer une catégorie, un plat et une table.

---

## 1. Parcours client (à table)

Aucune connexion requise. C'est l'écran que voit un client assis à une table qui scanne le QR code.

1. Ouvrez `https://qresto.junaeats.com/r/chez-awa/t/2` (table 2 - remplacez `2` par le numéro d'une table libre si besoin). C'est exactement l'URL que contient le QR code réel de cette table.
2. Le menu du restaurant s'affiche : catégories, plats, prix.
3. Ajoutez un ou plusieurs plats au panier (bouton **+** sur un plat). Vous pouvez ajouter une note de cuisine libre (ex. "sans piment").
4. Ouvrez le panier et envoyez la commande en cuisine. Une tournée est créée.
5. **Envoyez une deuxième tournée** : revenez au menu, ajoutez un autre plat, renvoyez. Les deux tournées se cumulent sur la même addition - c'est le principe central de QResto (plusieurs envois, une seule note).
6. Consultez l'addition (bouton note/addition) : vous voyez le détail des tournées et le sous-total.
7. Choisissez un moyen de paiement :
   - **Paiement en caisse** : demandez l'addition, le personnel encaisse depuis l'espace *Salle* (voir §4). C'est le chemin le plus simple pour un test, il ne mobilise pas d'argent réel.
   - **Mobile Money (FeexPay)** : saisissez un numéro béninois réel (+229, 10 chiffres) et validez sur le téléphone correspondant. **Ce paiement est réel** sur l'environnement de production - à n'utiliser que si vous voulez vérifier l'encaissement Mobile Money avec de l'argent réel.
8. Une fois le paiement confirmé, le reçu numérique s'affiche (référence, détail, total, moyen de paiement).
9. Rechargez la page : le reçu reste accessible tant que la table n'a pas été libérée pour un nouveau client.

**Pour tester plusieurs convives à la même table** : ouvrez la même URL (`/r/chez-awa/t/2`) depuis un deuxième téléphone ou un autre onglet. Chaque appareil a son propre panier, mais toutes les tournées envoyées rejoignent la même addition de table.

## 2. Parcours gérant (admin)

1. Allez sur https://qresto.junaeats.com/login et connectez-vous avec `admin@chez-awa.test` / `motdepasse123`.
2. **Menu** (page d'accueil de l'espace gérant) :
   - Créez une catégorie (ex. "Boissons").
   - Créez un plat dans cette catégorie : nom, description, prix, photo.
   - Marquez un plat "Épuisé" puis "Disponible" à nouveau - vérifiez côté client (§1) que le plat épuisé reste visible mais grisé, non commandable.
3. **Tables** (menu *Tables*) :
   - Créez une nouvelle table (numéro libre, ex. 4).
   - Allez dans *Imprimer les QR codes* : chaque table a son propre QR, exportable/imprimable.
   - Essayez de renommer ou supprimer une table **occupée** (ayant une commande en cours) : l'action doit être refusée tant que la table n'est pas libre.
4. **Personnel** (menu *Personnel*) :
   - Créez un compte cuisine ou salle (nom, email, mot de passe, rôle).
   - Désactivez puis réactivez un compte - un compte désactivé ne peut plus se connecter.
5. **Encaissements** (menu *Encaissements*) :
   - Après un ou deux paiements (§1), vérifiez que le total du jour, la répartition Mobile Money / Caisse et le détail des règlements se mettent à jour automatiquement, sans recharger la page.

## 3. Parcours cuisine

1. Connectez-vous sur https://qresto.junaeats.com/login avec `cuisine@chez-awa.test` / `motdepasse123`.
2. Envoyez une commande côté client (§1, étape 4) : elle doit apparaître quasi instantanément sur l'écran cuisine, avec un signal sonore/visuel.
3. Faites avancer la commande : **Reçue → En préparation → Prête**.
4. Vérifiez côté client que le statut de la tournée se met à jour en temps réel, sans recharger la page.

## 4. Parcours salle

1. Connectez-vous sur https://qresto.junaeats.com/login avec `salle@chez-awa.test` / `motdepasse123`.
2. Vous voyez le plan des tables avec leur statut (Libre, En cours, Addition demandée, Payée) et le montant en cours par table.
3. Marquez une commande "Prête" (préparée en cuisine, §3) comme **Servie**.
4. Quand le client demande l'addition (§1, étape 7) : encaissez en caisse (espèces ou TPE) depuis la fiche de la table.
5. Une fois la table payée, **libérez la table** : elle repasse à Libre et devient disponible pour un nouveau client. Revérifiez alors côté client que l'ancien reçu n'est plus proposé par erreur sur une nouvelle visite de cette table.

## 5. Scénario de bout en bout suggéré

Pour voir tout le système fonctionner ensemble, ouvrez trois onglets (ou appareils) en parallèle :

1. **Onglet client** : `https://qresto.junaeats.com/r/chez-awa/t/2`
2. **Onglet cuisine** : connecté en `cuisine@chez-awa.test`
3. **Onglet salle** : connecté en `salle@chez-awa.test`

Déroulé : le client commande → la commande apparaît en cuisine → la cuisine la marque Prête → la salle la marque Servie → le client demande l'addition → la salle encaisse en caisse → la salle libère la table. À chaque étape, les autres onglets se mettent à jour tout seuls, sans rechargement.

## À savoir avant de tester

- Le partage de l'addition entre convives n'existe pas encore : le règlement porte sur la totalité de la note de la table.
- Le lien d'une table (`/r/chez-awa/t/2`) n'est pas accompagné d'un jeton de session : connaître le slug et un numéro de table suffit pour ouvrir cette page, qui que vous soyez. C'est une limite connue, pas un bug.
- Le paiement Mobile Money utilise le vrai service FeexPay en production : un essai avec un vrai numéro mobilise réellement de l'argent. Préférez le paiement en caisse pour un test sans impact financier.
