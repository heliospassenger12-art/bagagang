/** Textes de l'accueil (premier lancement de l'app). */
export const onboarding = {
  stepLabel: 'Étape {current} sur {total}',
  slide1: {
    title: 'Voyagez en bande, sans prise de tête',
    body: 'Listes, dépenses, photos, planning : tout au même endroit.',
    imageLabel: 'Des amis préparent un voyage ensemble',
  },
  privacyLine: 'Tout est privé, sauf ce que vous partagez.',
  start: 'Commencer',
  name: {
    title: 'Comment vous appelez-vous ?',
    errorRequired: 'Indiquez votre prénom pour continuer.',
    submit: 'C’est parti',
  },
  ready: {
    title: 'Bienvenue, {name} !',
    body: 'Par quoi voulez-vous commencer ?',
    createTrip: 'Créer mon premier voyage',
    exploreDemo: 'Voir un voyage exemple',
  },
} as const;
