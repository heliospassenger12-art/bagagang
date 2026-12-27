# Les affiches de « Où partir ? »

Dix illustrations (`assets/images/envies/<envie>.webp`, et leur vignette `-mini`), faites par IA (Higgsfield, décembre 2026) dans le
style de `assets/images/onboarding/onboarding-1.jpg`. Ce sont des dessins de lieux INVENTÉS : jamais présentés comme des photos,
l'écran le dit derrière le « i ». Les vraies photos, créditées, sont sur les cartes des destinations.

Consignes communes : même style que la référence, portrait 3:4, ciel calme dans le tiers du haut (le titre s'y pose), petits
voyageurs, avion en papier, aucun texte ni logo ; une dominante de couleur par envie.

Ranger les images : `python3 -I docs/envies/installer.py <dossier des png>` (0.png à 9.png, ordre d'`ENVIES`). Le script donne la
couleur du haut du ciel, à reporter dans `src/ui/envieColors.ts` (`sky`) ; `deep` et `pop` sont choisies à la main, leur contraste
est vérifié par `envieColors.test.ts`.
