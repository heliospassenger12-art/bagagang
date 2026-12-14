/** Textes de « Comment se déplacer ici ? » et du réglage « Comment vous déplacez-vous ? ». */
export const transport = {
  title: 'Comment se déplacer ici ?',
  entryTitle: 'Se déplacer',
  entryHint: 'Métro, Uber, trottinettes, navettes…',
  entryA11y: 'Comment se déplacer ici ? Toutes les façons de se déplacer sur place',

  intro: 'Toutes les façons de se déplacer à {city}, avec un prix indicatif et le lien vers l’app ou le site officiel.',
  cities: 'Villes du voyage',
  cityChipA11y: 'Voir les transports de {city}',
  filters: 'Filtrer par type de transport',
  filterAll: 'Tout',
  allWays: 'Toutes les façons de se déplacer',
  indicative: 'Prix et horaires indicatifs, relevés fin 2026 : vérifiez toujours sur le site officiel avant de partir.',
  genericNote: '{city} n’est pas encore dans le guide Escale : voici ce qui existe presque partout, avec une recherche de l’opérateur local.',
  offline: 'Pas de réseau : les apps et sites de transport s’ouvriront dès que vous serez connecté.',
  openFailed: 'Impossible d’ouvrir ce lien pour le moment. Vérifiez votre connexion.',
  noCity: 'Ajoutez une destination au voyage pour voir comment s’y déplacer.',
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
    openApp: 'Ouvrir l’app {name}',
    openSite: 'Voir le site officiel',
    search: 'Rechercher en ligne',
    openA11y: 'Ouvrir l’app ou le site de {name}',
    walkOpen: 'Itinéraire à pied',
  },

  arrival: {
    title: 'Depuis votre arrivée',
    fromCity: 'En arrivant à {city}',
    hint: 'Après « {title} » : voici comment rejoindre le centre ou votre logement.',
    alsoApps: 'Aussi depuis l’arrivée : taxis, VTC et location',
  },

  leg: {
    title: 'Trajet entre deux étapes',
    between: 'De « {from} » à « {to} »',
    distance: '{distance} à vol d’oiseau · environ {minutes} min à pied',
    advice: {
      walk: 'C’est tout près : y aller à pied est le plus simple. Un vélo ou une trottinette si vous êtes pressés.',
      short: 'Un peu loin à pied : métro, tram ou bus, ou bien une trottinette ou un vélo.',
      city: 'Prenez les transports en commun ; un VTC ou un taxi si vous êtes nombreux ou chargés.',
      long: 'C’est une vraie excursion : train, car, covoiturage ou voiture de location.',
    },
    recommended: 'Conseillé pour ce trajet',
  },

  hint: {
    arrival: 'Comment se déplacer en arrivant ?',
    leg: 'Comment s’y rendre ?',
    a11yArrival: 'Comment se déplacer après cette arrivée',
    a11yLeg: 'Comment se rendre à l’étape suivante, à {distance}',
  },

  own: {
    title: 'Vous vous déplacez avec votre propre véhicule',
    body: 'Le voyage est réglé sur « Nous avons notre propre véhicule » : Escale ne vous propose aucun autre transport.',
    change: 'Changer ce réglage',
    creatorOnly: 'Seul·e {name}, qui a créé le voyage, peut changer ce réglage.',
  },

  network: {
    title: 'Ouvrir une app de transport',
    hint: 'Uber, BlaBlaCar, métro, trottinettes… : réserver, payer ou voir les horaires se fait en ligne. Le guide des transports, lui, reste lisible sans réseau.',
  },

  mobility: {
    label: 'Comment vous déplacez-vous ?',
    ideas: 'Je veux des idées sur place',
    ideasHint: 'Navettes depuis l’aéroport, métro, Uber, trottinettes, location… proposés ville par ville.',
    own: 'Nous avons notre propre véhicule',
    ownHint: 'Voiture, camping-car, moto, vélos… Escale ne vous proposera aucun autre transport.',
    lockedHint: 'Seul·e {name}, qui a créé le voyage, choisit ce réglage.',
    ownReminder: 'Transports masqués dans tout le voyage. Choisissez « Je veux des idées sur place » pour les retrouver.',
    a11y: '{label} : {value}',
  },
} as const;
