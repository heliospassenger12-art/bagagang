---
paths:
  - "src/earth/**"
  - "src/features/earth/**"
  - "src/features/globe/**"
  - "src/features/itinerary/**"
  - "scripts/earth/**"
  - "public/earth/**"
  - "assets/earth/**"
  - "docs/globe/**"
  - "src/domain/globe.ts"
  - "src/ui/earthColors.ts"
  - "src/ui/globeColors.ts"
  - "src/services/earthPage.ts"
  - "src/services/worldPlaces.ts"
---

# La Terre en 3D, mettre une carte dans un écran, « Le globe », « Placer sur la carte »

- **La Terre en 3D** (`src/earth/` = le moteur, `src/features/earth/EarthMap` = le composant ; 26/12) : UNE carte pour toute l'app, de
  l'espace à la rue, sans clé ni compte. Moteur bâti sur MapLibre GL et fabriqué à part : après TOUTE modification de `src/earth/`,
  `src/ui/earthColors.ts` ou `cinemaColors.ts`, lancer `npm run earth` et committer `public/earth/` ET `assets/earth/` (`page.html`, `cinema.html` ; un test le vérifie). Il ne
  connaît ni l'app ni ses textes : on lui parle par `protocol.ts` (`EarthOptions`, `EarthEvent`). App iPhone : une WebView ouvre
  `assets/earth/page.html`, rangée DANS l'app avec tout le code du moteur (`services/earthPage.ts`) : elle reçoit le logement et les étapes, elle ne doit JAMAIS
  exécuter un code venu d'Internet ; ses messages passent par `readPageNews`. Site : `EarthMap.web.tsx` charge `earth.js` à la première
  carte. Toujours un `fallback` (dessin de l'app) : sans WebGL ou sans réseau, l'écran reste utilisable. La carte ne vit que sur l'écran
  regardé (`useEarthLife`). MapLibre ne redemande jamais une tuile perdue : `holes.ts` s'en charge (métro, tunnel), de moins en moins souvent. Petite carte dans une page qui défile : `gestures="shared"` ; une carte fixe (`interactive` faux) laisse passer tous les doigts (classe `bge-live` réservée aux cartes que l'on manipule). Sources, licences et ce qui est dessiné (arbres, toits,
  clochers) : `docs/globe/terre/README.md` ; crédits toujours visibles. Nouvel hôte : `scripts/web-security.mjs` ET `scripts/earth/page.html`
  (des images : `img-src` aussi) ET la page confidentialité. Vie privée : tuiles plafonnées (≈ 800 m de côté) sauf photos du ciel, réservées au globe, et fonds IGN `topo`/`snow`, réservés aux sentiers ;
  jamais une épingle, une adresse ni un nom envoyés. Fluidité (31/12, chiffres dans `docs/globe/terre/README.md`) : immeubles rangés par cases, une case hors de l'image n'est pas
  dessinée (`boxSeen`, son ombre comptée) ; relief en 64 mailles (`GROUND_MESH`) ; tout changement se MESURE avant et après, image comparée, sinon on l'annule. Photos du ciel EOX : 2016 seulement (les suivantes interdisent l'usage commercial).
- **Mettre une carte dans un écran** (26/12) : toujours `EarthCard` (`src/features/earth/`), jamais une autre carte. Une petite carte dans son
  cadre, « Carte en grand » (même endroit gardé), boutons `MapButtons`, bulle du bas `MapCallout`, cadrages `frames.ts` (de près, la ville est vue de
  biais ; `flat` = du dessus), épingle d'un lieu `placePin` (mêmes icônes et couleurs que le globe). Une NOUVELLE `frame` recadre, la même ne bouge
  rien : la mémoriser. `about` = ce que la carte montre (recherche, thème) : tant qu'il ne change pas, une liste qui se complète ne reprend
  pas une carte que l'on a bougée. `shared` si la page défile et que la carte est grande ; `lazy` en bas de page (chargée si l'on descend jusqu'à elle).
  Obligatoire : un `fallback` dessiné par l'app (`null` seulement si l'écran dit déjà la même chose en liste : le cadre se referme). Branchés :
  fiche d'un lieu (`PlaceMap`), « Sur place » (`DailyMap`, icônes de `dailyLook.ts`), itinéraire
  (`ItineraryMap`, repli `RouteSchema`), aperçus, « Placer sur la carte » (`PointPickerMap`, repli `FlatPointPicker`), Explorer (`ExplorerMap`, `EarthMap` plein écran,
  repli `DiscoverSchema`), road trip (`RouteScreen`, repli `GlobeView`). Numéros regroupés : « 2–5 », jamais un total qui
  ressemblerait à une étape (`groupText`). Essais : pas de WebGL dans Jest ; parcours Playwright avec le vrai site exporté.

