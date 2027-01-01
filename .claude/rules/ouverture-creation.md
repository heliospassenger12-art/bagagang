---
paths:
  - "src/features/start/**"
  - "src/features/launch/**"
  - "src/features/onboarding/**"
  - "src/features/home/**"
  - "src/features/roadtrip/**"
  - "src/features/trip/**"
  - "src/domain/oneWay.ts"
  - "src/domain/roadTrip.ts"
  - "src/domain/destinations.ts"
  - "src/domain/placeNames.ts"
  - "src/ui/dateAnchor.ts"
  - "src/ui/DateField.tsx"
  - "src/data/destinations.ts"
  - "src/data/zones.ts"
  - "src/services/towns.ts"
  - "docs/pochettes/**"
  - "docs/gang/**"
  - "docs/kling-ouverture/**"
  - "docs/logo/**"
---

# Ouverture, carrousel de pochettes, accueil, création d'un voyage, aller simple, road trip

  Écran de démarrage de l'app (`expo-splash-screen` dans `app.json`) : fond crème `#FEF3E7`, comme la vidéo et comme l'icône (le nom écrit, rien d'autre : `docs/logo/`).
  Sur le site, si l'iPhone refuse la vidéo (économie d'énergie) : le MÊME film en image animée (`ouverture.webp`, à refaire avec la vidéo), jamais l'ancienne animation dessinée.
  Sur le site, l'ouverture est dans la PAGE, pas dans l'app (30/12 : la première visite commençait par cinq secondes de page blanche) : le logo, tout de
  suite, puis le film pendant que l'app se télécharge ; sa dernière image attend si l'app n'est pas prête (`scripts/web-app/ouverture.js`, `site-web.md`).
  L'app dit seulement quand son premier écran est là (`pageCover.web.ts`). Vidéo muette dès sa création, sinon Safari sur iPhone ne lance rien.
  Ouverture (24/12, rythme refait le 27/12) : VIDÉO de 3 s (`LaunchVideo`, `assets/videos/ouverture.mp4`, dessin animé fait par IA depuis l'illustration
  d'accueil, consignes dans `docs/kling-ouverture/` ; pauses, charge et propulsion de la valise montées par `rythme.py`), muette, un toucher la passe ; « Réduire les animations », vidéo qui ne démarre pas en 3 s
  ou en erreur : l'animation dessinée (`LaunchAnimation`) reprend (sur le site : le logo, immobile). Jamais plus de 6 s. Sur le site : à chaque ouverture (`?launch=0` la saute ; un navigateur piloté par un programme ne la joue qu'avec `?launch=1`).
  Le début, court : animation d'ouverture → le prénom, seul et FACULTATIF (`OnboardingScreen` ; pas d'e-mail) → DEUX
  façons de commencer (`src/features/start/StartChoice` : organiser, chercher des idées ; « J'importe mon voyage » retirée le 28/12, son image est passée à « Mon voyage de A à Z », l'import est dans la création du voyage : `ImportCall`, bouton JAUNE qui respire et brille, demande du propriétaire) et, discret,
  « Découvrir l'app en 1 minute » (`/tutorial`, aussi dans « Mon compte »). Le carrousel se retrouve toujours (27/12, demande du
  propriétaire) : `/start` (`StartScreen`), par le chevron en haut de l'accueil et par « retour » depuis l'écran d'une pochette. Il a
  TOUJOURS QUATRE pochettes (`START_WAYS`), même sans voyage (demande du 28/12) : « Mon voyage de A à Z », « Je cherche des idées », « Mes futurs voyages » (= l'accueil, et la première pochette pendant un voyage) et « Mes anciens voyages » (`/past`,
  `PastTripsScreen`, avec Souvenirs). À chaque lancement (`OpeningGate`, `opening.ts` ; demande du 28/12) : AUCUN voyage, ou tous terminés → le carrousel, sur « Mon voyage de A à Z », ou sur « Mes anciens voyages » pendant les DEUX SEMAINES qui suivent un retour (30/12 : on croyait tout effacé ; `startWays`, aller simple compté à partir de ses 30 jours) ; dès UN voyage en cours, à venir ou épinglé → « Mes futurs voyages » (l'accueil). Sauf lien vers un écran précis ; sans voyage, une alerte à voir passe aussi par l'accueil
  (`useUrgentNews` : code attendu, appareil inconnu, arrivée, voyages fermés). RIEN d'écrit au-dessus des pochettes : ni prénom, ni titre, ni « Accueil » (demande du 27/12) ; sans voyage, « Plus tard » est tout en bas. L'accueil reste ÉPURÉ : ne pas y remettre ce qui a sa pochette. Une seule fois (`onboardingDone`). Prénom passé :
  « Moi » (`UNNAMED`), redemandé avant d'inviter ou de rejoindre (`useNameGate`), et jamais envoyé par-dessus le prénom du
  compte. Dans l'icône d'un iPhone, cet écran propose aussi « Reprendre mes voyages » ; si l'on vient de les emporter de Safari, il ne montre que cela, « Vos voyages vous attendent » (`site-web.md`). L'écran des choix (27/12, demande du propriétaire) = des POCHETTES illustrées (coins ronds et cadre de la couleur du thème, jamais de bord dentelé), une par une en grand, sur un manège sans fin (`ring.ts` ; à deux pochettes, chacune y est deux fois ; glisser, toucher une voisine, « Ouvrir ») ; dessin
  de la pochette `Pack.tsx`, images et couleurs `packLook.ts` (illustrations IA, consignes dans `docs/pochettes/`), jamais rien de
  repris d'une marque de cartes. Au toucher, `StartVeil` (posé à la racine) : la pochette gonfle, tremble et EXPLOSE vers
  nous, son décor inonde l'écran, voyageurs et éclats (`shards.ts`, fabriqués par `docs/pochettes/eclats.py`) nous arrivent dessus, puis l'écran suivant ;
  surtout pas une ouverture de paquet de cartes (demande du propriétaire). Une seule horloge. Transform et opacité seulement ; avec
  « Réduire les animations », rien ne tourne tout seul et l'on passe directement. Sur le site, le toucher qui suit un glissement est ignoré
  (`dragged`). Titres qui arrivent mot à mot : `KineticTitle` (`@/ui`), pour les moments de marque.
  **Accueil** (refait le 29/12 : « bien plus joli et cohérent avec le restant de l'application »), comme une pochette ouverte : `HomeHero` = nuages peints
  (`nuages.webp`, fabriqués par `docs/pochettes/nuages.py`), rayons, « On part ? » et l'avion en papier (`HomeFlight`) avec les DEUX VOYAGEURS DE LA POCHETTE « Je
  cherche des idées » ; dès que quelqu'un du gang a un avatar, c'est le gang qui est assis dans l'avion, moi devant (`homeGang` : quatre au plus, jamais les
  voyageurs simulés seuls ; dessin dans `drawFlight`). Ne pas revenir aux petits personnages dessinés par le code. Un seul bouton corail, « Nouveau voyage » (la destination n'est demandée qu'une fois, sur l'écran suivant).
  Puis mes voyages : grande image et bandeau de couleur (`TripCard` ; `roundColor` par ordre de création : la couleur d'un voyage ne change pas quand on le déplace) (`TripList` ; par dates, du plus proche au plus lointain ; appui long comme sur l'iPhone : les cartes tremblent, on les glisse,
  on les épingle en haut, « − » supprime pour le créateur seul après « Êtes-vous sûr ? » ; ordre et épingles sur ce téléphone seulement :
  `session.tripOrder`, `pinnedTripIds`, règles dans `tripOrder.ts`), puis de grandes tuiles de couleur à autocollant, deux par ligne, jamais de liste blanche (`HomeTiles`, `StickerTile`, `homeColors` : installer
  l'appli dans un navigateur, rejoindre, exemple avant le premier voyage, tops, globe ; l'avis est dans « Mon compte »). « Nouveau voyage » → TROIS QUESTIONS, une
  par écran (`StepScreen` : bandeau Lagon, trois traits, un seul bouton, « Passer » si utile ; en haut à droite, le GLOBE, demande du 1er janvier : à la question 1 il s'ouvre en `/globe?pick=1`, « Partir ici » y remplit la destination (`globePick.ts`) sans toucher aux dates ni ouvrir un deuxième voyage, et ajoute une étape en road trip) : 1 « Où et quand ? »
  (`NewTripForm` : destination et dates, RIEN d'autre ; le nom est celui de la destination et se change dans « Modifier le
  voyage », seul usage de `TripForm` ; dates : UN calendrier pour les deux, `TripDatesCard` +
  `TripDatesSheet`, règles dans `dateRange.ts`, aussi dans « Modifier le voyage » (changer le départ garde le retour déjà choisi s'il vient encore après ; un jour passé est grisé et une ligne le dit, sans l'interdire) : il reste ouvert entre le départ et le
  retour, qui est au plus tôt le lendemain ; le DÉPART SEUL suffit, « Sans date de retour » : c'est un ALLER SIMPLE, `Trip.oneWay`, `src/domain/oneWay.ts` ; ne jamais inventer ni
  réclamer un retour, ne jamais montrer `endDate` ni une durée dans ce cas : `formatTripDates` partout ; `endDate` n'est alors que la fin de la période à
  organiser ; en ligne `end_date` = `OPEN_END`, sans nouvelle colonne ; rangé avec les anciens voyages 30 jours après le départ) ; le voyage est CRÉÉ ici, puis `/trip/<id>/start?step=who|budget|where` (`TripStartScreen`) :
  2 « Qui vient ? » (`WhoStep` : adultes, enfants, animaux ; aucune invitation ici ; scène `TravelersStage`, qui reste en haut quand on défile : voyageurs ILLUSTRÉS (`docs/gang/README.md`), jamais de petits bonshommes dessinés par le code ; enfants et ados ont leurs propres dessins ; chaque « + » a son entrée, jamais deux fois de suite la même (`arrivals.ts`), sauf le BÉBÉ : un fondu, rien d'autre ; à l'ouverture, seuls les avatars font leur entrée, l'un après l'autre, une fois : fiche `profil-aeroport-arrivee.md` ; « Réduire les animations » : chacun est là tout de suite) ; 3 « Quel budget ? » (`BudgetStep`). Tout est enregistré au fur et à mesure : le
  chevron revient en arrière sans rien perdre (`where` = la question 1 remplie, elle modifie le voyage). « Je pars en solo »
  règle l'étape Gang du fil ; « Passer » la laisse à faire. Fin : la page du voyage, directement, sans animation (28/12). Ne pas rajouter de question. Ensuite, le fil « Préparer le voyage » guide
  jusqu'au départ ; pendant et après, UNE suggestion (`NextStepCard`, `nextTripStep` ; au retour : le livre s'il y a des photos à soi sur l'appareil ; sinon, pour l'invité qui n'a jamais organisé de voyage, « À votre tour ? » vers `/trip/new` ; sinon les photos à ajouter), fermée pour de bon par sa croix.

  Destination (« Où allez-vous ? », `DestinationField`) : propositions des villes connues (`DESTINATIONS`,
  `src/data/destinations.ts`, recherche dans `src/domain/destinations.ts`), des régions, îles, pays et parcs (`ZONES`, liste écrite à la main dans
  `src/data/zones.ts` : « Bretagne », « Italie », « Disneyland ») et de toutes les villes (`useDestinationSearch`) ; un endroit reconnu règle fuseau et devise
  (jamais une devise que l'app ne gère pas) ; un endroit INCONNU ne bloque jamais la création et n'est jamais corrigé. « st malo » et une faute légère se
  retrouvent.
  Un nom partagé par plusieurs pays (31/12, 8 336 noms, `docs/villes/doublons.py`) : seul, c'est la ville la plus connue vue de France (`renown` : la
  française dès 50 000 habitants, sinon l'écart de taille décide). « Valence » est dans la Drôme, « Lagos » au Nigeria, « Vienne » en Autriche. Les autres
  viennent APRÈS, pays et région sur leur propre ligne ; un village sans habitants connus (« Strasbourg (Canada) ») n'est proposé que si sa précision est
  tapée. Une ville de `DESTINATIONS` au nom d'une grande ville française porte `frenchFirst` et ne se trouve qu'avec son pays. Tout ce que l'app écrit
  elle-même dans une destination passe par `townText`, `writtenPlace` ou `placeInCountry`, jamais `city.name` brut ; un billet par `bookingCity` ou
  `bookingStayCity` (gare, code postal, pays de l'adresse, ville de départ). `src/services/townTwins.test.ts` relit la liste entière.
  « , Portugal » ou « (Canada) » écrit est respecté, une région aussi (« Winslow, Arizona »).
  Titres : `atPlace` (« en Corse », « au Japon ») et `fromPlace` (« d’Annecy »), jamais « à » ou « de » collé à la main devant une destination.

- **Dates : on repart toujours de la dernière date vue** (`src/ui/dateAnchor.ts`, `DateField`) : valeur, sinon `openAt`, sinon la dernière
  choisie dans CE voyage, sinon son début ; jamais aujourd'hui. Une fin s'ouvre au lendemain du début. Billet importé avec plusieurs
  dates sans libellé : `dateChoices`, on demande « Laquelle est la bonne ? » (`DateChoices`) ; les dates d'achat sont écartées.

- **Road trip** (`src/domain/roadTrip.ts`, `src/features/roadtrip/`, `/trip/<id>/route`) : un voyage à plusieurs étapes.
  Les étapes sont ÉCRITES DANS LA DESTINATION (« Lisbonne (2 nuits) → Porto → Braga ») : aucune colonne en base, rien
  à migrer. Ne jamais afficher `trip.destination` brut : `routeLabel(…)` (sans les nuits), ou `routeSummary(…, max)` là où la place est comptée (timbre,
  cachet, titre d'une carte : les noms entiers, sinon la première et la dernière étape, jamais une moitié de nom). Une étape garde sa parenthèse
  quand elle la distingue d'une autre ville (« Sagres (Faro) »), affichée « Sagres ». Formulaire : bascule
  « Un endroit / Road trip » (`WhereField`, `RouteStopsEditor` ; 2 étapes au moins, 8 au plus). Ce qui veut UNE ville
  prend la première étape (`mainDestination`, déjà dans `findDestination`, `destinationCityName`, `matchCity`) ou
  l'étape regardée (`useFocusDestination` : celle du créneau qu'on remplit, sinon choisie sur ce téléphone avec `StopSwitcher`, sinon celle du jour, sinon
  la première) pour Activités, Organiser et la météo ; Transports liste toutes les étapes. Distances TOUJOURS « à vol
  d'oiseau » (`routeLegs`), jamais de temps de route inventé : « Voir la route » ouvre Plans / Google Maps. Point
  d'une étape (30/12) : TOUJOURS le sien (`knownStopPoint` ; villes lues à l'ouverture du voyage, `TripTowns`), jamais celui d'une voisine du catalogue
  (Sagres et Lagos ne sont pas Faro) ; un nom partagé prend la ville qui est sur la route (`onTheWay` : Lagos après Sagres est au Portugal, Valence après Barcelone en Espagne) ;
  sinon cherché par son nom (Open-Meteo, comme la météo). Ville du jour : `stopOnDay`, `daysByStop` (nuits non décidées : on y est le jour d'arrivée,
  et la dernière étape jusqu'au bout). La route
  est tracée sur la Terre en 3D (`EarthCard`, étapes numérotées ; toucher une étape y vole). Valise : activité `roadTrip` (papiers,
  chargeur… ; les règles d'un pays ne sont jamais affirmées, ce sont des vérifications à faire). Plusieurs idées
  cochées dans « Mes idées » donnent un road trip.
- **Mobilité réduite (PMR)** (demande du 31/12) : « Qui vient ? » a une ligne « Mobilité réduite » qui se déplie : une case par personne (soi, adulte,
  ado, enfant, bébé). La personne cochée arrive assise, avec le MÊME dessin (`…Sit.webp`). C'est une donnée de santé : elle reste sur ce téléphone
  (`session.companionsByKey`), jamais envoyée ni montrée au gang, jamais déduite d'un avatar en fauteuil. Les écrans la lisent par `useNeedsAccess`.
