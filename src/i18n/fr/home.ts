/** Textes de l'écran « Mes voyages ». */
export const home = {
  title: 'Mes voyages',
  /** Phrase d'accroche (choisie par le propriétaire du projet). */
  pitch: 'Le voyage entre potes, sans prise de tête.',
  memories: 'Souvenirs',
  hello: 'Salut {name} !',
  helloAnyone: 'Salut !',
  /** En deux lignes, à côté de l’avion. */
  go: 'On\npart ?',
  newTrip: 'Nouveau voyage',
  example: 'Voir un exemple',
  exampleHint: 'Un voyage déjà rempli, pour essayer',
  install: {
    title: 'Installer l’appli',
    hint: 'Sur l’écran d’accueil, en plein écran',
    hintBefore: 'À faire avant de créer un voyage',
    safari: 'Dans Safari, tout peut s’effacer après 7 jours sans visite.',
    iphone: {
      one: 'Dans Safari, touchez « Partager » (le carré avec une flèche).',
      two: 'Choisissez « Sur l’écran d’accueil », puis « Ajouter ».',
      three: 'Ouvrez BagaGang avec sa nouvelle icône.',
    },
    android: {
      one: 'Dans Chrome, touchez les trois points en haut.',
      two: 'Choisissez « Ajouter à l’écran d’accueil ».',
      three: 'Ouvrez BagaGang avec sa nouvelle icône.',
    },
    before: 'Faites-le avant de créer un voyage : l’appli installée démarre de zéro.',
    trips: 'L’appli installée démarre de zéro. Vos voyages partagés en ligne reviennent avec votre compte et votre code de secours, pas les autres.',
  },
  memoriesHint: 'Photos, films et cartes postales',
  noPast: 'Rien pour l’instant',
  noPastHint: 'Vos voyages terminés viendront ici tout seuls.',
  openTrip: 'Ouvrir le voyage {name}',
  deleteTrip: 'Supprimer le voyage {name}',
  leaveTrip: 'Quitter le voyage {name}',
  pin: 'Épingler',
  pinned: 'Épinglé',
  pinA11y: 'Épingler {name} en haut de la liste',
  unpinA11y: 'Ne plus épingler {name}',
  byDate: 'Ranger par date',
  moveUp: 'Monter dans la liste',
  moveDown: 'Descendre dans la liste',
  membersCount: {
    one: '{count} participant',
    other: '{count} participants',
  },
  news: {
    one: '{count} nouveauté',
    other: '{count} nouveautés',
  },
  demoLoaded: 'Voyage de démonstration prêt',
} as const;
