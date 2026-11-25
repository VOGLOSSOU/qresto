# 08: Espace Admin - gestion du personnel et suivi des encaissements du jour

**What to build:** Permettre au **Gérant** d'administrer les comptes du personnel (`Cuisine` et `Caisse / Serveur`) utilisables sur `/login`, et de suivre en temps réel les encaissements de la journée (KPIs clés et liste détaillée des paiements Mobile Money et Caisse).

**Blocked by:** 05: Espace Caisse / Serveur - grille des tables, service, annulations, encaissement et libération ; 06: Espace Admin - layout d'administration, CRUD complet du menu et ruptures temps réel

**Status:** ready-for-agent

- [ ] Dans la section `Personnel`, le Gérant voit la liste des comptes existants (nom, email, rôle `Cuisine` ou `Caisse / Serveur`, statut `Actif` / `Désactivé`).
- [ ] Le Gérant peut créer un nouveau compte personnel (nom, email unique, mot de passe, rôle), modifier un compte existant et activer/désactiver un compte en un clic (avec confirmation avant désactivation).
- [ ] Un compte nouvellement créé peut immédiatement se connecter sur `/login` avec les permissions de son rôle, et un compte désactivé est bloqué à la connexion avec un message clair.
- [ ] Dans la section `Encaissements`, les 4 KPIs du jour se mettent à jour en temps réel : **Total encaissé du jour**, **Détail Mobile Money (FeexPay) vs Caisse**, **Nombre de tables occupées**, et **Montant total restant à encaisser** (tables ouvertes).
- [ ] Un tableau récapitulatif liste tous les encaissements du jour (heure, numéro de table, canal `Mobile Money` / `Caisse - Espèces` / `Caisse - TPE`, montant note, pourboire, montant total, référence) avec un état vide clair s'il n'y a pas encore eu d'encaissement.
- [ ] Des tests d'intégration couvrent le cycle de vie d'un compte personnel (création → connexion, désactivation → refus) et l'exactitude des KPIs d'encaissement après paiements FeexPay et Caisse.
