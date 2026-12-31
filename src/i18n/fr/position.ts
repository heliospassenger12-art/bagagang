/** Textes de « Où est le gang ? » : partager sa position avec des personnes choisies, pour une durée choisie. */
export const position = {
  title: 'Où est le gang ?',
  entry: 'Où est le gang ? Voir les positions partagées ou partager la vôtre',
  you: 'Vous',

  caption: {
    nobody: 'Personne ne partage',
    seen: { one: '{count} personne visible', other: '{count} personnes visibles' },
    mine: 'Vous partagez',
    example: 'Personnes inventées',
    offline: 'Pas de réseau',
  },

  /** Qui voit où JE suis : la réponse est toujours écrite sur la carte. */
  me: {
    nobody: 'Personne ne voit où vous êtes',
    seen: { one: '{names} voit où vous êtes', other: '{names} voient où vous êtes' },
    everyone: 'Tout le gang voit où vous êtes',
    stopping: 'Votre dernière position reste visible jusqu’au retour du réseau',
    waitingStop: 'un arrêt attend le réseau',
  },

  infoTitle: 'Qui voit quoi ?',
  infoChoice: 'Rien n’est partagé tant que vous ne l’avez pas décidé. Vous choisissez avec qui, et pour combien de temps.',
  infoOpen: 'Votre position part seulement quand BagaGang est ouvert. Ensuite, on voit la dernière, avec son âge.',
  infoSecret: 'Elle est chiffrée pour ces personnes seules. Ni les autres, ni nous, ne pouvons la lire.',
  infoEnd: 'À l’heure de fin, ou quand vous arrêtez, plus personne ne la voit. Aucun trajet n’est gardé.',

  age: { now: 'à l’instant', ago: 'il y a {time}' },
  rough: '± {distance}',
  away: 'à {distance}',
  personA11y: '{name}, {where}. Voir sur la carte.',
  go: 'Aller rejoindre {name} avec Plans ou Google Maps',
  goFailed: 'Impossible d’ouvrir la carte.',
  all: 'Voir tout le monde',

  empty: { title: 'Personne pour l’instant', text: 'Quand quelqu’un partage sa position avec vous, il apparaît ici.' },
  failing: 'Positions introuvables pour l’instant. Nouvel essai bientôt.',
  example: { action: 'Voir un exemple', badge: 'Exemple', names: 'Léa, Malik, Zoé, Tom, Inès, Sacha, Jade, Nino', back: 'Fermer l’exemple' },

  share: {
    action: 'Partager ma position',
    short: 'Partager',
    active: 'Mon partage',
    ongoing: 'En cours',
    title: 'Partager ma position',
    who: 'Avec qui ?',
    everyone: 'Tout le gang',
    waiting: { one: '{names} doit d’abord ouvrir BagaGang.', other: '{names} doivent d’abord ouvrir BagaGang.' },
    howLong: 'Combien de temps ?',
    length: { hour: '1 heure', day: 'La journée', trip: 'Le voyage' },
    until: 'Jusqu’à {time}',
    promise: 'Eux seuls la voient. Elle se met à jour quand BagaGang est ouvert.',
    submit: 'Partager',
    done: 'Position partagée',
    now: 'Vous partagez avec',
    elsewhere: '{until} · depuis un autre appareil',
    stop: 'Arrêter',
    stopOne: 'Arrêter de partager avec {name}',
    stopAll: 'Tout arrêter',
    stopped: 'Partage arrêté',
    stoppedOffline: 'Partage arrêté. La dernière position s’effacera au retour du réseau.',
  },

  block: {
    account: 'Connectez-vous d’abord pour partager votre position.',
    accountStop: 'Connectez-vous pour arrêter ce partage.',
    accountAction: 'Mon compte',
    offlineTrip: 'Invitez d’abord le gang dans ce voyage.',
    offlineTripAction: 'Inviter',
    unsealed: 'Ce voyage date d’avant le chiffrement. Créez-en un nouveau pour partager votre position.',
    locked: 'Ce voyage est encore verrouillé sur cet appareil.',
    alone: 'Il n’y a encore personne d’autre dans ce voyage.',
  },
  trouble: {
    denied: 'BagaGang n’a pas le droit de lire votre position.',
    unavailable: 'Position introuvable pour l’instant.',
    disabled: 'La localisation est coupée dans les réglages.',
    settings: 'Réglages',
    web: 'Autorisez la position pour ce site dans les réglages du navigateur.',
  },

  leave: {
    title: 'Votre position est encore visible',
    message: 'Sans réseau, le partage ne peut pas s’arrêter en ligne. Les personnes choisies verront votre dernière position jusqu’à l’heure de fin prévue. Mieux vaut attendre le réseau.',
    anyway: 'Continuer quand même',
  },

  card: {
    seen: { one: '{name} vous montre sa position', other: '{name} et {count} autres vous montrent leur position' },
    seenTwo: '{first} et {last} vous montrent leur position',
    mine: 'Vous partagez votre position',
  },
} as const;
