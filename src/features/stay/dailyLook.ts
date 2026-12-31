import type { GeoPoint } from '@/domain/itinerary';
import type { DailyGroup } from '@/domain/places';
import type { DailyPlace } from '@/domain/tripCatalog';
import type { EarthPin } from '@/earth/protocol';
import { globeColors } from '@/ui/globeColors';
import type { IconName } from '@/ui';

import { placeTitle } from './stayDisplay';

/** L'icône et la couleur de chaque famille de commerces, les mêmes dans la liste et sur la carte. */
export const DAILY_LOOK: Record<DailyGroup, { icon: IconName; color: string }> = {
  groceries: { icon: 'cart', color: globeColors.pins.water },
  bakery: { icon: 'storefront', color: globeColors.pins.fun },
  pharmacy: { icon: 'medkit', color: globeColors.pins.nature },
  toilets: { icon: 'accessibility', color: globeColors.pins.step },
  medical: { icon: 'bandage', color: globeColors.pins.nature },
  pets: { icon: 'paw', color: globeColors.pins.museums },
};
/** Épingles par famille : les plus proches. */
const PINS = 12;
/** On cadre les premières de chaque famille ; les autres sont à un geste. */
const FRAMED = 2;
export const START = 'start';

/** Là où l'on dort, sinon le centre de la ville. */
export interface DailyStart {
  point: GeoPoint;
  label: string;
  lodging: boolean;
}

export interface DailyGroupItems {
  group: DailyGroup;
  items: readonly DailyPlace[];
}

/** Les commerces les plus proches et le point de départ. Le plus proche de chaque famille passe devant quand la place manque. */
export function dailyPins(groups: readonly DailyGroupItems[], start: DailyStart | null): EarthPin[] {
  const pins: EarthPin[] = start
    ? [{ id: START, lon: start.point.longitude, lat: start.point.latitude, color: globeColors.pins.step, icon: start.lodging ? 'home' : 'flag', label: start.label, weight: 5000 }]
    : [];
  for (const { group, items } of groups) {
    items.slice(0, PINS).forEach(({ place }, index) =>
      pins.push({ id: place.id, lon: place.longitude, lat: place.latitude, ...DAILY_LOOK[group], label: placeTitle(place), weight: 1000 - index }),
    );
  }
  return pins;
}

/** Les points à montrer à l'ouverture : le départ et le plus proche de chaque famille. */
export function dailyPoints(groups: readonly DailyGroupItems[], start: DailyStart | null): GeoPoint[] {
  const close = groups.flatMap(({ items }) => items.slice(0, FRAMED).map(({ place }) => ({ latitude: place.latitude, longitude: place.longitude })));
  return start ? [start.point, ...close] : close;
}
