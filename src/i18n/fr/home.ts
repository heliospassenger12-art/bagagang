/** Textes de l'écran « Mes voyages ». */
export const home = {
  title: 'Mes voyages',
  /** Phrase d'accroche (choisie par le propriétaire du projet). */
  pitch: 'Dépenses, planning, photos : tout le groupe au même endroit.',
  subtitleAs: 'Voyages de {name}',
  settings: 'Réglages',
  memories: 'Souvenirs',
  newTrip: 'Nouveau voyage',
  pastTrips: 'Voyages terminés',
  openTrip: 'Ouvrir le voyage {name}',
  membersCount: {
    one: '{count} participant',
    other: '{count} participants',
  },
  empty: {
    title: 'Aucun voyage pour l’instant',
    message: 'Créez votre premier voyage ou découvrez l’app avec un exemple déjà rempli.',
    messageAs: '{name} ne participe encore à aucun voyage.',
    create: 'Créer un voyage',
    loadDemo: 'Charger le voyage de démonstration',
  },
  demoLoaded: 'Voyage de démonstration prêt',
} as const;
