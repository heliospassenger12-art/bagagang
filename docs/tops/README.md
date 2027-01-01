# Les tops

Écran `/tops` : 32 catégories en tuiles photo ; dans chacune, les lieux les plus connus, 100 au plus, par région, pays, continent et monde.

- **Classement** : popularité mesurée (`docs/popularite/README.md` : articles, lectures, guides de voyage), depuis le 01/01/2027.
  Ni note, ni avis. À égalité : photo, puis nom. Entrent les lieux qui ont un vrai article (hors Wikipédia écrites par des robots).
- **`monde.py`** (query.wikidata.org, environ 45 min) : les lieux du monde de chaque genre qui ont un vrai article, avec
  pays, région (plus grande division à code ISO 3166-2), point et photo → `$MONDE_CACHE/monde.json` (trop lourd pour le
  dépôt ; chaque réponse est gardée dans ce dossier, donc on peut relancer). Les genres très fournis (montagnes, îles, villes…) ne sont lus
  qu'à partir d'un seuil de notoriété (`GENRES`) : une petite région peut donc en avoir peu.
- **Beaux villages** : membres d'une association de « plus beaux villages ». **Patrimoine mondial** : protection notée
  sur la fiche. **Villes d'eaux de l'UNESCO** : les 11 villes de `docs/spas/README.md`, ni plus ni moins.
- **`photos.py`** (Wikipédia et Commons, environ 30 min) : pour chaque lieu gardé, la photo de sa fiche, sinon l'image
  libre en tête de son article, avec auteur et licence. Sans auteur ou sans licence libre : pas de photo, une icône.
- **Ordre** : `monde.py`, `gen.py`, `photos.py`, `gen.py`, avec les mêmes variables `MONDE_CACHE` et `VILLES_CACHE`.
- **`relever.py <genre> <pays>`** : relevé complet d'un pays, même sans article. Fait pour les plages de France.
- **`regions_fr.py`** : région des randonnées de France quand la fiche ne la dit pas, lue dans les catégories de l'article
  français (une longue randonnée peut donc manquer dans une des régions qu'elle traverse).
- **`gen.py`** (sans réseau) : écrit `src/data/catalog/tops/` (un fichier par genre, lu seulement à son ouverture) et affiche ce qui est gardé ou écarté, avec la raison.
- **`autour.py`** (sans réseau, après `gen.py`) : écrit `tops/around/`, les lieux connus par région, pour les destinations hors catalogue (Laponie, Islande…).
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
