/** Textes de « Qui est en route ? » : les trajets que chacun choisit de montrer au gang. */
export const journey = {
  title: 'Qui est en route ?',
  short: 'En route',
  entryHint: 'Les trajets du gang en 3D',

  infoTitle: 'Comment ça marche ?',
  infoChoice: 'Rien ne s’affiche tant que le voyageur ne l’a pas choisi, billet par billet. Il peut arrêter quand il veut.',
  infoPlace: 'La place du véhicule est calculée d’après les horaires. Ce n’est jamais la position du téléphone.',
  infoShown: 'Le gang voit le véhicule, les deux villes et les heures. Jamais le billet, la place ni la référence.',
  infoSky: 'Le jour, la nuit et la météo sont ceux de l’endroit où se trouve le véhicule.',
  infoEnd: 'Trois heures après l’arrivée, le trajet s’efface tout seul de la carte.',
  infoWay: {
    flight: 'L’avion est dessiné sur le chemin le plus court entre les deux villes.',
    rails: 'Le train est posé sur les vrais rails, par la ligne la plus probable.',
    road: 'La route est la plus rapide entre les deux villes, d’après l’IGN.',
    drawn: 'Le chemin est dessiné : nous ne connaissons pas la vraie route.',
  },
  infoCredit: 'Météo : Open-Meteo. Routes : IGN. Rails : © les contributeurs d’OpenStreetMap et SNCF (ODbL).',

  you: 'Vous',
  more: { one: '+ {count} autre', other: '+ {count} autres' },
  names: { two: '{first} et {last}', others: { one: '{first} et {count} autre', other: '{first} et {count} autres' } },
  vehicle: { plane: 'Avion', train: 'Train', coach: 'Car', car: 'Voiture', boat: 'Bateau' },

  status: {
    planned: 'Départ {date}',
    soon: 'Part dans {time}',
    moving: 'Arrive dans {time}',
    due: 'Sans doute à bon port',
    arrived: 'À bon port',
  },
  moments: 'moins d’une minute',
  about: '≈ {time}',
  late: '+{time}',
  calculated: 'Position calculée d’après les horaires',
  /** À bon port : l'heure est celle que la personne a dite. */
  told: 'Arrivée annoncée à {time}',
  rideA11y: '{names}, {vehicle}, de {from} à {to}. {status}.',

  sky: {
    day: 'Grand soleil',
    night: 'Nuit claire',
    sunrise: 'Lever du soleil',
    sunset: 'Coucher du soleil',
    veiled: 'Quelques nuages',
    cloudy: 'Ciel couvert',
    rain: 'Pluie',
    snow: 'Neige',
    fog: 'Brouillard',
    storm: 'Orage',
  },

  none: { title: 'Personne en route', text: 'Quand quelqu’un montre son trajet, son véhicule avance ici.' },
  /** `names` : des prénoms inventés, dans l'ordre des véhicules ; ceux du gang sont sautés. */
  example: { action: 'Voir un exemple', badge: 'Exemple', note: 'Trajets et météo inventés, en accéléré', again: 'Revoir', names: 'Léa, Malik, Chloé, Nino, Zoé, Sacha, Inès, Tom, Jade, Sami' },
  preview: { action: 'Aperçu en accéléré', badge: 'Aperçu', note: 'Le gang ne voit encore rien', fast: 'En accéléré', stop: 'Revenir au direct' },
  /** L'heure jouée par le film : « 17:42 ». */
  playing: '{badge} · {time}',
  count: { one: '{count} en route', other: '{count} en route' },
  /** Personne en route pour l'instant. */
  trips: { one: '{count} trajet', other: '{count} trajets' },

  mine: {
    title: 'Mes trajets',
    help: 'Éteint, personne ne voit rien.',
    none: 'Ajoutez un billet de transport : il apparaîtra ici.',
    addTicket: 'Ajouter un billet',
    byCar: 'Un trajet sans billet',
    choose: 'Villes à préciser',
    unknown: 'Trajet',
  },

  /** L'arrivée, cherchée dans Plans ou Google Maps : la ville seule quand on ne connaît pas l'endroit exact. */
  meet: {
    action: 'Aller à sa rencontre',
    place: { plane: 'Aéroport {name}', train: 'Gare {name}', coach: '{name}', car: '{name}', boat: 'Port {name}' },
    failed: 'Impossible d’ouvrir la carte.',
  },

  /** « À bord » : le véhicule en grand, dans un paysage dessiné. */
  aboard: {
    open: 'À bord',
    openA11y: 'À bord : voir le véhicule de près et tourner autour',
    close: 'Revenir à la carte',
    view: '{vehicle}, vu de près dans son paysage',
    hint: 'Glissez pour tourner autour',
    left: 'Tourner vers la gauche',
    right: 'Tourner vers la droite',
    closer: 'Se rapprocher',
    farther: 'S’éloigner',
    info: 'Le paysage est dessiné : ce n’est pas celui de la vraie route. L’heure et la lumière sont vraies, la météo aussi quand elle est connue ; sinon le ciel est dégagé.',
    sketch: 'La vue en 3D ne s’ouvre pas ici. Voici le trajet dessiné.',
  },

  map: { all: 'Voir tout le gang', back: 'Recentrer', next: 'Trajet suivant', previous: 'Trajet précédent', open: 'Voir en 3D', flat: 'La Terre en 3D ne s’ouvre pas ici. Voici le trajet dessiné.' },

  own: {
    title: 'Montrer mon trajet au gang',
    hint: {
      plane: 'Le gang verra l’avion avancer. Jamais votre billet ni votre téléphone.',
      train: 'Le gang verra le train avancer. Jamais votre billet ni votre téléphone.',
      coach: 'Le gang verra le car avancer. Jamais votre billet ni votre téléphone.',
      car: 'Le gang verra la voiture avancer. Jamais votre téléphone.',
      boat: 'Le gang verra le bateau avancer. Jamais votre billet ni votre téléphone.',
    },
    see: 'Voir',
    late: 'J’ai du retard',
    arrived: 'Je suis à bon port',
    arrivedShort: 'À bon port',
    edit: 'Modifier',
    stop: 'Ne plus montrer',
    shared: 'Le gang peut suivre votre trajet',
    stopped: 'Votre trajet n’est plus montré',
    delayed: 'Retard annoncé au gang',
    onTime: 'Retard retiré',
    welcome: 'À bon port !',
    more: 'Autres actions',
  },
  delay: { title: 'Combien de retard ?', add: '+ {time}', none: 'Finalement à l’heure', hint: 'Le véhicule avancera plus lentement.' },

  offer: {
    title: { plane: 'Montrer votre vol au gang ?', train: 'Montrer votre train au gang ?', coach: 'Montrer votre car au gang ?', car: 'Montrer votre trajet au gang ?', boat: 'Montrer votre bateau au gang ?' },
    yes: 'Montrer au gang',
    choose: 'Préciser les villes',
    no: 'Non merci',
  },

  form: {
    title: 'Mon trajet',
    vehicle: 'En quoi ?',
    from: 'Départ',
    to: 'Arrivée',
    leaves: 'Part à',
    arrives: 'Arrive à',
    estimated: 'Estimée d’après la distance. Corrigez-la si vous la connaissez.',
    local: 'À l’heure de {name}',
    number: { plane: 'Montrer le numéro du vol', train: 'Montrer le numéro du train', coach: 'Montrer le numéro du car', car: '', boat: 'Montrer le numéro du bateau' },
    numberHint: 'Avec {number}, vos amis peuvent chercher votre trajet eux-mêmes.',
    seen: 'Ce que le gang verra',
    seenYes: 'Le véhicule, les deux villes, les heures',
    seenNo: 'Jamais votre billet, votre place ni votre téléphone',
    submit: 'Montrer au gang',
    save: 'Enregistrer',
    saved: 'Trajet corrigé',
    preview: 'Aperçu',
    problem: {
      from: 'D’où partez-vous ?',
      to: 'Où allez-vous ?',
      same: 'Le départ et l’arrivée sont au même endroit.',
      departure: 'Quand partez-vous ?',
      arrival: 'L’arrivée doit suivre le départ, de trois jours au plus.',
    },
    over: 'Ce trajet est déjà terminé.',
    gone: 'Ce trajet n’est plus montré.',
  },
  search: {
    label: 'Ville, gare ou aéroport',
    placeholder: 'Ajaccio, Paris Est, LUX…',
    none: 'Rien à ce nom. Essayez la ville la plus proche.',
    a11y: '{label} : {name}',
    clear: 'Effacer',
  },
};
