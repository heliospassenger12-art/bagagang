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
