# 02: Espace Client - menu par table (QR), panier local et envoi de tournées

**What to build:** Permettre à un **Client** (sans compte) d'ouvrir le menu de sa table via l'URL canonique `/r/:slug/t/:tableNumber` (ou l'alias de confort `/table/:tableNumber` redirigeant vers le restaurant par défaut), de parcourir les catégories et les plats en ligne sans page de détail produit, d'ajouter ses articles en un clic dans un panier persisté localement, d'y joindre une note courte optionnelle pour la cuisine et d'envoyer une ou plusieurs **Tournées** sur la **Note** ouverte de sa table.

**Blocked by:** 01: Socle projet, Design System Juna, couche services et authentification par rôles

**Status:** ready-for-agent

- [ ] L'ouverture de `/r/:slug/t/:tableNumber` affiche l'en-tête client (logo officiel Juna, nom « Juna QResto », nom du restaurant, numéro de table) et `/table/:tableNumber` redirige vers `/r/chez-awa/t/:tableNumber`.
- [ ] Si le restaurant ou le numéro de table est introuvable, un état d'erreur clair avec action corrective est affiché.
- [ ] La navigation par catégories (pilules cliquables) filtre/affiche les plats correspondants, et l'état de chargement affiche des squelettes reprenant le volume des cartes.
- [ ] Aucune page de détail produit n'existe : sur mobile (< 768 px), chaque plat est affiché en carte compacte horizontale (miniature photo 4:3 à gauche, nom sur 2 lignes max sans débordement, description courte, prix en FCFA en `#F4521E`, action à droite) ; sur tablette/desktop, les cartes passent en grille responsive.
- [ ] Les plats marqués `Épuisé` restent visibles mais grisés avec le badge explicite « Épuisé » et le bouton d'ajout désactivé ; tout changement de disponibilité diffusé en temps réel met à jour la vue sans rechargement.
- [ ] Le bouton « Ajouter » (1 clic) ajoute le plat au panier et se transforme immédiatement en sélecteur `- qty +` sur la carte ; descendre à 0 retire le plat du panier.
- [ ] Une barre fixe en bas d'écran résume le nombre d'articles et le montant total en FCFA du panier en cours, qui est persisté en `localStorage` par couple `(slug, tableNumber)` pour survivre aux rechargements.
- [ ] Le panneau Panier (bottom sheet sur mobile, modale centrée sur desktop) permet d'ajuster les quantités, de saisir une note courte optionnelle pour la cuisine (ex. « Sans piment ») et d'envoyer la tournée via « Envoyer en cuisine ».
- [ ] L'envoi crée une **Tournée** au statut `Nouvelle` sur la **Session de table** (passant une table `Libre` à `En cours`), vide le panier local, affiche un toast de confirmation et autorise l'envoi de tournées supplémentaires sur la même note.
- [ ] Des tests d'intégration couvrent la navigation, les plats épuisés, la persistance du panier et l'envoi multi-tournées.
