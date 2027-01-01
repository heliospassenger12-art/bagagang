---
paths:
  - "src/features/profile/**"
  - "src/features/avatar/**"
  - "src/domain/avatar/**"
  - "src/ui/avatar*"
  - "src/ui/Avatar*"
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
  - "src/services/tripCountries.ts"
  - "docs/aeroports/**"
---

# Fiche personnelle, avatar, aéroport et port, « Je suis arrivé », pastille de l'avatar

- Fiche personnelle (`src/domain/profile.ts`, `src/services/profile.ts`, `src/features/profile/`) : `User.lastName` et
  `User.email` suivent les règles de `User.phone` (`setUserLastName`, `setUserEmail`). La devise habituelle et les goûts
  par défaut sont dans `UserProfile` (table `profiles`), PRIVÉE : lue et écrite par son titulaire seul (`forbidden`
  sinon, même pour un voyageur simulé) ; ne la lire qu'avec l'identité affichée (`useMyProfile(me.id)`). Dans un
  voyage, tant que la personne n'a rien réglé, ses goûts de fiche comptent en privé (`withProfileThemes`, jamais dans
  l'accord du groupe) ; sa première retouche crée sa ligne `TripInterests` à partir de la fiche. Tests :
  `src/services/profile.test.ts`.

- **« Mon avatar »** (demande du 29/12 : « tout de réglable », jamais obligatoire) : `src/domain/avatar/` (dessin et choix, pur), `src/features/avatar/`
  (écran `/avatar`), montré en grand en haut de « Mon compte » et de « Mon profil » (`AvatarBanner`), à la place des initiales partout (`Avatar`), en pied dans
  « Qui vient ? », et assis dans l'avion du haut de l'accueil (`homeGang`, `flightOf`, `drawFlight`). Pas de photo demandée. Facultatif : ni rappel, ni pastille rouge, ni étape.
  - **Décision du propriétaire (29/12) : les yeux et le sourire sont ceux des personnages d'origine (les pochettes)** : petits ovales foncés ou arcs qui
    rient, nez d'un seul trait, sourire simple, tête de la même taille que celle des voyageurs. JAMAIS de blanc de l'œil, d'iris clair, de gros cils, de
    lèvres modelées ni de grosse tête : le premier essai était « flippant ». Trois tests de `avatar.test.ts` le gardent. Tout nouveau morceau reprend ce
    dessin : à-plats, peu de traits, ombres chaudes, couleurs de `colors.ts`.
  - Ce qui s'enregistre est une RECETTE (`User.avatar` : un court texte, une lettre par réglage, `options.ts`), jamais une image. Une fois en ligne, on
    n'ajoute un choix qu'À LA FIN de sa liste ; on n'en retire, n'en renomme ni n'en déplace aucun (listes figées dans `avatar.test.ts`) : les avatars déjà
    faits changeraient de tête. L'ordre d'affichage, lui, est libre (`shownChoices`).
  - `null` = retiré par la personne, `undefined` = jamais fait. Une fiche venue d'une version plus ancienne n'efface pas l'avatar connu (`pickCard`).
  - Il voyage CHIFFRÉ, dans la fiche que chacun remet à ses compagnons (`sealing.ts`), jamais en clair ni en colonne : une peau, un foulard ou un
    fauteuil peuvent dire quelque chose de quelqu'un. Chaque choix est nommé avec respect, sans mot « normal » ni catégorie homme/femme.
  - Ce qui est porté en plus (casque, lunettes, sac, veste…) s'enlève d'un toucher en haut de « Modèles » et d'« Extras » (`AvatarWorn`). Le casque audio n'est
    ni dans un modèle ni tiré au hasard (31/12 : « pourquoi le personnage a un casque jaune ? ») ; on peut toujours le choisir soi-même.
  - **Il arrive à sa façon dans « Qui vient ? »** (31/12) : en sautant, en courant, en glissant… (`WAYS.avatar`, `arrivals.ts`), salue, puis prend SA pose. Gestes
    dessinés pour lui (`src/domain/avatar/moves.ts`) : les bras, et les jambes pliées en déformant ce qui est déjà dessiné, donc un nouvel habit n'a rien à
    prévoir. Le visage ne change JAMAIS (test). En fauteuil roulant : il roule bien à plat, ou descend en parachute ou de l'avion ; ni galipette, ni valise, et
    ses jambes ne bougent pas. Une seule fois par voyage tant que l'app est ouverte (`entered`) ; un avatar changé refait son entrée. « Réduire les animations » : tous là.
  - Les voyageurs de l'exemple ont le leur (`DEMO_AVATARS`). Vitesse : une vignette se dessine en 1 ms environ (`remember`) ; ne pas ajouter de traits
    invisibles à petite taille (`forSize`).

