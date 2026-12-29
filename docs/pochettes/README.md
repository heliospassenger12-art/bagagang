# Les pochettes du premier choix

Quatre décors et quatre groupes de voyageurs (`assets/images/start/`), faits par IA (Higgsfield, modèle « auto », décembre 2026)
d'après `assets/images/onboarding/onboarding-1.jpg` pour garder les mêmes personnages, le même grain et les mêmes couleurs.
Ce sont des dessins, jamais présentés comme des photos. Aucun texte, logo ou décor d'une marque de cartes à collectionner.

| Pochette | Décor (`…-fond.webp`, 800 × 1200) | Voyageurs (`…-gens.webp`, fond transparent) |
| --- | --- | --- |
| Mon voyage de A à Z | ciel lagon, nuages, billets vierges qui s'envolent | deux amis devant une valise ouverte, billets et clé |
| Je cherche des idées | nuit étoilée, aurore, sommet de la Terre | deux amis sur un avion en papier, longue-vue |
| Mes futurs voyages | matin corail, montgolfières, îles | trois amis qui courent vers nous, valise et billet vierge |
| Mes anciens voyages | mur couleur sable, photos sur un fil, étagère | quatre amis assis autour d'un album photo |

Le 28/12, « J'importe mon voyage » est retirée (l'import est dans la création du voyage) et « Mon voyage de A à Z » prend son image,
préférée par le propriétaire ; l'ancienne (route corail, quatre amis) reste dans l'historique git.

Consignes communes : « Same illustration style as the reference (flat shapes with fine grain texture, soft shading), no text,
no letters, no logo », palette de `src/ui/brand.ts` ; voyageurs demandés sur fond transparent (`background: transparent`).
Le contour blanc d'autocollant est celui de l'image.
Les morceaux qui volent quand la pochette explose (`…-eclats.webp`, `src/features/start/shards.ts`) sont découpés dans ces mêmes
images par `python3 -I docs/pochettes/eclats.py`.
La mer de nuages du haut de l'accueil (`nuages.webp`) est le bas du décor de « Mon voyage de A à Z », fabriquée par `python3 -I docs/pochettes/nuages.py`.
La mise en place (taille, place, couleurs) est dans `src/features/start/packLook.ts`.
