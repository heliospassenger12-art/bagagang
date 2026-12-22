/** Textes de l'écran « Réglages ». */
export const settings = {
  title: 'Réglages',
  profileHint: 'Nom, devise, goûts, téléphone…',
  appearance: 'Apparence',
  theme: {
    label: 'Thème de l’app',
    system: 'Système',
    light: 'Clair',
    dark: 'Sombre',
    hint: '« Système » suit le réglage clair ou sombre de votre téléphone.',
  },
  demo: {
    section: 'Démonstration',
    simulateReplies: 'Réponses simulées dans le chat',
    simulateRepliesHint: 'Les faux voyageurs répondent à vos messages.',
    offline: 'Chat sans réseau',
    offlineHint: 'Simule une coupure : vos messages attendent, puis partent tout seuls.',
    loadDemo: 'Charger le voyage de démonstration',
    loadDemoHint: 'Un week-end à Rome déjà rempli, avec trois faux voyageurs.',
    backToMe: 'Revenir à mon identité',
    backToMeHint: 'Vous voyez actuellement l’app comme {name}.',
    backToMeIdle: 'Vous utilisez déjà votre propre identité.',
  },
  data: {
    section: 'Données',
    reset: 'Réinitialiser l’application',
    resetHint: 'Efface tous les voyages, les fichiers et les préférences de ce téléphone.',
    resetConfirmTitle: 'Tout effacer ?',
    resetConfirmMessage:
      'Tous les voyages, photos, billets et préférences enregistrés sur ce téléphone seront supprimés. Cette action est définitive.',
    resetConfirm: 'Tout effacer',
    resetDone: 'Application réinitialisée',
  },
  about: {
    section: 'À propos',
    version: 'Version',
    versionUnknown: 'inconnue',
    tagline: 'BagaGang, pour organiser vos voyages à plusieurs.',
    devGallery: 'Composants (dev)',
    devGalleryHint: 'Galerie de contrôle visuel du design system.',
  },
} as const;
