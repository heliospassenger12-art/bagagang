# Toutes les villes, et que faire autour

Une destination écrite à la main doit être reconnue, et proposer tout de suite quelque chose à faire. Rien n'est écrit de mémoire.

| Fichier de l'app | Contenu | Script |
| --- | --- | --- |
| `public/villes/<ab>.json` | toutes les communes de France, et les villes du monde de plus de 1 000 habitants, par leurs deux premières lettres | `villes.py` |
| `src/data/townCountries.ts` | nom français, fuseau et monnaie de chaque pays | `villes.py` |
| `public/lieux/<lat>_<lon>.json` | lieux connus avec photo créditée, une case d'un degré par fichier | `lieux.py`, puis `ranger.py` |
| `src/data/sightTiles.ts` | les cases qui ont un fichier | `ranger.py` |
| `public/pays/<PAYS>.json`, `monde.json`, `monde-<continent>.json`, `pays.json` | les pages de « Je cherche des idées » : grandes villes, incontournables, insolites, tops | `grandes.py`, `insolites.py`, `pays.py` |
| `public/villes-dessins/*.webp`, `src/data/townArt.ts` | le dessin des vingt plus grandes villes de chaque pays, et les 200 plus grandes villes de France avec 52 villes de vacances (`france.json`) | `grandes.py`, `planches.py` |

## Les noms partagés

`python3 -I docs/villes/doublons.py` compte les villes de même nom dans `public/villes/` (`--liste` les écrit toutes). Au 31 décembre 2026 : 25 044 noms
portés par plusieurs villes, dont 8 336 dans plusieurs pays. La règle est dans `.claude/rules/ouverture-creation.md`, son contrôle dans
`src/services/townTwins.test.ts`.

## Restos, loisirs, marchés : toute la France

| Fichier de l'app | Contenu | Script |
| --- | --- | --- |
| `public/france/index.json` | date du relevé, cases relevées, fichiers qui existent | `scripts/stay/france.mjs` |
| `public/france/sorties/<case>.json` | visites, loisirs, stades, sensations, aires de jeux, guides | id. |
| `public/france/table/<case>.json` | restos et commerces utiles | id. |

```
export FRANCE_CACHE=/chemin/hors/du/projet
node scripts/stay/france.mjs relever      # une heure environ, relançable ; deux demandes à la fois au plus
node scripts/stay/france.mjs ranger       # écrit public/france
node scripts/stay/verifier.mjs france     # ce que trouve chaque commune de plus de 1 000 habitants
```

Données © les contributeurs d'OpenStreetMap (ODbL), telles qu'écrites dans la carte : ni note, ni prix, et un horaire peut être ancien. Le relevé
utilise les étiquettes et la lecture de l'app (`src/domain/places.ts`) ; il se refait de temps en temps, rien n'est automatique.

## Restos, loisirs, marchés : le reste du monde

`public/monde/` a le même format que `public/france/`, par cases de 4 degrés. Hors du projet, dans un dossier de travail d'environ 5 Go :

```
g++ -O2 -o planete docs/villes/monde/planete.cpp -lz   # paquet libosmium2-dev
python3 -Iu lire.py        # lit la planète officielle en flux (97 Go passent, rien n'est gardé en entier) ; vingt minutes, relançable
python3 -Iu joindre.py     # un point par lieu : geo/ et places.jsonl
MONDE_GEO=…/geo node scripts/stay/monde.mjs mesurer    # la taille, sans rien écrire
MONDE_GEO=…/geo node scripts/stay/monde.mjs            # écrit public/monde
node scripts/stay/pays.mjs                             # de quel pays est ce point (« Plats typiques »)
node scripts/stay/verifier.mjs monde 1000 25           # ce que trouve une ville sur 25
```

