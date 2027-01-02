---
paths:
  - "src/features/discover/**"
  - "src/features/wishes/**"
  - "src/domain/families.ts"
  - "src/domain/swipe.ts"
  - "src/domain/resortStay.ts"
  - "src/domain/trades.ts"
  - "src/domain/placeLinks.ts"
  - "src/domain/places.ts"
  - "src/domain/explorerSearch.ts"
  - "src/domain/foodTags.ts"
  - "src/domain/theme*.ts"
  - "src/domain/companions.ts"
  - "src/domain/seasonalEvents.ts"
  - "src/domain/farParks.ts"
  - "src/domain/sports.ts"
  - "src/domain/excursion.ts"
  - "src/domain/polarIdeas.ts"
  - "src/domain/shelves.ts"
  - "src/ui/familyColors.ts"
  - "docs/destinations/events*"
  - "docs/parcs/**"
---

# Explorer, « Ça vous tente ? », thèmes, genres de lieux, rendez-vous éphémères, matchs, excursions

- **Explorer = une question et de grandes images** (29/12, choix du propriétaire ; « Activités » / « Découvrir » dans ce document = cet onglet) :
  « Envie de quoi à Annecy ? » (`DiscoverScreen`), une recherche, « Surprends-moi ! » (les idées une par une), puis une image par FAMILLE (`src/domain/families.ts` :
  À voir, Bien manger, Nature, S'amuser, Sortir, Se détendre, Shopping, « En ce moment » ; Neige, « Pour le gang » et « Avec un enfant » seulement s'il y a lieu).
  Des couleurs franches (demande du 28/12, « trop fade ») : haut de page Lagon, « Surprends-moi ! » Soleil, une couleur par famille (`src/ui/familyColors.ts`, contraste testé).
  Les anciens volets (Idées, Agenda, Pratique, Envies) perdaient les gens : ne pas les remettre, ni rien ajouter à cette page. Une image ouvre SA page
  (`FamilyScreen`, `/discover/family?f=see&around=…`) : pastilles par genre, liste, « Filtres » derrière une icône. En haut à droite : la CARTE (`ExplorerMap`, dans
  l'onglet : la ville en 3D, une famille à la fois, une carte par épingle en bas ; le lieu regardé est corail des deux côtés, bord de sa carte et épingle, demande du 28/12 : faire défiler la bande
  allume l'épingle et y amène la ville, toucher l'épingle amène sa carte ; la carte ne se recadre JAMAIS toute seule une fois déplacée au doigt, `useHeldFrame`) et le CŒUR (`/wishes`, avec l'accord du gang). `useExplorer` donne les lieux aux trois.
  LA CARTE EST DANS CHAQUE ONGLET (demande du 1er janvier 2027) : « Que faire à… », chaque famille, « En ce moment » (théâtres, cinémas, salles, stades), matchs et excursions ont le
  même bouton rond (`familyMapPath`, `&map=`) ; elle montre exactement les lieux de la liste, triés et filtrés pareil (`listed`), et le retour ramène à la liste.
  Les pages de famille (31/12, « refais la DA de ce menu ») : de grandes images encadrées d'une couleur franche, le premier lieu en grand s'il a sa photo, puis deux par ligne
  (`PlaceTiles` / `PlaceTile`, aussi pour la recherche et les goûts du gang) ; genres en grosses pastilles à icône de couleur (`KindPill`). JAMAIS revenir aux cartes blanches en liste.
  Une petite tuile dit le genre (ou la cuisine), la distance et le prix ; la durée et le reste sont sur la fiche. Sans photo : le dessin du genre (« Illustration »), sinon son icône
  sur des rayons, visibles aussi pendant que l'image arrive. Le crédit de la photo est sur la fiche du lieu.
  « Se détendre » : salles de sport et bibliothèques en dernier (`LAST`, `placesInFamily`), sauf pour qui les aime.
  De novembre à mars (`isColdThere`), ce qui se fait dans l'eau dehors et dans les arbres passe derrière. Une AMAP n'est jamais proposée.
  Tout nouveau genre de lieu doit avoir sa famille (test). « Sur place » est dans le menu du voyage, les transports aussi.

- **Séjour dans une station de ski** (31/12, demande du propriétaire : « on reste très proche de la station ») : `useDiscoverData().resort` est rempli par le nom de la
  station, ou par un voyage de type Ski à moins de 4 km d'elle. Alors, partout (Explorer, « Ça vous tente ? », « Que faire à… », proposition) :
  - AUCUNE autre station, ni la sienne en « activité » (`withoutResorts` : elle a sa carte). Pas non plus de « À une journée d'ici ».
  - On part de la station, le plus près d'abord. Rayon d'office (`resortReachKm`) : 3 km s'il y a 40 activités, 5 km s'il y en a 15, sinon 10 ; boutiques et
    restaurants ne comptent pas dans ce calcul. « Voir plus loin », en bas d'une famille, ouvre à 10 km. Rien d'ajouté à l'accueil d'Explorer.
  - Le plus possible de boutiques et d'activités : genres `localShop` et `resortFun`, dont le MÉTIER (`trades.ts` : boulangerie, sport, souvenirs, laverie,
    luge sur rails, chiens de traîneau…) est dans `Place.topKind`. Lus dans `public/neige/` (fiche `catalogues.md`) et montrés SEULEMENT en station (`fitsStay`).
    Un métier nouveau reçoit son nom, son icône et ses mots de recherche. Une boutique ne sort jamais dans « Ça vous tente ? » ni toute seule dans la proposition.
