# Les tops

Écran `/tops` : les lieux les plus connus d'un genre, 100 au plus, par région, par pays et pour toute l'Europe.

- **Classement** : nombre de Wikipédia qui ont un article sur le lieu. Ni note, ni avis. À égalité : photo, puis nom.
- **`relever.py <genre> <pays>`** : lit sur Wikidata tous les lieux d'un genre dans un pays, avec leur région (plus grande
  division à code ISO 3166-2). Lent : Wikidata impose des pauses. Résultat dans `releves/`.
- **`gen.py`** (sans réseau) : écrit `src/data/catalog/tops.ts` depuis `releves/`, les 100 plages validées
  (`docs/plages/liste.json` et ses 3 échanges) et les parcs (`docs/parcs/releve.json`).
- **Limites** : beaucoup de petites plages n'ont aucun article, leur ordre entre elles est donc presque alphabétique.
  Accès, surveillance et qualité de l'eau ne sont pas relevés, et l'écran le dit.
- **Pas encore** : randonnées (liste à valider), autres pays région par région, autres continents, monde.
- **Sans numéro** : une plage dont les seuls articles viennent de robots (Wikipédia cebuano, suédois…) va dans « Aussi à
  découvrir », sans rang. Doublons : même nom à moins de 3 km. Région manquante : déduite des 3 plages situées les plus
  proches, seulement si elles sont toutes d'accord.
