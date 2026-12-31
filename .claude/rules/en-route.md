---
paths:
  - "src/features/journey/**"
  - "src/features/position/**"
  - "src/features/radar/**"
  - "src/earth/cinema/**"
  - "src/earth/travellers/**"
  - "src/domain/journey*"
  - "src/domain/livePosition.ts"
  - "src/domain/*Radar.ts"
  - "src/domain/radarView.ts"
  - "src/domain/rail*"
  - "src/domain/roadRoute.ts"
  - "src/services/journey*"
  - "src/services/livePositions.ts"
  - "src/services/*Radar.ts"
  - "src/services/radarFiles.ts"
  - "src/ui/cinemaColors.ts"
  - "docs/radar/**"
  - "docs/vehicules/**"
---

# « Qui est en route ? », « À bord », « Où est le gang ? », véhicules en 3D, radar

- **« Qui est en route ? »** (`src/features/journey/`, `/trip/<id>/journey` ; 26/12) : chacun choisit, BILLET PAR BILLET, de montrer un trajet
  au gang. Rien d'office : on le demande après un billet de transport (`JourneyOfferSheet`), sur sa fiche, ou dans « Mes trajets ». On montre le
  VÉHICULE en 3D, jamais la personne : sa place est CALCULÉE d'après les horaires (`journeyPath.ts`), jamais lue sur un téléphone, et c'est écrit
  (« personne ne doit se sentir fliqué »). Tout ce qui part tient dans `Journey` (`src/domain/journey.ts`) : véhicule, deux villes à 1 km près, heures,
  numéro si la personne le laisse, retard qu'elle dit elle-même ; JAMAIS référence, place, nom, notes ni adresse. RANGEMENT : un message du chat
  (pièce jointe `journey`), donc chiffré, sans colonne nouvelle ; écrit par `services/journeys.ts` seul (tests `journeys.test.ts`). Un même billet montré
  deux fois se corrige ; il suit les heures de son événement (`syncJourneysForCurrentUser`) et part avec lui. Il quitte la carte 3 h après l'arrivée ;
  « Sans doute à bon port » tant que la personne n'a pas touché « À bon port ». Ce qui vient d'un autre téléphone est borné (`readJourney`,
  `sharedJourneys` : 12 trajets par personne, une heure à venir ne dit rien). Ciel : le soleil vrai de l'heure et du lieu, et la météo
  d'Open-Meteo (`journeySkies`, points arrondis à 10 km) ; sans réponse, ciel clair sans rien affirmer. Chemin : grand cercle, vrais rails (`rails.json`),
  route de l'IGN en France, sinon une ligne dessinée. Repli sans 3D : `SkyScene` et les portraits d'`assets/images/vehicles/`.
