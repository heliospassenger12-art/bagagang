---
paths:
  - "src/features/trails/**"
  - "src/app/trails/**"
  - "src/domain/trails*.ts"
  - "src/domain/trailTemplates.ts"
  - "src/services/trail*.ts"
  - "docs/sentiers/**"
---

# Sentiers et neige

Demande du propriétaire (1/01/2027) : donner envie de marcher (balades réputées, GR®, ski de randonnée, ski de fond), préparer la traversée, la valise et la
liste à faire. France, puis Europe, puis monde.

- **Le tracé d'un GR® de France n'est jamais montré ni donné en GPX** (marque et droits de la fédération) : trait pointillé entre les haltes, et la phrase
  `trails.rights.r1`. Demander l'autorisation : proposé, REFUSÉ par le propriétaire (1/01/2027), ne plus le proposer. Visorando et Whympr : lien de recherche,
  jamais leurs données.
- `Trek.rights` : 0 libre, 1 GR® de France, 2 sentiers des associations de Belgique et des Pays-Bas (comme 1 : pointillé), 3 GR® d'Espagne (tracé ouvert
  CC BY 4.0 de la FEDME, à citer). Les balades à la journée écartent ces mêmes réseaux.
- **Pays** : `index.json` ne porte que les comptes par pays et les traversées ; les plus réputés sont dans `pays/<CC>.json` (et `pays/europe.json`), le ski de
  fond dans `fond.json`. Le choix du pays est DANS la feuille « Où ? » (`trails-where`), jamais une rangée de plus. Sans rien choisir : la France.
- Hors de France : altitudes Copernicus (mention obligatoire dans `sourceWorld`), jamais les fonds de l'IGN, recherches neutres (bulletin d'avalanche, météo).
- Données FABRIQUÉES par `docs/sentiers/` (voir son README) ; `grands.json` et `grands-europe.json` seuls sont tenus à la main. Les montées et les temps sont dits « calculés ».
- « Réputée » = longe un lieu naturel très connu. Jamais de note, jamais « les meilleures ».
- Ski de randonnée : toujours le bulletin d'avalanche, l'équipement (DVA, pelle, sonde) et « débuter avec un guide » (`info.skitour`). Jamais « sans danger ».
- Étapes (`planStages`) : seulement là où l'on peut dormir, selon « Refuges et gîtes » ou « Sous la tente » ; environ 6 h de marche conseillées.
- Créer un voyage depuis un sentier : brouillon gardé en mémoire (`trailTrip.ts`), rien n'est enregistré avant la création. Valise privée, liste et étapes au groupe.
  Les quantités du sac de traversée ne grandissent pas avec les jours (`asIs`).
- « Autour de moi » : la position ne va jamais dans l'adresse de la page (`near=me`) ni hors du téléphone ; les fichiers lus sont des cases d'un demi-degré.
- Carte : `TrailMap` (fonds IGN `topo` et `snow`, réservés à ces pages). GPX : sur le site seulement.
- Style : tuiles encadrées et couleurs de `trailLook.ts`, jamais une liste blanche.
- **Créer un voyage depuis un sentier** : toujours avec `base` (la ville que `exactTown` retrouve, calculée par `Communes.bases` de `docs/sentiers/monde.py`), jamais avec le nom affiché du départ : un hameau, un refuge ou un homonyme mènerait à une ville inconnue ou à l'autre bout du pays. Le pays d'un départ est celui de ses contours, pas celui de la commune la plus proche.
