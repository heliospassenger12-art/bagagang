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

## Sources

- **Communes de France** : découpage administratif (INSEE, IGN, La Poste) publié par Etalab, Licence Ouverte 2.0 — paquet npm `@etalab/decoupage-administratif`. Points : Wikidata (code INSEE).
- **Villes du monde** : [GeoNames](https://www.geonames.org/), CC BY 4.0 (`geonames.py`). Noms français : GeoNames et Wikidata (CC0). Cent villes au moins par pays, ou toutes les siennes (micro-États, îles).
- **Lieux** : Wikidata (CC0). Entrent ceux d'un genre connu (`GENRES`), avec un point, une photo, au moins un article, et qui existent encore. « Connu » veut dire « nombre d'articles », jamais « bien noté ».
- **Photos** : Wikimedia Commons, auteur et licence lus un par un. Sans crédit, le lieu n'entre pas.
- **Insolites** : fiches Wikidata qui portent un identifiant de lieu curieux (P7772, CC0), leur phrase française comprise. Jamais le texte ni les images du site d'où vient l'identifiant.
- **Dessins** : planches de vingt villes générées avec Higgsfield (deux crédits la planche), découpées par `planches.py`. Toujours marqués « Illustration ».
- **Fuseaux** : GeoNames. **Noms français et monnaies des pays** : `fuseaux.js` (paquets npm `tz-lookup` et `country-to-currency`), qui écrit `pays.json`.

Jamais de prix, d'horaires ni d'adresse ; pas de restaurants (ils viennent d'OpenStreetMap, dans le catalogue du séjour).

## Refaire

```
export VILLES_CACHE=/chemin/hors/du/projet GEONAMES=/chemin/des/telechargements
python3 -Iu docs/villes/geonames.py
python3 -Iu docs/villes/villes.py
python3 -Iu docs/villes/lieux.py france    # puis europe, puis monde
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
