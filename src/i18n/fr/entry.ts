/** Textes « Papiers d'entrée » : fenêtre après la destination, carte dans Billets. */
export const entry = {
  title: 'Papiers d’entrée',
  forCountry: '{country} · voyageur français',
  document: {
    'id-or-passport': 'Carte d’identité ou passeport',
    passport: 'Passeport obligatoire',
  },
  before: 'À faire avant de partir : {name}',
  apply: 'Faire la demande',
  applyA11y: 'Faire la demande {name} sur le site officiel',
  checked: 'Relevé de {month} · à vérifier avant de partir',
  source: 'Source officielle',
  sourceA11y: 'Ouvrir la source officielle',
  later: 'À retrouver dans « Documents légaux ».',
  screenTitle: 'Documents légaux',
  tileHint: 'Papiers à montrer pour entrer dans le pays',
  unknownCountry: 'Pays non reconnu',
  pickHint: 'Choisissez le pays pour voir les papiers demandés.',
  france: 'Voyage en France : pas de formalité d’entrée.',
  otherCountry: 'Voir un autre pays',
  search: 'Rechercher un pays',
  searchEmpty: 'Aucun pays trouvé.',
  ok: 'Compris',
  linkFailed: 'Impossible d’ouvrir le lien.',
  card: {
    openA11y: 'Papiers d’entrée pour {country} : {summary}. Touchez pour le détail.',
  },
} as const;
