---
paths:
  - "src/features/profile/**"
  - "src/features/account/**"
  - "src/features/airport/**"
  - "src/features/arrival/**"
  - "src/features/settings/**"
  - "src/domain/profile.ts"
  - "src/domain/airport*"
  - "src/domain/arrival.ts"
  - "src/services/profile.ts"
  - "src/services/airportAccess.ts"
  - "src/data/airport*"
  - "src/data/phrases.ts"
  - "docs/aeroports/**"
---

# Fiche personnelle, aéroport et port, « Je suis arrivé », pastille de l'avatar

- Fiche personnelle (`src/domain/profile.ts`, `src/services/profile.ts`, `src/features/profile/`) : `User.lastName` et
  `User.email` suivent les règles de `User.phone` (`setUserLastName`, `setUserEmail`). La devise habituelle et les goûts
  par défaut sont dans `UserProfile` (table `profiles`), PRIVÉE : lue et écrite par son titulaire seul (`forbidden`
  sinon, même pour un voyageur simulé) ; ne la lire qu'avec l'identité affichée (`useMyProfile(me.id)`). Dans un
  voyage, tant que la personne n'a rien réglé, ses goûts de fiche comptent en privé (`withProfileThemes`, jamais dans
  l'accord du groupe) ; sa première retouche crée sa ligne `TripInterests` à partir de la fiche. Tests :
  `src/services/profile.test.ts`.

- « Aller à l'aéroport » / « Aller au port » (`src/domain/airportAccess.ts`, `src/data/airports.ts`, `src/services/airportAccess.ts`,
  `src/features/airport/`, carte sur la fiche d'un vol) : heure de départ conseillée, essence, péages, parking, taxi.
  Ce sont des ESTIMATIONS (distance × 1,3, prix moyens) toujours marquées « ≈ » et expliquées derrière un « i » ;
  jamais de prix, numéro ou lien inventé pour un aéroport (`AIRPORTS` = noms, pays et coordonnées ; liens =
  Plans / Google Maps ou recherche neutre). Les infos OFFICIELLES (navettes, taxis, VTC, loueurs, parkings, téléphone)
  sont dans `src/data/airportInfo.ts`, GÉNÉRÉ depuis les sites des aéroports avec citation vérifiée mot pour mot
  (`docs/aeroports/`) : ne jamais l'éditer à la main ni le compléter de mémoire ; `AirportInfoCard` rappelle la date. Le trajet ajouté au planning est PRIVÉ et ne concerne que la personne
  (`addAccessTripToPlanning`, sur un vol qu'elle voit, arrivée au plus tard au décollage). Point de départ et voiture
  sont retenus dans la fiche PRIVÉE (`setTravelDefaults`, titulaire seul), comme « Je connais le trajet »
  (`airportAccessOff` : la carte n'est plus proposée, interrupteur dans « Mon profil » pour la remettre). Tests : `src/services/airportAccess.test.ts`.
  Bateau : même écran ; le port = point de départ de l'événement (ou placé à l'écran, pour le calcul seulement, sans
  modifier l'événement) ; aucune info officielle de port (`PORT_BUFFERS`, rappeler l'heure limite du billet).
- « Je suis arrivé » (`src/domain/arrival.ts`, `src/data/phrases.ts`, `src/features/arrival/`, carte sur la fiche d'un
  vol, train ou bateau) : « On se débrouille » range la carte (rien n'est enregistré), « Aide-moi » ouvre l'aide :
  itinéraire vers le logement (logement PLACÉ et visible, `lodgingAfter`), « Montrer au chauffeur », options de
  « Comment se déplacer ici ? » (`?arrival=`), Google Traduction, phrases utiles EMBARQUÉES (marchent sans réseau,
  langue du pays d'arrivée), et le 112 seulement là où il répond (`has112`). Aucun numéro ni lien inventé.

- **Pastille rouge de l'avatar** (`useProfileAlerts`, `AlertDot`) : code de secours à noter, ou e-mail à ajouter une fois un
  premier voyage créé. Jamais pour le téléphone (facultatif). Pas de rappel du code sur l'accueil (demande du 25/12).
