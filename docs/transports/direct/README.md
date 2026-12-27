# Les transports sur la carte en 3D

- **« En direct »** : les véhicules d'un réseau qui publie leurs positions (trente-quatre villes et stations de France, Prague, Sofia, cinq villes de Norvège, Kuala Lumpur et Penang). Fabriqué par `gen.py`.
- **« Plan des lignes »** : les lignes et les arrêts des autres villes, sans véhicules. Fabriqué par `osm.py` (plus bas).

## « En direct » : les bus, trams et bateaux d'une ville

Deux sources par réseau, toujours publiées par le réseau lui-même en données ouvertes :

1. **Le plan** (lignes, couleurs, tracés, arrêts) : son fichier d'horaires officiel (GTFS), allégé par `gen.py` en
   `public/transit/<réseau>.json`. FABRIQUÉ : ne jamais le modifier à la main.
2. **Ce qui bouge** : la position des véhicules (GTFS-RT) et les prochains passages (SIRI, arrêt par arrêt, ou GTFS-RT, tout
   le réseau en un fichier), lus par l'app pendant que l'écran est ouvert. Rien ne passe par notre serveur : le réseau
   autorise la lecture directe.

| Réseau | Plan (GTFS) | Direct | Licence, crédit | Valable jusqu'au |
|---|---|---|---|---|
| `bordeaux` (TBM) | `https://bdx.mecatran.com/utw/ws/gtfsfeed/static/bordeaux?apiKey=…` | `…/gtfsfeed/vehicles/bordeaux`, `…/siri/2.0/bordeaux/stop-monitoring.json` | Licence Ouverte, « Bordeaux Métropole, TBM » | **25 mars 2027** |
| `brest` (Bibus) | `https://www.data.gouv.fr/api/1/datasets/r/583d1419-058b-481b-b378-449cab744c82` | `https://proxy.transport.data.gouv.fr/resource/bibus-brest-gtfs-rt-vehicle-position` et `…-trip-update` | Licence Ouverte, « Brest métropole, Bibus » | **4 juillet 2027** |
| `rennes` (STAR) | `https://eu.ftp.opendatasoft.com/star/gtfs/GTFS_STAR_BUS_METRO_EN_COURS.zip` | `https://proxy.transport.data.gouv.fr/resource/star-rennes-integration-gtfs-rt-vehicle-position` et `…-trip-update` | **ODbL** : plan allégé sous la même licence, « Rennes Métropole, STAR » | **31 janvier 2027** |
| `dijon` (Divia) | `https://www.data.gouv.fr/api/1/datasets/r/e0dbd217-15cd-4e28-9459-211a27511a34` | `https://proxy.transport.data.gouv.fr/resource/divia-dijon-gtfs-rt-vehicle-position` et `…-trip-update` | Licence Ouverte, « Dijon métropole, Divia Mobilités » | **14 février 2027** |
| `le-mans` (Setram) | `https://eur.mecatran.com/utw/ws/gtfsfeed/static/lemans?apiKey=…&type=gtfs_setram_urbsco` | `https://proxy.transport.data.gouv.fr/resource/setram-lemans-gtfs-rt-vehicle-position` et `https://eur.mecatran.com/utw/ws/gtfsfeed/realtime/lemans?apiKey=…` | Licence Ouverte, « Le Mans Métropole, Setram » | **10 janvier 2027** |
| `amiens` (Ametis) | `https://www.data.gouv.fr/api/1/datasets/r/5bc8b7dc-0d4e-48e7-b2ec-eccfe3702c19` et, pour les tracés, `https://www.data.gouv.fr/api/1/datasets/r/571e3014-066d-4bd6-9f73-fb8065c928c6` | `https://proxy.transport.data.gouv.fr/resource/ametis-amiens-gtfs-rt-vehicle-position` et `…-trip-update` | Licence Ouverte, « Amiens Métropole, Ametis » | **2 juillet 2027** |
| `cannes` (Palmbus) | `https://www.data.gouv.fr/api/1/datasets/r/47bc8088-6c72-43ad-a959-a5bbdd1aa14f` | `https://proxy.transport.data.gouv.fr/resource/palmbus-cannes-gtfs-rt-vehicle-position` et `…-trip-update` | Licence Ouverte, « Cannes Pays de Lérins, Palmbus » | **31 décembre 2027** |
| `valence-drome` (Citéa) | `https://www.data.gouv.fr/api/1/datasets/r/46bf6b5c-68c1-4198-a982-caeee88540a3` | `https://proxy.transport.data.gouv.fr/resource/citea-valence-gtfs-rt-vehicle-position` et `…-trip-update` | Licence Ouverte, « Valence Romans Mobilités, Citéa » | **27 juin 2027** |
| `vannes` (Kicéo) | `https://www.data.gouv.fr/api/1/datasets/r/565533c0-64ae-44d6-9dfa-169be5b805c6` | `https://proxy.transport.data.gouv.fr/resource/kiceo-vannes-gtfs-rt-vehicle-position` et `…-trip-update` | Licence Ouverte, « Golfe du Morbihan - Vannes agglomération, Kicéo » | **2 juillet 2027** |
| `metz` (Le Met’) | `https://www.data.gouv.fr/api/1/datasets/r/92af6161-1b1a-4e0b-8f60-d97f213d993a` | `…/lemet-metz-gtfs-rt-vehicle-position` et `…-trip-update` | Licence Ouverte, « Eurométropole de Metz, Le Met’ » | **24 janvier 2027** |
| `saint-malo` (MAT) | `https://www.data.gouv.fr/api/1/datasets/r/3bd31fbe-93f4-432d-ade7-ee8d69897880` | `…/mat-st-malo-gtfs-rt` (tout en un) | Licence Ouverte, « Saint-Malo Agglomération, MAT » | **30 juin 2027** |
| `la-baule` (Lila Presqu’île) | `https://transport.data.gouv.fr/resources/83762/download` | `…/lila-presquile-cap-atlantique-gtfs-rt-vehicle-position` et `…-trip-update` | **ODbL**, « Cap Atlantique, Lila Presqu’île » | **2 juillet 2027** |
| `menton` (Zest) | `https://www.data.gouv.fr/api/1/datasets/r/72609821-2459-47fb-a63b-3dbbc0d96c92` | `…/zest-menton-riviera-gtfs-rt-vehicle-position` et `…-trip-update` | Licence Ouverte, « Communauté de la Riviera Française, Zest » | **4 juillet 2027** |
| `pays-de-l-or` (Transp’Or) | `https://www.data.gouv.fr/api/1/datasets/r/84a0902b-ed56-4a09-8eb7-bb58601ba084` et, pour les tracés, celui de l'été `https://www.data.gouv.fr/api/1/datasets/r/cf277982-b61f-4ba0-b47a-5f6df5394d38` | `…/transpor-gtfs-rt-vehicle-position` et `…-trip-update` | Licence Ouverte, « Pays de l’Or Agglomération, Transp’Or » | **31 janvier 2030** |
| `carcassonne` (RTCA) | `https://www.data.gouv.fr/api/1/datasets/r/941123b0-004e-4f48-81e7-8c62fb4f07aa` | `…/rtca-carcassonne-gtfs-rt-vehicle-position` et `…-trip-update` | Licence Ouverte, « Carcassonne Agglo, RTCA » | **3 janvier 2027** |
| `bourg-en-bresse` (Rubis) | `https://transport.data.gouv.fr/resources/84267/download` et, pour les couleurs et les noms, `https://transport.data.gouv.fr/resources/84244/download` | `…/rubis-bourg-en-bresse-gtfs-rt-vehicle-position` et `…-trip-update` | Licence Ouverte, « Grand Bourg Agglomération, Rubis » | **31 décembre 2027** |
| `vienne-isere` (L’va) | `https://www.data.gouv.fr/api/1/datasets/r/e0831d78-5577-4cae-aa00-de5eeaf3ecb6` | `…/lva-vienne-gtfs-rt` (tout en un) | **ODbL**, « Vienne Condrieu Agglomération, L’va » | **30 juin 2027** |
| `vichy` (Mobivie) | `https://www.data.gouv.fr/api/1/datasets/r/c087ca61-f4db-44b2-bdc1-ec221c2bf762` | `…/mobivie-vichy-gtfs-rt-vehicle-position` et `…-trip-update` | Licence Ouverte, « Vichy Communauté, Mobivie » | **29 août 2027** |
| `saint-omer` (Mouvéo) | `https://www.data.gouv.fr/api/1/datasets/r/a490d239-942a-4206-bed5-cef5a2007bcd` | `…/mouveo-saint-omer-gtfs-rt-vehicle-position` et `…-trip-update` | Licence Ouverte, « Communauté d’agglomération du Pays de Saint-Omer, Mouvéo » | **31 décembre 2030** |
| `montelimar` (Montélibus) | `https://www.data.gouv.fr/api/1/datasets/r/974cede8-3a14-4c7b-b94d-b2655c31932e` | `…/montelibus-montelimar-gtfs-rt-vehicle-position` et `…-trip-update` | Licence Ouverte, « Montélimar Agglomération, Montélibus » | **29 juin 2027** |
| `riom` (RLV Mobilités) | `https://www.data.gouv.fr/api/1/datasets/r/90846819-b970-48db-967b-8eb7d2da3e2c` | `…/riom-rlv-mobilites-gtfs-rt-vehicle-position` et `…-trip-update` | Licence Ouverte, « Riom Limagne et Volcans, RLV Mobilités » | **28 août 2027** |
| `dole` (Grandole Mobilités) | `https://transport.data.gouv.fr/resources/81254/download` | `…/tgd-dole-gtfs-rt-vehicle-position` et `…-trip-update` | Licence Ouverte, « Grand Dole, Grandole Mobilités » | **10 septembre 2027** |
| `vierzon` (Le Vib’) | `https://www.data.gouv.fr/api/1/datasets/r/87091347-c7fa-4e63-8fb5-005891ece43b` | `…/le-vib-vierzon-gtfs-rt-vehicle-position` et `…-trip-update` | **ODbL**, « Vierzon Mobilités, Le Vib’ » | **31 juillet 2027** |
| `rumilly` (J’ybus) | `https://www.data.gouv.fr/api/1/datasets/r/9ba40024-aa3c-4e5c-b065-47eef0edf4e6` | `…/jybus-rumilly-gtfs-rt-vehicle-position` et `…-trip-update` | Licence Ouverte, « Rumilly Terre de Savoie, J’ybus » | **3 juillet 2027** |
| `vesoul` (moova) | `https://www.data.gouv.fr/api/1/datasets/r/0d6e6c56-8926-49b3-87e2-13c6f57c136b` | `…/moova-vesoul-gtfs-rt-vehicle-position` et `…-trip-update` | Licence Ouverte, « Communauté d’agglomération de Vesoul, moova » | **31 août 2027** |
| `guingamp` (Guingamp-Paimpol Mobilité) | `https://www.data.gouv.fr/api/1/datasets/r/52057eec-3786-444c-8696-8473c4c6888e` | `…/axeo-guingamp-gtfs-rt-vehicle-position` et `…-trip-update` | **ODbL**, « Armor Argoat Mobilité, Guingamp-Paimpol Mobilité » | **3 juillet 2028** |
| `fougeres` (SURF) | `https://www.data.gouv.fr/api/1/datasets/r/665d6c43-598d-4d9d-aa98-206072f4dfa0` | `…/surf-fougeres-gtfs-rt-vehicle-position` et `…-trip-update` | **ODbL**, « Fougères Agglomération, SURF » | **31 août 2027** |
| `barentin` (MOCA) | `https://transport.data.gouv.fr/resources/82309/download` | `…/moca-caux-austreberthe-gtfs-rt-vehicle-position` et `…-trip-update` | Licence Ouverte, « Caux-Austreberthe, MOCA » | **3 juillet 2027** |
| `saint-pierre-reunion` (Alternéo) | `https://transport.data.gouv.fr/resources/80676/download` | `…/alterneo-civis-gtfs-rt-vehicle-position` et `…-trip-update` | Licence Ouverte, « CIVIS, Alternéo » | **28 février 2027** |
| `avignon` (Orizo) | `https://api.maas-fr.cityway.fr/dataflow/offre-tc/download?provider=ORIZO&dataFormat=GTFS&dataProfil=OPENDATA` | `https://api.maas-fr.cityway.fr/dataflow/vehicule-tc-tr/download?provider=ORIZO&dataFormat=gtfs-rt` et `…/horaire-tc-tr/…` | Licence Ouverte, « Grand Avignon, Orizo » | **7 février 2027** |
| `tignes` (navettes) | `https://zenbus.net/gtfs/static/download.zip?dataset=tignes` | `https://zenbus.net/gtfs/rt/poll.proto?dataset=tignes` (tout en un) | Licence Ouverte, « Haute-Tarentaise, navettes de Tignes » | **11 avril 2027** |
| `val-disere` (navettes) | `https://zenbus.net/gtfs/static/download.zip?dataset=valdisere` | `https://zenbus.net/gtfs/rt/poll.proto?dataset=valdisere` (tout en un) | Licence Ouverte, « Haute-Tarentaise, navettes de Val-d’Isère » | **2 mai 2027** |
| `alpe-dhuez` (Resalp) | `https://zenbus.net/gtfs/static/download.zip?dataset=alpe-huez` | `https://zenbus.net/gtfs/rt/poll.proto?dataset=alpe-huez` (tout en un) | **ODbL**, « Zenbus, Resalp » | **25 avril 2027** |
| `valmorel` (Valmobus) | `https://zenbus.net/gtfs/static/download.zip?dataset=valmorel` | `https://zenbus.net/gtfs/rt/poll.proto?dataset=valmorel` (tout en un) | **ODbL**, « Zenbus, Valmobus » | **10 avril 2027** |
| `prague` (PID) | `https://data.pid.cz/PID_GTFS.zip` | `https://api.golemio.cz/v2/vehiclepositions/gtfsrt/vehicle_positions.pb` et `…/trip_updates.pb` | CC BY 4.0, « Pražská integrovaná doprava (PID), Golemio » | **8 janvier 2027** (toujours publié deux semaines à l'avance) |
| `sofia` (Sofia Traffic) | `https://gtfs.sofiatraffic.bg/api/v1/static` | `https://gtfs.sofiatraffic.bg/api/v1/vehicle-positions` et `…/trip-updates` | CC BY 4.0, « Център за градска мобилност, Sofia Traffic » | **26 décembre 2027** |
| `tromso` (Svipper) | `https://storage.googleapis.com/marduk-production/outbound/gtfs/rb_tro-aggregated-gtfs.zip` | `https://api.entur.io/realtime/v1/gtfs-rt/vehicle-positions?datasource=TRO` et `…/trip-updates?datasource=TRO` | NLOD 1.0, « Svipper, Entur » | **20 juin 2027** |
| `trondheim` (AtB) | `https://storage.googleapis.com/marduk-production/outbound/gtfs/rb_atb-aggregated-gtfs.zip` | `https://api.entur.io/realtime/v1/gtfs-rt/vehicle-positions?datasource=ATB` et `…/trip-updates?datasource=ATB` | NLOD 1.0, « AtB, Entur » | **25 avril 2027** |
| `stavanger` (Kolumbus) | `https://storage.googleapis.com/marduk-production/outbound/gtfs/rb_kol-aggregated-gtfs.zip` | `https://api.entur.io/realtime/v1/gtfs-rt/vehicle-positions?datasource=KOL` et `…/trip-updates?datasource=KOL` | NLOD 1.0, « Kolumbus, Entur » | **31 décembre 2027** |
| `kristiansand` (AKT) | `https://storage.googleapis.com/marduk-production/outbound/gtfs/rb_akt-aggregated-gtfs.zip` | `https://api.entur.io/realtime/v1/gtfs-rt/vehicle-positions?datasource=AKT` et `…/trip-updates?datasource=AKT` | NLOD 1.0, « Agder Kollektivtrafikk, Entur » | **21 mai 2027** |
| `alesund` (FRAM) | `https://storage.googleapis.com/marduk-production/outbound/gtfs/rb_mor-aggregated-gtfs.zip` | `https://api.entur.io/realtime/v1/gtfs-rt/vehicle-positions?datasource=MOR` et `…/trip-updates?datasource=MOR` | NLOD 1.0, « FRAM, Entur » | **28 mai 2027** |
| `kuala-lumpur` (Rapid KL) | `https://api.data.gov.my/gtfs-static/prasarana/?category=` puis `rapid-bus-kl`, `rapid-bus-mrtfeeder`, `rapid-rail-kl` (trois fichiers, dans cet ordre) | `https://api.data.gov.my/gtfs-realtime/vehicle-position/prasarana/?category=` puis `rapid-bus-kl` et `rapid-bus-mrtfeeder` | CC BY 4.0, « Prasarana (Rapid KL), data.gov.my » | **24 janvier 2027** (les navettes du métro, publiées un mois à la fois) |
| `penang` (Rapid Penang) | le même, `rapid-bus-penang` | le même, `rapid-bus-penang` | CC BY 4.0, « Prasarana (Rapid Penang), data.gov.my » | **7 février 2027** |

Pour les 20 réseaux de `metz` à `saint-pierre-reunion`, « … » remplace `https://proxy.transport.data.gouv.fr/resource`.

Les clés de Bordeaux et du Mans ne sont pas des secrets : ce sont les clés publiques imprimées dans le catalogue national,
[transport.data.gouv.fr](https://transport.data.gouv.fr/datasets/offres-de-services-bus-tram-et-scolaire-au-format-gtfs-netex-gtfs-rt-siri-lite)
(`src/data/transport/liveNetworks.ts`).

Tous les réseaux n'en disent pas autant. Brest ne donne ni l'heure d'une position, ni le sens, ni la destination, ni quelles
heures sont calculées en temps réel. L'app ne complète pas, elle déduit seulement ce qui est sûr :

- **l'heure** : une position date du relevé où l'on a VU le véhicule bouger (`dated: false`) ; jamais vu bouger, ou immobile
  depuis dix minutes = « position non datée » ;
- **le sens et la destination** : le dernier quai de sa course, lu dans le fichier des passages ; sinon la direction où il
  regarde, et rien si deux destinations restent possibles (`sure`) ;
- **« temps réel »** : seulement le passage d'un véhicule que l'on voit sur la carte ; les autres sont « horaire prévu »
  (vérifié le 26/12/2026 : les heures d'une course en route bougent de minute en minute, celles des autres suivent l'horaire) ;
- **en route ou garé** : la nuit, le relevé cite encore des véhicules rentrés au dépôt (treize, une à trois heures après la fin
  de leur course). Course finie depuis cinq minutes et véhicule immobile : ni montré ni compté (`parked`).

Les sept réseaux ajoutés le 26/12/2026 (positions datées, sens donné) ont leurs propres pièges :

- **le texte joint au véhicule est son NUMÉRO**, pas sa destination (`headsigns: false`) : on n'en tient pas compte ;
- **une course pas encore partie ne cite que son premier arrêt** (Cannes, Dijon, Valence) : ce n'est pas son terminus. Un bout
  de course n'est cru que s'il finit un chemin de la ligne dans le même sens (`endsThere`, `headingFrom`) ;
- **ni ligne ni course** : véhicule qui ne transporte personne (onze à Amiens un samedi matin), pas montré ;
- **Valence** écrit ses arrêts en capitales sans accents : simples majuscules, les accents manquent. « Valence » écrit seul reste
  la ville d'Espagne ; « Valence, France » est celle de la Drôme (`valence-drome`) ;
- **Amiens** publie deux fichiers : l'un parle la langue du direct mais n'a ni tracés ni couleurs, l'autre les a. `--traces`
  les réunit par numéro de ligne ; ce qui ne se retrouve pas reste en ligne droite d'arrêt en arrêt ;
- **Rennes** ne donne rien de son métro, ni positions ni passages (`silent`) : l'écran le dit ;
- **le Mans, Rennes, Dijon** ne publient leurs horaires que quelques semaines à l'avance : plans à refaire souvent.

Les 20 réseaux ajoutés ensuite le même jour viennent tous du relais national. Leurs pièges :

- **Carcassonne et Barentin** : le direct et le plan n'emploient pas les mêmes noms de lignes et de quais (`WORDS` dans `gen.py`) ;
- **Bourg-en-Bresse** ne dit pas la ligne d'un véhicule, seulement sa course : le plan garde la liste des courses (`TRIPS_ONLY`, `runs`,
  `withLine`). Ces numéros n'ont pas changé de septembre à décembre 2026 ; s'ils changent, refaire le plan ;
- **Pays de l'Or** écrit un numéro de service (« 107-A ») à la place de la destination : on met le dernier arrêt (`heading`). Son fichier
  d'hiver relie des arrêts tout droit : les vrais tracés de l'été servent quand ils passent par les mêmes arrêts (`--traces`) ;
- **un tracé qui ne fait que relier les arrêts** porte `straight` dans le plan : l'app laisse alors le bus là où il dit être, et n'écrit
  jamais « Hors de son trajet habituel ». Un tracé loin de ses propres arrêts est écarté (`ASTRAY`) ;
- **Vienne** est d'abord celle d'Autriche (`vienne-isere`) ; **Saint-Pierre** : il faut avoir écrit « La Réunion » (`onlyIn`) ;
- **Saint-Omer, Pays de l'Or** : le direct cite des minibus à la demande (`TAD`) avec tous leurs arrêts possibles (455 et 156), par ordre
  alphabétique et à des heures de façade. On n'y monte qu'après avoir réservé : ni dans le plan (`is_list`), ni montrés, ni annoncés
  (`onDemand`) ;
- `also` : les autres lieux du réseau que l'on peut écrire (Guérande, La Grande-Motte…).

Les cinq derniers, ajoutés le même soir, publient à leur propre adresse. Leurs pièges :

- **les stations de ski** (Zenbus) ne roulent que l'hiver : au printemps, plus aucun véhicule, puis un plan à refaire en décembre.
  Elles écrivent « départ > arrivée » à la place de la destination ; l'Alpe d'Huez met son nom devant chaque arrêt (`gen.py`) ;
- **Avignon** écrit parfois « Aller » ou « Retour » : on met le dernier arrêt.

Les deux premiers hors de France, ajoutés le 26/12/2026 au soir. Leurs pièges :

- **Prague** publie toute la Bohême centrale : le plan ne garde que la ville (`CITY_ONLY`, `CITY_BUSES`, `COARSER`) et le dit (`partial`) ;
  un car absent du plan n'est alors pas montré. Le fichier des passages ne dit que des RETARDS, sans une seule heure (`delaysOnly`) : il sert
  à savoir où va chaque course, et l'écran dit qu'il n'y a pas d'heures ici. Le métro, lui, donne ses positions ;
- **Sofia** donne lui-même ses noms en lettres latines (`translations.txt`), en capitales pour la plupart, avec quelques lettres cyrilliques
  mêlées (`LOOKALIKES`). Rien sur le métro (`silent`). Ni sens ni direction : la destination vient des passages ;
- les quais n'y sont réunis que dans les pôles : les autres arrêts se réunissent par leur nom (`HALF_GROUPED`).

La Norvège, le même soir, par Entur (service public national) :

- un fichier par comté : le plan garde les lignes dont tous les arrêts sont à moins de 25 ou 30 km (`CITY_LINES`), sans les cars scolaires ;
- le flux garde des positions vieilles de plusieurs heures (307 véhicules à Trondheim, 85 à jour) : l'app écarte déjà les vieilles ;
- leurs passages ne disent que des retards (`delaysOnly`) : les départs d'un arrêt viennent du planificateur d'Entur (`planner`, une question
  pour tous les quais), en temps réel et avec la destination ;
- Entur demande à chaque app de dire son nom (`ET-Client-Name`, champ `headers` du réseau) ; son serveur l'accepte d'un site web ;
- **Oslo (RUT) et Bergen (SKY) n'y donnent aucune position** : leur plan des lignes reste. Le Finnmark (Alta, Kirkenes) n'avait que de vieilles
  positions, Bodø six véhicules, Drammen et Fredrikstad une vingtaine : à revoir un jour de semaine.

La Malaisie, le 27/12/2026, par le portail de données du gouvernement ([documentation](https://developer.data.gov.my/realtime-api/gtfs-realtime)) :

- **quatre demandes par minute au plus** : l'app en fait une toutes les 30 ou 35 s (`everyMs`), jamais plus tôt en revenant sur l'écran, et
  l'adresse porte la barre qui évite une redirection ;
- Kuala Lumpur a **deux fichiers de positions** (`moreVehicles`) et trois d'horaires, que `gen.py` réunit. Le métro n'a pas de positions
  (`silent`) ; la date de fin est celle des bus, le métro se disant valable « jusqu'au 31 décembre » chaque année ;
- le direct dit « T155 Outbound » pour la ligne T155 (`aside`), et des noms que le plan n'a pas partout (`WORDS`). À Penang, les lignes en
  « T…B » roulent sans être dans le plan : le bus est montré, sans son trajet ;
- une position y était datée de 2029 : l'app écarte ce qui a plus de cinq minutes d'avance ;
- ni passages ni destination : l'écran le dit, et la destination vient du tracé suivi.

**À reprendre** (essayés le 26/12/2026, positions fraîches) :

| Réseau | Ce qui manque |
|---|---|
| Montpellier, Toulon, Le Havre, Nice, Angers, Valenciennes, Lens, Chamonix | Leur serveur n'autorise pas la lecture par un site web : il faut notre relais (comme pour les avions). À Nice, Angers, Valenciennes et Lens, plus de la moitié des positions dataient de plus d'une heure |
| Rome, Turin, Venise, Cracovie, Helsinki, Vilnius | Positions fraîches (26 à 91 s), mais lecture refusée à un site web : il faut notre relais |
| Lisbonne | Lisible, mais Carris n'a que ses bus et trams, sans les distinguer, sans destination ni passages : on y perdrait le métro, les trains et les bateaux du plan |
| Szczecin | Lisible, mais ne dit que la course, pas la ligne ; ville pas encore proposée par l'app |
| Kaunas | Relevé vide ce soir-là |
| Malaga, Bucarest, Poznań, Gdańsk, Bilbao, Pays-Bas, Boston, Toronto, Brisbane, Adélaïde | Positions fraîches (36 à 85 s), mais lecture refusée à un site web : il faut notre relais. Bilbao : le métro seulement (huit rames), les bus n'avaient rien ce soir-là |
| Rouen | Lisible, mais le plan officiel n'a pas de vrais tracés (303 sur 354 vont tout droit d'un arrêt à l'autre) : le plan d'OpenStreetMap reste |
| Orléans, Dunkerque, Agen, Arras, Fréjus | Des passages, mais aucune position ce soir-là |
| Tours | « Trop de demandes » (429) dès la première |
| Nîmes | Serveur en panne ce soir-là |

Le Havre, Chartres, Dunkerque et Rouen sont aussi redonnés par Bus Tracker, un site de bénévole : on ne prend que ce que publie le
réseau lui-même.

**Essayés le 26/12/2026 et laissés de côté** (relevés répétés pendant quatre minutes, un samedi de fêtes) :

| Réseau | Pourquoi |
|---|---|
| Évreux, Dieppe, Honfleur, Yvetot | Positions renouvelées toutes les deux à cinq minutes : trop vieilles pour dire « en direct » |
| Fluo Haut-Rhin, Sel et Vermois | Pareil, et deux ou trois cars seulement |
| Semo (Val-de-Reuil), Vernon, Lisieux, Granville, Forbach | Aucun véhicule ce jour-là : à revoir un jour d'école |
| Longwy | Aucun vrai tracé de rue : la moitié est dessinée dans le Sahara, le reste va tout droit d'un arrêt à l'autre ; positions d'une à trois minutes |
| Beaune | Un seul car à jour, et un plan qui finit le 31 décembre 2026 |
| Montluçon | Ne dit que la course, et les numéros de course ont tous changé en une semaine |
| Aléop (Pays de la Loire), Atoumod (Normandie) | Des régions entières, pas une ville. Aléop marche bien : à reprendre avec les cars régionaux |
| CDG Express | Pas encore ouvert, données provisoires, sans licence |

### Refaire un plan

**Tout seul** (27/12/2026) : `renouveler.py`, lancé par `.github/workflows/web.yml` à chaque mise en ligne et deux fois par semaine, refait
les plans qui finissent dans moins de trois semaines, depuis les adresses de `plans.json`. Le plan refait part avec le SITE, pas dans le dépôt
(GitHub n'a pas le droit d'y écrire) : les dates du tableau sont donc celles du dépôt, le site peut être en avance. Un nouveau plan n'est pris
que s'il finit plus tard, garde au moins la moitié des lignes et des arrêts, reste au même endroit, roule déjà et passe les essais ; sinon
l'ancien reste. Ce qui s'est passé est écrit dans Actions › « Version web » › « Renouveler les plans de lignes ». À savoir : GitHub arrête
les lancements programmés d'un dépôt où rien n'a bougé depuis 60 jours (un e-mail prévient, un bouton les relance).

À la main, quand le réseau change ses lignes avant la date de fin : `renouveler.py --reseau metz`, ou bien les commandes
ci-dessous. Après la date de fin, les véhicules restent visibles, mais une ligne nouvelle n'aurait ni nom ni couleur.

```bash
python3 -I docs/transports/direct/gen.py bordeaux chemin/vers/gtfs.zip
python3 -I docs/transports/direct/gen.py rennes chemin/vers/gtfs.zip --licence "ODbL 1.0"
python3 -I docs/transports/direct/gen.py amiens chemin/vers/gtfs.zip --traces chemin/vers/second.zip
npx jest src/data/transport src/domain/liveTransit.test.ts
```

Bourg-en-Bresse et Pays de l'Or : `--traces` avec leur second fichier. La Baule, Vienne, Guingamp, Vierzon, Fougères, Alpe d'Huez et Valmorel : `--licence "ODbL 1.0"`. Un
hébergeur refusé ? Le catalogue national garde une copie de chaque plan (« historique » en bas de la page du réseau).

### Ajouter une ville

1. Vérifier dans le catalogue national (hors de France : sur le portail du réseau lui-même) : positions des véhicules publiées, SANS compte, licence qui permet l'usage commercial.
   Un plan sous ODbL oblige à publier le plan allégé sous ODbL : le dire dans le tableau.
2. Vérifier que le serveur laisse un site web le lire (en-tête `access-control-allow-origin`).
3. Fabriquer le plan, ajouter le réseau à `LIVE_NETWORKS` et son adresse à `plans.json`, son hôte à `scripts/web-security.mjs`, son nom à la page
   confidentialité et aux mentions légales. Le test `liveNetworks.test.ts` vérifie le reste.

### Ce qu'on ne fait pas

- Inventer : un véhicule est dessiné entre deux positions REÇUES, jamais plus loin que la dernière. Une position de plus de
  100 secondes n'est plus dite « en direct » ; au-delà de dix minutes, le véhicule disparaît.
- Dire « temps réel » pour un horaire de papier : chaque départ précise « temps réel » ou « horaire prévu ».
- Reprendre des positions CALCULÉES d'après les horaires (Transitous…) en les présentant comme vraies.

### Les deux images de la carte d'accès

`assets/images/earth/direct-{jour,nuit}.webp` : notre propre carte, le tram C place de la Bourse, à une position donnée par
le réseau le 26 décembre 2026. Refaites par `node scripts/earth/affiches.cjs direct`.

## « Plan des lignes » : les villes sans direct

Métros, trams, trains de banlieue, funiculaires, téléphériques et bateaux de ligne d'une ville, avec leurs arrêts, leurs
couleurs et leurs correspondances. Source : OpenStreetMap (relations « route »). Pas de bus : il y en a trop pour un plan
lisible, leurs lignes sont dans l'écran « Transports ». Pas de trains de grandes lignes : à dire.

```bash
python3 -I docs/transports/direct/osm.py relever <dossier>          # une demande toutes les 40 s : trois heures pour tout
python3 -I docs/transports/direct/osm.py fabriquer <dossier>        # tous les plans et la liste des villes
python3 -I docs/transports/direct/osm.py fabriquer <dossier> lyon   # un seul plan, pour regarder
npx jest src/data/transport src/features/live
```

- `villes.json` : les villes, leur centre (Open-Meteo ou le catalogue de l'app), le rayon, `open` = l'arrêt ou la ligne où
  s'ouvre la carte. Une ville sans aucune ligne fixe n'a pas de fichier et n'est pas dans la liste.
- **Les trains** : seulement les réseaux urbains nommés dans `trains` (villes.json), relevés à part (`<ville>-trains.json.gz`). Un
  ensemble = des expressions sur les étiquettes (`network`, `ref`…) et, s'il existe, le mot du coin : `word` (« RER », « S-Bahn »,
  « Cercanías ») se lit devant le numéro et sert de titre dans « Toutes les lignes » (dont la recherche, `src/domain/transitSearch.ts`,
  fonctionne dans toutes les villes sans rien ajouter : numéro, genre, destination, arrêt, sur le téléphone seulement). `by: colour` : pas de numéro connu des
  voyageurs (Lisbonne, Porto), une couleur = une ligne. `trainsKm` : jusqu'où chercher autour du centre
  (4 km d'ordinaire). Un train dont les gares se suivent déjà sur un chemin gardé (le retour, un direct) n'est pas une branche. Le
  RER C est rangé par tronçons dans OpenStreetMap : ses « branches » sont ces tronçons.
  Un réseau trop mal renseigné n'est pas montré (New York : des tracés en miettes ; Brno : deux gares par ligne).
- Rien n'est complété : ligne sans numéro, sans couleur ou sans arrêts → elle reste ainsi, l'app le dit. Un tracé troué garde
  son trou (`more`). Funiculaire ou bateau dont on ne connaît que le trajet : dessiné, sans arrêts.
- **Seulement ce qui roule** : écartés, la ligne écrite en travaux, projetée ou fermée, celle dont la date d'ouverture est à
  venir, et celle dont la moitié des arrêts est en travaux (la ligne C du Havre, fin 2027). Un arrêt que la ligne ne dessert
  plus (`stop_inactive`, quai démoli) n'est pas montré.
- **Le numéro et le nom** : la pastille porte le numéro (`name`). Un bateau, un funiculaire ou un téléphérique a parfois aussi un
  nom (`title`) : « 24 · Polybahn ». Le mot du genre (« Tram », « Ferry ») n'est ni l'un ni l'autre.
- **Les noms** : en lettres latines quand OpenStreetMap les donne aussi ainsi (« Σύνταγμα » → « Syntagma ») ; sinon, comme sur
  place. Jamais traduits ni transcrits par nous.
- Une ligne fausse, disparue, ou qui ne sert que les soirs de match s'écarte dans `REJECTED` ou `REJECTED_LINES` avec sa raison ;
  mal rangée (un métro dit « tram »), elle se range dans `KIND_FIXES`. La vraie correction se fait dans OpenStreetMap.
- Avant de mettre en ligne, regarder ce que le programme écrit : chaque ligne écartée y est, avec sa raison.
- **Licence** : ces fichiers sont une base dérivée d'OpenStreetMap, donc sous **ODbL 1.0** (écrit dans chaque fichier, dans
  l'aide de l'écran et dans les mentions légales).
- Quand une ville passe « en direct », l'ajouter à `LIVE_NETWORKS` et la retirer de `villes.json`.
