# La Terre en 3D : d'où vient ce qu'on voit

Le moteur est dans `src/earth/` (il ne connaît rien de l'app) ; `npm run earth` le fabrique dans `public/earth/`.
Rien ici ne demande de clé ni de compte.

| Ce qu'on voit | Source | Licence |
|---|---|---|
| Rues, parcs, eau, noms, immeubles hors de France | OpenFreeMap (données OpenStreetMap) | ODbL, « OpenFreeMap © OpenMapTiles Data from OpenStreetMap » |
| Immeubles en France (hauteurs mesurées) | IGN, PLAN.IGN | Licence Ouverte, « © IGN » |
| Relief | Mapterhorn | « © Mapterhorn » |
| Photos du ciel : France | IGN, photographies aériennes | Licence Ouverte, « © IGN » |
| Photos du ciel : le reste du monde | EOxCloudless 2016 | CC BY 4.0. Les années 2018 et suivantes INTERDISENT l'usage commercial : ne jamais les prendre |
| La Terre vue de loin, ses lumières, ses nuages | NASA GIBS (Blue Marble, Black Marble, VIIRS) | Domaine public, citer la NASA |
| Contours des côtes et profondeur des mers | Natural Earth ; tuiles d'altitude « terrarium » | Domaine public |
| Lettres géantes | Fredoka | OFL |
| Icônes des épingles | Ionicons | MIT |
| Avion, train, autocar, voiture et bateau en 3D | Dessinés pour BagaGang avec Higgsfield (`docs/vehicules/README.md`) | Conditions de Higgsfield |

Ce qui est DESSINÉ, donc à ne jamais présenter comme vrai : arbres, couleurs des toits et des façades, volets, clochers.
Une hauteur d'immeuble absente d'OpenStreetMap est estimée d'après les voisins.

Un trajet ou une ligne de tram ne doit jamais disparaître derrière un immeuble : `src/earth/trace.ts` le redessine, léger, par-dessus
la ville (à moins de 7 km de l'endroit regardé, posé sur le relief).

## Fluidité : ce qui a été mesuré (31/12/2026)

Navigateur Chrome sans carte graphique, processeur ralenti quatre fois, médiane de trois passages, temps de dessin de plusieurs images.
Ce n'est PAS un iPhone : les pourcentages comparent deux versions entre elles, ils ne disent pas combien d'images par seconde voit un vrai téléphone.

| Vue | Points envoyés par série | Temps de dessin |
|---|---|---|
| Ville, au niveau des rues | 4,4 millions → 1,5 | − 27 % |
| Ville, vue de plus haut | 2,9 → 1,1 | − 25 % |
| Montagne | 1,5 → 0,4 | − 35 % |
| Carte avec épingles | 1,6 → 0,6 | − 21 % |
| À bord : train | 2,0 → 1,0 | − 7 % |
| À bord : autocar | 1,9 → 0,9 | − 12 % |
| À bord : voiture | 1,9 → 0,9 | − 3 % |
| À bord : train sous la neige | 2,0 → 1,0 | − 11 % |
| À bord : bateau | inchangé | − 15 % (− 3 % à une première mesure) |
| À bord : avion, globe, vue d'un pays | inchangé | pas de différence sûre |

Gardé : immeubles et paysage hors de l'image jamais envoyés ; ciel peint en dernier, seulement là où il se voit ; relief en 64 mailles au lieu de 128.
Image : identique au point près « À bord » (quatre angles) ; sur les cartes, le relief déplace environ 1 à 2 % des points, sans différence visible à l'œil.
Regardé et laissé : le reste du temps de calcul des cartes est celui de MapLibre ; notre code en fait environ 8 %.

## Fichiers fabriqués (ne pas les modifier à la main)

- `src/earth/city/france.ts` : contour de la France pour savoir où l'IGN répond (`france.py`).
- `src/earth/letters/glyphs.ts` : contours des lettres (`lettres.py`).
- `src/earth/icons.ts` et `public/earth/fonts/icones.woff2` : les icônes utiles seulement (`icones.py`).
- `public/earth/puffs/` : bouffées de nuage du vol (`bouffees.py`).
- `public/earth/globe/` : la « peau » de la Terre, jour et nuit (`peau/`, dans l'ordre des numéros, depuis un dossier vide ;
  `ne/` = `ne_10m_land`, `ne_10m_minor_islands` et `ne_10m_lakes` de Natural Earth, en GeoJSON).
- `assets/images/earth/` : la Terre immobile montrée pendant le chargement, et la vue de Bordeaux de la carte « En direct »
  (`scripts/earth/affiches.cjs`).
- `public/earth/vehicles/` : les véhicules en 3D (`docs/vehicules/fabriquer.cjs`).
- `public/earth/*.js`, `version.json` : le moteur du site (`npm run earth`).
- `assets/earth/page.html` : la page que l'app iPhone emporte avec elle, avec tout le code du moteur dedans (`npm run earth`,
  depuis `scripts/earth/page.html`, écrite à la main).
