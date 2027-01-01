---
paths:
  - "docs/destinations/**"
  - "docs/villes/**"
  - "docs/tops/**"
  - "docs/ski/**"
  - "docs/photos/**"
  - "docs/couvertures/**"
  - "docs/envies/**"
  - "docs/activites/**"
  - "docs/fermes/**"
  - "docs/liens/**"
  - "public/neige/**"
  - "public/liens/**"
  - "scripts/stay/**"
  - "public/france/**"
  - "public/monde/**"
  - "public/stay/**"
  - "src/data/catalog/**"
  - "src/data/ski/**"
  - "src/data/*Art.ts"
  - "src/data/*Tiles.ts"
  - "src/data/*Packs.ts"
  - "src/data/town*"
  - "src/data/zones*"
  - "src/data/inspiration*"
  - "src/data/placePhotos.ts"
  - "src/data/polarPhotos.ts"
  - "src/features/ideas/**"
  - "src/features/tops/**"
  - "src/features/inspiration/**"
  - "src/features/stay/**"
  - "src/domain/places.ts"
  - "src/domain/placePhotos.ts"
  - "src/domain/tripCatalog.ts"
  - "src/domain/closedPlaces.ts"
  - "src/domain/osmHours.ts"
  - "src/domain/stayPack.ts"
  - "src/domain/siteCatalog.ts"
  - "src/domain/towns.ts"
  - "src/domain/sights.ts"
  - "src/domain/ideas.ts"
  - "src/domain/tops.ts"
  - "src/domain/inspiration.ts"
  - "src/domain/skiResorts.ts"
  - "src/domain/partnerPhotos.ts"
  - "src/domain/kindDrawing.ts"
  - "src/services/tripCatalog.ts"
  - "src/services/siteCatalog.ts"
  - "src/services/placeLinks.ts"
  - "src/services/placePhotos.ts"
  - "src/services/discoverOsm.ts"
  - "src/ui/RemoteImage.tsx"
  - "src/ui/envieColors.ts"
---

# Lieux, photos et dessins fabriqués : villes, France, tops, ski, « Où partir ? », catalogue du séjour

- Photos des lieux (`src/domain/placePhotos.ts`, `src/services/placePhotos.ts`, `PlaceThumb`, `PlacePhotoHeader`) :
  Wikimedia Commons SEULEMENT (licence libre, auteur et licence obligatoires, `sanitizePlacePhoto`), crédit affiché
  sous la photo sur la fiche du lieu (lien vers la page Commons). Lieux du catalogue : `src/data/placePhotos.ts`,
  GÉNÉRÉ par `docs/photos/gen.py` (article Wikipédia proche ET au nom correspondant, sinon photo Commons prise à
  moins de 150 m dont le nom de fichier contient le nom du lieu ; relu à la main) : ne jamais l'éditer à la main.
  Lieux OpenStreetMap : photo seulement par leurs étiquettes `wikimedia_commons` / `image` (fichier Commons) ou
  `wikidata`, jamais deviner par le nom. Sans photo sûre :
  le dessin BagaGang de son genre (27/12, demande du propriétaire : `docs/activites/`, `src/data/kindArt.ts` GÉNÉRÉ par `installer.py`,
  `src/domain/kindDrawing.ts`, `kindDrawing()`), toujours marqué « Illustration » ; l'icône seulement si aucun dessin ne dirait juste.
  Restaurant, café ou bar du catalogue sans photo de lui : ILLUSTRATION de ce qu'on y sert (`illustration`,
  `DISHES`/`ILLUSTRATED` de `gen.py`, chaque photo regardée), toujours marquée « Illustration » sur la vignette et
  « ce n'est pas une photo du lieu » sur la fiche ; jamais pour un monument ou un marché. Demande réseau (liste `NETWORK_NEEDS`), mémorisée sur le téléphone ; adresses réécrites vers
  `upload.wikimedia.org`. Jamais de photo Google (payant, compte requis).
