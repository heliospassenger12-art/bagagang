/** Textes de « Comment se déplacer ici ? » et du réglage « Comment vous déplacez-vous ? ». */
export const transport = {
  title: 'Comment se déplacer ici ?',
  entryA11y: 'Comment se déplacer ici ? Toutes les façons de se déplacer sur place',

  cities: 'Villes du voyage',
  cityChipA11y: 'Voir les transports de {city}',
  filters: 'Filtrer par type de transport',
  filterAll: 'Tout',
  allWays: 'Toutes les options',
  indicative: 'Prix relevés fin 2026 : à vérifier sur le site officiel.',
  genericNote: 'Pas encore de guide pour {city} : les solutions courantes.',
  offline: 'Hors ligne : les liens s’ouvriront au retour du réseau.',
  openFailed: 'Lien impossible à ouvrir. Vérifiez la connexion.',
  noCity: 'Ajoutez une destination au voyage.',
  editTrip: 'Modifier le voyage',

  categories: {
    transit: 'Transports en commun',
    taxi: 'Taxis et VTC',
    micro: 'Trottinettes, vélos et scooters',
    walk: 'À pied',
    car: 'Voiture',
    longDistance: 'Excursions et longues distances',
    water: 'Bateau',
  },

  kinds: {
    walk: 'Marche',
    metro: 'Métro',
    bus: 'Bus',
    tram: 'Tramway',
    transitPass: 'Pass transports',
    planner: 'Calcul d’itinéraire',
    train: 'Train',
    airportTrain: 'Train de l’aéroport',
    airportBus: 'Navette',
    taxi: 'Taxi',
    rideHailing: 'VTC',
    carpool: 'Covoiturage',
    coach: 'Car longue distance',
    carRental: 'Location de voiture',
    carSharing: 'Autopartage',
    scooter: 'Trottinette électrique',
    bike: 'Vélo',
    moped: 'Scooter',
    ferry: 'Ferry',
  },

  option: {
    price: 'Prix indicatif',
    duration: 'Durée',
    operator: 'Par {operator}',
    tip: 'Bon à savoir',
    openApp: 'Ouvrir {name}',
    openSite: 'Site officiel',
    getApp: 'L’app',
    getAppA11y: 'Ouvrir l’app officielle de {name} dans le magasin d’applications',
    search: 'Rechercher',
    openA11y: 'Ouvrir l’app ou le site de {name}',
    detailsA11y: 'Détails sur {name}',
    walkOpen: 'Itinéraire à pied',
  },

  arrival: {
    title: 'À l’arrivée',
    fromCity: 'En arrivant à {city}',
    hint: '{title}',
    alsoApps: 'Aussi : taxis, VTC, location',
  },

  leg: {
    title: 'Trajet',
    between: 'De « {from} » à « {to} »',
    distance: '{distance} · ~{minutes} min à pied',
    advice: {
      walk: 'Tout près : à pied.',
      short: 'Métro, tram, bus ou trottinette.',
      city: 'Transports en commun, ou VTC si vous êtes chargés.',
      long: 'Train, car, covoiturage ou location.',
    },
    recommended: 'Conseillé',
  },

  hint: {
    arrival: 'Comment se déplacer en arrivant ?',
    leg: 'Comment s’y rendre ?',
    a11yArrival: 'Comment se déplacer après cette arrivée',
    a11yLeg: 'Comment se rendre à l’étape suivante, à {distance}',
  },

  own: {
    title: 'Votre propre véhicule',
    body: 'Aucun autre transport n’est proposé.',
    change: 'Changer ce réglage',
    creatorOnly: 'Réglage de {name}, qui a créé le voyage.',
  },

  network: {
    title: 'Ouvrir une app de transport',
    hint: 'Réserver, payer, voir les horaires. Le guide reste lisible hors ligne.',
  },

  mobility: {
    label: 'Comment vous déplacez-vous ?',
    ideas: 'Je veux des idées sur place',
    ideasHint: 'Navettes, métro, VTC, trottinettes…',
    own: 'Nous avons notre propre véhicule',
    ownHint: 'Voiture, camping-car, moto, vélos…',
    lockedHint: 'Réglage de {name}, qui a créé le voyage.',
    ownReminder: 'Transports masqués dans le voyage.',
    a11y: '{label} : {value}',
  },
} as const;