- **Un lien vers le site partout où il existe** (31/12, « TRÈS IMPORTANT » pour le propriétaire) : `PlaceLinkButtons`, le même sur la fiche d'un lieu, d'une idée,
  d'un top et d'une étape du programme. Dans l'ordre : « Voir le menu », « Site du restaurant » / « Site officiel », sinon « Site de l'enseigne » (dit comme tel),
  sinon, pour une activité au ski, « Site de la station ». Aucun : « Chercher sur le web », qui dit que c'est une recherche (nom et ville, rien d'autre).
  JAMAIS un lien deviné. Une envie écrite se cherche en la touchant ; une envie de lieu et un commerce de « Sur place » ouvrent leur fiche.
  Le menu s'ouvre sur le site du restaurant : ces sites refusent d'être affichés dans une autre page, ne pas promettre le contraire.

- **Trouver ce qu'on cherche** (30/12, essai à plusieurs) :
  - La recherche comprend les mots des gens (`src/domain/explorerSearch.ts`, synonymes écrits à la main : « fondue », « luge », « quand il pleut », « avec les
    enfants »). Elle ne dit que ce que la donnée écrit : une phrase au plus dit d'où vient la réponse (`note`), un mot laissé de côté se dit (`ignored`), les
    presque-réponses sont à part (« Dans le même esprit »), et ce que BagaGang n'a pas (médecin, hôtel, distributeur : `outside`) se cherche dans Plans ou Google
    Maps avec ces mots et le nom de la ville (`searchOnMap`). Un nouveau genre de lieu y reçoit ses mots.
  - Cuisine et régimes (`src/domain/foodTags.ts`) : seulement `cuisine` et `diet:*` d'OpenStreetMap, « à vérifier sur place ». « Régime » (`DietSheet`) est dans « Bien
    manger » ; le choix reste EN MÉMOIRE (`phoneMemory.ts`) : il peut parler de santé ou de religion, donc ni enregistré, ni montré au gang.
  - « Ma position » (`useAroundMe`, premier choix de « Autour de » après la ville) : demandée au toucher seulement, en mémoire, jamais envoyée ; aucune recherche
    OpenStreetMap autour d'elle.
  - Tenir ce qu'on annonce : le rayon choisi trie vraiment (`useExplorer`) et ne vaut que pour l'écran ; « Ça vous tente ? » reste à 15 km, le reste derrière « Voir
    aussi plus loin ». Une distance dit d'où elle part (`awayLabel` : « 300 m du centre », « tout près »), une durée se lit « 30 min sur place ».
    Une région, une île ou un pays n'a pas de « centre » : « 38 km de Brest » (`townOfZone`), et en tête son nom suffit (`reachLabel`), jamais « 249 km autour du centre ».
  - La renommée est une pastille « Très connu » / « Connu » (`fameOf`), JAMAIS des étoiles : on les lisait « bien noté ». Les étoiles sont celles de la rédaction.
  - Un lieu écrit à la main garde ses étoiles mais prend la popularité mesurée de sa fiche (`Place.renown`, posée par `useShelves`) pour être CLASSÉ : Belém et les Hiéronymites en tête à Lisbonne. Sous 60 lieux écrits à la main (`THIN`), ceux de `public/lieux` complètent.
    « Incontournable » est pris (l'envie forte d'une personne).
  - Une grande enseigne passe après les autres tables, même quand OpenStreetMap ne la dit que dans le nom (`isChain`, `domain/chains.ts`, liste tenue à la main).
  - À la saison du ski (`isSkiSeason`, hémisphère compris), les stations à moins de 30 km d'une ville s'ajoutent à « Neige » (`withResorts`) ; une montagne qui est
    surtout une station se dit « Station de ski », sauf si elle est très connue (le Ventoux).
  - « Église », « Mosquée »… (`sacredKindOf`, `worship.ts`) seulement si le NOM du lieu le dit ; sinon « Église, temple, mosquée ». Jamais pour une ancienne
    église devenue mosquée (Sainte-Sophie, Chora) : on ne tranche pas.
  - « Fermé le lundi » (`closedOn`, `osmHours.ts`) : seulement quand les horaires d'OpenStreetMap le disent sans aucun doute ; jamais « ouvert ».

