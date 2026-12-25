# Les 100 plus belles plages d'Europe (proposition)

Ce dossier prépare une **proposition de liste**, à valider avant tout code dans l'app. Rien ici n'est lu par l'app.
Les plages ont été vérifiées le 25/12/2026 par `chercher.py`.

- `candidats.json` : les plages connues réunies par la rédaction (nom de travail, priorité, zone de travail,
  titres d'articles Wikipédia à essayer). **C'est un choix** : aucun classement officiel n'existe.
- `chercher.py` : vérifie chaque plage sur Wikipédia (français, anglais) ou sur Wikidata par le titre de l'article
  italien, espagnol, catalan, portugais ou allemand, puis écrit les trois fichiers suivants.
- `liste.json`, `proposition.md`, `releve.json` (GÉNÉRÉS) : la liste, la même à lire, et le relevé complet pour relecture.

    RANDO_CACHE=<dossier> python3 -I docs/plages/chercher.py

## Méthode

- Europe géographique, îles comprises (Canaries, Madère, Açores, Baléares, Corse, Sardaigne, Sicile, îles
  grecques, Malte, Islande, îles Féroé) ; Chypre est gardée par choix de rédaction.
- Uniquement des plages précises et nommées : ni côtes entières, ni stations balnéaires.
- Équilibre voulu : Méditerranée, Atlantique, mer du Nord, Baltique, mer Noire ; sable, criques, plages sauvages ;
  14 plages au plus par pays en priorité 1.
- Priorité 1 = voulue dans les 100 ; priorité 2 = réserve, pour remplacer les écartées.

## Ce qui n'est PAS dans `candidats.json`

Aucune donnée écrite de mémoire : ni identifiant Wikidata, ni coordonnées, ni pays officiel, ni longueur, ni
pavillon bleu, ni qualité de l'eau, ni accès, ni classement de magazine. Les titres d'articles ne sont que des
pistes de recherche : certains n'existent sans doute pas sous cette forme.

## Règles du tri

Écartée : sans article, sans point GPS, page d'homonymie, même fiche qu'une autre, ou nommée dans `ECARTES` (relecture :
la fiche parle d'un autre endroit). `fiche` = « plage » si la fiche parle bien d'une plage, d'une baie ou d'une crique ;
sinon « lieu » (village, île, cap) : ces fiches passent après toutes les autres. 14 plages au plus par zone.

## Échanges conseillés (dans la page à valider)

- Spiaggia Rosa (Budelli) → Ses Illetes : débarquement interdit, plage protégée.
- Navagio (Zante) → Plage des Lapins : fermée aux visiteurs en 2026 (éboulements) ; réouverture non vérifiée.
- Traigh Mhòr (Barra) → Rhossili Bay : la plage sert de piste d'atterrissage.

## Limites, à dire

- Les noms viennent de la mémoire de la rédaction : fautes d'orthographe et erreurs de lieu possibles.
- Une plage célèbre sans article dans les langues essayées ou sans fiche Wikidata sera écartée.
- Pour certaines candidates, l'article probable est celui du village, de l'île ou du site (Ksamil, Rømø,
  Sankt Peter-Ording, Sopot, Lubenice…) : la vérification dira s'il existe une fiche propre à la plage.
- Quelques cas limites sont en réserve : falaise ou crique rocheuse plus que plage (Scala dei Turchi,
  San Fruttuoso), plage de mémoire (Omaha Beach).
- La Turquie d'Asie (Ölüdeniz, Patara…) et le Caucase sont hors périmètre ; la Crimée n'est pas listée.
- Baltique et mer Noire comptent peu de priorité 1 : à compléter si vous en connaissez.
