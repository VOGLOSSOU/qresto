# ADR-0001 : Stack front-end, charte Juna et ergonomie du menu client

- **Statut :** Accepté
- **Date :** 2026-11-25

## Contexte

Juna QResto est une application 100 % Web (React) mobile-first côté client et responsive (tablette/desktop) côté restaurateur. Le back-end étant développé séparément par un associé, le front-end doit pouvoir avancer en autonomie tout en respectant strictement la charte graphique Juna (`docs/charte-graphique.md`, `docs/design-tokens.json`, `docs/variables.css`, `docs/juna-logo.png`).

De plus, l'ergonomie du menu client doit combiner deux exigences :
- Le cahier des charges impose une photo 4:3 par plat, le prix en `#F4521E`, et des actions en 1 clic.
- Le wireframe de référence ergonomique (`docs/wireframe-ergonomie-ONLY.pdf`) impose un parcours ultra-rapide sans page de détail produit, où plusieurs plats restent visibles d'un coup sur mobile.

## Décision

1. **Stack technique :**
   - **Vite + React 19 + TypeScript** (SPA légère et rapide).
   - **React Router** pour le routage des 4 espaces.
   - **Tailwind CSS v3** configuré avec les tokens Juna (notamment `rounded-lg = 16px`, palette officielle, typographie *Plus Jakarta Sans* graisses 400/500/600/700, ombres et espacements) + import direct de `variables.css`.
   - **Vitest + React Testing Library** pour les tests unitaires et d'intégration front-end.
   - **Gestionnaire de paquets :** `npm`.

2. **Fidélité stricte à la charte Juna :**
   - Utilisation exclusive de `juna-logo.png` (sans déformation, recoloration ni effet, marge libre >= 1/4 de sa hauteur), avec le nom **Juna QResto** affiché séparément.
   - Thème clair uniquement (`#F7F7F7` fond, `#FFFFFF` cartes, `#1A5C2A` primaire, `#F4521E` accent prix).
   - Accessibilité : zones tactiles >= 44 × 44 px sur mobile, pas de petit texte blanc sur `#F4521E` ni `#AAAAAA` pour l'essentiel, badges toujours accompagnés d'un libellé explicite, respect de `prefers-reduced-motion`.
   - Responsive vérifié sur 360 px, 390 px, 768 px, 1024 px et 1440 px (`max-width: 1280px`, navbar 64 px, sidebar 260 px).

3. **Ergonomie de la carte plat côté Client :**
   - **Aucune page de détail produit** : toutes les informations essentielles (photo 4:3, nom sur 2 lignes max, description courte, prix en FCFA) sont affichées directement dans la liste/grille du menu.
   - **Sur mobile (< 768 px)** : format **carte compacte horizontale** (miniature photo 4:3 à gauche, informations au centre/droite, et action en 1 clic : bouton « Ajouter » qui se transforme sur place en sélecteur `- 1 +` dès que la quantité >= 1) pour afficher plusieurs plats simultanément sans scroll excessif.
   - **Sur tablette / desktop** : grille responsive de cartes avec photo 4:3.
   - Les articles `Épuisé` restent visibles mais grisés avec le bouton d'ajout désactivé.

## Conséquences

- Tailwind v3 permet de réutiliser fidèlement les conventions de la charte Juna sans friction de migration v4.
- L'absence de page de détail et le format horizontal compact sur mobile maximisent la vitesse de commande en salle.
- Tous les composants UI partagés (Boutons, Champs, Badges, Toasts, Modales/Bottom Sheets, Squelettes) seront construits une fois dans `src/components/ui/` conformément aux tokens Juna.