- **« Choisir » pour une case libre** (30/12, `slotTarget`) : Explorer repart d'une page neuve (ni l'ancienne recherche, ni la carte) ; pour un déjeuner
  ou un dîner, « Bien manger » s'ouvre directement. La case visée reste écrite (« Pour samedi matin »), une croix l'oublie.
- **« Que faire à Annecy ? »** (28/12, `WhatToDo`) : juste sous la couverture du voyage, avant « Préparer le voyage », des raccourcis vers les
  familles d'Explorer qui ont vraiment des lieux ici (`familyPath`, mêmes noms et icônes). Les activités doivent se voir SANS descendre ni chercher.

- **« Ça vous tente ? »** (`SwipeScreen`, `/trip/<id>/discover/swipe`, `src/domain/swipe.ts`) : les idées une par une, en
  grand (paquet de 100 lieux, demande du 29/12, ceux avec photo d'abord, tiré à l'ouverture ; petite ville : complété par le catalogue du séjour
  et par des cartes sans photo, `useSwipeCandidates`). MES thèmes d'abord, autour du logement placé (`swipePool`, `swipeCenter`, 15 km), sinon du centre, puis les
  autres idées jusqu'à remplir le paquet (`fullSwipeDeck` ; ni en pleine nature, ni pour des envies à dates : là, « Voir aussi les autres idées »). « J'aime » (glisser à droite ou cœur) = `addWish`
  (même partage que les goûts) ; « Passer » = `skipPlace`, gardé sur CE téléphone (`session.skippedPlacesByKey`),
  jamais synchronisé : personne ne voit ce qu'un autre a refusé. Toujours deux boutons en plus du geste (web,
  accessibilité) et « Revenir ». Crédit de la photo affiché sur la carte. Le paquet sert CHAQUE thème choisi à son
  tour (`swipeDeck`), le genre le moins vu d'abord ; un thème sans photo (bars…) montre l'icône du lieu (`iconOnly`), un thème sans aucun
  lieu est dit à la fin (`themesWithoutIdeas`). Jamais un resto de chaîne (`withoutFoodChains`), une AMAP, une épicerie de producteurs ni une bibliothèque de quartier (`isEverydayPlace`). On y revient par « Continuer les idées » (Envies). Grand Nord : `polarIdeas.ts` (activités,
  jamais un lieu ni une agence), photos `polarPhotos.ts` marquées « Illustration ». Hors catalogue (Laponie, Islande…) : lieux de
  `catalog/tops/around/`, GÉNÉRÉ par `docs/tops/autour.py`. « Mes envies » liste aussi ses lieux.
  Rien au-dessus de la carte (ni familles, ni thèmes, ni phrase : retirés le 29/12, « aucun intérêt ») ; « Changer mes thèmes » est à la fin du paquet. Carte un peu penchée sur une carte jaune.
  La photo prend toute la carte ; nom, infos et crédit posés dessus (`colors.overlay`, texte `colors.onMedia`).
