import { ALL_CATALOG_PLACES, CATALOG_CITIES, catalogPlacesOf } from '@/data/catalog';
import { INSPIRATION } from '@/data/inspirationThemes';
import { skiResorts } from '@/data/ski';
import { FAMILY_OF_KIND, PLACE_FAMILIES, type GlobePin, type PlaceFamily } from '@/domain/globe';
import type { InspirationDestination } from '@/domain/inspiration';
import type { CatalogCity, Place } from '@/domain/places';
import type { SkiResort } from '@/domain/skiResorts';
import { normalizeDestination } from '@/domain/destinations';
import type { WorldPlace } from '@/domain/worldPlaces';
import { FAMILY_ICONS } from '@/features/earth/placePin';
import { isRadarKind, RADAR_KINDS, type RadarKind } from '@/features/radar/radar';
import type { GlobePinColor, IconName, Tone } from '@/ui';

/** Ce que le globe montre : tout, les idées de voyage, ce qui vole ou roule en ce moment, les stations de ski, ou une seule famille de lieux. */
export type GlobeFilter = 'all' | 'ideas' | RadarKind | 'ski' | PlaceFamily;

export const GLOBE_FILTERS: readonly GlobeFilter[] = ['all', 'ideas', ...RADAR_KINDS, 'ski', ...PLACE_FAMILIES];

/** Vrai pour une famille de lieux (monuments, musées…), faux pour « Tout », « Idées », « Avions », « Trains » et « Ski ». */
export function isFamilyFilter(filter: GlobeFilter): filter is PlaceFamily {
  return (PLACE_FAMILIES as readonly string[]).includes(filter);
}

export const FILTER_ICONS: Record<GlobeFilter, IconName> = {
  all: 'earth',
  ideas: 'heart',
  planes: 'airplane',
  trains: 'train',
  ski: 'snow',
  ...FAMILY_ICONS,
};

/** Couleur de l'icône de chaque filtre. */
export const FILTER_TONES: Record<GlobeFilter, Tone> = {
  all: 'primary',
  ideas: 'accent',
  planes: 'primary',
  trains: 'primary',
  ski: 'primary',
  sights: 'warning',
  museums: 'primary',
  nature: 'success',
  water: 'warning',
  fun: 'accent',
  food: 'warning',
  out: 'accent',
};

/** Une épingle prête à dessiner. */
export interface GlobeMarker extends GlobePin {
  /** `stop` : étape d'un road trip (son numéro est dans `count`). `resort` : station de ski. `spot` : endroit cherché. */
  kind: 'city' | 'idea' | 'place' | 'stop' | 'resort' | 'spot';
  label: string;
  /** `spot` : sa région et son pays. */
  detail?: string;
  icon: IconName;
  color: GlobePinColor;
  /** Nombre affiché sur l'épingle d'une ville (lieux de la famille choisie). */
  count: number | null;
  city: CatalogCity | null;
  idea: InspirationDestination | null;
  place: Place | null;
  resort?: SkiResort | null;
}

export type FamilyCounts = Record<PlaceFamily, number>;

function emptyCounts(): FamilyCounts {
  return { sights: 0, museums: 0, nature: 0, water: 0, fun: 0, food: 0, out: 0 };
}

let countsByCity: Map<string, FamilyCounts> | null = null;

/** Nombre de lieux de chaque famille dans une ville du catalogue (compté une fois). */
export function familyCounts(cityKey: string): FamilyCounts {
  if (!countsByCity) {
    countsByCity = new Map();
    for (const city of CATALOG_CITIES) {
      const counts = emptyCounts();
      for (const place of catalogPlacesOf(city.key)) counts[FAMILY_OF_KIND[place.kind]] += 1;
      countsByCity.set(city.key, counts);
    }
  }
  return countsByCity.get(cityKey) ?? emptyCounts();
}

let resortMarkers: GlobeMarker[] | null = null;

/** Les stations de ski (pastille « Ski ») : une épingle chacune, les plus connues devant. Fabriquées une fois. */
function skiMarkers(): GlobeMarker[] {
  if (!resortMarkers) {
    resortMarkers = skiResorts().map((resort) => ({
      id: `resort:${resort.id}`,
      lon: resort.longitude,
      lat: resort.latitude,
      weight: resort.fame,
      kind: 'resort' as const,
      label: resort.name,
      icon: 'snow' as const,
      color: 'ski' as const,
      count: null,
      city: null,
      idea: null,
      place: null,
      resort,
    }));
  }
  return resortMarkers;
}

