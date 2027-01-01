---
paths:
  - "src/features/transport/**"
  - "src/features/live/**"
  - "src/features/**/Daily*"
  - "src/domain/transit*"
  - "src/domain/transport.ts"
  - "src/domain/gtfsRealtime.ts"
  - "src/domain/live*"
  - "src/domain/stopTimes.ts"
  - "src/domain/osmHours.ts"
  - "src/services/transit*"
  - "src/services/liveTransit.ts"
  - "src/services/transport.ts"
  - "src/data/transport/**"
  - "public/transit/**"
  - "docs/transports/**"
---

# « Sur place », lignes, « En direct », plan des lignes en 3D

- **« Sur place »** (`DailyScreen`, `/trip/<id>/discover/daily`) : supermarchés et épiceries, boulangeries, pharmacies
  dans un rayon de 15 km (`DAILY_RADIUS_KM`, cercles de 2, 5 puis 15 km tant qu'une famille a moins de trois
  adresses), du plus proche au plus loin, depuis le logement placé sinon le centre (c'est écrit). Horaires
  d'OpenStreetMap traduits mot pour mot (`src/domain/osmHours.ts` ; une seule interprétation permise, les jours ENTIERS de fermeture d'une écriture toute simple,
  `closedWeekdays` : au moindre doute, rien), téléphone et site seulement s'ils y sont
  écrits. « Pharmacie de garde » = recherche web neutre (l'app ne connaît pas les gardes). Ce n'est PAS une
  notification : une alerte à l'approche demanderait la position en arrière-plan (hors Expo Go).

- **Plans des lignes (mise à jour du 23/12)** : tous les réseaux fixes (métro, train léger, tram, funiculaire,
  monorail, trolleybus, bus, bateau), avec les ARRÊTS de chaque ligne dans l'ordre (un sens, le plus complet) :
  toucher une ligne déroule son plan. Deux demandes : tout sauf les bus (15 km), puis les bus (10 km) ; si les
  bus échouent, le reste est gardé (`busMissing`). Téléchargés aussi tout seuls avec le catalogue du séjour
  (`downloadMissingTransitLines` dans `useStayCatalog`, une fois les lieux arrivés). 5 villes gardées au plus.
  Une ville hors catalogue a pour centre (0, 0) dans `genericTransportCity` : passer par `useTransportCenters`, jamais `city.center`.
  Pas de trains de grandes lignes, pas de tracé ici (il est dans « Plan des lignes », en 3D), pas de plan officiel (droits d'auteur).
  Serveurs Overpass : trois (`OVERPASS_URLS`). Essai RÉEL du catalogue du séjour le 24/12 depuis le cloud (Lyon, Strasbourg :
  les 7 parties arrivées, ~25 s par ville, par `overpass.openstreetmap.fr` ; les deux autres serveurs ne répondaient pas d'ici).
  Les plans des lignes n'ont pas été essayés ce jour-là.
- À l'ouverture de « Lignes », le plan préparé s'affiche tout seul (`loadPreparedLines`) : le bouton « Télécharger » ne sert qu'aux villes sans plan préparé.
- **« Lignes de métro et tram »** (`TransitLinesCard` dans Transports, `src/domain/transitLines.ts`,
  `src/services/transitLines.ts`) : téléchargées à la demande depuis OpenStreetMap (relations « route », étiquettes
  seulement) et gardées sur le téléphone (`escale.transit-lines.v1`, 12 villes) : numéro, terminus, couleur officielle.
  Ni horaires, ni prix, ni plan dessiné. Seul le centre de la VILLE part. Billets : liens officiels déjà dans les
  options de transport (`CITY_TRANSIT`, apps `tickets`).

- **« En direct »** (`src/features/live/`, `/live/<réseau>`, `/trip/<id>/live` ; 26/12) : les bus, trams et bateaux d'une ville sur la Terre en 3D :
  Bordeaux, Brest, Rennes, Dijon, Le Mans, Amiens, Cannes, Valence (Drôme, `valence-drome`), Vannes, 20 autres par le relais national (de Metz à Saint-Pierre de La Réunion), et cinq à leur propre adresse (Avignon, Tignes, Val-d'Isère, Alpe d'Huez, Valmorel), puis Prague, Sofia et cinq villes de Norvège (Entur : l'app y donne son nom, `headers`), Kuala Lumpur et Penang (data.gov.my : quatre demandes par minute au plus, `everyMs` ; deux fichiers de positions, `moreVehicles`). Réseaux : `LIVE_NETWORKS` (`src/data/transport/liveNetworks.ts`), données OUVERTES du réseau lui-même, sans compte, lues
  directement (aucun relais) ; ajouter une ville : `docs/transports/direct/README.md`. Plan des lignes `public/transit/<réseau>.json` GÉNÉRÉ par
  `docs/transports/direct/gen.py` (sa date de fin est dans le README ; refait TOUT SEUL avant cette date par `renouveler.py`, dans `web.yml` à chaque mise en ligne et deux fois par semaine : le plan refait part avec le site, jamais dans le dépôt). Règles pures : `src/domain/gtfsRealtime.ts` (lecteur), `liveTransit.ts`
  (véhicule recalé sur son tracé, arrêts, places), `stopTimes.ts` (passages). Jamais de position inventée : le véhicule avance entre deux positions
  REÇUES, jamais au-delà de la dernière ; « en direct » jusqu'à 100 s, puis « vu il y a… », puis il disparaît (10 min) ; chaque départ dit « temps
  réel » ou « horaire prévu ». Un réseau peut en dire moins (Brest : ni heure des positions, ni sens, ni destination ; `dated`, `times`, `sure`) : on déduit ce
  qui est sûr, sinon on le dit (« position non datée », « Destination non annoncée »), on ne complète jamais ; le texte joint au véhicule est souvent son numéro (`headsigns`) et un
  bout de course qui contredit le sens est ignoré (`endsThere`) ; un véhicule rentré au dépôt que son
  réseau cite encore (`parked` : course finie, immobile) n'est ni montré ni compté. Un plan peut ne garder que la ville d'un réseau régional (`partial`, Prague), et un réseau ne
  publier que des retards (`delaysOnly`) : pas de départs, et c'est écrit, sauf si un autre service les donne (`planner`, Entur). Demandes seulement écran regardé, app ouverte et réseau présent (`useWatching`), toutes les 15 s (`everyMs` si le service en veut moins), espacées si le réseau se tait. Ne part que
  l'arrêt touché (hors Bordeaux, rien : un seul fichier pour tout le réseau). Moteur : `src/earth/vehicles/` (`EarthOptions.vehicles`, `stops`, commande `follow`). Repli sans 3D : `LiveSketch`. Entrées : `LiveCard` dans
  Transports (à la place du bandeau de la ville), bouton sur la fiche de ville du globe. Carte d'accès : une image de
  notre carte (`scripts/earth/affiches.cjs`, Bordeaux), sinon le réseau dessiné (`NetworkPicture`).
- **« Plan des lignes » en 3D** (`PlanScreen`, mêmes adresses et mêmes entrées ; 26/12) : les villes sans direct. Métros, trams, trains de
  banlieue (réseaux nommés dans `trains`, « RER », « S-Bahn » ; jamais les grandes lignes), funiculaires,
  téléphériques et bateaux sur la Terre en 3D, SANS véhicules et sans bus, et c'est écrit : ne jamais y dessiner un véhicule. Fichiers
  `public/transit/<ville>.json` et `src/data/transport/linePlans.ts` GÉNÉRÉS par `docs/transports/direct/osm.py` depuis OpenStreetMap (villes :
  `villes.json` ; plans dérivés sous ODbL ; ligne fausse → `REJECTED`, on écarte, on ne corrige pas). `cityNetworkOf` / `cityNetworkAt` (`planNetworks.ts`)
  donnent le direct d'une ville, sinon son plan. Toucher une ligne, encore pour la suivante au même endroit (`touchedLine`) ; `LiveScreen` et
  `PlanScreen` partagent `TransitFrame` et `useTransitStage`. Carte d'accès `PlanCard` : le vrai réseau dessiné (`networkArt.ts`), pas une photo.
  Les lignes restent visibles derrière les immeubles (`src/earth/trace.ts`, toutes les cartes à trajets).
- **Réseaux officiels de 386 villes** (1er janvier 2027, `src/data/transport/cityTransit.ts` GÉNÉRÉ par `docs/transports/gen.py`) : site et app du réseau, trouvés
  sur le domaine de l'exploitant ; rien trouvé, rien d'écrit. Un nom partagé (Córdoba) : `transitNamed` puis `isNetworkOf`, jamais le premier venu.
- **Guides de Lyon et Strasbourg** (31/12, `src/data/transport/lyonStrasbourg.ts`, sources dans `docs/transports/lyon-strasbourg.md`). `works` : des travaux
  annoncés, avec leurs dates, montrés seulement si le voyage tombe dedans (`worksDuring`) ; deux sources au moins, jamais une rumeur de grève.
- **En fauteuil** (31/12, seulement si `useNeedsAccess`) : carte `WheelchairCard` (service adapté lu sur sa page officielle, `src/data/transport/adapted.ts` tenu à la main ;
  sinon une recherche web) ; « Sur place » ajoute toilettes adaptées et matériel médical ; `rideFinder(network, true)` n'utilise jamais un arrêt qui se dit
  inaccessible, et la feuille du trajet dit ce qu'on sait des deux arrêts. Un arrêt inconnu reste proposé, « à vérifier ».