Dans un quartier très dense, seuls les lieux les mieux décrits restent (`DENSE` dans `monde.mjs`). Là où peu de bénévoles dessinent la carte
(campagnes d'Inde, de Chine, d'Afrique de l'Ouest…), une ville peut n'avoir presque rien : l'app ne l'invente pas.

## Sources

- **Communes de France** : découpage administratif (INSEE, IGN, La Poste) publié par Etalab, Licence Ouverte 2.0 — paquet npm `@etalab/decoupage-administratif`. Points : Wikidata (code INSEE).
- **Villes du monde** : [GeoNames](https://www.geonames.org/), CC BY 4.0 (`geonames.py`). Noms français : GeoNames et Wikidata (CC0). Cent villes au moins par pays, ou toutes les siennes (micro-États, îles).
- **Villes du monde que GeoNames n'a pas** : Wikidata (CC0, `monde/habites.py`) puis © les contributeurs d'OpenStreetMap (ODbL, `places.jsonl`),
  triées et dédoublonnées par `monde/autres.py`, qui écrit `autres.json` pour `villes.py`. Leur région n'est écrite que si les dix villes voisines disent la même.
- **Lieux** : Wikidata (CC0). Entrent ceux d'un genre connu (`GENRES`), avec un point, une photo, au moins un article, et qui existent encore. « Connu » vient de la popularité mesurée (`docs/popularite/`), jamais « bien noté ».
- **Lieux des guides de voyage** (`guides.py`) : ce que deux éditions de Wikivoyage citent et que `lieux.py` n'a pas, faute d'une nature dans sa liste (Grand Central, Lombard Street, la Recoleta, le Capitole) ; ils entrent toujours. Une ville entière n'est jamais un lieu, même si sa fiche dit aussi « quartier » ou « station balnéaire » (`VILLES`).
- **`centres.json`** (tenu à la main) : point central relu d'une ville que GeoNames pose loin de ce qu'on y visite ; lu par `villes.py`.
- **`celebres.json`** (tenu à la main, lu par `villes.py`) : `premieres` = la ville à laquelle on pense d'abord malgré un homonyme plus grand (Queenstown en Nouvelle-Zélande, Bonifacio en Corse ; marquée « * » dans le fichier, `Town.first`), `noms` = autres écritures (« Taormine »), `villes` = lieux de vacances absents de GeoNames, point Wikidata (Flåm, Fremantle). Les homonymes restent proposés. Une lettre qu'un clavier français n'a pas (ı, ł, ø…) se cherche aussi sans elle (`typed`).
- **`iles.py`** (après `ranger.py`) : taille des îles (Wikidata, P2046) → `src/data/islandReach.ts` ; l'île où l'on dort n'est pas proposée comme visite.
- **`connus.json`** (tenu à la main) : lieux très connus dont la fiche est mal rangée (`lieux` : nature et nom), et fiches à écarter (`ecartes`, avec la raison).
- **Deuxième photo** : quand la photo de la fiche n'a pas d'auteur ou de licence, `ranger.py` essaie celle de l'article.
- **Photos** : Wikimedia Commons, auteur et licence lus un par un. Sans crédit, le lieu n'entre pas.
- **Insolites** : fiches Wikidata qui portent un identifiant de lieu curieux (P7772, CC0), leur phrase française comprise. Jamais le texte ni les images du site d'où vient l'identifiant.
- **Dessins** : planches de vingt villes générées avec Higgsfield (deux crédits la planche), découpées par `planches.py`. Toujours marqués « Illustration ». `ajouts.json` : villes ajoutées ensuite, 42 par planche, nouvelles planches toujours à la FIN (`planches.py ajouter`).
- **Fuseaux** : GeoNames. **Noms français et monnaies des pays** : `fuseaux.js` (paquets npm `tz-lookup` et `country-to-currency`), qui écrit `pays.json`.

Jamais de prix, d'horaires ni d'adresse ; pas de restaurants (ils viennent d'OpenStreetMap, dans le catalogue du séjour).

## Refaire

```
export VILLES_CACHE=/chemin/hors/du/projet GEONAMES=/chemin/des/telechargements
python3 -Iu docs/villes/geonames.py
python3 -Iu docs/villes/villes.py
python3 -Iu docs/villes/lieux.py france    # puis europe, amerique (le continent ENTIER, case par case), monde
python3 -Iu docs/villes/guides.py          # puis docs/popularite/popularite.py
python3 -Iu docs/villes/insolites.py
python3 -Iu docs/villes/grandes.py
python3 -Iu docs/villes/pays.py choisir    # les photos à créditer d'abord
python3 -Iu docs/villes/ranger.py photos   # long : Wikimedia limite le rythme ; les plus connus d'abord ; peut s'arrêter à tout moment
python3 -Iu docs/villes/ranger.py          # écrit public/lieux avec ce qui est déjà crédité
python3 -Iu docs/villes/pays.py            # écrit public/pays
python3 -I  docs/villes/planches.py consignes          # seulement pour refaire des dessins
python3 -I  docs/villes/planches.py couper <dossier>
```

Tout est relançable : chaque réponse est gardée dans `VILLES_CACHE`.

## Ce qui est écarté des pages « à ne pas manquer »

Dans `pays.py` : pays, villes et îles grandes comme un pays, œuvres de musée, îles désertes, lieux de recueillement, disparus ou dangereux (`GRAVE`),
articles traduits en série (`INFLATED`). `NOT_PUSHED` : pays où le ministère français des Affaires étrangères déconseille de voyager, à revoir de
temps en temps ; ils gardent leur page, mais le monde et les continents ne les mettent pas en avant.
