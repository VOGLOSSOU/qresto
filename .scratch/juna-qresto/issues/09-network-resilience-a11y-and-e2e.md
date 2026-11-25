# 09: Résilience réseau, états UI transverses et vérification accessibilité / responsive

**What to build:** Finaliser la qualité transverse de l'application sur les 4 espaces : gestion centralisée des coupures réseau et erreurs de services (bandeau non bloquant + bouton « Réessayer »), harmonisation des états chargement/vide/erreur, vérifications d'accessibilité et de responsive aux 5 largeurs cibles, et suite de tests d'intégration bout-en-bout couvrant le parcours complet Client → Cuisine → Salle → Admin.

**Blocked by:** 03: Espace Client - « Ma note », pourboire, paiement FeexPay / caisse et reçu numérique ; 04: Espace Cuisine - file temps réel, progression 1-tap et alertes ; 05: Espace Caisse / Serveur - grille des tables, service, annulations, encaissement et libération ; 06: Espace Admin - layout d'administration, CRUD complet du menu et ruptures temps réel ; 07: Espace Admin - gestion des tables et impression en lot des codes QR ; 08: Espace Admin - gestion du personnel et suivi des encaissements du jour

**Status:** ready-for-agent

- [ ] Une perte de connexion (`offline`) ou une erreur remontée par la couche `services/` affiche un bandeau d'état non bloquant en haut d'écran avec un bouton « Réessayer » qui relance proprement le chargement ou l'action.
- [ ] Toutes les vues des 4 espaces disposent d'états squelette (chargement), vide, erreur avec action corrective et désactivé conformes à la charte Juna (aucun texte de jargon, aucun tiret long, devise FCFA toujours visible).
- [ ] L'audit d'accessibilité est validé : focus clavier visible partout, piège à focus et restitution sur les modales/bottom sheets, labels explicitement liés (`for`/`id`), boutons d'icône nommés (`aria-label`), contraste respecté (pas de petit texte blanc sur `#F4521E` ni `#AAAAAA` sur blanc pour l'essentiel), respect de `prefers-reduced-motion`.
- [ ] Le rendu responsive est vérifié sans débordement horizontal ni troncature cassée sur 360 px, 390 px, 768 px, 1024 px et 1440 px (avec cibles tactiles >= 44 × 44 px sur mobile).
- [ ] Un test d'intégration bout-en-bout complet valide le flux réel sans mock interne : Client commande 2 tournées → Cuisine lance puis termine → Serveur sert (et annule une erreur) → Client règle via FeexPay (ou Caisse) et obtient son reçu → Serveur libère la table → Admin voit l'encaissement dans les KPIs du jour.
- [ ] Le build de production et l'ensemble de la suite de tests passent intégralement au vert.