- **La loupe des thèmes** (`src/domain/themeSearch.ts`, « Pour votre séjour ») : un mot du quotidien (« chien », « bière ») mène au
  thème. Mots dans `discover.themeSearch.words` ; tout nouveau thème doit avoir les siens (test).

- **Incontournable et « Pourquoi pas »** (dans « Ça vous tente ? », `src/domain/swipe.ts`, `addWish(…, { must })`, `addMaybe`) :
  glisser vers le HAUT (ou l'étoile) = incontournable (`WishPlace.must`), UN PAR JOUR DE VOYAGE au plus par personne
  (`mustQuota`, refus `invalid` « no must left » ; la limite garde le signal rare, elle n'impose rien au programme).
  Glisser vers le BAS = « Pourquoi pas » (`TripInterests.maybes`, colonne `maybes`) : ce n'est PAS une envie, ça ne
  compte que pour un lieu que quelqu'un d'autre veut (départage dans `groupAgreement` et `collectDraftWishes`).
  Ordre partout : incontournables, puis voix, puis « pourquoi pas ». Même partage que les goûts. Ne jamais écrire
  « super like ». Quatre gestes = toujours quatre boutons légendés. Base déjà installée : `supabase/mise-a-jour-2026-12-21.sql`.

- **Parcs de loisirs** (`FUN_PARK_KINDS`, `FUN_PARK_THEMES` dans `src/domain/places.ts`) : genres `themePark`
  (parc d'attractions), `waterPark` (parc aquatique), `zoo`, `aquarium`, tous avec le goût `funParks` (« Parcs de
  loisirs ») : c'est lui qui les fait remonter ou les filtre dans Activités. Mêmes genres pour OpenStreetMap
  (`osmKind`) et pour le catalogue généré (`KINDS`, `park_kind` de `gen.py` reclasse les anciens relevés sans
  réseau ; `KIND_FIXES` pour un genre relu à la main). Dehors ou à l'abri : `OUTDOOR_KINDS` / `INDOOR_KINDS`.

- **Loisirs** (`LEISURE_KINDS`, `LEISURE_THEMES` dans `src/domain/places.ts`) : genres `bowling`, `miniGolf`,
  `escapeGame`, `arcade` (goût `games`, « Jeux entre amis »), `golf`, `spa` (spas, hammams, saunas), `themedShop`
  (boutique à thème) et `gym` (goût `fitness`, « Salle de sport »). Ils ne viennent QUE d'OpenStreetMap, par une
  SECONDE demande (`buildLeisureQuery`) : elle ne prend pas la place des musées et restos, et son échec ne casse
  pas la recherche (`searchOsmPlaces` garde le reste). L'enseigne (`Place.brand`) = étiquette `brand`
  d'OpenStreetMap, JAMAIS devinée d'après le nom ; filtre « Enseigne » dans Filtres dès qu'un thème précis en
  montre plusieurs (`brandsOf`, `hasBrand`). Boutique à thème = boutique de fans (`FAN_SHOPS`) ou enseigne d'un
  univers connu (`THEMED_BRANDS`, mots entiers) : la liste ne fait que TRIER ce qu'OpenStreetMap contient.
  Aucune enseigne ne paie pour apparaître (dit dans `/suggestions`).

- **Tables** (31/12) : à goût égal, `tablePart` met devant un resto indépendant reconnu (`label`), typique, avec site, menu, horaires. `label` (« bouchon »,
  « winstub ») vient SEULEMENT de `docs/liens/main.json`, avec sa source : dit en une ligne sur la fiche, jamais une note ni un partenariat. C'est la seule
  exception à la règle suivante. Le cœur d'une ville (`heart` dans `generated.ts`, liste `HEARTS` de `gen.py`) sert quand le point de Wikipédia tombe à côté : il ne fait
  que MESURER les distances ; le point demandé (`knownStopPoint`, `center`) ne bouge jamais, sinon les fichiers préparés de `public/stay/` ne sont plus trouvés.
- **« Plats typiques »** (24/12) : un restaurant d'OpenStreetMap n'a le goût `localFood` que si son étiquette `cuisine` dit
  la cuisine du coin (`isRegionalCuisine`, `REGIONAL_CUISINES` : regional, local, une région nommée ; « french » ou « italian »
  ne suffisent pas ; jamais d'après le nom). Les autres restaurants n'ont aucun goût et restent sous « Tous ». Le catalogue du
  séjour les demande À PART (`regionalFood`, 80 au plus) pour qu'ils ne cèdent pas leur place.

- **« Plats typiques » hors de France** (01/01/2027) : la cuisine du pays, mangée dans ce pays, compte aussi (sushis au Japon, tacos au Mexique, pizza en
  Italie) : `HOME_CUISINES` (`src/domain/homeFood.ts`), posé à la lecture du catalogue du site (`markHomeFood`) grâce à `public/monde/pays.json` (GÉNÉRÉ par
  `scripts/stay/pays.mjs`). Un nom sans lettre latine passe après ceux qu'on sait lire (`tablePart`) ; il n'est jamais transcrit par l'app. Un lieu
  « Très connu » ne perd rien à être à dix kilomètres du centre (`ACROSS_TOWN`). Un stade compte pour un quart de sa renommée
  (on le lit pour ses matchs).
- **Thèmes rangés et adaptés au voyage** (23/12) : `src/domain/themeGroups.ts` range les goûts en sept catégories
  repliables (`ThemePicker`) et met devant celles du style du voyage (`tripStyle`, déduit du type et du nom ; « Pour votre
  bivouac », bouton « Changer ») ; les autres sous « Autres envies ». Rien n'est coché d'avance. En pleine nature (`isWildStyle` : rando, bivouac), AUCUNE
  sortie en ville nulle part (`kindFits`, `fittingThemes`, pas d'« Autres envies ») : thèmes, « Ça vous tente ? », Activités ;
  un goût de la fiche reste gardé, pas appliqué. Partout, un thème sans aucun lieu à 15 km du séjour n'est pas proposé
  (`nearbyFromCatalog`, `useNearby`), seulement quand le catalogue est arrivé EN ENTIER ; en ville, une carte presque vide
  n'est pas crue (`trustsNearby`). Un choix déjà coché reste visible. Les
  sous-catégories d'« Événements » (matchs, concerts, festivals, spectacles, cinéma) restent sur le téléphone
  (`session.eventTastesByKey`) : la base ne connaît que `themes`. Ne pas en ajouter sans vraie source (avant-premières,
  expositions temporaires, salons : écartés). Moins de cinq vraies idées (`FEW_IDEAS`) : on le dit et on propose le
  programme. « Nouveau billet » ne parle que de transports ; l'invitation aux concerts et musées est dans Programme.
- **Sensations fortes, activités polaires, bébé / enfant / animal** (23/12) : genres venus d'OpenStreetMap par leurs
  ÉTIQUETTES seulement (`THRILL_THEMES`, `PISTE_KINDS`, `KID_TAGS` dans `src/domain/places.ts`), goût `thrills`
  (25 km, `THRILL_RADIUS_KM`) ; le polaire enrichit le groupe neige (`snow`, demandé seulement pour un séjour au ski,
  une station ou le filtre). Aucune règle connue (âge, poids, prix) : `needsOnSiteCheck` → « à vérifier sur place ».
  Catalogue du séjour : partie `extra`.
  « Qui vient ? » (`src/domain/companions.ts`, `CompanionCounters`, `session.companionsByKey`) : trois lignes toujours
  affichées, Adultes (− et +), Enfants et Animaux (« + » déplie). Enfants : bébé (2 ans au plus), enfant (11), adolescent
  (17) : `KID_MAX_AGE`, nos repères, pas ceux des lieux. Animaux : chien, chat, lapin, petit rongeur, oiseau, « autre » (nom
  écrit par l'utilisateur). Des NOMBRES, SUR LE TÉLÉPHONE seulement. Ancienne case cochée = 1 ; ancien « animal » =
  `unknownPet` : on demande lequel, sans deviner. Une valise par sorte (modèles `companion`, catégories existantes :
  `checklist_category` est un type fermé en base) ; `packing-other` est VIDE exprès, à compléter ; aucun conseil de soin. Seules
  les lignes `each` se multiplient par le nombre. Pastilles « Avec un bébé / un enfant / un
  animal » (genres choisis par la rédaction, jamais « adapté à »), vétérinaires et animaleries dans « Sur place ».
  Seuls faits affichés : `changing_table=yes` et `dog=yes|no|leashed`. Écartés faute d'étiquette sûre : rafting,
  canyoning, motoneige, pêche sur glace, aurores, fermes pédagogiques.

- **Rendez-vous éphémères** (`src/domain/seasonalEvents.ts`, `SeasonalEventsBlock`, `SeasonalEventCard`) : fêtes,
  festivals, marchés de Noël, compétitions… rangés À PART des lieux « Toute l'année », avec l'étiquette
  « Éphémère » : « Pendant votre séjour » (ceux qui croisent les dates ; Explorer › « En ce moment ») et « Dans l'année »
  (bloc rangé). `src/data/catalog/seasonalEvents.ts` est GÉNÉRÉ par `docs/destinations/events.py` depuis
  `events.json` : chaque ligne cite MOT POUR MOT la phrase de l'article Wikipédia (fr) qui donne la période, et
  le programme refuse la ligne si la phrase n'y est pas. Ne jamais l'éditer à la main ni écrire une période de
  mémoire (article flou = pas de ligne ; on peut être moins précis que l'article, jamais plus). L'app ne connaît
  que la RÈGLE (jours fixes, Pâques, « 3e dimanche de juillet », ou « D'habitude : fin septembre » sans jour
  inventé) : elle dit toujours « à vérifier » et « Vérifier les dates » ouvre une recherche web neutre.
  Hors des villes du catalogue (Amérique), la ligne d'`events.json` porte `place {nom, pays, lat, lon}` : la fête se montre à tout séjour à moins de
  40 km (`eventsNear`, `EVENT_KM`), et s'affiche même si la ville n'est pas au catalogue (`EventsList` : ne jamais remettre la condition `city ?`).
  Une tour est un monument (« À voir »), jamais de la nature. Le genre écrit dans `docs/villes/connus.json` l'emporte sur celui de Wikidata.
  « Sorties à vos dates » (2/01, `StayHappenings`, même page) : concerts, spectacles, marchés… de l'agenda des offices de tourisme (France, et les agendas ouverts d'Europe, d'Asie et d'Amérique : `docs/agenda/README.md`), à 25 km ; les matchs restent dans « Matchs ».
  Compétition où le public peut s'inscrire : `join` (« À regarder ou à faire »). Ce qui change chaque semaine
  (boutiques éphémères, matchs, courses) n'a pas de source libre : grandes images d'`EventsList` =
  recherches web neutres (sujet, lieu, mois ; rien sur la personne), jamais une boutique ou un match inventé.

- **Parcs à une journée** (`docs/parcs/`, `src/data/catalog/farParks.ts` GÉNÉRÉ par `gen.py`, `src/domain/farParks.ts`,
  `FarParksSheet`) : 151 grands parcs d'Europe (attractions, aquatiques, zoos, aquariums) connus d'au moins
  8 Wikipédia, avec article français. Explorer montre en bas « À une journée d'ici » : au plus 6 parcs entre 25 et
  150 km À VOL D'OISEAU du point choisi, les plus connus d'abord, jamais un lieu déjà proposé pour la ville.
  « Ouvert » = aucun signe de fermeture sur Wikidata le jour du relevé. Un parc douteux s'écarte dans `REJECTED`
  de `gen.py` (jamais à la main dans le fichier généré). Ni prix, ni horaires, ni durée de trajet.

- **« Matchs à voir »** (`MatchesScreen`, `/trip/<id>/discover/matches`, `src/domain/sports.ts`) : 25 sports, une grande image chacun
  (même page que « Excursions » : `PicturePage`, `PictureTile`, 28/12), qui ouvre une recherche web neutre (sport, lieu, mois du séjour, « billets » ; rien sur la personne). « Pendant votre séjour »
  (28/12, `StayHappenings matches`, `src/domain/agenda.ts`, `docs/matchs/README.md`, et les compétitions de `docs/agenda/README.md`) montre d'abord les vrais matchs et tournois à moins de 50 km, le nom du sport en gras sur chaque ligne malgré l'image (demande du propriétaire), sources gratuites seulement (pas d'abonnement, choix du propriétaire) ; jamais un match inventé, jamais Flashscore (conditions). « Stades et salles » vient d'OpenStreetMap (stade ; salle ou
  patinoire seulement avec au moins 1 000 places écrites), du plus grand au plus petit, avec le site officiel s'il
  y est écrit. « Avec billets » = événements Ticketmaster de catégorie sport, par la fonction `evenements` (mêmes
  conditions que les événements locaux : compte, voyage en ligne, clé posée par la propriétaire).
- **Excursions guidées** (23/12 ; `src/domain/excursion.ts`, `ExcursionForm`, `ExcursionSummary`, `ExcursionsScreen`) : bateau, safari,
  randonnée guidée, motoneige, traîneau, visite à la journée. RANGEMENT : la base n'a ni type « excursion » (enum fermé) ni colonne
  pour le prestataire, donc c'est un `planEvents` de type `activity` : `startsAt` / `location` / point GPS = le RENDEZ-VOUS, `endsAt` =
  le retour, `reference` ; le reste est un bloc lisible en tête de `notes` (« [Excursion · Safari] », « Prestataire : … », « Départ : … »,
  « À emporter : … »), écrit et relu UNIQUEMENT par `writeExcursionNotes` / `readExcursion` (ne jamais changer ces mots : les excursions
  déjà enregistrées ne seraient plus reconnues). Une ancienne version affiche ce texte en notes. Ne jamais montrer `event.notes` brut.
  Heure du rendez-vous jamais inventée : inconnue = 0 h sans rappel, affichée « Heure à préciser » (`meetingTimeKnown`, `planEventWhen`).
  Rendez-vous → retour est toujours réservé (jamais « en fond », même au-delà de 12 h ; plusieurs jours : chaque jour). Billet relié par
  `attachTicketToEvent` (`/tickets/new?event=<id>`) : il garde son propre partage. « À emporter » → sa valise (`addToPackingList`, sans
  doublon). Prix : `/expense/new?event=<id>`. Itinéraire : ouvert seulement au toucher. « Trouver une excursion »
  (`/trip/<id>/discover/excursions` ; entrées : Programme, Explorer › « En ce moment », thèmes « Dehors » et « Sensations ») : recherches web
  neutres, et `office=guide` / `shop=travel_agency` d'OpenStreetMap (part `guide` du catalogue du séjour), jamais déduit d'un nom.
  **« En ce moment » et « Excursions » ont l'allure d'Explorer** (demande du 28/12, « autant que « envies » ») : `PicturePage` (haut en couleur, grand titre), `PictureGrid`
  et `PictureTile` (dessin, nom sur une couleur franche de `outingColors`, petite flèche = page web). Jamais revenir aux listes de pastilles grises, ni montrer deux fois
  « Matchs ». Les sorties suivent le lieu et la saison (`excursionKindsFor` : neige en hiver dans le Grand Nord ou à moins de
  25 km d'une station, safari en Afrique (en tête) et en Asie du Sud seulement ; 31/12 : Lyon proposait des chiens de traîneau).
  Import : genre `excursion` dans `bookingImport.ts`, seulement ce qui est écrit.
- **Accès en fauteuil** (31/12, `src/domain/access.ts`, `docs/acces/README.md`) : quand `useNeedsAccess`, les lieux accessibles passent d'abord, chaque carte dit
  l'accès (`AccessLine`), et « Ça vous tente ? » ne propose pas ce qui se dit inaccessible (il reste dans les listes). Seul ce qui est ÉCRIT compte ; sinon
  « à vérifier ». Jamais présumer qu'une activité est impossible pour quelqu'un. Sans personne cochée : rien ne change nulle part.
