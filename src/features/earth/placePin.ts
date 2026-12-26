import { FAMILY_OF_KIND, type PlaceFamily } from '@/domain/globe';
import type { Place } from '@/domain/places';
import type { EarthPin } from '@/earth/protocol';
import { globeColors, type IconName } from '@/ui';

/** L'icône de chaque famille de lieux, la même sur le globe et sur toutes les cartes. */
export const FAMILY_ICONS: Record<PlaceFamily, IconName> = {
  sights: 'business',
  museums: 'library',
  nature: 'leaf',
  water: 'umbrella',
  fun: 'balloon',
  food: 'restaurant',
  out: 'wine',
};

/** L'épingle d'un lieu : icône et couleur de sa famille. */
export function placePin(place: Pick<Place, 'id' | 'name' | 'kind' | 'latitude' | 'longitude'>, weight: number): EarthPin {
  const family = FAMILY_OF_KIND[place.kind];
  return {
    id: place.id,
    lon: place.longitude,
    lat: place.latitude,
    color: globeColors.pins[family],
    icon: FAMILY_ICONS[family],
    label: place.name,
    weight,
    range: 'always',
  };
}
