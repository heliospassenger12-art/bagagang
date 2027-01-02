/**
 * La couleur de chaque famille d'Explorer (« Bien manger », « Nature »…) : le bandeau sous son image.
 * Couleurs d'illustration, identiques en mode clair et sombre (comme `brand.ts`). `ink` : le nom écrit dessus.
 */
import type { ExploreKey } from '@/domain/families';

const LIGHT = '#FFFFFF';
const DARK = '#0B1418';

export const familyColors: Readonly<Record<ExploreKey, { fill: string; ink: string }>> = {
  see: { fill: '#E5502F', ink: LIGHT },
  eat: { fill: '#FFB52E', ink: DARK },
  nature: { fill: '#3A964A', ink: LIGHT },
  fun: { fill: '#7B4FC9', ink: LIGHT },
  out: { fill: '#C2337A', ink: LIGHT },
  relax: { fill: '#148F86', ink: LIGHT },
  shop: { fill: '#FF9DB6', ink: DARK },
  events: { fill: '#2F6FD6', ink: LIGHT },
  snow: { fill: '#6CC3F0', ink: DARK },
  gang: { fill: '#D9481F', ink: LIGHT },
  all: { fill: '#0A7E8C', ink: LIGHT },
  access: { fill: '#3D4FB0', ink: LIGHT },
  baby: { fill: '#FFD27A', ink: DARK },
  child: { fill: '#9ADB57', ink: DARK },
  pet: { fill: '#A8642F', ink: LIGHT },
};

/** Ce qui n'a pas sa couleur à soi (les sports, mes voyages) : chacun prend la suivante, deux voisins diffèrent toujours. */
const ROUND: readonly { fill: string; ink: string }[] = [
  { fill: '#0A7E8C', ink: LIGHT },
  { fill: '#FFB52E', ink: DARK },
  { fill: '#E5502F', ink: LIGHT },
  { fill: '#7B4FC9', ink: LIGHT },
  { fill: '#2F6FD6', ink: LIGHT },
  { fill: '#FF9DB6', ink: DARK },
  { fill: '#C2337A', ink: LIGHT },
];
export const roundColor = (index: number) => ROUND[index % ROUND.length]!;

/** Les images de « En ce moment » et des excursions. */
export const outingColors = {
  concerts: { fill: '#7B4FC9', ink: LIGHT },
  matches: { fill: '#3A964A', ink: LIGHT },
  popup: { fill: '#FFB52E', ink: DARK },
  races: { fill: '#E5502F', ink: LIGHT },
  excursions: { fill: '#0A7E8C', ink: LIGHT },
  boat: { fill: '#148F86', ink: LIGHT },
  safari: { fill: '#FFB52E', ink: DARK },
  hike: { fill: '#3A964A', ink: LIGHT },
  snowmobile: { fill: '#C2337A', ink: LIGHT },
  sledDogs: { fill: '#2F6FD6', ink: LIGHT },
  sleigh: { fill: '#FF9DB6', ink: DARK },
  dayTrip: { fill: '#7B4FC9', ink: LIGHT },
  other: { fill: '#E5502F', ink: LIGHT },
} as const satisfies Readonly<Record<string, { fill: string; ink: string }>>;

/** Les grandes tuiles de l'accueil. */
export const homeColors = {
  install: { fill: '#FF9DB6', ink: DARK },
  join: { fill: '#3A964A', ink: LIGHT },
  example: { fill: '#FFB52E', ink: DARK },
  tops: { fill: '#2F6FD6', ink: LIGHT },
  globe: { fill: '#7B4FC9', ink: LIGHT },
} as const satisfies Readonly<Record<string, { fill: string; ink: string }>>;

/** « Où dormez-vous ? » : les deux choix, et les sortes de logement. */
export const stayColors = {
  own: { fill: '#E5502F', ink: LIGHT },
  rental: { fill: '#7B4FC9', ink: LIGHT },
  search: { fill: '#2F6FD6', ink: LIGHT },
  home: { fill: '#FF9DB6', ink: DARK },
  flat: { fill: '#FFB52E', ink: DARK },
  hotel: { fill: '#C2337A', ink: LIGHT },
  campsite: { fill: '#3A964A', ink: LIGHT },
  tent: { fill: '#3A964A', ink: LIGHT },
  camper: { fill: '#E5502F', ink: LIGHT },
  boat: { fill: '#2F6FD6', ink: LIGHT },
  other: { fill: '#7B4FC9', ink: LIGHT },
} as const satisfies Readonly<Record<string, { fill: string; ink: string }>>;

/** Les souvenirs : chaque page a sa couleur. */
export const memoryColors = {
  memories: { fill: '#0A7E8C', ink: LIGHT },
  films: { fill: '#E5502F', ink: LIGHT },
  postcards: { fill: '#FFB52E', ink: DARK },
  all: { fill: '#7B4FC9', ink: LIGHT },
  past: { fill: '#2F6FD6', ink: LIGHT },
} as const satisfies Readonly<Record<string, { fill: string; ink: string }>>;