- Photographes partenaires (`src/domain/partnerPhotos.ts`, `PARTNER_PHOTOS` dans `src/data/partners/`, livrée VIDE) :
  une photo prêtée par licence ÉCRITE et datée (`docs/legal/CONTRAT-PHOTOGRAPHE.md`) remplace la photo libre d'une
  destination de « Où partir ? » pendant la licence, puis l'app revient seule à la photo libre. Les écrans lisent
  `INSPIRATION` dans `src/data/inspirationThemes.ts` (jamais dans le fichier généré). Crédit « nom · photographe
  partenaire » (`photoCredit`, `PlacePhoto.partner`), nom et lien dans la page `/suggestions`. Un fichier sous
  licence n'entre JAMAIS dans le dépôt (il est public) ; son hôte s'ajoute à `img-src` de `scripts/web-security.mjs`.

- **Toutes les villes** (28/12, `docs/villes/README.md`) : `public/villes/` (toutes les communes de France, villes du monde de plus de 1 000
  habitants, GeoNames puis Wikidata et OpenStreetMap : `docs/villes/monde/autres.py` ; une ville ajoutée ne prend jamais le nom d'une ville déjà là ; `src/domain/towns.ts`, `src/services/towns.ts`, retenues dans `src/data/townBook.ts` pour que `knownDestination` les trouve) et
  `public/lieux/` (lieux connus avec photo, `src/domain/sights.ts`, `useAround`). GÉNÉRÉS : ne pas les éditer. Autour d'une ville on montre
  30 km, et une AUTRE ville n'est jamais une activité (Genève n'est pas « à ne pas manquer » à Annecy).
- **Régions, îles, pays, parcs** (30/12, `src/data/zones.ts`, écrit À LA MAIN, `zones.test.ts`) : une ligne = nom, pays, sa façon de dire (« en », « au »,
  « sur l’île de »), le point de la ville où l'on va, autres écritures. Un point se RELÈVE (`public/villes`, `tops/around/centers.ts`, Wikidata), jamais de
  mémoire : le test le compare à nos données. Pays : `ALL_COUNTRIES`. `catalogCityFor` ne donne que la ville écrite (jamais une voisine ni un homonyme :
  « Lagos » n'est pas l'Algarve) ; une ville hors catalogue montre aussi les lieux du catalogue tout proches (`catalogPlacesNear`). L'import d'un
  billet lit `BOOKING_PLACES` (villes qu'une réservation cite souvent), pas les fichiers.
- **« Je cherche des idées »** (28/12, `/ideas`, `src/features/ideas/`, `src/domain/ideas.ts`, `src/services/ideas.ts`) : refait le 31/12
  à la demande du propriétaire (les rangées de photos « ne donnent pas du tout envie »). On LANCE L'AVION EN PAPIER (`FlightScene.tsx` : tiré au
  doigt ou « Décollage ! ») : il traverse les affiches d'« Où partir ? » et se pose sur une destination surprise (`src/domain/landing.ts`,
  `useLandings.ts` : France, Europe ou monde ; jamais au hasard un pays en guerre, un cimetière, une statue ni une image de satellite).
  Dessous, une recherche et cinq grandes tuiles, jamais de rangées ; les continents sont dans les listes. Mouvement réduit : ni vol ni nuages. Page d'un pays (`/ideas/JP`), d'une ville (`/ideas/city`), listes entières ; tout mène à « Nouveau voyage », destination écrite.
  `public/pays/` est GÉNÉRÉ (`docs/villes/pays.py`). Numéro = popularité mesurée, jamais une note ; l'insolite n'est pas numéroté (`Place.odd`).
- **Dessins des villes** (`townArt(nom, pays)`, `src/services/townArt.ts`) : celui de l'app, sinon celui du site (`public/villes-dessins/`, vingt
  par pays, et pour la France les 200 plus grandes et 52 villes de vacances : `docs/villes/france.json`) ; « Illustration », jamais une photo. Couverture d'un voyage : `TripCoverImage` (l'image de l'app dessous, donc jamais de trou sans réseau).

