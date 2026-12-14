# Charte graphique Juna Eats

Version du 24 novembre 2026. Kit à transmettre au développeur du nouveau produit associé à Juna Eats.

## But et référence

Le nouveau produit conserve le même logo, les mêmes couleurs, la même police et la même famille de composants que Juna Eats. Son contenu et ses fonctionnalités peuvent changer. Son identité doit rester reconnaissable.

Cette charte décrit le code réellement présent dans la version web à cette date. Les fichiers `tailwind.config.ts`, `app/globals.css` et les composants actuels font référence. L'ancien `WEB_GUIDELINE.md` contient des intentions initiales qui ne correspondent pas toujours à l'interface actuelle, notamment les cartes, les toasts et les champs de formulaire.

Les recommandations ajoutées ici sont indiquées comme telles. Le kit est autonome pour les logos, les couleurs, les exemples et la documentation. La police chargée depuis Google Fonts nécessite une connexion Internet. Il ne contient aucune configuration backend ni aucun secret.

## Contenu du dossier

| Élément | Utilisation |
| --- | --- |
| `apercu.html` | Ouvrir dans un navigateur pour voir la palette, les logos, les boutons, les champs et une carte |
| `logos/` | Images originales du dépôt, sans transformation |
| `icones/` | Favicon et icônes de l'application |
| `photos-exemples/` | Trois images alimentaires du site pour illustrer le style |
| `tokens/design-tokens.json` | Valeurs réutilisables, indépendantes du framework |
| `tokens/variables.css` | Variables CSS prêtes à importer |
| `polices/README.md` | Chargement de la police et limites du kit |
| `sources/` | Copies datées des composants et de la configuration actuels |
| `manifest-assets.json` | Dimensions et empreintes SHA-256 des fichiers visuels fournis |

## 1. Logo

`juna-logo.png` est le seul logo officiel actuel de Juna Eats. Les anciennes variantes ont été retirées et ne doivent plus être utilisées.

- `logos/juna-logo.png` : version carrée 500 × 500 px utilisée dans la navigation web, affichée dans un cadre de 40 × 40 px avec `object-fit: contain`.
- Les fichiers fournis sont des PNG. Aucun original SVG n'est disponible dans les ressources publiques examinées. Ne pas présenter une vectorisation reconstruite comme un original.

Conserver les proportions, les couleurs et les éléments du dessin. Ne pas étirer, recadrer, recolorer ou ajouter un effet au logo. L'orange et le vert des pixels du logo peuvent différer des couleurs des composants : conserver les images telles quelles.

Recommandation pour le nouveau produit : laisser autour du dessin visible une marge libre d'au moins un quart de sa hauteur. Cette marge est une proposition de cohérence, pas une mesure officielle trouvée dans le dépôt. Afficher le nom du nouveau produit séparément, sans modifier le dessin Juna.

## 2. Couleurs

Le vert porte la navigation, les actions courantes, les liens et les sélections. L'orange attire l'attention sur les prix, l'abonnement et les favoris sélectionnés. Les pages restent claires : fond gris très léger, cartes blanches et textes foncés.

| Token | Couleur |
| --- | --- |
| `primary` | `#1A5C2A` |
| `primary-light` | `#2E7D40` |
| `primary-dark` | `#0F3D1A` |
| `primary-surface` | `#EEF5F0` |
| `accent` | `#F4521E` |
| `background` | `#F7F7F7` |
| `surface` | `#FFFFFF` |
| `surface-grey` | `#F0F0F0` |
| `text-primary` | `#1A1A1A` |
| `text-secondary` | `#6B6B6B` |
| `text-light` | `#AAAAAA` |
| `text-on-primary` | `#FFFFFF` |
| `border` | `#E0E0E0` |
| `divider` | `#F0F0F0` |
| `success` | `#2E7D32` |
| `error` | `#D32F2F` |
| `warning` | `#F9A825` |
| `info` | `#0277BD` |
| `status-pending` | `#9E9E9E` |
| `status-confirmed` | `#1565C0` |
| `status-preparing` | `#F57C00` |
| `status-ready` | `#388E3C` |
| `status-delivering` | `#F57C00` |
| `status-delivered` | `#1A5C2A` |
| `status-completed` | `#1A5C2A` |
| `status-cancelled` | `#D32F2F` |

`primary-light` est le vert de survol et `primary-dark` le vert profond. `primary-surface` sert aux surfaces sélectionnées et aux accents discrets. Les couleurs `status-*` sont disponibles dans Tailwind ; leur présence ne définit pas les statuts métier du nouveau produit.

Ne pas remplacer systématiquement l'orange par du rouge pour les favoris. La sélection de Juna Eats utilise `accent` : `#F4521E`. Ne pas introduire une palette sombre complète sans travail dédié : le web actuel est principalement clair.

## 3. Typographie

Police : **Plus Jakarta Sans**, avec repli `sans-serif`. Graisses chargées : 400, 500, 600 et 700. Voir `polices/README.md` pour l'import exact.