- **« Le globe »** (`src/features/globe/`, `src/domain/globe.ts`, `/globe`, entrées : l'accueil et, partout, à côté de l'avatar, `CurrentUserChip`) : ouvre DIRECTEMENT la Terre en 3D, plein
  écran (`GlobeEarth`) ; repli : l'ancien globe dessiné (`GlobeView`, SVG). « On va où ? » (`GlobeSearch`) cherche d'abord dans l'app, puis le monde entier
  (`services/worldPlaces.ts`, Open-Meteo : seul le mot tapé part) ; le vol monte, traverse les nuages et pose le nom en lettres géantes.
  Villes et idées de loin, lieux par famille de près (`FAMILY_OF_KIND`, `GLOBE_FILTERS`). Dire que les hauteurs sont mesurées en France, estimées
  ailleurs, et le décor dessiné (`globe.helpSource`). Contours de l'ancien globe : Natural Earth, `src/data/globe/world.ts` GÉNÉRÉ par `docs/globe/gen.py`.
  Couleurs dans `src/ui/globeColors.ts` et `earthColors.ts`.
- **Le globe rempli** (2/01, demandé : « encore trop vide ») : trois étages `public/globe/{0,1,2}` GÉNÉRÉS par `node --max-old-space-size=8000 scripts/stay/globe.mjs`
  (~100 s, à relancer EN DERNIER, après tout changement des catalogues), lus selon le zoom (`src/domain/globeFill.ts`, `src/services/globeFill.ts`, `useGlobeFill.ts`) ; dès `CITY_ZOOM`,
  les fichiers des voyages. De loin, restos et sorties = le nombre qu'en a chaque ville à moins de 10 km ; le reste = des épingles. Une épingle `soft` sans place devient un petit point
  que l'on peut toucher (`pinDots`), jamais un compte. Un lieu lu dans un étage n'a pas de renommée avant `fillDetails`. Étage 0 : jamais un pays de `NOT_PUSHED` ni un volcan.
  La fiche d'un lieu montre l'auteur et la licence de sa photo (`GlobePlaceCard`).
- **« En ce moment » sur le globe** (2/01, demandé : « coordonne les événements… avec les dates sur le globe ») : filtre `agenda` (`useGlobeAgenda.ts`, `AgendaCard.tsx`, `src/domain/agenda.ts`).
  Dates : « 2 semaines » (ville cherchée sans voyage), ou chaque séjour, chaque étape de road trip avec SES dates (`stayPeriods`). `/globe?trip=<id>[&show=match]` y vole tout de suite.
  La liste est EXACTEMENT ce que la carte montre (`seenView`), dès le zoom 7,5 ; plus haut, `public/agenda/loin.json` dit seulement où il se passe quelque chose.
  Sources réunies (`mergeHappenings`, jamais deux fois le même match) : `public/matchs`, `public/agenda` (France et les agendas ouverts d'Europe, d'Asie et d'Amérique : `docs/agenda/README.md`), fêtes de l'année (sans jour inventé). À l'étranger sans source : le dire.
  Les voyages et leurs dates restent sur le téléphone : seules les cases de la carte sont lues. L'entrée de la fiche d'une ville (`globe-agenda-here`) ne compte pas plus que ce que le globe montrera.
  Aucune autre donnée personnelle sur le globe ; « Ça me tente » range l'idée comme « Où partir ? » (sur le téléphone).
  Le point d'une idée vient de sa fiche Wikidata (`point`, ou `pointFrom` dans `inspiration.json`).

  « Placer sur la carte » (`PointChooser`, le même partout) ouvre la Terre en 3D vue du dessus (`PointPickerMap` ; les cartes ne voient que
  le quartier affiché, jamais l'adresse ni le point ; repli à plat `FlatPointPicker`, carreaux OpenStreetMap sur le site, zoom plafonné à 16) ; les
  coordonnées à la main sont en second. Chercher une adresse : la recherche du téléphone dans l'app (`ADDRESS_SEARCH_AVAILABLE`) ; sur le site, en
  France, le service d'adresses de l'État (`domain/addressSearch.ts`, `services/addressSearch.ts`, `useAddressSearch`), sans clé. Notre conseil,
  appliqué le 31/12 sans réponse du propriétaire : modifiable. Règles : rien ne part avant un toucher ; `AddressNote` (« L'adresse sera
  envoyée… ») est JUSTE à côté du bouton (`noted`), sinon le bouton et la phrase sont dans la feuille ; jamais le code de la porte, l'étage, un
  téléphone ni un nom reconnaissable (« chez … », « Mme … », ce qui suit la ville) ; il répond toujours quelque chose : on ne garde qu'un endroit dont le nom ET la ville étaient écrits, sinon « introuvable ».
  HORS DE FRANCE (accord du propriétaire, 1er janvier 2027) : Nominatim, le service d'OpenStreetMap, pour MA LOCATION seulement (`services/rentalStays.ts` marque
  l'étape créée par « Location » ou par l'import, sur l'appareil), JAMAIS « chez moi » ni « chez des proches », ni un autre genre d'étape. Seuls la rue ou le nom de l'hôtel et
  la ville partent (`domain/foreignAddress.ts`) ; le reste (un nom ?) sert à vérifier la réponse. Ses règles sont en tête de `services/foreignAddress.ts` : une demande
  par seconde pour TOUT le site, jamais pendant la saisie ni en série, jamais pour un catalogue, © OpenStreetMap affiché ; `public/app/adresses.json`
  (`etranger`) l'arrête aussitôt. Si l'app est très utilisée, il faudra un autre service.