- **Destinations générées** (`docs/destinations/`, `src/data/catalog/generated.ts` GÉNÉRÉ par `gen.py`, liste dans
  `top100.json`, lots de 10) : lieux connus lus sur Wikidata et Wikipédia. `escaleStars` = notoriété (nombre de langues de
  Wikipédia), montrée « Très connu » / « Connu », jamais en étoiles ; texte = début de l'article Wikipédia fr, crédité sur la fiche (CC BY-SA 4.0) ;
  photo = fichier Commons de la fiche Wikidata, lue en ligne avec son crédit. JAMAIS de prix, d'horaires, d'adresse
  ni de durée pour ces lieux (les sources ne les donnent pas) ; pas de restaurants. Les lieux écrits à la main passent
  d'abord, sans doublon. Un faux lieu se retire dans `REJECTED_NAMES` de `gen.py`, jamais dans le fichier généré.
  Relevé approfondi d'une ville (`"deep": true`, `perCity`, `capScale`, `minLangs` dans `top100.json`, `DEST_ONLY=clé,clé`) :
  Lyon et Strasbourg ; `KEEP_ANYWAY` garde un lieu relu à la main malgré `minLangs`.

- **Illustrations des destinations** (`docs/couvertures/`, `src/data/destinationArt.ts` GÉNÉRÉ par `installer.py` depuis
  `liste.json`, images dans `assets/images/destinations/`) : dessins faits par IA à la charte BagaGang, jamais présentés
  comme des photos. `tripCover()` choisit à l'affichage : une illustration choisie à la main est toujours respectée ; un
  lieu non dessiné reçoit une image sans lieu reconnaissable, jamais une autre ville.
- **Popularité** (`docs/popularite/`, 01/01/2027) : une seule mesure pour le monde (articles, lectures, guides de voyage libres, visiteurs), elle range les tops, les
  pays et Explorer. Quartiers, marchés et promenades se lisent peu : plancher écrit à la main (`docs/popularite/planchers.json`), lieux et noms manquants dans
  `docs/villes/connus.json` (`lieux`, `ecartes` : jamais montrés, `noms` : « Sensō-ji », pas « Temple Sensō »). À refaire pour chaque continent, palmarès publiés à côté comme contrôle. Jamais les notes de Google ni une liste publiée recopiée : elles servent de contrôle, hors de l'app. `src/data/catalog/twins.ts` (à la
  main) : la fiche des lieux écrits à la main, pour ne pas montrer deux fois le même musée.
- **Centre d'une ville** : GeoNames pose parfois la ville loin de ce qu'on y visite (Dubaï à quinze kilomètres, Bombay à dix-sept). Point relu dans
  `docs/villes/centres.json` (un lieu central de Wikidata), lu par `villes.py`. Une ville du catalogue est toujours une VILLE, même si une région ou un
  pays porte son nom (Grenade, Istanbul, Dubaï) : `WHOLE` dans `src/data/aroundAreas.ts` liste les seuls territoires.
- **L'île où l'on dort n'est pas une visite** : `src/data/islandReach.ts` (GÉNÉRÉ par `docs/villes/iles.py`, à relancer après `ranger.py`) dit jusqu'où
  va chaque île ; `sightsNear` ne la propose que vue d'ailleurs (Moorea depuis Papeete, jamais Tahiti).
