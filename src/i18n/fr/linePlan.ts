/** Textes du « Plan des lignes » : les métros, trams et bateaux d'une ville sur la carte en 3D, sans leurs véhicules. */
export const linePlan = {
  title: 'Plan des lignes',
  entryShort: 'Lignes',
  entryA11y: 'Voir le plan des lignes de {city} sur la carte',
  entryHint: '{kinds} en 3D',
  cityIn3d: '{city} en 3D',
  kindsAnd: 'et',
  credit: '© OpenStreetMap',
  status: { one: 'Plan · {count} ligne', other: 'Plan · {count} lignes' },
  loading: 'Chargement du plan…',
  offline: 'Pas de connexion',
  silent: 'Le plan ne se charge pas',

  hint: 'Touchez une ligne ou un arrêt',
  help: 'Les lignes et les arrêts de {city}. Les véhicules ne sont pas suivis en direct ici.',
  helpBus: 'Les bus n’y sont pas (leurs lignes sont dans « Transports »), ni les trains de grandes lignes.',
  /** Le RER C : OpenStreetMap n'en connaît qu'un morceau. */
  partial: 'Plan incomplet : il manque des gares.',
  helpTouch: 'Plusieurs lignes au même endroit ? Touchez encore pour passer à la suivante.',
  helpSource: 'Lignes : © OpenStreetMap (licence ODbL), relevé du {date}. Un changement récent peut manquer.',

  ends: '{from} ↔ {to}',
  loop: 'Boucle · {name}',
  stops: { one: '{count} arrêt', other: '{count} arrêts' },
  noStops: 'Arrêts non indiqués',
  lineA11y: 'Voir la ligne : {name}',
  stopA11y: 'Voir l’arrêt {name}',
  changes: 'Correspondance : {names}',
  linesHere: { one: '{count} ligne ici', other: '{count} lignes ici' },
  go: 'Y aller',
  goThere: 'Aller à cet arrêt',
} as const;
