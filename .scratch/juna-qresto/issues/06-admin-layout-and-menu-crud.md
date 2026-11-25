# 06: Espace Admin - layout d'administration, CRUD complet du menu et ruptures temps réel

**What to build:** Mettre en place le layout responsive de l'espace **Administration** (`/admin`, navbar 64 px, sidebar 260 px sur desktop / tiroir sur tablette-mobile, largeur max 1280 px, liens vers Cuisine et Salle) et implémenter le CRUD complet du menu (catégories, plats, téléversement photo compressée côté client en mode mock) ainsi que la bascule rapide `Disponible` / `Épuisé` répercutée instantanément côté Client.

**Blocked by:** 02: Espace Client - menu par table (QR), panier local et envoi de tournées

**Status:** ready-for-agent

- [ ] L'espace `/admin` (réservé au rôle `Gérant`) fournit la navigation latérale complète vers les 4 sections Admin (`Menu`, `Tables & QR`, `Personnel`, `Encaissements`) ainsi que des raccourcis directs vers `/cuisine` et `/salle`.
- [ ] Dans la gestion des catégories, le Gérant peut créer, renommer, réordonner (monter/descendre) et supprimer une catégorie (avec garde ou confirmation si elle contient des plats).
- [ ] Dans la gestion des plats, le Gérant peut créer, modifier et supprimer un plat (nom, description courte, prix en FCFA positif, catégorie, photo).
- [ ] Le téléversement d'une photo de plat passe par `menuService.uploadDishImage(file)` : en mode mock, l'image est redimensionnée/compressée côté navigateur en Data URL légère avec aperçu immédiat au format 4:3.
- [ ] Chaque plat dispose d'une bascule en un clic `Disponible` / `Épuisé` qui met immédiatement à jour la disponibilité dans l'espace Client ouvert dans un autre onglet.
- [ ] Tous les formulaires valident les champs requis, affichent les erreurs sous les champs et notifient les actions réussies via les toasts Juna.
- [ ] Des tests d'intégration couvrent le CRUD catégories/plats, la validation de formulaire et la propagation temps réel de la bascule `Disponible` / `Épuisé` côté Client.