- « Aller à l'aéroport » / « Aller au port » (`src/domain/airportAccess.ts`, `src/data/airports.ts`, `src/services/airportAccess.ts`,
  `src/features/airport/`, carte sur la fiche d'un vol) : heure de départ conseillée, essence, péages, parking, taxi.
  Ce sont des ESTIMATIONS (distance × 1,3, prix moyens) toujours marquées « ≈ » et expliquées derrière un « i » ;
  jamais de prix, numéro ou lien inventé pour un aéroport (`AIRPORTS` = noms, pays et coordonnées ; liens =
  Plans / Google Maps ou recherche neutre). Les infos OFFICIELLES (navettes, taxis, VTC, loueurs, parkings, téléphone)
  sont dans `src/data/airportInfo.ts` (lu après l'ouverture, par `useAirportInfo` : pas d'import direct), GÉNÉRÉ depuis les sites des aéroports avec citation vérifiée mot pour mot
  (`docs/aeroports/`) : ne jamais l'éditer à la main ni le compléter de mémoire ; `AirportInfoCard` rappelle la date. Le trajet ajouté au planning est PRIVÉ et ne concerne que la personne
  (`addAccessTripToPlanning`, sur un vol qu'elle voit, arrivée au plus tard au décollage). Point de départ et voiture
  sont retenus dans la fiche PRIVÉE (`setTravelDefaults`, titulaire seul), comme « Je connais le trajet »
  (`airportAccessOff` : la carte n'est plus proposée, interrupteur dans « Mon profil » pour la remettre). Tests : `src/services/airportAccess.test.ts`.
  Bateau : même écran ; le port = point de départ de l'événement (ou placé à l'écran, pour le calcul seulement, sans
  modifier l'événement) ; aucune info officielle de port (`PORT_BUFFERS`, rappeler l'heure limite du billet).
- « Je suis arrivé » (`src/domain/arrival.ts`, `src/data/phrases.ts`, `src/features/arrival/`, carte sur la fiche d'un
  vol, train ou bateau) : « On se débrouille » range la carte (rien n'est enregistré), « Aide-moi » ouvre l'aide :
  itinéraire vers le logement visible de cette nuit-là (`lodgingAfter`, `canReachLodging` : son point, SINON son adresse écrite, que l'appli de cartes
  cherche ; sans rien, « Ajouter son adresse » ; au retour, pas de logement à rejoindre), « Montrer au chauffeur » (jamais le code de la porte ni
  l'étage : `mapAddress`), options de
  « Comment se déplacer ici ? » (`?arrival=`), Google Traduction, phrases utiles EMBARQUÉES (marchent sans réseau,
  langue du pays d'arrivée). TOUT EN HAUT (30/12, `EmergencyCard`) : les numéros d'urgence du pays d'arrivée (`emergencyNumbers` : 112, 15, 17, 18 et 114 en
  France, le 112 là où il répond, `has112` ; toute l'Amérique depuis le 01/01/2027, table `AMERICA` de `src/domain/arrival.ts` : le numéro ET qui répond, recoupés un par un ;
  sinon rien), puis « Médecin », « Pharmacie », « Hôpital » cherchés dans Plans ou Google Maps avec le nom de la
  VILLE reconnue (`arrivalPlaceOf`, jamais l'adresse écrite) : nos catalogues n'ont ni médecin ni hôpital. Lieu inconnu : seulement le 112, et si tous les pays
  du voyage l'ont. Sur le site, un téléphone compose le numéro aussi (`callEmergency`). Aucun numéro ni lien inventé.

- **Pastille rouge de l'avatar** (`useProfileAlerts`, `AlertDot`) : code de secours à noter, ou e-mail à ajouter une fois un
  premier voyage créé. Jamais pour le téléphone (facultatif). Pas de rappel du code sur l'accueil (demande du 25/12).

- **« Mon compte »** (essai du 30/12) : « Se déconnecter » est un bouton ordinaire ; « Supprimer mon compte » un petit lien rouge, tout en bas, après un trait
  et un grand blanc : jamais deux boutons pareils l'un sous l'autre. Il garde sa confirmation.
- **Réglages** : notre atelier (démonstration, fausses réponses, composants) est dans `WorkshopSettings`, montré en développement seulement (`__DEV__`).