/** Épingles vues de loin : les villes du catalogue et les idées de « Où partir ? », ou les stations de ski. */
export function farMarkers(filter: GlobeFilter): GlobeMarker[] {
  if (filter === 'ski') return skiMarkers();
  // Le radar a la carte pour lui seul.
  if (isRadarKind(filter)) return [];
  const out: GlobeMarker[] = [];
  if (filter !== 'ideas') {
    for (const city of CATALOG_CITIES) {
      const total = catalogPlacesOf(city.key).length;
      const count = filter === 'all' ? total : familyCounts(city.key)[filter];
      if (count === 0) continue;
      out.push({
        id: `city:${city.key}`,
        lon: city.center.longitude,
        lat: city.center.latitude,
        // Une ville pèse toujours plus qu'une idée : c'est elle qui donne son nom à un groupe.
        weight: 1000 + count,
        kind: 'city',
        label: city.name,
        icon: filter === 'all' ? 'business' : FILTER_ICONS[filter],
        color: filter === 'all' ? 'city' : filter,
        count: filter === 'all' ? null : count,
        city,
        idea: null,
        place: null,
      });
    }
  }
  if (filter === 'all' || filter === 'ideas') {
    for (const theme of INSPIRATION) {
      for (const idea of theme.destinations) {
        if (!idea.point) continue;
        out.push({
          id: `idea:${idea.id}`,
          lon: idea.point.longitude,
          lat: idea.point.latitude,
          weight: idea.photo ? 2 : 1,
          kind: 'idea',
          label: idea.name,
          icon: 'heart',
          color: 'idea',
          count: null,
          city: null,
          idea,
          place: null,
        });
      }
    }
  }
  return out;
}

/** Épingles vues de près : les lieux du catalogue (d'une famille, ou tous). */
export function nearMarkers(filter: GlobeFilter): GlobeMarker[] {
  if (filter === 'ideas' || filter === 'ski' || isRadarKind(filter)) return [];
  const out: GlobeMarker[] = [];
  for (const place of ALL_CATALOG_PLACES) {
    const family = FAMILY_OF_KIND[place.kind];
    if (filter !== 'all' && family !== filter) continue;
    out.push({
      id: `place:${place.id}`,
      lon: place.longitude,
      lat: place.latitude,
      weight: place.escaleStars ?? 1,
      kind: 'place',
      label: place.name,
      icon: FAMILY_ICONS[family],
      color: family,
      count: null,
      city: null,
      idea: null,
      place,
    });
  }
  return out;
}

/** Un endroit trouvé par « On va où ? » et que l'app ne connaissait pas. */
export function spotMarker(place: WorldPlace): GlobeMarker {
  const { id, lon, lat, name, detail } = place;
  return { id, lon, lat, weight: 5000, kind: 'spot', label: name, detail, icon: 'flag', color: 'city', count: null, city: null, idea: null, place: null };
}

/** Destinations de l'app dont le nom commence par ce qui est tapé (villes, idées, stations de ski), les plus connues devant. */
export function searchMarkers(text: string, limit = 4): GlobeMarker[] {
  const wanted = normalizeDestination(text);
  if (wanted.length < 2) return [];
  const rank = (marker: GlobeMarker): number => {
    const names = [normalizeDestination(marker.label), ...(marker.city?.aliases ?? [])];
    if (names.includes(wanted)) return 3;
    if (names.some((name) => name.startsWith(wanted))) return 2;
    return wanted.length > 2 && names.some((name) => name.includes(` ${wanted}`)) ? 1 : 0;
  };
  const KINDS = { city: 3, idea: 2, resort: 1 } as Partial<Record<GlobeMarker['kind'], number>>;
  return [...farMarkers('all'), ...skiMarkers()]
    .map((marker) => ({ marker, rank: rank(marker) }))
    .filter((hit) => hit.rank > 0)
    .sort((a, b) => b.rank - a.rank || (KINDS[b.marker.kind] ?? 0) - (KINDS[a.marker.kind] ?? 0) || b.marker.weight - a.marker.weight)
    .slice(0, limit)
    .map((hit) => hit.marker);
}

export function cityOfPlace(place: Place): CatalogCity | null {
  return CATALOG_CITIES.find((city) => city.key === place.city) ?? null;
}
