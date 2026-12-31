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
    safari: 'Safari peut effacer un site si vous naviguez 7 jours sans y toucher. Avec l’icône, cette limite disparaît.',
    iphone: {
      one: 'Touchez « Partager » (le carré avec une flèche), parfois rangé derrière « ••• ».',
      two: 'Choisissez « Sur l’écran d’accueil », puis « Ajouter ».',
    },
    android: {
      one: 'Dans Chrome, touchez les trois points en haut.',
      two: 'Choisissez « Ajouter à l’écran d’accueil ».',
    },
    open: 'Ouvrez BagaGang avec sa nouvelle icône.',
    resume: 'Ouvrez BagaGang avec sa nouvelle icône, puis touchez « Reprendre mes voyages ».',
  },
  /** iPhone : l'icône a sa propre mémoire. Les voyages y vont par le presse-papiers. */
  luggage: {
    pack: 'Emporter mes voyages',
    packed: 'Copiés ! Ne copiez rien d’autre d’ici là. Si un code est demandé : {code}',
    refused: 'Safari n’a pas voulu copier. Réessayez.',
    /** En tête du texte copié, pour qui le collerait ailleurs. */
    note: 'Mes voyages BagaGang (illisibles sans leur code). À reprendre dans l’appli, avec « Reprendre mes voyages ».',
    title: 'Ce qui ne suit pas',
    stays: 'Restent dans Safari : les photos, les films, les cartes postales, les fichiers des billets, « Mes papiers » et « Mes logements ».',
    shared: 'Les voyages partagés en ligne reviennent d’eux-mêmes quand vous vous connectez avec la même adresse.',
    sealed: 'Ce qui est copié est illisible sans son code, et ne passe pas par Internet.',
    after: 'Ensuite, ouvrez toujours BagaGang par son icône : ce que vous changez dans Safari n’y arrive plus.',
    lock: 'Votre code d’ouverture ne suit pas non plus : remettez-le dans l’appli, dans Réglages › Sécurité.',
  },
  resume: {
    title: 'Reprendre mes voyages',
    hint: 'Restés dans Safari',
    opening: 'Vos voyages arrivent…',
    nothing: 'Rien à reprendre pour l’instant. Dans Safari, ouvrez BagaGang, touchez « Installer l’appli » puis « Emporter mes voyages », et revenez ici juste après.',
    code: 'Code affiché dans Safari',
    wrong: 'Ce n’est pas le bon code. Vérifiez chaque lettre.',
    paste: 'Touchez ici, puis « Coller »',
    noRoom: 'Pas assez de place sur ce téléphone. Rien n’a changé, vos voyages sont toujours dans Safari.',
    retry: 'Réessayer',
    done: {
      one: '{count} voyage repris',
      other: '{count} voyages repris',
    },
    /** Déjà partagés en ligne depuis cette appli : la copie de Safari, plus vieille, ne les remplace pas. */
    kept: {
      one: '{count} voyage déjà en ligne ici : il n’a pas changé',
      other: '{count} voyages déjà en ligne ici : ils n’ont pas changé',
    },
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