- **« À bord »** (`AboardView`, `CinemaView`, `aboard.ts` ; moteur `src/earth/cinema/` ; 27/12) : toucher le véhicule choisi, ou « À bord », ouvre une
  scène 3D en plein écran (WebGL2 écrit pour l'app, aucune bibliothèque) : on tourne autour au doigt, deux doigts pour la distance, puis « Revenir à la
  carte » ; la carte dort pendant ce temps (`resting`). Avion : mer de nuages ; bateau : océan ; train, car, voiture : route ou voie, montagnes, forêts.
  Trajet EN COURS seulement (`canBoard`). Dans un vrai trajet, heure, soleil, lune et météo ne se choisissent JAMAIS (`sceneOf`), et une météo non reçue donne un ciel
  dégagé sans rien affirmer ; l'EXEMPLE laisse seulement changer de véhicule (`AboardChooser`), jamais le ciel non plus. Le paysage est DESSINÉ, écrit derrière le « i » : ne jamais laisser croire que
  c'est la vraie route. Fluidité : quatre niveaux (`levels.ts`), l'image s'allège seule (`CinemaGovernor`) et ne remonte pas ; ce qui est hors de l'image n'est pas
  envoyé (`boxInFrame`, `src/earth/frame.ts`) et le ciel se peint EN DERNIER, derrière tout (31/12) ; rien ne tourne écran
  caché ; « Réduire les animations » : image posée, le doigt tourne encore. Orage : lueurs douces, jamais de flash. App iPhone : `assets/earth/cinema.html`
  (WebView, aucun hôte réseau, messages lus par `readCinemaNews`) ; site : `public/earth/cinema.js`, chargé au premier « À bord ». Repli : `SkyScene`.
  Couleurs : `src/ui/cinemaColors.ts` seul. Essais : `cinema.test.ts`, `aboard.test.ts`.
- **« Où est le gang ? »** (`src/features/position/`, `/trip/<id>/where` ; 26/12) : partager SA position, avec des personnes choisies et pour une durée
  choisie (1 heure, la journée, le voyage). RIEN par défaut, personne n'est coché d'avance, et on ne peut PAS demander la position de quelqu'un
  (« je ne veux pas que les gens aient la sensation d'être fliqué »). Règles pures `src/domain/livePosition.ts` ; service `src/services/livePositions.ts`
  (tests à côté) ; table `live_positions` et ses quatre fonctions (`supabase/mise-a-jour-2026-12-26-position.sql`), attaques `10-position.sql`. Une ligne PAR
  PERSONNE choisie, avec sa fin tenue par le serveur ; la position est scellée pour elle seule (`sealLetter` : son adresse, puis la clé du voyage), donc
  seulement dans un voyage chiffré et en ligne. Que la DERNIÈRE position, jamais d'historique ; reçue, elle reste en mémoire. Seul l'appareil où le partage
  a commencé envoie, seulement app ouverte (`PositionSender`, à la racine) : jamais de position en arrière-plan. Toujours montrer l'ÂGE d'une position.
  Bloquer, se déconnecter ou réinitialiser arrête le partage, où qu'il ait commencé ; sans réseau, on le DIT avant (`confirmHidden`). Partages et arrêts partent dans l'ordre (`inLine`). Base en ligne à jour depuis le 26/12. Entrées : le bouton « Où est le gang ? » de
  l'onglet Groupe (à partir de deux ; jamais une épingle sans mot), et une carte sur la page du voyage quand quelqu'un partage. La carte dit TOUJOURS qui voit où
  JE suis (`seenByText`, `SeenByLine`) : « Personne… » seulement si le serveur l'a confirmé, ou si rien n'a jamais pu partir d'ici (pas de compte, voyage pas
  en ligne) ; au moindre doute, la ligne ne s'affiche pas. Un arrêt fait sans réseau se dit, et part dès son retour ; arrêter reste possible sans la clé du voyage.
- Liste du gang : une ligne = le prénom, puis les deux heures EN PREMIER (`rideWhen`), puis les villes : une heure ne se coupe jamais.
- **Les véhicules en 3D** (`src/earth/travellers/` ; formes `public/earth/vehicles/`, portraits) : GÉNÉRÉS par `docs/vehicules/` (Higgsfield, puis nos
  couleurs). Des dessins : ni livrée ni logo d'une compagnie. « BagaGang » sur leurs flancs est le nom de l'APP, écrit à
  l'affichage, partout sauf sur le radar (vrais trains et avions) : police et place dans `src/earth/cinema/nameplate.ts`, seul endroit à changer
  (`docs/vehicules/README.md`). Un train raconté tient EN ENTIER sur son chemin (`drawnAt`) : la queue en gare au départ, la tête en gare à l'arrivée.
- **Jamais une voiture détachée** (31/12, `src/earth/travellers/rake.ts`) : les attelages sont posés SUR le chemin et partagés par deux voitures, toutes de
  la même taille. Si la place manque (train plus long qu'un cinquième du chemin : carte vue de loin, trajet court) ou si un virage est trop serré, la
  MOTRICE SEULE, son milieu sur le chemin ; les voitures ne reviennent qu'après 1,2 s sans virage, elles ne clignotent pas. Ne jamais poser une voiture
  avec `placeAt(distance − n)` : avant la gare, le chemin se prolonge tout droit, jusque dans la mer.
- **Le décor dessiné** (`SkyScene`, places dans `sceneBox.ts`) : le train y est COMPLÈTEMENT de profil, roues sur le rail au demi-point près, sans
  sautiller ; c'est le décor qui file (traverses, poteaux). Dans une petite vignette, `VehicleIcon` montre sa motrice.
- **Le radar** (`src/features/radar/`, filtres « Avions » et « Trains » du globe ; sources et règles : `docs/radar/README.md`) : ÉTEINT par défaut, un seul à
  la fois ; toucher un véhicule = sa fiche, puis « Monter à bord ». `useGlobeRadar` tient la caméra et la météo ; `useTrainRadar` et `usePlaneRadar`, les
  véhicules. Trains : horaires en direct de la SNCF, position CALCULÉE, toujours dit. Avions : positions VRAIES d'adsb.lol, 75 s de retard, jamais au-delà
  de la dernière reçue ; avions de ligne seulement (`planes.json`) ; le trajet est celui que ce numéro fait d'habitude, demandé si l'on touche l'avion,
  écrit s'il colle avec sa position, sans heure d'arrivée. Ne part que la case regardée (200 km), jamais la position. Sur le SITE, les avions passent par le
  relais `supabase/functions/avions` (`EXPO_PUBLIC_PLANE_RELAY` dans `web.yml` ; sans lui, pas de tuile). `public/radar/*.json` GÉNÉRÉS par `docs/radar/*.py`.
