# 04: Espace Cuisine - file temps réel, progression 1-tap et alertes

**What to build:** Offrir au rôle **Cuisine** (et au **Gérant**) sur `/cuisine` un écran temps réel lisible à distance et optimisé pour tablette tactile permettant de recevoir instantanément les nouvelles tournées, de les faire progresser en un tap (`Nouvelle` → `En préparation` → `Prête`), de suivre les commandes prêtes en attente de service et d'activer/couper un bip sonore d'alerte.

**Blocked by:** 02: Espace Client - menu par table (QR), panier local et envoi de tournées

**Status:** ready-for-agent

- [ ] L'écran `/cuisine` affiche en temps réel les tournées actives triées par ordre chronologique d'arrivée dans 3 sections/colonnes explicites : `Nouvelles`, `En préparation` et `Prêtes - en attente de service`.
- [ ] Chaque carte de tournée affiche lisiblement à distance : numéro de commande, numéro de table mis en évidence, heure d'envoi (et temps écoulé), liste des articles et quantités, et en surbrillance la note client pour la cuisine lorsqu'elle existe.
- [ ] De grands boutons tactiles permettent la progression en un seul tap : « Lancer la préparation » (`Nouvelle` → `En préparation`) puis « Commande prête » (`En préparation` → `Prête`), avec mise à jour immédiate côté Client et côté Caisse / Serveur.
- [ ] Une commande marquée `Prête` reste visible dans la section `Prêtes - en attente de service` jusqu'à ce qu'elle soit marquée `Servie` par la salle.
- [ ] Toute commande marquée `Servie` ou `Annulée` par la salle disparaît automatiquement de l'écran Cuisine en temps réel.
- [ ] L'arrivée d'une nouvelle tournée déclenche un signal visuel et un bip sonore optionnel généré via un utilitaire Web Audio API, contrôlable par un bouton toggle Son activé/coupé dans l'en-tête.
- [ ] Un état vide clair s'affiche lorsqu'aucune commande n'est en cours.
- [ ] Des tests d'intégration couvrent la réception temps réel, la progression 1-tap, la disparition sur `Servie`/`Annulée` et le toggle sonore.
