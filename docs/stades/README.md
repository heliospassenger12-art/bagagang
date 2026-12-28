# Stades et salles

`stades.json` : 9 812 stades et salles d'au moins 1 000 places, lus sur Wikidata (CC0) le 28 décembre 2026. GÉNÉRÉ, ne pas l'éditer.
Colonnes : fiche, nom, latitude, longitude, places, sports de l'app, site officiel.

Pourquoi : OpenStreetMap range souvent un vrai stade parmi les « centres sportifs ». Le Parc des Sports d'Annecy (15 660 places) et le
Roazhon Park de Rennes manquaient dans « Matchs ».

    python3 -I docs/stades/relever.py <dossier de travail>    refait stades.json (un quart d'heure, relançable)
    node scripts/stay/stades.mjs                              les range dans public/france, public/monde et public/stay

Écartés : démolis, en projet, en construction, d'entraînement, antiques, arènes de corrida, ouverts avant 1700, et ceux dont une catégorie de
Wikipédia (en, fr) dit qu'ils sont démolis ou fermés : Wikidata l'oublie souvent. Plusieurs nombres de
places : le plus récent s'il est daté, sinon le plus petit. Un stade déjà donné par OpenStreetMap (même fiche, même nom à moins de 700 m, ou
sans fiche à moins de 150 m) n'est pas doublé : on complète seulement ce qui lui manque.
