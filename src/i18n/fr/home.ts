/** Textes de l'écran « Mes voyages ». */
export const home = {
  title: 'Mes voyages',
  /** Phrase d'accroche (choisie par le propriétaire du projet). */
  pitch: 'Le voyage entre potes, sans prise de tête.',
  subtitleAs: 'Voyages de {name}',
  memories: 'Souvenirs',
  hello: 'Salut {name} !',
  go: 'On part ?',
  newTrip: 'Nouveau voyage',
  ideas: 'Pas encore d’idée ?',
  more: 'Et aussi',
  booked: 'J’ai déjà réservé',
  bookedHint: 'Importer un mail ou un billet',
  joinHint: 'Avec le lien ou le code d’un ami',
  memoriesHint: 'Vos voyages passés',
  pastTrips: 'Voyages terminés',
  openTrip: 'Ouvrir le voyage {name}',
  membersCount: {
    one: '{count} participant',
    other: '{count} participants',
  },
  empty: {
    title: 'Votre premier voyage',
    message: 'Trois questions, et c’est lancé.',
    messageAs: '{name} ne participe encore à aucun voyage.',
    loadDemo: 'Voir un exemple',
  },
  demoLoaded: 'Voyage de démonstration prêt',
} as const;
