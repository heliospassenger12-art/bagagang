# Les 100 plus belles randonnées d'Europe (proposition)

Ce dossier prépare une **proposition de liste**, à valider avant tout code dans l'app. Rien ici n'est lu par l'app.

- `candidats.json` : les randonnées connues réunies par la rédaction (nom de travail, type, priorité, titres
  d'articles Wikipédia à essayer). **C'est un choix** : aucun classement officiel n'existe.
- `chercher.py` : vérifie chaque candidat sur Wikipédia (fr, en) et Wikidata, puis écrit les trois fichiers suivants.
- `liste.json` (GÉNÉRÉ) : les 100 gardées par lots de 10, la réserve, les écartées avec la raison.
- `proposition.md` (GÉNÉRÉ) : la même liste, à lire sur téléphone, rangée par pays.
- `releve.json` (GÉNÉRÉ) : pour relecture, la description et la nature de chaque fiche trouvée.

    RANDO_CACHE=<dossier> python3 -I docs/randonnees/chercher.py

## Ce qui est vérifié, ce qui est un choix

- **Lu sur Wikidata / Wikipédia, jamais écrit de mémoire** : identifiant de la fiche (trouvé par le titre de
  l'article), nom (libellé français), pays (P17), point GPS (P625), longueur (P2043), présence d'une image (P18),
  nombre de Wikipédia qui ont un article (`liens`, la notoriété), titres des articles français et anglais.
  Ce que la fiche ne dit pas reste `null`.
- **Choix de rédaction** : les candidats, la priorité (1 = voulue dans les 100, 2 = réserve d'abord) et le type
  « plusieurs jours » / « à la journée ».
- **Jamais** : durée, difficulté, dénivelé, saison. Ces sources ne les donnent pas de façon sûre.
- `fiche` : « sentier » si la nature de la fiche (P31) parle d'un sentier, sinon « site » (la fiche est celle du
  sommet, de la gorge, du lac… où l'on marche). Pour une fiche « site », `liens` mesure la notoriété du lieu.

## Règles du tri

Un candidat est écarté s'il n'a pas d'article fr ou en sous les titres essayés, si l'article est une page
d'homonymie, si la fiche n'est pas un lieu où marcher, ou s'il est nommé dans `ECARTES` de `chercher.py`
(relecture : on écarte, on ne corrige pas une fiche). Ensuite : priorité, puis notoriété, 12 randonnées au plus
par pays (celles qui traversent plusieurs pays ne comptent pour aucun), 100 gardées, le reste en réserve.

## Réseau

Une demande à la fois, 3 s de pause, titres et fiches groupés par 50 (une vingtaine de demandes en tout).
Réponses gardées dans `RANDO_CACHE` : on relance, le programme reprend où il en était. Sur un refus (429, 503) :
attentes de 30 s, 60 s, 120 s, 300 s, puis arrêt propre. Le programme s'annonce `catalog-builder/1.0`, sans nom
ni adresse. `RANDO_OFFLINE=1` : ne rien demander, travailler avec le cache seul.

## Limites, à dire

- Une randonnée célèbre sans article Wikipédia fr/en ou sans fiche Wikidata manque.
- Beaucoup de sentiers n'ont ni point GPS ni longueur sur leur fiche : ces cases restent vides.
- Les noms sont les libellés de Wikidata : certains seront à réécrire plus simplement pour l'app.
