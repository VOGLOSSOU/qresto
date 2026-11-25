# 05: Espace Caisse / Serveur - grille des tables, service, annulations, encaissement et libération

**What to build:** Offrir au rôle **Caisse / Serveur** (et au **Gérant**) sur `/salle` un tableau de bord temps réel de la salle permettant de suivre toutes les tables et leurs montants, de servir les tournées prêtes, d'annuler/refuser les anomalies avec confirmation, d'encaisser en caisse (`Espèces` ou `TPE`) et de libérer manuellement chaque table une fois débarrassée.

**Blocked by:** 03: Espace Client - « Ma note », pourboire, paiement FeexPay / caisse et reçu numérique ; 04: Espace Cuisine - file temps réel, progression 1-tap et alertes

**Status:** ready-for-agent

- [ ] L'écran `/salle` affiche en temps réel la grille de toutes les tables du restaurant avec leur numéro, leur badge de statut explicite (`Libre`, `En cours`, `Addition demandée`, `Payée`), le nombre de tournées prêtes à servir et le montant en cours en FCFA.
- [ ] Les tables au statut `Addition demandée` et celles ayant au moins une tournée `Prête` bénéficient d'une mise en évidence visuelle prioritaire (et d'un filtre rapide par statut).
- [ ] Cliquer sur une table ouvre son panneau de détail affichant l'historique complet de ses tournées (y compris annulées), leurs statuts temps réel et le total cumulé.
- [ ] Sur une tournée au statut `Prête`, le bouton « Marquer servie » la passe à `Servie`, mettant à jour en temps réel l'écran Client et retirant le ticket de la colonne `Prêtes` en Cuisine.
- [ ] Sur toute tournée non payée (`Nouvelle`, `En préparation`, `Prête`), le bouton « Annuler / Refuser » ouvre une modale de confirmation (avec champ motif court optionnel) ; la confirmation passe la tournée à `Annulée`, la déduit immédiatement du total de la table et la retire de la file Cuisine.
- [ ] Sur une table `En cours` ou `Addition demandée` (avec au moins une tournée non annulée), le bouton « Marquer payée (caisse) » ouvre une confirmation permettant de choisir le mode (`Espèces` ou `TPE`), enregistre l'encaissement, passe la table à `Payée` et déclenche le reçu numérique côté Client.
- [ ] Sur une table `Payée`, le bouton « Libérer la table » (protégé par une confirmation) remet la table à `Libre` en ouvrant une session vierge pour les prochains clients.
- [ ] Des tests unitaires de la machine à états et des tests d'intégration couvrent tous les scénarios de salle (service, annulation, encaissement `Espèces`/`TPE`, libération).