- **Noms piratés ou en langue étrangère** : Wikidata se fait vandaliser (le lac Rose, 01/01/2027). Comparer de temps en temps `noms.json` aux titres
  des articles (fichiers publics `page.sql.gz`, pas l'API) ; corriger dans `connus.json › noms`.
- **Stations de ski** (`docs/ski/`, `src/data/ski/resorts.ts` GÉNÉRÉ par `gen.py`, `src/domain/skiResorts.ts`,
  `src/data/ski/index.ts`) : stations d'Europe (`resorts.ts`) d'Amérique (`resortsAmerica.ts`, `SKI_ZONE=amerique`), d'Asie (`resortsAsia.ts`, `SKI_ZONE=asie`), d'Océanie et d'Afrique (`resortsSouth.ts`, `SKI_ZONE=sud`, 01/01/2027) lues sur Wikidata (fiches « station de sports d'hiver ») et dans les
  catégories de Wikipédia (villages-stations, montagnes où l'on skie ; règles dans `docs/ski/README.md`). Faits STABLES seulement : nom, pays,
  point GPS, altitude, site officiel (jamais l'accueil d'une mairie). JAMAIS de prix de forfait ou de logement,
  d'enneigement ni de nombre de pistes : la carte « Station de ski » (`SkiResortCard`, Activités) ouvre le site
  officiel ou des recherches web neutres. Proposées dans « Où allez-vous ? » (clé `ski-Q…`) et sur le globe
  (pastille « Ski ») ; un voyage vers une station (ou de type Ski) ajoute au catalogue du séjour les lieux
  « neige » d'OpenStreetMap (loueurs, écoles de ski, luge). Ne jamais écrire « toutes les stations » : c'est ce que
  Wikidata et Wikipédia référencent, et l'app le dit. Fiche fausse → `REJECTED` dans `gen.py` (on écarte, on ne corrige pas).
  Pays d'une station : dans `DESTINATION_COUNTRIES` ; sans relevé de papiers (`docs/papiers/`), l'app dit
  « pas encore de relevé » et renvoie au site officiel. Test : `src/data/ski/resorts.test.ts`.
  Sud de l'équateur : la saison va de juin à septembre (`skiSeason(day, latitude)`). Fuseau : `src/data/timezones.ts`, GÉNÉRÉ par `docs/ski/fuseaux.mjs` (les
  grands pays en ont plusieurs), à relancer après `gen.py` ou `inspiration.py`.
  Noms de tous les jours (« Chamonix », « Les 2 Alpes », « Orcières ») : `SPOKEN` dans `src/data/ski/index.ts`, écrit à la main, par identifiant.
- **Le village de chaque station** (31/12) : `public/neige/<Q…>.json`, GÉNÉRÉ par `scripts/stay/stations.mjs` depuis la planète (marche à suivre : `docs/liens/README.md`) :
  boutiques et activités à moins de 5 km, SANS ce que `sorties/` a déjà ; au plus 60 par métier et 400 par station, les plus proches. Une activité sans nom porte
  celui de son genre. `siteCatalog.ts` l'ajoute aux loisirs quand il y a de la neige.
- **Les liens** (31/12) : `public/liens/<0 à 511>.json` et `enseignes.json`, GÉNÉRÉS par `scripts/stay/liens.mjs` depuis la même lecture de la planète (site,
  menu, à défaut page Facebook ou Instagram, que le bouton nomme) et `docs/liens/wikidata.py` (site officiel, P856). Une fiche n'en lit qu'un ou deux. À relancer
  après toute réfection de `france/`, `monde/`, `lieux/` ou `neige/`. Une enseigne n'a un site que si son nom désigne une seule fiche Wikidata (95 % des magasins).
