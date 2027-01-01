# Quels lieux sont les plus courus ?

Demande du propriétaire (01/01/2027) : des propositions « cohérentes avec la popularité » des lieux. Une seule mesure, pour le monde entier.
Elle range « Les tops », les pages des pays, Explorer et « Ça vous tente ? », et décide de « Très connu » / « Connu ».

## Ce qu'on ne fait pas

- **Les notes de Google ne sont ni copiées ni montrées** : leurs règles interdisent de les garder et de les réutiliser ailleurs que sur leur
  carte, et leur service demande un compte payant. Même chose pour TripAdvisor.
- **Aucune liste publiée n'est recopiée** (guides, journaux, offices de tourisme). Elles servent seulement de CONTRÔLE : pour 135
  destinations d'Amérique, on a noté les lieux que plusieurs sources citent ensemble, puis regardé s'ils sont bien parmi nos vingt premiers.
- Ce n'est jamais une note, et l'app ne dit jamais « meilleurs ».

## La mesure (`popularite.py`)

| Ce qu'on regarde | Ce que ça dit | Source |
| --- | --- | --- |
| Nombre de langues qui ont un article | connu partout dans le monde | Wikidata (CC0) |
| Lectures de ces articles, en juillet et en novembre, dans douze langues | les gens s'y intéressent vraiment | totaux publics de Wikimedia (`vues.py`), sans rien sur les lecteurs |
| Nombre d'éditions de Wikivoyage qui le citent (six au plus) | on y va en voyage | sauvegardes de Wikivoyage (`guides.py`), numéros de fiche seulement |
| Planchers écrits à la main (`planchers.json`, 189 lieux) | ces mesures oublient les quartiers, les marchés et les promenades, qu'on visite beaucoup et qu'on lit peu (Gion, Dōtonbori, Times Square, le Strip) ; seulement quand plusieurs palmarès publiés s'accordent | relecture |
| Visiteurs par an | petit coup de pouce, plafonné : ces chiffres sont souvent faux | Wikidata, P1174 |

Les lieux sont classés avec ce mélange, puis chacun reçoit la valeur qu'aurait, à son rang, le nombre d'articles. L'échelle ne change donc
pas : les seuils de l'app (`starsOf`, `fameOf`, `starPart`) restent vrais.

Résultat du contrôle, Amérique : 216 lieux attendus sur 297 reconnus sont dans nos vingt premiers, contre 195 avec le seul nombre d'articles.
Asie (01/01/2027) : 325 sur 448 avant les planchers et les lieux ajoutés à la main (`docs/villes/connus.json`), 402 sur 468 après.
Le même contrôle se fera pour chaque continent : chercher les lieux que les palmarès citent ensemble, puis corriger ce qui manque.
(Les autres noms cités ne sont pas reconnus tout seuls, presque toujours parce qu'ils sont écrits en anglais ou en espagnol.)
Ailleurs, l'ordre est nettement plus juste (canyons : gorges du Verdon deuxièmes ; villages : Riquewihr, Vézelay ; ponts : pont du Gard).

## Refaire (une fois par an suffit)

```
export POPULARITE_CACHE=/hors/du/projet VILLES_CACHE=… MONDE_CACHE=…
python3 -Iu docs/popularite/vues.py fiches en fr es pt de it nl pl sv ru ja zh
python3 -Iu docs/popularite/vues.py mois 202611      # puis 202607 ; une vingtaine de minutes chacun
python3 -Iu docs/popularite/guides.py en fr es pt de it visiteurs
python3 -Iu docs/villes/guides.py                    # les lieux que les guides citent et que nos relevés n'ont pas
python3 -Iu docs/popularite/popularite.py            # écrit VILLES_CACHE/popularite.json
```

Puis `docs/tops/gen.py`, `docs/villes/ranger.py` et `docs/villes/pays.py`, qui la lisent. Limites : ce qui est célèbre pour une autre raison
que le voyage monte un peu (stades de la Coupe du monde 2026, bâtiments de l'actualité) ; un lieu sans fiche Wikidata n'est pas mesuré.
