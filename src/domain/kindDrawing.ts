/**
 * Quel dessin montrer pour un lieu SANS photo : celui de son genre. Un dessin d'ambiance, jamais une image du lieu
 * (l'écran écrit toujours « Illustration »). Logique pure.
 */
import { polarKeyOf } from './polarIdeas';
import type { Place, PreciseKind } from './places';
import { worshipKindOf } from './worship';

/** Genres précis (« tops », métiers d'une station) : le dessin qui leur va ; les autres (cascade, volcan…) gardent leur icône. */
const FOR_TOP: Readonly<Partial<Record<PreciseKind, string>>> = {
  garden: 'park',
  beach: 'beach',
  park: 'themePark',
  museum: 'museum',
  castle: 'monument',
  ruins: 'monument',
  sacred: 'church',
  village: 'neighborhood',
  city: 'neighborhood',
  market: 'market',
  ski: 'skiSchool',
  spa: 'spa',
  theatre: 'theatre',
  // Station de ski
  greengrocer: 'market',
  cheese: 'farmShop',
  deli: 'farmShop',
  winestore: 'winery',
  gifts: 'shopping',
  clothes: 'shopping',
  sportshop: 'skiShop',
  books: 'library',
  gallery: 'museum',
  dogsled: 'sledDogs',
  snowmobile: 'snowmobile',
  racket: 'sportTennis',
  sportscentre: 'gym',
};

/** Clé du dessin, ou `null` si aucun ne dirait juste. */
export function drawingKey(place: Pick<Place, 'id' | 'kind' | 'topKind'> & { name?: string }): string | null {
  const polar = polarKeyOf(place.id);
  if (polar) return polar === 'iceFishing' || polar === 'snowshoe' || polar === 'nordicSki' ? polar : null;
  const key = place.topKind ? (FOR_TOP[place.topKind] ?? null) : place.kind === 'lake' ? 'guidedHike' : place.kind;
  // Notre dessin est une église : jamais pour une synagogue, une mosquée ou un temple.
  return key === 'church' && worshipKindOf(place.name ?? '') ? null : key;
}

/** Le même lieu garde toujours le même dessin ; deux voisins de liste n'ont pas forcément le même. */
export function drawingIndex(placeId: string, count: number): number {
  let sum = 0;
  for (let index = 0; index < placeId.length; index += 1) sum = (sum * 31 + placeId.charCodeAt(index)) % 100_003;
  return count > 0 ? sum % count : 0;
}