| Style actuel | Taille | Graisse |
| --- | --- | --- |
| `display-large` | 32 px | 700 |
| `display-medium` | 28 px | 700 |
| `headline-large` | 24 px | 600 |
| `headline-medium` | 20 px | 600 |
| `title-large` | 18 px | 600 |
| `title-medium` | 16 px | 500 |
| `body-large` | 16 px | 400 |
| `body-medium` | 14 px | 400 |
| `body-small` | 12 px | 400 |
| `label-large` | 14 px | 600 |
| `label-small` | 11 px | 500 |

Titres courts, corps de texte aéré, labels visibles. Les descriptions utilisent souvent un interligne généreux (`leading-relaxed`). Les noms longs doivent pouvoir revenir à la ligne et casser un mot si nécessaire ; ne pas laisser un nom déborder d'une carte.

## 4. Espacements, formes et relief

- Espacements : 4, 8, 12, 16, 24, 32 et 48 px.
- Rayons nommés : 8, 12, 16, 24 px ; pilules à 9999 px.
- Attention : dans ce Tailwind, `rounded-lg` correspond à 16 px, pas au rayon par défaut d'une installation vierge.
- Ombre légère : `0 1px 3px rgba(0,0,0,0.08)`.
- Ombre moyenne : `0 4px 12px rgba(0,0,0,0.10)`.
- Ombre forte : `0 8px 24px rgba(0,0,0,0.12)`.
- Les cartes d'abonnement utilisent une exception précise : rayon de 18 px, bordure `#E8ECE6`, ombre `0 4px 18px rgba(26,92,42,0.04)`.

Privilégier un relief discret et des séparateurs fins. Éviter les grands espaces vides artificiels entre le nom, le prestataire et le prix.

## 5. Structure et adaptation aux écrans

Contenu centré avec largeur maximale de 1280 px, navigation haute de 64 px, largeur de sidebar de 260 px lorsque cette structure s'applique. La navigation web utilise des marges horizontales de 24 px.

Les cartes de l'exploration doivent rester en grille et les titres lisibles. Les points de rupture se vérifient par page ; ne pas imposer l'ancienne règle générique « une colonne sur tout mobile ». La carte Explorer prépare des images pour deux colonnes sous 900 px, trois sous 1200 px puis quatre, avec une image 4:3 sur petit écran et 16:10 à partir de `sm`.

Recommandation pour le nouveau produit : vérifier le rendu à 360, 390, 768, 1024 et 1440 px. Centrer les grilles, prévoir `min-width: 0` et permettre les retours à la ligne. Les boutons d'action principaux doivent rester faciles à lire et à toucher.

## 6. Boutons et liens

Le composant actuel utilise une graisse 600, un rayon de 16 px, un espace de 8 px entre icône et texte et une transition de 200 ms.

| Variante | Aspect |
| --- | --- |
| primary | Fond vert, texte blanc, survol vert clair |
| secondary | Fond vert pâle, texte vert |
| outline | Bordure et texte verts, survol vert pâle |
| ghost | Texte vert sans fond permanent |
| danger | Fond rouge pour une action destructive |
| accent | Fond orange, texte blanc, survol à 90 % d'opacité |

Tailles : petit 32 px de haut avec 12 px de marge horizontale ; moyen 40 px et 16 px ; grand 48 px et 24 px. Texte de 14 px pour petit et moyen, 16 px pour grand. En chargement, le bouton est désactivé et contient un indicateur. Un bouton désactivé est à 50 % d'opacité. Le focus est visible avec un anneau de 2 px et un décalage de 2 px.

Les hauteurs 32 et 40 px sont des valeurs existantes. Recommandation tactile : prévoir une zone interactive d'au moins 44 × 44 px pour les actions isolées sur mobile.

## 7. Champs, badges et états

Champs actuels : label au-dessus, hauteur de 44 px, fond blanc, rayon de 16 px, bordure `border`, texte de 14 px. Les icônes se placent à gauche ou à droite. Le focus devient vert, une erreur devient rouge avec un message sous le champ. Un champ désactivé reçoit un fond gris clair. La sélection de ville emploie aussi des champs gris clair et des puces sélectionnées en vert pâle.

Badges : forme pilule, taille de texte 12 px, graisse 500, marges horizontales de 10 px et verticales de 2 px. Associer une couleur à un libellé : la couleur seule ne suffit pas à expliquer un statut. Les variantes actuelles incluent succès, erreur, avertissement, information, gris et contour.

Prévoir les états chargement, vide, erreur, succès et désactivé. Les squelettes reprennent les volumes du contenu. Les erreurs doivent expliquer quoi faire ensuite. Un visiteur n'ayant jamais été connecté ne doit pas voir « Session expirée ».

## 8. Cartes et images

Carte d'abonnement actuelle : photo en haut avec `object-fit: cover`, badge de durée en haut à gauche, un cœur en haut à droite dans un cercle blanc presque opaque. Le titre et le nom du prestataire tiennent chacun sur deux lignes maximum. Le badge vérifié reste visible à côté du nom.

