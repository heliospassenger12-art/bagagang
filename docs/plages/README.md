# Les 100 plus belles plages d'Europe (brouillon)

Ce dossier prépare une **proposition de liste**, à valider avant tout code dans l'app. Rien ici n'est lu par l'app.
Pour l'instant, il ne contient qu'un brouillon : **aucune plage n'est vérifiée**.

- `candidats.json` : les plages connues réunies par la rédaction (nom de travail, priorité, zone de travail,
  titres d'articles Wikipédia à essayer). **C'est un choix** : aucun classement officiel n'existe.
- `proposition.md` : la même liste, à lire sur téléphone, rangée par zone, « ★ » pour la priorité 1.

## Méthode

- Europe géographique, îles comprises (Canaries, Madère, Açores, Baléares, Corse, Sardaigne, Sicile, îles
  grecques, Malte, Islande, îles Féroé) ; Chypre est gardée par choix de rédaction.
- Uniquement des plages précises et nommées : ni côtes entières, ni stations balnéaires.
- Équilibre voulu : Méditerranée, Atlantique, mer du Nord, Baltique, mer Noire ; sable, criques, plages sauvages ;
  14 plages au plus par pays en priorité 1.
- Priorité 1 = voulue dans les 100 ; priorité 2 = réserve, pour remplacer les écartées.
- Les candidates ont été écrites **sans aucune demande réseau** (Wikipédia et Wikidata refusaient tout, HTTP 429).

## Ce qui n'est PAS dans ces fichiers

Aucune donnée écrite de mémoire : ni identifiant Wikidata, ni coordonnées, ni pays officiel, ni longueur, ni
pavillon bleu, ni qualité de l'eau, ni accès, ni classement de magazine. Les titres d'articles ne sont que des
pistes de recherche : certains n'existent sans doute pas sous cette forme.

## Vérification, plus tard

La vérification réutilisera le programme `docs/randonnees/chercher.py`, **une fois celui-ci éprouvé** sur de
vraies réponses (il n'a encore jamais tourné ainsi ; il n'est donc pas copié ici). Il lira sur Wikipédia (fr, en)
et Wikidata l'identifiant de la fiche, le nom, le pays, le point GPS, la présence d'une image et la notoriété,
écartera les introuvables, puis gardera 100 plages et remplacera `proposition.md`.

## Limites, à dire

- Les noms viennent de la mémoire de la rédaction : fautes d'orthographe et erreurs de lieu possibles.
- Une plage célèbre sans article Wikipédia fr/en ou sans fiche Wikidata sera écartée.
- Pour certaines candidates, l'article probable est celui du village, de l'île ou du site (Ksamil, Rømø,
  Sankt Peter-Ording, Sopot, Lubenice…) : la vérification dira s'il existe une fiche propre à la plage.
- Quelques cas limites sont en réserve : falaise ou crique rocheuse plus que plage (Scala dei Turchi,
  San Fruttuoso), plage de mémoire (Omaha Beach).
- La Turquie d'Asie (Ölüdeniz, Patara…) et le Caucase sont hors périmètre ; la Crimée n'est pas listée.
- Baltique et mer Noire comptent peu de priorité 1 : à compléter si vous en connaissez.
