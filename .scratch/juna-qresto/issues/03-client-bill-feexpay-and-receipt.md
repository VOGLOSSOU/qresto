# 03: Espace Client - « Ma note », pourboire, paiement FeexPay / caisse et reçu numérique

**What to build:** Permettre au **Client** de suivre sa **Note** partagée au niveau de la table en temps réel (toutes les tournées envoyées, leurs statuts et le total cumulé hors tournées annulées), de choisir un pourboire optionnel, de régler l'intégralité de la note soit via le composant dédié **FeexPay** (Mobile Money), soit en demandant à **payer en caisse**, puis de consulter et imprimer son **Reçu numérique** persistant.

**Blocked by:** 02: Espace Client - menu par table (QR), panier local et envoi de tournées

**Status:** ready-for-agent

- [ ] L'écran « Ma note » (accessible depuis le menu client) liste en temps réel toutes les tournées de la session ouverte sur la table (y compris celles envoyées depuis un autre onglet/convive sur la même table) avec leur badge de statut (`Nouvelle`, `En préparation`, `Prête`, `Servie`, `Annulée`), et calcule le sous-total en excluant les tournées `Annulée`.
- [ ] Le sélecteur de pourboire propose `Aucun`, `5 %`, `10 %` et un montant libre en FCFA, et met à jour instantanément le montant total à régler.
- [ ] Le flux Mobile Money est encapsulé dans un composant dédié `FeexPayPayment` : choix de l'opérateur (**MTN MoMo**, **Moov Money**, **Celtiis Cash**), saisie du numéro `+229` validé sur 10 chiffres via un utilitaire dédié (erreur claire sous le champ si invalide), et écran d'attente de confirmation sur téléphone.
- [ ] En mode mock, l'écran d'attente de `FeexPayPayment` inclut un panneau discret de simulation (**Simuler succès**, **Simuler échec**, **Simuler expiration**) permettant de vérifier la bascule vers le reçu en cas de succès et l'écran d'erreur avec « Réessayer » en cas d'échec ou d'expiration.
- [ ] Le bouton « Payer en caisse » passe la table au statut `Addition demandée` en temps réel et informe le client qu'un serveur arrive à sa table ; tant que la table n'est pas `Payée`, le client peut toujours basculer sur FeexPay ou renvoyer une nouvelle tournée (ce qui repasse la table en `En cours`).
- [ ] Dès que la table passe au statut `Payée` (via FeexPay ou encaissement caisse temps réel), l'écran client affiche le **Reçu numérique** complet (référence, restaurant, table, détail des articles, pourboire, canal de paiement, heure, montant total) avec un bouton « Imprimer / Enregistrer en PDF » (`@media print`).
- [ ] Le reçu reste affiché et consultable (stocké localement dans l'onglet client) avec un bouton « Retour au menu » même après que le serveur a libéré la table.
- [ ] Lorsqu'un client accède à une table au statut `Payée` (non encore libérée), un message clair explique l'état de la table et bloque l'envoi de nouvelles commandes jusqu'à libération manuelle.
- [ ] Des tests unitaires (calcul note/pourboire, validation `+229`) et d'intégration (FeexPay succès/échec/expiration, caisse, reçu persistant, blocage table payée) passent.
