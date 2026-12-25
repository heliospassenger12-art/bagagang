# Les tops

Écran `/tops` : plages, randonnées, parcs. Les lieux les plus connus, 100 au plus, par région, pays, continent et monde.

- **Classement** : nombre de Wikipédia qui ont un article sur le lieu, sans celles des robots (cebuano, suédois…).
  Ni note, ni avis. À égalité : photo, puis nom.
- **`monde.py`** (query.wikidata.org, environ 5 min) : toutes les plages, randonnées et parcs du monde qui ont un vrai
  article, avec pays, région (plus grande division à code ISO 3166-2), point et photo → `releves/monde.json`.
- **`relever.py <genre> <pays>`** : relevé complet d'un pays, même sans article. Fait pour les plages de France.
- **`regions_fr.py`** : région des randonnées de France quand la fiche ne la dit pas, lue dans les catégories de l'article
  français (une longue randonnée peut donc manquer dans une des régions qu'elle traverse).
- **`gen.py`** (sans réseau) : écrit `src/data/catalog/tops.ts` et affiche ce qui est gardé ou écarté, avec la raison.
- **Top d'Europe** : les 100 plages et les 100 randonnées validées à la main (`liste.json` et leurs échanges, `ECHANGES`
  et `ECHANGES_RANDO`). Partout ailleurs, l'ordre de notoriété. Les montagnes, lacs et gorges de la liste des randonnées
  (`picked` = 2) restent hors du top du monde : ce genre de lieu n'a pas été relevé sur les autres continents.
- **Écartés** : fermés, détruits ou jamais construits (dates ET description de la fiche), plages naturistes, fêtes
  foraines, circuits de temples en ville, déserts de sel classés « plage », lieux sans nom français, anglais ou latin,
  relecture à la main (`ECARTES`). Doublons : même nom à moins de 3 km.
- **Plusieurs pays** : un long sentier compte dans chacun. Outre-mer : top du pays ET de son vrai continent (`OUTRE_MER`).
  Russie, Turquie, Chypre : rangées en Europe (`PAYS_CONTINENT`).
- **Sans numéro** : un lieu sans vrai article va dans « Aussi à découvrir ».
- **Limites** : la notoriété favorise les lieux historiques ou urbains ; Wikidata est très inégal d'un pays à l'autre ;
  accès, surveillance, difficulté et ouverture ne sont pas relevés, et l'écran le dit.
