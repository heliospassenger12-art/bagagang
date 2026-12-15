/** Textes de l'accueil (premier lancement de l'app). */
export const onboarding = {
  skip: 'Passer',
  next: 'Suivant',
  stepLabel: 'Étape {current} sur {total}',
  slide1: {
    title: 'Voyagez en bande, sans prise de tête',
    body: 'Listes, dépenses, photos, planning : tout au même endroit.',
    imageLabel: 'Des amis préparent un voyage ensemble',
  },
  slide2: {
    title: 'Privé d’abord, partagé si vous voulez',
    body: 'Un geste pour partager, avec tous ou quelques-uns.',
    imageLabel: 'Un cadenas et un groupe de voyageurs',
  },
  name: {
    title: 'Comment vous appelez-vous ?',
    errorRequired: 'Indiquez votre prénom pour continuer.',
    submit: 'Commencer',
  },
  tastes: {
    title: 'Vos goûts',
    body: 'Repris dans chaque voyage, à ajuster sur place.',
    submit: 'Continuer',
    later: 'Plus tard',
  },
  ready: {
    title: 'Bienvenue, {name} !',
    body: 'Par quoi voulez-vous commencer ?',
    createTrip: 'Créer mon premier voyage',
    exploreDemo: 'Voir un voyage exemple',
    later: 'Plus tard',
  },
} as const;
