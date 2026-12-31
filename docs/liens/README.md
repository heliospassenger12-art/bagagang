# Les stations de ski et les liens : refaire les fichiers

Deux dossiers GÉNÉRÉS : `public/neige/` (tout ce qui se trouve au pied de chaque station) et `public/liens/` (le site ou le menu des lieux dont la fiche ne
les a pas). Tout vient d'OpenStreetMap (ODbL) et de Wikidata (CC0) : aucun lien n'est deviné.

Une seule lecture du fichier officiel de la planète (97 Go lus en flux, environ 30 min, 5 Go de disque) suffit pour les deux. `D` = un dossier hors du dépôt.

```bash
mkdir -p $D/planete/out && cp docs/villes/monde/{lire,joindre}.py $D/planete/
g++ -O3 -std=c++17 -DSTATIONS -w -o $D/planete/planete docs/villes/monde/planete.cpp -lz
export NEIGE_CACHE=$D/neige LIENS=$D
node scripts/stay/stations.mjs cellules $D/planete/cellules.bin   # où sont les stations
(cd $D/planete && python3 -I lire.py && python3 -I joindre.py)
node scripts/stay/stations.mjs planete $D/planete/geo 2026-12-21  # la date du fichier de la planète
node scripts/stay/stations.mjs ranger                             # public/neige/
node scripts/stay/liens.mjs fiches
python3 -I docs/liens/wikidata.py $D/fiches.json $D/p856.jsonl     # une demi-heure, relançable
node scripts/stay/liens.mjs marques
python3 -I docs/liens/wikidata.py $D/marques.json $D/marques.jsonl
node scripts/stay/liens.mjs ranger                                # public/liens/
```

Une station isolée se relève aussi seule : `node scripts/stay/stations.mjs relever Q…` (serveur public, une demande à la fois). Ne pas relever
toutes les stations ainsi : le serveur finit par tout refuser (31/12).

## `main.json`, tenu à la main

`{ "n1425745045": { "nom", "site", "menu", "table", "source", "vu" } }` : le site, la page du menu ou la reconnaissance (« bouchon » : liste du label Les
Bouchons Lyonnais ; « winstub » : office de tourisme, Michelin, Gault&Millau) d'un lieu d'OpenStreetMap, avec la page qui le dit. Jamais deviné d'après
le nom. Les sites ont été relevés dans des résultats de recherche (31/12/2026), sans pouvoir les ouvrir d'ici. Puis `node scripts/stay/adresses.mjs main`.
