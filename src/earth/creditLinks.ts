/** Les pages des sources de la carte. Ce sont aussi les SEULES adresses que la carte peut faire ouvrir par l'app. */
export const CREDIT_LINKS = {
  streets: 'https://www.openstreetmap.org/copyright',
  tiles: 'https://openfreemap.org',
  schema: 'https://www.openmaptiles.org/',
  heights: 'https://mapterhorn.com/attribution',
  france: 'https://geoservices.ign.fr',
  photos: 'https://cloudless.eox.at',
} as const;

/** L'adresse vient-elle des crédits ? (un navigateur ajoute parfois une barre à la fin) */
export function isCreditLink(url: string): boolean {
  const bare = (address: string) => address.replace(/\/$/, '');
  return Object.values(CREDIT_LINKS).some((link) => bare(link) === bare(url));
}
