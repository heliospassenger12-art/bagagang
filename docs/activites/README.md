# Les dessins des genres d'activité

Un lieu sans photo libre montre le dessin de son genre (escape game, pizzeria, escalade…) : `assets/images/activites/<genre>.webp`
et sa vignette `-mini`. Faits par IA (Higgsfield, modèle Kling Image 4.0, décembre 2026) dans le style de
`assets/images/onboarding/onboarding-1.jpg`, l'image de référence. Kling 4.5 ne fait que des vidéos.

Ce sont des dessins d'ambiance, jamais une image du lieu : l'écran écrit toujours « Illustration ». Une vraie photo passe toujours avant.

Piscine, bibliothèque, centre culturel, centre équestre, domaine viticole et vente à la ferme : une planche de six (Higgsfield, Nano Banana 3),
même style, découpée puis rangée comme les autres.

Sept restaurants et deux spas de plus (31/12, une planche de neuf, Nano Banana 3) : dans les listes en grandes images, les mêmes dessins revenaient trop souvent.

Sorties, concerts et courses (une planche de dix) et sports à voir (une planche de vingt-quatre, `sport…`, gardés en largeur) : même outil, 28/12.

- `scenes.json` : la consigne commune (`style`) et une scène par genre ; `restaurant-2`… = un deuxième dessin du même genre.
- Ranger : `python3 -I docs/activites/installer.py <dossier des png>` (un `<genre>.png` par clé) ; écrit `src/data/kindArt.ts`.
- Quel dessin pour quel lieu : `src/domain/kindDrawing.ts`.
