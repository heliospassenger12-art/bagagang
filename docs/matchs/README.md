# Les matchs aux dates du voyage

`relever.py` lit les calendriers et les range dans `public/matchs/` (GÉNÉRÉ). GitHub le lance toutes les 3 heures (`matchs.yml`) : si quelque
chose a changé, le site est refait. `clubs.json` (GÉNÉRÉ par `clubs.py`) donne le stade de chaque club, d'après Wikidata ; les corrections à
la main vont dans `sources.json` (`stades`). Un club sans stade connu : ses matchs à domicile ne sont pas montrés. Chaque été, relancer
`clubs.py` après avoir changé `saison` : les clubs promus n'ont pas encore leur stade.

| Source | Contenu | Droits |
| --- | --- | --- |
| openfootball | Foot : France, Angleterre (2 divisions), Allemagne, Espagne, Italie, Pays-Bas, Portugal | Domaine public (CC0) |
| OpenLigaDB | Foot allemand (2e et 3e divisions), hockey allemand (DEL, DEL2) | ODbL : citer la source, usage commercial permis |
| TheSportsDB | Une vingtaine de sports, dont Top 14, Pro D2, basket, hand, volley, hockey français | Abonnement (9 $ par mois au 28/12/2026) : usage commercial permis. Éteint tant que le secret `SPORTS_KEY` n'existe pas |

Allumer TheSportsDB : dépôt GitHub > Settings > Secrets and variables > Actions > New repository secret, nom `SPORTS_KEY`. La clé ne va ni dans
l'app, ni dans un fichier. Cette partie n'a été essayée qu'avec des exemples de réponses : la vérifier le jour où la clé arrive.

Écartés le 28/12/2026 : Flashscore (réutilisation interdite, aucun accès public), fixturedownload.com (usage personnel seulement),
jolpica-f1 (non commercial), Wikidata pour les tournois (dates trop vagues, lieux parfois faux).

Une date sans heure chez openfootball, ou toute une journée à la même minute chez OpenLigaDB, est provisoire : l'app dit « date à confirmer ».

Les lignes `bl2`, `bl3`, `del` et `DEL2` de `public/matchs/` viennent d'OpenLigaDB et restent sous licence ODbL 1.0.
