/**
 * Couleurs du décor des trajets (« Qui est en route ? ») : collines, route, rails et mer. Des couleurs d'illustration,
 * identiques en mode clair et sombre ; c'est l'heure du trajet qui les assombrit.
 */
export const sceneColors = {
  day: { far: '#A9D8B0', near: '#74BC8A', road: '#5E6E7B', mark: '#F7F4EF', rail: '#93806D', sea: '#36A7C6', deep: '#1D83A4', foam: '#F4FCFF' },
  night: { far: '#2A4470', near: '#1B3158', road: '#1B2740', mark: '#9FB2D6', rail: '#2C3A5E', sea: '#1A3E74', deep: '#112C57', foam: '#8FB0DC' },
  snow: '#F6FBFF',
  moon: '#FFF4D2',
} as const;
