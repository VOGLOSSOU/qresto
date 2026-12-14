# ADR-0002 : Couche services isolée, mocks temps réel et résilience réseau

- **Statut :** Accepté
- **Date :** 2026-11-25

## Contexte

Le back-end de Juna QResto est développé en parallèle et la documentation des routes API n'est pas encore disponible. Le front-end doit néanmoins permettre de développer, tester et démontrer l'ensemble des flux temps réel (Client → Cuisine → Caisse/Serveur, ruptures de stock Admin → Client, encaissements) dans un même navigateur, puis basculer proprement vers l'API réelle sans réécrire les composants UI.

## Décision

1. **Isolation stricte dans `src/services/` :**
   - Aucun composant React n'appelle directement `fetch`, `localStorage` (hors état purement local comme le brouillon de panier) ou `BroadcastChannel`.
   - Chaque domaine expose une interface TypeScript dédiée (`authService`, `menuService`, `tableService`, `orderService`, `paymentService`, `staffService`, `realtimeService`).
   - Une fabrique/configuration basée sur `VITE_USE_MOCKS` sélectionne l'implémentation `mock/` ou `api/` (prête à être branchée dès réception du contrat API).

2. **Simulation temps réel multi-onglets en mode mock :**
   - L'implémentation mock persiste l'état de démonstration dans `localStorage` sous une clé versionnée.
   - Toute mutation émet un événement sur un **`BroadcastChannel`** partagé (`juna-qresto-realtime`) et écoute l'événement `storage` en secours.
   - Les écrans Client, Cuisine, Caisse/Serveur et Admin ouverts dans des onglets séparés reçoivent instantanément les nouvelles commandes, changements de statut, demandes d'addition, paiements et bascules `Disponible` / `Épuisé`.

3. **Upload de photos en mode mock :**
   - `menuService.uploadDishImage(file)` accepte un `File` (prêt pour un `multipart/form-data` en API réelle).
   - En mode mock, l'image est redimensionnée et compressée côté navigateur (Canvas → Data URL JPEG/WebP) pour éviter de saturer le quota `localStorage`.

4. **Latence mock & résilience réseau :**
   - Une latence simulée légère (~150 ms) est appliquée par défaut en mode mock pour vérifier les états de chargement (squelettes), et désactivable (`0 ms`) dans les tests automatisés.
   - Détection centralisée de l'état hors-ligne (`navigator.onLine` + événements `online`/`offline`) et des erreurs de service : affichage d'un bandeau d'état non bloquant avec bouton **« Réessayer »** sur toutes les vues.
   - Le panier client en cours est persisté en `localStorage` (scopé par `slug` + `tableNumber`) pour survivre aux rechargements de page.

## Conséquences

- Le branchement futur du back-end se limite à implémenter les adaptateurs dans `src/services/api/` (REST + WebSocket/SSE) sans toucher aux écrans ni à la logique UI.
- Le flux temps réel complet est testable localement dès le premier jour avec plusieurs onglets côte à côte.
