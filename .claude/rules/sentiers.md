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

- **Le tracé d'un GR® n'est jamais montré ni donné en GPX** (marque et droits de la fédération) : trait pointillé entre les haltes, et la phrase `trails.ffr`.
  Une autorisation pourrait se demander ; personne n'est contacté sans le propriétaire. Visorando et Whympr : lien de recherche, jamais leurs données.
- Données FABRIQUÉES par `docs/sentiers/` (voir son README) ; `grands.json` seul est tenu à la main. Les montées et les temps sont dits « calculés ».
- « Réputée » = longe un lieu naturel très connu. Jamais de note, jamais « les meilleures ».
- Ski de randonnée : toujours le bulletin d'avalanche, l'équipement (DVA, pelle, sonde) et « débuter avec un guide » (`info.skitour`). Jamais « sans danger ».
- Étapes (`planStages`) : seulement là où l'on peut dormir, selon « Refuges et gîtes » ou « Sous la tente » ; environ 6 h de marche conseillées.
- Créer un voyage depuis un sentier : brouillon gardé en mémoire (`trailTrip.ts`), rien n'est enregistré avant la création. Valise privée, liste et étapes au groupe.
  Les quantités du sac de traversée ne grandissent pas avec les jours (`asIs`).
- « Autour de moi » : la position ne va jamais dans l'adresse de la page (`near=me`) ni hors du téléphone ; les fichiers lus sont des cases d'un demi-degré.
- Carte : `TrailMap` (fonds IGN `topo` et `snow`, réservés à ces pages). GPX : sur le site seulement.
- Style : tuiles encadrées et couleurs de `trailLook.ts`, jamais une liste blanche.