Le prix est orange et accompagné de « pour toute la durée » de l'autre côté. Un séparateur discret distingue le prix des informations. Sur la variante Explorer, le pied de carte s'aligne en bas, sans imposer un vide disproportionné.

Sur le détail, un seul cœur se trouve en haut à droite de la photo principale. Les suggestions de cette page n'en affichent pas. La mise en favori répond immédiatement, puis revient à son état précédent avec un message si l'API échoue. Ce comportement est une référence d'interaction, pas une API fournie par ce kit.

Photos : aliments bien visibles, lumière naturelle, cadrage propre. Les trois fichiers fournis illustrent le style actuel. Leur présence dans le dépôt ne constitue pas une licence indépendante pour des campagnes externes ; vérifier les droits selon l'usage prévu.

## 9. Icônes, animations et notifications

Le web utilise principalement des SVG directement intégrés aux composants. Il n'impose pas de bibliothèque d'icônes tierce. Garder un dessin simple et cohérent, généralement de 16 à 24 px. Le cœur actuel mesure 20 px dans une zone de 40 × 40 px, avec un contour de 1,8 unité.

Animations existantes : apparition 200 ms ; entrée depuis le bas 300 ms avec `cubic-bezier(0.32, 0.72, 0, 1)` ; zoom photo au survol de 1 à 1,03 en 300 ms ; dépôt du cœur en 650 ms avec petit rebond de 350 ms. La carte et le cœur prévoient déjà une réduction de mouvement. Étendre ce respect de `prefers-reduced-motion` aux nouvelles interactions.

Toasts actuels : position haute centrée, durée 3500 ms, fond `#18181B`, texte `#FAFAFA`, taille 14 px et graisse 500, rayon 12 px, marge intérieure 12 × 18 px, largeur maximale 360 px, ombre `0 8px 32px rgba(0,0,0,0.18)`. Icône de succès `#4ADE80`, erreur `#F87171`. Ces couleurs sont des exceptions de notification, pas de nouvelles couleurs principales.

Modales : fond blanc, voile noir à 40 %, flou léger de 2 px dans le choix de ville, panneau centré sur grand écran et feuille venant du bas sur petit écran. Contenu défilant, titre visible, bouton de confirmation accessible. Conserver le focus dans la modale et le rendre au déclencheur à la fermeture.

## 10. Lisibilité et accessibilité

Les valeurs de marque doivent rester exactes, mais toutes les associations ne conviennent pas au petit texte. En calcul sRGB, le blanc sur l'orange `#F4521E` donne environ 3,46:1 et `#AAAAAA` sur blanc environ 2,32:1. Ces couples sont insuffisants pour du texte normal au seuil 4,5:1. Réserver les textes pâles aux éléments non essentiels et choisir une présentation suffisamment contrastée pour les nouvelles interfaces.

Ne pas faire disparaître le focus clavier. Associer explicitement chaque label à son champ avec `for` et `id`. Donner un nom accessible aux boutons d'icône, utiliser `aria-pressed` pour un favori et fournir un texte alternatif utile aux images. Les sources sont des références visuelles : elles ne garantissent pas à elles seules une conformité complète.

## 11. Rédaction dans le produit

Français simple, direct et accueillant. Utiliser des verbes d'action : « Explorer », « Confirmer », « Voir plus », « Réessayer ». Employer « prestataire », « abonnement », « commande », « livraison » et « retrait sur place » lorsque ces notions s'appliquent au nouveau produit.

Pas de long tiret dans les textes : utiliser un tiret simple `-` ou deux-points. Prix lisibles avec séparateurs de milliers et devise explicite. Ne pas afficher un prix sans indiquer ce qu'il couvre. Les textes et fonctionnalités propres à Juna Eats ne sont pas obligatoires dans un autre produit : conserver le style sans inventer de règles métier.

## 12. Intégration et livraison au développeur

1. Lire cette charte et ouvrir `apercu.html`.
2. Copier les logos sans modification.
3. Charger Plus Jakarta Sans et importer `tokens/variables.css`.
4. Reprendre les tokens JSON si une autre stack est utilisée.
5. Si Tailwind 3 est utilisé, adapter la copie de configuration dans `sources/` aux chemins du nouveau projet. Elle ne se copie pas telle quelle dans Tailwind 4.
6. Recréer les composants partagés, puis vérifier les tailles d'écran et les états clavier, chargement et erreur.
7. Vérifier les noms longs, les prix, les images manquantes, le contraste et les actions tactiles.

Les fichiers `.txt` de `sources/` contiennent le code original à titre de référence. Certains dépendent de Next.js, React, Framer Motion, Zustand, des types et des utilitaires de Juna Eats. Ils ne constituent pas une bibliothèque directement installable. Ne pas copier les dépendances d'authentification ou de paiement pour simplement reprendre l'apparence.

Ce dossier est une photographie datée de l'identité actuelle. Si le design de Juna Eats évolue, mettre à jour la charte, les tokens, les copies sources et l'aperçu ensemble.
