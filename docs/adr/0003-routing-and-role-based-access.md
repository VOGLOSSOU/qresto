# ADR-0003 : Architecture des routes et contrôle d'accès par rôle

- **Statut :** Accepté
- **Date :** 2026-11-25

## Contexte

L'application web regroupe 4 espaces distincts (1 espace public sans compte pour les clients + 3 espaces authentifiés pour le personnel du restaurant) dans une seule codebase React, sans page vitrine ou écran de démonstration artificiel qui contournerait le vrai parcours produit.

## Décision

1. **Séparation des routes et layouts :**
   - `/` : redirige vers `/login` (ou vers l'espace par défaut du rôle si déjà authentifié). Aucun écran d'accueil démo n'est inséré.
   - `/login` : authentification staff (**email + mot de passe**). En mode mock uniquement (`VITE_USE_MOCKS=true`), des boutons discrets de pré-remplissage des identifiants démo sont affichés pour les 3 rôles (`Cuisine`, `Caisse / Serveur`, `Gérant`).
   - **Espace Client (public, sans compte, layout mobile-first) :**
     - Route canonique : `/r/:slug/t/:tableNumber` (utilisée dans tous les QR codes générés, prête pour le multi-restaurant).
     - Alias de confort : `/table/:tableNumber` redirige automatiquement vers `/r/<slug-par-defaut>/t/:tableNumber` (ex. `/r/chez-awa/t/12`) pour faciliter les tests rapides.
   - **Espace Cuisine (authentifié : `kitchen`, `admin`) :** `/cuisine` (layout écran dédié / tablette, navigation minimaliste, grands contrôles tactiles).
   - **Espace Caisse / Serveur (authentifié : `staff`, `admin`) :** `/salle` (layout tablette / PC caisse, grille temps réel des tables).
   - **Espace Administration (authentifié : `admin`) :** `/admin` avec sous-vues Menu, Tables & QR codes, Personnel, Encaissements (layout desktop/tablette avec navbar 64 px et sidebar 260 px).

2. **Garde de routes & redirections :**
   - Chaque rôle est redirigé après connexion vers son espace par défaut (`kitchen` → `/cuisine`, `staff` → `/salle`, `admin` → `/admin`).
   - Le `Gérant` (`admin`) dispose de liens directs dans sa navigation pour basculer librement vers `/cuisine` et `/salle`.
   - Un visiteur non authentifié accédant à une route protégée est redirigé vers `/login` sans afficher de message « Session expirée » s'il n'a jamais été connecté (règle charte Juna §7).

## Conséquences

- Le parcours de production est fidèlement reproduit dès le mode mock : les clients accèdent via l'URL QR de leur table, et le personnel passe par `/login`.
- La séparation des layouts garantit que l'UI mobile client reste ultra-légère et indépendante de la sidebar d'administration.
