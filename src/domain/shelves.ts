/**
 * Les idées rangées par RAYONS (« À ne pas manquer », « Nature », « Bien manger »…) : on voit d'un coup d'œil ce qu'il y a à faire, au
 * lieu d'une longue liste. Logique PURE. L'ordre dans un rayon est celui de `rankPlaces` ; aucun partenaire n'y passe devant.
 */
import { EATING_KINDS, normalizeSearch, SNOW_KINDS, THRILL_KINDS, type Place, type PlaceKind, type RankedPlace } from './places';
import type { TripStyle } from './themeGroups';
import type { InterestTheme } from './types';

export const SHELVES = ['see', 'odd', 'nature', 'eat', 'thrills', 'family', 'culture', 'snow', 'evening', 'relax', 'shops'] as const;
export type ShelfKey = (typeof SHELVES)[number];
export const isShelf = (value: unknown): value is ShelfKey => (SHELVES as readonly unknown[]).includes(value);

const kinds = (...list: PlaceKind[]) => (place: Place) => list.includes(place.kind);
const SEE = kinds('monument', 'museum', 'church', 'park', 'viewpoint', 'market', 'neighborhood', 'experience', 'beach', 'themePark', 'zoo', 'aquarium');
const NATURE: readonly InterestTheme[] = ['nature', 'viewpoints', 'beaches'];
const EATING = new Set<PlaceKind>(EATING_KINDS);
const THRILLS = new Set<PlaceKind>([...THRILL_KINDS, 'waterSport', 'karting']);
const SNOW = new Set<PlaceKind>([...SNOW_KINDS, 'snowPark', 'iceRink']);

const FITS: Readonly<Record<ShelfKey, (place: Place) => boolean>> = {
  see: SEE,
  odd: (place) => place.odd !== undefined,
  nature: (place) => ['park', 'viewpoint', 'beach'].includes(place.kind) && place.themes.some((theme) => NATURE.includes(theme)),
  eat: (place) => EATING.has(place.kind) && place.kind !== 'bar',
  thrills: (place) => THRILLS.has(place.kind),
  family: kinds('themePark', 'waterPark', 'zoo', 'aquarium', 'miniGolf', 'bowling', 'indoorPlay', 'adventurePark', 'pool', 'horseRiding'),
  culture: kinds('museum', 'theatre', 'opera', 'monument', 'church', 'artsCentre', 'library'),
  snow: (place) => SNOW.has(place.kind),
  evening: kinds('bar', 'cinema', 'theatre', 'opera', 'bowling', 'escapeGame', 'arcade'),
  relax: kinds('spa', 'swimming', 'beach', 'golf', 'pool'),
  shops: kinds('market', 'farmShop', 'winery', 'shopping', 'themedShop'),
};

export const fitsShelf = (key: ShelfKey, place: Place): boolean => FITS[key](place);

export interface Shelf {
  key: ShelfKey;
  places: RankedPlace[];
  /** Combien il y en a en tout. */
  total: number;
}

const PER_SHELF = 10;
const LEAST = 3;
/** Un genre ne prend pas toute la place : cinq églises de suite ne donnent pas envie. */
const PER_KIND = 3;
const mostOf = (place: Place) => (place.kind === 'church' ? 2 : PER_KIND);

/** Rayon qui passe devant selon le voyage. */
const FIRST: Readonly<Partial<Record<TripStyle, ShelfKey>>> = { ski: 'snow', beach: 'nature', boat: 'nature', trek: 'nature', bivouac: 'nature', festival: 'eat' };

/** Prend les mieux classés en variant les genres, puis complète. */
function varied(list: readonly RankedPlace[], count: number): RankedPlace[] {
  const seen = new Map<string, number>();
  const names = new Set<string>();
  const first: RankedPlace[] = [];
  const rest: RankedPlace[] = [];
  for (const entry of list) {
    // Une plage écrite deux fois (plage, baignade) ne sort qu'une fois.
    const name = normalizeSearch(entry.place.name);
    if (names.has(name)) continue;
    names.add(name);
    const kind = entry.place.topKind ?? entry.place.kind;
    const used = seen.get(kind) ?? 0;
    (used < mostOf(entry.place) ? first : rest).push(entry);
    seen.set(kind, used + 1);
    if (first.length >= count) break;
  }
  return [...first, ...rest].slice(0, count);
}

/**
 * Les rayons à montrer, déjà rangés. `hasPhoto` : dans « À ne pas manquer », seulement des lieux que l'on peut montrer. Un lieu mis dans
 * « À ne pas manquer » n'est pas répété plus bas ; un rayon de moins de trois lieux ne sort pas.
 */
export function shelvesOf(ranked: readonly RankedPlace[], style: TripStyle, hasPhoto: (place: Place) => boolean): Shelf[] {
  const shown = new Set<string>();
  const first = FIRST[style];
  const order = first ? ['see' as const, first, ...SHELVES.filter((key) => key !== 'see' && key !== first)] : SHELVES;
  return order.flatMap((key) => {
    const all = ranked.filter(({ place }) => FITS[key](place) && (key !== 'see' || hasPhoto(place)));
    const fresh = all.filter(({ place }) => !shown.has(place.id));
    // Une photo donne plus envie qu'un dessin : ces lieux-là devant, sans changer l'ordre entre eux.
    const places = varied(key === 'see' ? fresh : [...fresh.filter(({ place }) => hasPhoto(place)), ...fresh.filter(({ place }) => !hasPhoto(place))], PER_SHELF);
    if (places.length < LEAST) return [];
    for (const { place } of places) shown.add(place.id);
    return [{ key, places, total: all.length }];
  });
}
