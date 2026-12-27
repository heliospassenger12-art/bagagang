/** Textes de la première ouverture : le prénom, les trois façons de commencer, le tutoriel. */
export const onboarding = {
  title: 'Comment\nvous appelez-vous ?',
  imageLabel: 'Des amis préparent un voyage ensemble',
  namePlaceholder: 'Votre prénom',
  submit: 'Continuer',
  submitInvited: 'Rejoindre mes amis',
  skip: 'Passer',
  laterLine: 'Le reste se complète plus tard.',
  welcome: 'Bienvenue !',
  welcomeName: 'Bienvenue {name} !',
  choiceTitle: 'On commence par quoi ?',
  later: 'Plus tard',
  /** Le carrousel retrouvé depuis l'accueil. */
  home: 'Accueil',
  homeAlert: 'Accueil, une alerte à voir',
  backA11y: 'Revenir au carrousel',
  ways: {
    organize: { title: 'Mon voyage de A\u00a0à\u00a0Z', hint: 'Trois questions, et c’est lancé' },
    import: { title: 'J’importe mon voyage', hint: 'Billets et réservations, l’app range tout' },
    ideas: { title: 'Je cherche des idées', hint: '100 idées en Europe' },
    future: { title: 'Mes futurs voyages', hint: 'En cours et à venir' },
    past: { title: 'Mes anciens voyages', hint: 'Pour s’en souvenir' },
  },
  open: 'Ouvrir',
  /** Pour VoiceOver : la pochette que l'on regarde. */
  packA11y: '{title}. {hint}. Choix {page} sur {total}',
  showPackA11y: 'Voir : {title}',
  tutorial: 'Découvrir l’app en 1 minute',
  /** Prénom demandé plus tard, au moment d'inviter ou de rejoindre. */
  askName: {
    title: 'Votre prénom ?',
    hint: 'Pour que vos amis vous reconnaissent.',
    save: 'Continuer',
  },
  tour: {
    entry: 'Découvrir l’app',
    entryHint: 'En 1 minute',
    skip: 'Passer',
    next: 'Suivant',
    done: 'C’est compris',
    pageA11y: 'Page {page} sur {total}',
    pages: {
      organize: { title: 'Trois questions, et c’est lancé', text: 'Où et quand, qui vient, quel budget. Ensuite, l’onglet Voyage vous guide jusqu’au départ.' },
      import: { title: 'Vos réservations au même endroit', text: 'Importez un mail ou un billet : vous vérifiez, l’app range les dates, l’adresse et le prix.' },
      swipe: { title: 'Des idées à faire glisser', text: 'Onglet Explorer : à droite si ça vous tente, à gauche sinon.' },
      program: { title: 'Le programme, jour par jour', text: 'Onglet Programme : un agenda de 6 h à minuit, ou une simple liste.' },
      private: { title: 'Privé, sauf si vous partagez', text: 'Listes, billets, dépenses, photos : vous choisissez qui voit quoi.' },
    },
  },
} as const;
