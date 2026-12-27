# Toutes les villes, et que faire autour

Une destination écrite à la main doit être reconnue, et proposer tout de suite quelque chose à faire. Rien n'est écrit de mémoire.

| Fichier de l'app | Contenu | Script |
| --- | --- | --- |
| `public/villes/<ab>.json` | toutes les communes de France, et les villes du monde de plus de 1 000 habitants, par leurs deux premières lettres | `villes.py` |
| `src/data/townCountries.ts` | nom français, fuseau et monnaie de chaque pays | `villes.py` |
| `public/lieux/<lat>_<lon>.json` | lieux connus avec photo créditée, une case d'un degré par fichier | `lieux.py`, puis `ranger.py` |
| `src/data/sightTiles.ts` | les cases qui ont un fichier | `ranger.py` |

## Sources

- **Communes de France** : découpage administratif (INSEE, IGN, La Poste) publié par Etalab, Licence Ouverte 2.0 — paquet npm `@etalab/decoupage-administratif`. Points : Wikidata (code INSEE).
- **Villes du monde** : [GeoNames](https://www.geonames.org/), CC BY 4.0 — paquet npm `all-the-cities`. Noms français : Wikidata (CC0).
- **Lieux** : Wikidata (CC0). Entrent ceux d'un genre connu (`GENRES`), avec un point, une photo, au moins un article, et qui existent encore. « Connu » veut dire « nombre d'articles », jamais « bien noté ».
- **Photos** : Wikimedia Commons, auteur et licence lus un par un. Sans crédit, le lieu n'entre pas.
- **Fuseaux et monnaies** : paquets npm `tz-lookup` et `country-to-currency` (`fuseaux.js`).

Jamais de prix, d'horaires ni d'adresse ; pas de restaurants (ils viennent d'OpenStreetMap, dans le catalogue du séjour).

## Refaire

```
export VILLES_CACHE=/chemin/hors/du/projet
python3 -Iu docs/villes/villes.py
python3 -Iu docs/villes/lieux.py france    # puis europe, puis monde
python3 -Iu docs/villes/ranger.py photos   # long : Wikimedia limite le rythme ; les plus connus d'abord
python3 -Iu docs/villes/ranger.py          # écrit avec ce qui est déjà crédité, sans attendre
```

Tout est relançable : chaque réponse est gardée dans `VILLES_CACHE`.
