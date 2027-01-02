import { ALL_CATALOG_PLACES, CATALOG_CITIES, catalogPlacesOf } from '@/data/catalog';
import { INSPIRATION } from '@/data/inspirationThemes';
import { skiResorts } from '@/data/ski';
import type { DatedHappening } from '@/domain/agenda';
import { FAMILY_OF_KIND, PLACE_FAMILIES, type GlobePin, type PlaceFamily } from '@/domain/globe';
import { closeWeight, townWeight, type FillFile, type FillTown } from '@/domain/globeFill';
import type { InspirationDestination } from '@/domain/inspiration';
import type { CatalogCity, Place } from '@/domain/places';
import type { SkiResort } from '@/domain/skiResorts';
import { normalizeDestination } from '@/domain/destinations';
import { shortPlaceName } from '@/domain/placeNames';
import type { WorldPlace } from '@/domain/worldPlaces';
import { FAMILY_ICONS } from '@/features/earth/placePin';
import { isRadarKind, RADAR_KINDS, type RadarKind } from '@/features/radar/radar';
import type { GlobePinColor, IconName, Tone } from '@/ui';

/** Ce que le globe montre : tout, ce qui se passe à des dates, les idées de voyage, ce qui vole ou roule en ce moment, les stations de ski, ou une seule famille de lieux. */
export type GlobeFilter = 'all' | 'agenda' | 'ideas' | RadarKind | 'ski' | PlaceFamily;

export const GLOBE_FILTERS: readonly GlobeFilter[] = ['all', 'agenda', 'ideas', ...RADAR_KINDS, 'ski', ...PLACE_FAMILIES];

/** Vrai pour une famille de lieux (monuments, musées…), faux pour « Tout », « Idées », « Avions », « Trains » et « Ski ». */
export function isFamilyFilter(filter: GlobeFilter): filter is PlaceFamily {
  return (PLACE_FAMILIES as readonly string[]).includes(filter);
}

export const FILTER_ICONS: Record<GlobeFilter, IconName> = {
  all: 'earth',
  agenda: 'calendar',
  ideas: 'heart',
  planes: 'airplane',
  trains: 'train',
  ski: 'snow',
  ...FAMILY_ICONS,
};

/** Couleur de l'icône de chaque filtre. */
export const FILTER_TONES: Record<GlobeFilter, Tone> = {
  all: 'primary',
  agenda: 'accent',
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
  /** `stop` : étape d'un road trip (son numéro est dans `count`). `resort` : station de ski. `spot` : endroit cherché. `town` : ville sans guide. `event` : ce qui se passe là. */
  kind: 'city' | 'event' | 'town' | 'idea' | 'place' | 'stop' | 'resort' | 'spot';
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
  /** Une ville du globe et ce qu'elle a autour d'elle (`city` : aussi quand nos guides la connaissent). */
  town?: FillTown;
  /** `event` : ce qui s'y passe aux dates choisies ; absent vu de loin. */
  events?: readonly DatedHappening[];
  /** D'où on la voit ; par défaut, une ville de loin et le reste toujours. */
  range?: 'far' | 'near' | 'always';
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

/** Une ville de nos guides passe devant les autres, et derrière les lieux que tout le monde connaît. */
const GUIDE_WEIGHT = 48;

/** Épingles vues de loin : les villes du catalogue et les idées de « Où partir ? », ou les stations de ski. */
export function farMarkers(filter: GlobeFilter): GlobeMarker[] {
  if (filter === 'ski') return skiMarkers();
  // Le radar et l'agenda ont la carte pour eux seuls.
  if (isRadarKind(filter) || filter === 'agenda') return [];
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
        weight: GUIDE_WEIGHT + Math.min(20, count / 10),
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
          weight: idea.photo ? 36 : 28,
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
  if (filter === 'ideas' || filter === 'ski' || filter === 'agenda' || isRadarKind(filter)) return [];
  const out: GlobeMarker[] = [];
  for (const place of ALL_CATALOG_PLACES) {
    const family = FAMILY_OF_KIND[place.kind];
    if (filter !== 'all' && family !== filter) continue;
    out.push(placeMarker(place, place.escaleStars ?? 1, 'near'));
  }
  return out;
}

/** Le lieu d'un catalogue, épinglé. */
export function placeMarker(place: Place, weight: number, range: GlobeMarker['range']): GlobeMarker {
  const family = FAMILY_OF_KIND[place.kind];
  return {
    id: `place:${place.id}`,
    lon: place.longitude,
    lat: place.latitude,
    weight,
    kind: 'place',
    label: place.name,
    icon: FAMILY_ICONS[family],
    color: family,
    count: null,
    city: null,
    idea: null,
    place,
    range,
  };
}

const SAME_TOWN_DEGREES = 0.2;
/** Restos et sorties se montrent de loin par le nombre qu'en a chaque ville ; une plage ou un monument, par son épingle. */
const COUNTED: readonly PlaceFamily[] = ['food', 'out'];

/** Ce que le globe montre d'un étage : lieux, villes, et nos guides et idées (`base`), qui gagnent les vrais comptes de leur ville. */
export function fillMarkers({ places, towns }: FillFile, filter: GlobeFilter, base: readonly GlobeMarker[]): GlobeMarker[] {
  const family = isFamilyFilter(filter) ? filter : null;
  const counted = family === null || COUNTED.includes(family);
  const guides = new Map(base.flatMap((marker) => (marker.city ? [[normalizeDestination(marker.label), marker] as const] : [])));
  const met = new Set<GlobeMarker>();
  const out: GlobeMarker[] = [];
  for (const town of counted ? towns : []) {
    const count = family ? town.counts[family] : null;
    if (count === 0) continue;
    const label = shortPlaceName(town.name);
    const guide = guides.get(normalizeDestination(label));
    const same = guide && Math.hypot(guide.lat - town.latitude, guide.lon - town.longitude) < SAME_TOWN_DEGREES ? guide : null;
    if (same) met.add(same);
    out.push({
      id: same?.id ?? `town:${town.name}:${town.latitude}:${town.longitude}`,
      lon: town.longitude,
      lat: town.latitude,
      weight: Math.max(same?.weight ?? 0, family ? 20 * Math.log2(1 + (count ?? 0)) : townWeight(town)),
      kind: same ? 'city' : 'town',
      label: same?.label ?? label,
      icon: family ? FILTER_ICONS[family] : 'business',
      color: family ?? 'city',
      count,
      city: same?.city ?? null,
      idea: null,
      place: null,
      town,
      range: 'far',
    });
  }
  for (const { place, weight } of places) if (!family || FAMILY_OF_KIND[place.kind] === family) out.push(placeMarker(place, weight, 'far'));
  // Une famille qui se montre par ses lieux n'a plus besoin des guides, qui ne comptaient que les leurs.
  for (const marker of base) if (!met.has(marker) && (counted || !marker.city)) out.push(marker);
  return out;
}

export const nearPlaceMarker = (place: Place): GlobeMarker => placeMarker(place, closeWeight(place), 'near');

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
