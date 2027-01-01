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
  Aucune donnée personnelle sur le globe ; « Ça me tente » range l'idée comme « Où partir ? » (sur le téléphone).
  Le point d'une idée vient de sa fiche Wikidata (`point`, ou `pointFrom` dans `inspiration.json`).

  « Placer sur la carte » (`PointChooser`, le même partout) ouvre la Terre en 3D vue du dessus (`PointPickerMap` ; les cartes ne voient que
  le quartier affiché, jamais l'adresse ni le point ; repli à plat `FlatPointPicker`, carreaux OpenStreetMap sur le site, zoom plafonné à 16) ; les
  coordonnées à la main sont en second. Chercher une adresse : la recherche du téléphone dans l'app (`ADDRESS_SEARCH_AVAILABLE`) ; sur le site, en
  France, le service d'adresses de l'État (`domain/addressSearch.ts`, `services/addressSearch.ts`, `useAddressSearch`), sans clé. Notre conseil,
  appliqué le 31/12 sans réponse du propriétaire : modifiable. Règles : rien ne part avant un toucher ; `AddressNote` (« L'adresse sera
  envoyée… ») est JUSTE à côté du bouton (`noted`), sinon le bouton et la phrase sont dans la feuille ; jamais le code de la porte, l'étage, un
  téléphone ni un nom reconnaissable (« chez … », « Mme … », ce qui suit la ville) ; il répond toujours quelque chose : on ne garde qu'un endroit dont le nom ET la ville étaient écrits, sinon « introuvable ».
