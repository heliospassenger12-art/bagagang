/** Textes de l'accueil (premier lancement de l'app). */
export const onboarding = {
  skip: 'Passer',
  next: 'Suivant',
  stepLabel: 'Étape {current} sur {total}',
  slide1: {
    title: 'Voyagez à plusieurs, sans prise de tête',
    body: 'Listes, dépenses, albums, planning, billets et discussion de groupe : tout le voyage tient dans une seule app.',
    imageLabel: 'Des amis préparent un voyage ensemble',
  },
  slide2: {
    title: 'Privé par défaut, partagé quand vous le décidez',
    body: 'Tout ce que vous créez reste visible par vous seul. Un geste suffit pour le partager avec tout le groupe ou seulement certaines personnes, et vous pouvez revenir en arrière à tout moment.',
    imageLabel: 'Un cadenas et un groupe de voyageurs',
  },
  name: {
    title: 'Comment vous appelez-vous ?',
    body: 'Votre prénom est affiché aux autres participants de vos voyages.',
    label: 'Votre prénom',
    placeholder: 'Ex. Camille',
    errorRequired: 'Indiquez votre prénom pour continuer.',
    submit: 'Commencer',
  },
  ready: {
    title: 'Bienvenue, {name} !',
    body: 'Par quoi voulez-vous commencer ?',
    createTrip: 'Créer mon premier voyage',
    exploreDemo: 'Explorer un voyage de démonstration',
    later: 'Plus tard',
    demoHint: 'Le voyage de démonstration contient trois faux voyageurs pour tester le partage.',
  },
} as const;
