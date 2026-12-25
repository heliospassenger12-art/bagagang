/**
 * Photos des activités du Grand Nord (Wikimedia Commons), regardées une par une le 25/12/2026. Prises AILLEURS que dans la
 * destination : toujours montrées avec la mention « Illustration ». Raquettes et pêche sous la glace : pas de bonne photo,
 * l'icône reste.
 */
import type { CommonsPhoto } from '@/domain/placePhotos';
import type { PolarKey } from '@/domain/polarIdeas';

export const POLAR_PHOTOS: Readonly<Partial<Record<PolarKey, CommonsPhoto>>> = {
  sledDogs: ['Dogsled.JPG', 'dd', 'Jonathunder', 'CC BY-SA 4.0', 960, 768],
  reindeer: ['Naryan-Mar reindeer.jpg', '22', 'ezioman', 'CC BY-SA 2.0', 960, 578],
  aurora: ['Aurore boréale norvégienne.jpg', 'c2', 'Le Lobe Trotteur', 'CC BY 4.0', 960, 540],
  snowmobile: ['SnowmobilesYellowstone.jpg', 'ed', 'NPS Photo', 'Public domain', 960, 647],
  sauna: ['Swedish sauna on the lake.jpg', '56', 'Michal Pise', 'CC BY 2.0', 500, 375],
  nordicSki: ['Påske.jpg', 'ee', 'Sondrekv', 'Public domain', 960, 720],
};
