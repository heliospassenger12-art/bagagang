/** Textes de la météo du séjour. */
export const weather = {
  forecast: 'prévision',
  lastYear: 'l’an dernier',
  /** Risque du jour, à partir de 30 %. */
  rainChance: 'pluie {percent} %',
  snowChance: 'neige {percent} %',
  a11y: '{day} : {kind}, {max}° au plus, {min}° au moins ({source})',
  seaWater: 'Eau {temp}°',
  seaLevel: { calm: 'mer calme', moderate: 'mer peu agitée', rough: 'mer agitée' },
  seaA11y: 'La mer : {text} ({source})',
  kind: {
    sun: 'soleil',
    cloud: 'nuageux',
    fog: 'brouillard',
    drizzle: 'bruine',
    rain: 'pluie',
    snow: 'neige',
    storm: 'orage',
  },
} as const;
