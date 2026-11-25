# 01: Socle projet, Design System Juna, couche services et authentification par rôles

**What to build:** Initialiser l'application web React + TypeScript (Vite, React Router, Tailwind CSS v3, Vitest + React Testing Library) avec les tokens officiels de la charte Juna (logo officiel Juna, palette claire, *Plus Jakarta Sans*, composants UI partagés), la couche de services isolée (mode mock persisté en stockage local + synchronisation inter-onglets en temps réel + latence configurable), et le parcours complet d'authentification staff par rôles : redirection de la racine `/` vers `/login`, connexion par email et mot de passe (avec boutons discrets de pré-remplissage démo uniquement en mode mock), gardes de routes par rôle (`Cuisine`, `Caisse / Serveur`, `Gérant`) vers les coquilles des espaces staff, navigation inter-espaces pour le `Gérant`, et déconnexion.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] L'application démarre, build sans erreur TypeScript et exécute la suite de tests Vitest + React Testing Library.
- [ ] Les tokens Juna (couleurs, statuts métier, typographie *Plus Jakarta Sans* 400/500/600/700, espacements, rayons avec `rounded-lg = 16px`, ombres) et le logo officiel `juna-logo.png` (sans altération, marge libre >= 1/4 de sa hauteur, texte « Juna QResto » séparé) sont intégrés.
- [ ] Les composants UI partagés conformes à la charte sont disponibles : Boutons (6 variantes, états chargement/désactivé, zone tactile >= 44 × 44 px sur mobile), Champs (label lié, 44 px, focus vert, erreur rouge), Badges pilule (toujours avec libellé explicite), Toasts (haut centré, 3500 ms, `#18181B`), Modale / Bottom sheet (voile 40 %, piège focus clavier), Squelettes et États vides.
- [ ] La couche de services abstraite (`auth`, `menu`, `table`, `order`, `payment`, `staff`, `realtime`) isole totalement le stockage mock (`localStorage` versionné + `BroadcastChannel` + repli `storage`) et prévoit un jeu de données initial réaliste (« Chez Awa », slug `chez-awa`, catégories, plats avec photos 4:3, tables 1 à 12, comptes démo `Cuisine`, `Caisse / Serveur`, `Gérant`).
- [ ] La racine `/` redirige vers `/login` pour un visiteur non authentifié (sans afficher de message « Session expirée »), et vers l'espace par défaut du rôle pour un utilisateur déjà connecté.
- [ ] Sur `/login`, un membre du personnel peut se connecter par email et mot de passe, reçoit un message d'erreur clair si les identifiants sont invalides ou le compte désactivé, et dispose en mode mock de boutons discrets pour pré-remplir les 3 comptes démo.
- [ ] Les gardes de routes redirigent chaque rôle vers son espace autorisé (`/cuisine`, `/salle`, `/admin`), bloquent tout accès non autorisé, permettent au `Gérant` d'accéder aux 3 espaces et offrent une déconnexion fonctionnelle.
- [ ] Des tests unitaires et d'intégration couvrent les utilitaires de base (formatage FCFA `3 500 FCFA`, helpers de validation) et tout le parcours d'authentification et de contrôle d'accès.