- **Catalogue du séjour** (`src/domain/tripCatalog.ts`, `src/services/tripCatalog.ts`, `src/features/stay/`) : dès
  qu'un voyage est prévu, l'app télécharge D'AVANCE ce qu'OpenStreetMap connaît autour de chaque étape (visites,
  restos, loisirs, stades, commerces utiles) et le garde sur le téléphone (`escale.trip-catalog.v1`, 30 jours, puis
  rafraîchi) : Activités s'en sert sans réseau. Tant qu'il en manque, la carte dit « Revenez plus tard pour avoir
  l'ensemble du catalogue de votre séjour ! » (`CatalogStatus`, page du voyage et Activités). Le serveur Overpass
  est gratuit et partagé : UNE demande à la fois, une pause entre deux, attente après un échec (30 s, 2 min,
  10 min), jamais de boucle (`downloadTripCatalog`) ; deux serveurs publics (`OVERPASS_URLS`, aussi dans
  `scripts/web-security.mjs` ; le dernier qui a répondu passe d'abord). Ils refusent (406) une demande anonyme : l'app
  donne donc l'adresse du SITE, jamais la page (`IDENTITY`, `referrerPolicy: 'origin'`), pour ce service seulement ;
  sur téléphone, `User-Agent: BagaGang/1.0`. Demandes légères (« visites » en quatre), une partie refusée ne bloque
  pas les suivantes, raison du refus affichée sous la carte (`lastOverpassIssue`) ; une réponse coupée (`remark`) n'est jamais gardée. Ne part du
  téléphone que le centre de l'étape et, pour les commerces, le logement ARRONDI à ~1 km (`dailySearchPoint`) : le
  point exact reste sur le téléphone, et seuls les événements que la personne VOIT servent à trouver son logement.
  Réglages › « Catalogue du séjour » coupe le téléchargement automatique (`session.catalogAutoOff` ; un bouton
  « Télécharger » reste). Si la place manque, le catalogue cède la sienne, jamais les voyages. Les réponses
  d'Overpass ne se testent pas depuis le cloud (hôte fermé) : tests avec de fausses réponses seulement, à dire.
- **Destinations préparées d'avance** (27/12) : `public/stay/<centre>.json` (les 7 parties du catalogue) et `public/stay/lignes/<centre>.json`
  (lignes de « Transports »), avec `src/data/stayPacks.ts` et `transitPacks.ts` : GÉNÉRÉS par `node scripts/stay/preparer.mjs` et
  `node scripts/stay/lignes.mjs` (code même de l'app, serveur d'OpenStreetMap France, une ville écrite seulement si tout est arrivé).
  L'app lit d'abord ce fichier (`src/domain/stayPack.ts`) : rien n'est demandé à Overpass, sauf « Mettre à jour », un séjour au ski,
  un logement à plus de 4 km du centre ou une destination hors liste. À refaire de temps en temps (rien d'automatique).
  Les lignes entre deux visites (« Comment y aller ») : `public/stay/trajets/`, par `node scripts/stay/trajets.mjs`, même règle.
- **Toute la France d'avance** (28/12, `docs/villes/README.md`) : `public/france/` = ce qu'OpenStreetMap connaît dans tout le pays (outre-mer
  compris), par cases d'un demi-degré coupées en quatre quand elles sont lourdes ; `sorties/` (visites, loisirs, stades, sensations, guides) et
  `table/` (restos, commerces). GÉNÉRÉ par `node scripts/stay/france.mjs`, contrôlé par `verifier.mjs france`. Après le fichier de la destination,
  l'app lit ces cases (`src/domain/siteCatalog.ts` : jusqu'où aller et combien garder, `src/services/siteCatalog.ts`) ; une case manque = rien,
  jamais une moitié. « Que faire à… » (`/ideas/city`) s'en sert aussi (`siteAround`). Changer une étiquette dans `places.ts` = refaire le relevé.
  Cuisine et régimes (30/12, `foodTags.ts` : des signes dans la colonne des goûts, après eux) : ajoutés aux restos déjà rangés de `france/` et `stay/` par
  `node scripts/stay/regimes.mjs`. `public/monde/` ne les a PAS encore : ils viendront à la prochaine lecture de la planète (+1 Mo environ).
- **Le globe** (2/01) : `public/globe/`, GÉNÉRÉ par `scripts/stay/globe.mjs` à partir de tous les autres, donc toujours en dernier (fiche `terre-3d`).
- **Le reste du monde d'avance** (28/12) : `public/monde/`, même format, cases de 4 degrés ; lu dès que le point est hors de France. Tiré du fichier
  officiel de la planète OpenStreetMap (`docs/villes/monde/`), GÉNÉRÉ par `node scripts/stay/monde.mjs`, contrôlé par `verifier.mjs monde`. Dans un
  quartier très dense, on garde les lieux les mieux décrits (`DENSE`) ; loin de toute ville, seuls ceux qui ont une fiche Wikidata. `public/` doit
  rester loin de 1 Go, la limite de GitHub Pages (environ 760 Mo aujourd'hui). Un nom écrit dans un autre alphabet montre d'abord sa forme latine.
- **Stades** (28/12, `docs/stades/`) : OpenStreetMap range souvent un vrai stade parmi les « centres sportifs ». Ceux de Wikidata d'au moins 1 000 places
  (ni démolis, ni en projet, ni corrida) sont AJOUTÉS à la partie « stades » de `public/france/`, `monde/` et `stay/` par `node scripts/stay/stades.mjs`,
  à relancer après toute réfection de ces dossiers. Identifiant `wikidata:Q…`. Une mise à jour des stades relit le site, jamais OpenStreetMap seul.
- **Lieux fermés** (31/12, défaut 15 de l'essai : Marineland, La Sambuy, un téléphérique arrêté en 1969) : deux protections.
  1. `docs/fermes/fermes.json`, tenu À LA MAIN : ce que l'on ne peut plus visiter (fermé pour de bon ou pour des années, détruit, pas encore construit),
  avec sa raison, une date « à revoir » s'il doit rouvrir, et sa source ; `gardes` = relus et gardés. Tous les générateurs la lisent, et
  `python3 -I docs/fermes/fermes.py` retire ces lieux des fichiers déjà fabriqués (`src/data/closedPlaces.test.ts` vérifie qu'aucun ne reste).
  Au moindre doute on GARDE : une ruine, un château vide, une gare devenue musée se visitent. Une ligne d'OpenStreetMap se retire par SON
  identifiant, jamais par sa fiche Wikidata (le nouveau musée porte parfois celle de l'ancien). À refaire de temps en temps : `fermes.py relever`.
  2. `src/domain/closedPlaces.ts` (`saysClosed`) : un lieu dont le nom ou les horaires disent « fermé », « closed », « geschlossen »… dans sa fiche
  OpenStreetMap n'est jamais montré, à la lecture de la carte comme des fichiers. Une phrase ne compte que si TOUS ses mots sont connus.
  Horaires : `osmHours.ts` comprend aussi les dates (« Jan 01 off » → « Fermé le 1er janvier »), pas seulement les jours de la semaine.
- **La vie d'une petite commune** (`EVERYDAY_THEMES`) : piscine, bibliothèque, centre culturel, centre équestre, domaine viticole, vente à la ferme ;
  un bassin privé n'est jamais proposé (`leisure=swimming_pool` seulement si la carte le dit ouvert à tous).

- **« Les tops »** (`src/features/tops/`, `src/domain/tops.ts`, `/tops`, tuile sur l'accueil) : présentés comme « Quelle carte
  postale ? » (demande du propriétaire) : une question, un filtre par famille (`TOP_GROUPS`), « Surprends-moi », puis 32 images encadrées de
  couleur, deux par ligne (`FramedTile`, `CardPicture`) ; même chose dans `/tops/<genre>` (numéro en pastille, le 1 en grand) : 100 lieux au plus par région, pays, continent et monde, rangés par popularité mesurée (`docs/popularite/`) ; sans article, pas de numéro. Jamais « meilleurs ». `src/data/catalog/tops/` est GÉNÉRÉ par
  `docs/tops/gen.py` (méthode : `docs/tops/README.md`) : ne pas l'éditer. Un fichier par genre, chargé à son ouverture (`loadTopRows`) :
  ne jamais importer `rows/*` directement, l'app deviendrait énorme.
- **Photos relevées à l'avance** (`CommonsPhoto`, `decodeCommonsPhoto`, `thumbUrl` dans `src/domain/placePhotos.ts`) : tops, lieux générés
  du catalogue, fêtes et stations de ski (`src/data/catalog/photoCredits.ts`, GÉNÉRÉ par `docs/photos/catalogue.py`). Auteur et licence
  toujours écrits près de la grande photo ; vignette de liste en 250 px, tuile en 500 px, jamais l'image entière.
  Photo venue d'Internet : toujours `RemoteImage` (`src/ui`), jamais `Image` seule (il réessaie quand Wikimedia dit « trop de demandes » : dix secondes d'attente demandées, donc l'icône est dessous dès le début ;
  vignette `thumbUrl` 250 ou 500, et seules les cartes proches de l'écran sont montées).
- **« Où partir ? »** (`src/features/inspiration/`, `src/domain/inspiration.ts`, `/inspiration`, entrée sur l'accueil) :
  10 envies, 395 destinations (100 d'Europe hors du « top 100 », 100 d'Amérique, 100 d'Asie, 95 d'Afrique et d'Océanie depuis le 01/01/2027, mêlées à tour de rôle), une par une en plein écran (« Ça me tente » / « Passer »,
  geste ET boutons). Refait le 27/12 (« très laide, très peu de couleurs ») : une envie = une AFFICHE plein écran (`EnviePage`), dessinée par IA
  (`assets/images/envies/`, `docs/envies/`), jamais présentée comme une photo ; chaque envie a son monde de couleurs (`envieColors.ts`, contraste testé ;
  `envieLook.ts`), gardé dans ses cartes (`DeckCard`) et dans « Mes idées » (`IdeaCard`). `src/data/inspiration.ts` est GÉNÉRÉ par `docs/destinations/inspiration.py` depuis
  `inspiration.json` (photo = fiche Wikidata, créditée ; sans photo sûre, icône) : ne pas l'éditer à la main.
  « Mes idées de voyage » reste sur le téléphone (`session.inspirationLikedByUser`, jamais synchronisé) :
  UN seul bouton « Créer un voyage » en bas, on COCHE les idées à y mettre (`toggleTripIdea`, 5 au plus,
  une seule idée = cochée d'office) ; il ouvre `/trip/new?destination=…` (noms cochés, modifiables).
- **Adresses** (31/12) : `node scripts/stay/adresses.mjs rues` puis `main`, à relancer après `france.mjs ranger` (et `stades.mjs`). `rues` ajoute la commune
  qui manque et, pour un lieu sans adresse, le numéro le plus proche à moins de 50 m (Base Adresse Nationale), écrit avec un « ~ » devant dans la
  ligne → `near`, montré « Près du 12 rue X » : JAMAIS dit être la sienne, jamais mis dans un événement. Pas pour un parc, une plage, un belvédère.
  `main` pose les sites, menus et tables reconnues de `docs/liens/main.json` (tenu à la main, une source par ligne). `tidyAddress` met le numéro devant
  une rue française ou anglaise ; `placePhones` écrit le numéro d'un lieu comme on le compose. Une ligne qui change partout → avancer `SITE_SINCE`.
- `fermes.json` écarte aussi les saunas de rencontre réservés aux adultes, que la carte range parmi les spas.
- **Accès en fauteuil** : après `france.mjs`, `monde.mjs`, `preparer.mjs`, `stations.mjs`, `trajets.mjs` ou `docs/villes/ranger.py`, relancer `ACCES=<dossier> node scripts/stay/acces.mjs`
  (`docs/acces/README.md`), sinon l'accès disparaît des fichiers refaits. `src/data/catalog/placeAccess.ts` est GÉNÉRÉ.
- **Une ville qui porte le nom de sa région ou de son État est une ville** (01/01/2027) : `areaFor` cède devant la ville lue (`townBook`) ; sinon Québec
  montrait Montréal, Washington Seattle, Izmir Éphèse. Les petits noms (« Rio », « Vegas », « CDMX ») sont dans `EVERYDAY` (`domain/destinations.ts`).
- **Lacs et baignades** (1/01/2027, `docs/baignade/baignade.py`, `src/domain/waters.ts`) : un plan d'eau n'est PAS une baignade. Genre `lake` ; `swimming` seulement si la carte ou `permis.json` le dit.
  Bassins techniques retirés. À relancer après toute fabrique de lieux, puis `docs/villes/corriger.py` (noms vandalisés, renommée des lieux écrits à la main, `twinFame.ts`).
- **Restaurants** : une table du pays ou un label passe devant ; les enseignes (`chains.ts`) après. Jamais de note inventée.
