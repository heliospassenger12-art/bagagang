# Le radar : les avions et les trains en direct, sur le globe

« Avions » et « Trains », sur le globe (`src/features/radar/`), sont **éteints tant qu'on ne les choisit pas**. Un seul à la
fois. Toucher un véhicule ouvre sa fiche ; « Monter à bord » l'accompagne en 3D, sous le ciel de l'heure et la météo du lieu.
`useGlobeRadar.ts` tient la caméra et la météo, `useTrainRadar.ts` et `usePlaneRadar.ts` savent chacun lire et dire leurs
véhicules. Un nouveau genre de véhicule = un `RadarKind` de plus.

## Les avions

- **La source** : [adsb.lol](https://www.adsb.lol/docs/open-data/api/) (ODbL, sans compte ni clé). Les avions disent eux-mêmes où
  ils sont ; des passionnés les écoutent avec une antenne. **500 demandes par jour et par adresse IP** : une demande par minute,
  et seulement écran regardé. Ce n'est pas un outil de navigation : un avion absent n'a peut-être été écouté par personne.
- **Une case à la fois** (`CELL_MILES`, `nextCell`) : le monde est coupé en cases de 2° sur 3° ; on demande les avions à moins de
  463 km de leur milieu. Le service ne connaît que la case.
- **De vraies positions, 75 secondes plus tard** (`DELAY_MS`) : l'avion va d'une position REÇUE à la suivante, jamais au-delà de la
  dernière. Sans nouvelles, il y attend, puis disparaît (`isQuiet`).
- **Avions de ligne seulement** : compagnie ET modèle doivent être dans `public/radar/planes.json`. Ni avion privé, ni
  hélicoptère, ni militaire, ni avion dont le propriétaire demande la discrétion.
- **Son trajet** est celui que ce numéro de vol fait d'habitude (`fetchFlightRoute`, CC0), demandé seulement si l'on touche l'avion.
  `flightLeg` ne l'écrit que s'il colle avec sa position et son cap. Jamais d'heure d'arrivée : personne ne nous la donne.
- **Sur le site**, adsb.lol ne répond pas aux pages web : il faut le relais `supabase/functions/avions`. Son adresse est dans
  `EXPO_PUBLIC_PLANE_RELAY`, donnée à la construction du site ; sans elle, la tuile « Avions » n'apparaît pas (`canSeePlanes`).
  L'app iPhone lit adsb.lol directement.
- **Mettre le relais en ligne** (accord du propriétaire obligatoire) : fonction `avions`, **sans** vérification de compte
  (`verify_jwt` désactivé, le globe s'ouvre sans compte), puis `EXPO_PUBLIC_PLANE_RELAY` dans `.github/workflows/web.yml`. Tous les
  visiteurs du site partagent alors les 500 demandes du jour (une réponse sert une minute à tous ceux qui regardent la même case ;
  douze demandes par minute au plus) : au-delà, l'écran dit « Pas de nouvelles des avions ». Quelqu'un qui voudrait nuire peut user
  cette réserve : le radar des avions du site se tairait jusqu'au lendemain, rien d'autre.
- **Écartés**, car réservés à un usage non commercial ou payants : OpenSky, adsb.fi, airplanes.live, ADS-B Exchange.

`planes.json` (compagnies, modèles) et `airports.json` (6 292 aéroports) sont **FABRIQUÉS** par `avions.py` et `aeroports.py` :
leurs explications sont en tête de chaque programme. On corrige le programme, jamais le fichier.

## Les trains

Le radar montre les trains que la SNCF annonce, tous en même temps, là où ils devraient être.

- **La source** : les horaires temps réel de la SNCF, sur
  [transport.data.gouv.fr](https://transport.data.gouv.fr/datasets/horaires-sncf) (ODbL, sans compte ni clé, lisible depuis un
  navigateur). Un seul fichier pour tout le pays, refait toutes les deux minutes, 140 Ko comprimé (`src/services/trainRadar.ts`).
  Rien ne dit à ce service l'endroit que l'on regarde.
- **La SNCF ne donne pas la position des trains**, seulement leur heure dans chaque gare, retards compris. L'app calcule donc la
  place de chaque train entre deux gares, sur les rails (`src/domain/trainRadar.ts`), et **le dit** sur chaque fiche. Un relevé de
  plus de 15 minutes n'est plus montré.
- **Ce qu'on y voit** : TGV INOUI, OUIGO, Lyria, ICE et Intercités de loin ; les TER et une partie de la banlieue de plus près.
  Pas les autres compagnies, ni le RER et les Transilien.

# Le réseau ferré du radar

La SNCF publie les gares et les heures de chaque train, **jamais son tracé**. `rails.py` fabrique donc un petit réseau des
voies (`public/radar/rails.json`), et `src/domain/rails.ts` y cherche le chemin le plus rapide entre deux gares, pour poser le
train sur ses rails.

**`rails.json` est FABRIQUÉ : on ne le modifie jamais à la main.** On corrige `rails.py`, puis on relance.

## D'où viennent les données

| Quoi | Source | Licence |
|---|---|---|
| Les voies et leur vitesse | OpenStreetMap, par le serveur public `overpass.openstreetmap.fr` | ODbL, « © les contributeurs d'OpenStreetMap » |
| Le nom, le code et la place des gares ; quelles gares se suivent | SNCF Voyageurs, [« Réseau SNCF TGV, Intercités et TER »](https://transport.data.gouv.fr/datasets/horaires-sncf) | ODbL |

`rails.json` mélange les deux : il est lui aussi sous **ODbL**, et les deux sources sont à citer là où l'on montre les trains.

## Relancer

Il faut Python 3 (rien à installer, sauf Pillow pour l'image) et les horaires de la SNCF, décompressés dans un dossier vide :
<https://eu.ftp.opendatasoft.com/sncf/plandata/Export_OpenData_SNCF_GTFS_NewTripId.zip>

    python3 -I docs/radar/rails.py relever   <dossier GTFS> <dossier des voies>   # télécharge les voies (~30 min, 38 Mo)
    python3 -I docs/radar/rails.py fabriquer <dossier GTFS> <dossier des voies>   # écrit rails.json (~1 min)
    python3 -I docs/radar/rails.py dessiner  <image.png>                          # dessine le réseau : à REGARDER
    npx jest src/domain/rails.test.ts

- Les deux dossiers restent **hors du dépôt**.
- Le serveur des voies est gratuit et partagé : une demande à la fois, une pause entre deux. Un relevé arrêté reprend où il en
  était ; pour des voies fraîches, partir d'un dossier vide.
- S'il manque un morceau (serveur trop occupé), `relever` et `fabriquer` s'arrêtent et disent lequel : relancer `relever`, qui
  ne redemande que cela.
- Quand le refaire ? Les voies changent peu : le fichier ne périme pas. Mais une gare ou une liaison nouvelle n'y entre qu'en
  relançant, par exemple au changement d'horaires de décembre.

Dernier relevé : **26 décembre 2026** (horaires du 25 décembre 2026 au 31 mai 2027). 2 561 gares, 3 057 nœuds, 3 239 arêtes,
240 Ko, 124 Ko une fois comprimé.

## Comment le chemin est choisi

- Le plus rapide ; à une minute près, le plus court.
- **TGV INOUI, OUIGO, Lyria et ICE** prennent les lignes à grande vitesse. **Tous les autres** les évitent : TER, Intercités,
  trains de nuit, tram-trains, navettes, et la famille « Train » (Paris – Bordeaux, Nantes, Rennes ou Bruxelles par les lignes
  classiques). Il faut alors demander `railPath(rails, de, vers, { highSpeed: false })`.
- Les horaires corrigent ces deux règles là où ils prouvent le contraire. Des TER prennent la ligne à grande vitesse (Lille
  Europe – Calais, Sablé – Laval). Des TGV restent sur la ligne ordinaire (Turin – Milan, Lyon – Dijon) : à grande vitesse, ils
  mettraient bien moins de temps que prévu. `railPath` s'en occupe tout seul.
- Un train ne fait pas demi-tour sur un aiguillage : chaque nœud a deux côtés, on entre par l'un et on sort par l'autre.
- Pas de chemin, ou un détour trop grand pour être vrai (plus de 2,2 fois le vol d'oiseau, plus 25 km) : `null`, et l'app ne
  dessine rien.

La famille du train et le code de la gare se lisent dans l'arrêt : « StopPoint:OCE**TGV INOUI**-**87547000** ».
« Car TER » et « Car à réservation » roulent sur la route : ne pas les poser sur les rails.

## Ce que contient `rails.json`

```
{
  "v": 1, "date": "2026-12-26", "source": "…",
  "nodes":    [lat, lon, lat, lon, …],              en 1e-4 degré ; chaque nœud est écrit en différence avec le précédent
  "edges":    [[a, b, vitesse, "tracé"], …],        a et b = 2 × nœud + côté (0 ou 1) ; vitesse de la ligne, en km/h ;
                                                    tracé = points entre les deux nœuds, en « encoded polyline » de 1e-4 degré,
                                                    le premier par rapport au nœud a ; un 1 en plus à la fin = grande vitesse
  "stations": {"87547000": ["Paris Austerlitz", nœud, …], …},     plusieurs nœuds : quais séparés, le plus utilisé d'abord
  "quick":    ["code-code", …],                     là, même les TER prennent la ligne à grande vitesse
  "slow":     ["code-code", …]                      là, même les TGV restent sur la ligne ordinaire
}
```

## Limites

- **C'est le tracé probable, pas le vrai.** Un train détourné, ou qui prend une autre ligne ce jour-là, sera dessiné au
  mauvais endroit.
- **Précision : une soixantaine de mètres.** Les deux sens et les quais d'une gare ne font qu'une ligne, au tracé allégé. Vu de
  très près, un train peut être à côté de ses rails (`TOLERANCE = 30` dans `rails.py` ferait mieux, pour 271 Ko).
- **Un seul chemin par trajet et par sorte de train.** De Lyon à Dijon, environ un TGV sur trois est plus rapide que les autres et
  prend sans doute la ligne à grande vitesse : on dessine le chemin de la majorité.
- **Les vitesses sont celles de la ligne**, pas celles du train. Là où OpenStreetMap ne dit rien, c'est un repère : la vitesse
  médiane des voies de la même sorte.
- Un train qui change de sens sans s'arrêter dans une gare de ses horaires n'a pas de chemin : aujourd'hui, seulement les TGV
  directs de Paris et de Lyon à Cluses (8 trains sur toute la période).
- Absents, car ils ne sont pas dans ces horaires : la Corse, le RER et les Transilien. À l'étranger, seulement les lignes que
  prennent les trains de la SNCF et de ses partenaires.
