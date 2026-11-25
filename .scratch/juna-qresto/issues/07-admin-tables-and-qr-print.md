# 07: Espace Admin - gestion des tables et impression en lot des codes QR

**What to build:** Permettre au **Gérant** depuis la section `Tables & QR` de l'espace Admin d'ajouter, numéroter et supprimer des tables du restaurant, de visualiser et télécharger le code QR unique de chaque table pointant vers `/r/:slug/t/:tableNumber`, et d'ouvrir une vue d'impression en lot de chevalets prêts à imprimer aux couleurs Juna.

**Blocked by:** 01: Socle projet, Design System Juna, couche services et authentification par rôles ; 06: Espace Admin - layout d'administration, CRUD complet du menu et ruptures temps réel

**Status:** ready-for-agent

- [ ] Le Gérant peut créer une nouvelle table avec numéro unique (validation contre les doublons et valeurs invalides), renommer/renuméroter une table `Libre` et supprimer une table `Libre` après confirmation.
- [ ] La suppression d'une table ayant une session active (`En cours`, `Addition demandée` ou `Payée`) est bloquée avec un message explicatif clair.
- [ ] Chaque table génère automatiquement un code QR pointant vers l'URL complète `/r/:slug/t/:tableNumber` (avec lien cliquable de prévisualisation rapide dans un nouvel onglet).
- [ ] Le Gérant peut télécharger le code QR d'une table au format PNG individuel.
- [ ] Une vue d'impression en lot dédiée (`@media print`, avec sélection de toutes les tables ou d'un sous-ensemble) met en page une grille de chevalets prêts à imprimer contenant : le logo officiel `juna-logo.png`, le nom **Juna QResto**, le nom du restaurant, le numéro de table et le code QR.
- [ ] Des tests d'intégration couvrent la création/suppression de tables (y compris le blocage sur table active), la génération d'URL QR et le déclenchement de l'impression en lot.
