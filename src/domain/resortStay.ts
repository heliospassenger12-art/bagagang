/**
 * Un séjour dans une station de ski : on reste tout près d'elle. Ni une autre station, ni une sortie à trente kilomètres ; en revanche,
 * le plus possible de boutiques et d'activités du village, les plus proches d'abord. Logique PURE.
 */
import { AROUND_ID, TOP_AS_PLACE } from './aroundPlaces';
import { haversineMeters, type GeoPoint } from './itinerary';
import { normalizeSearch, VERY_KNOWN, type Place } from './places';
import type { SkiResort } from './skiResorts';

/** Ce que le site garde autour de chaque station (`public/neige/`) : son village et ses hameaux. */
export const RESORT_PACK_KM = 5;
/** Un point à moins de cela d'une station lit son fichier : le village d'en bas, ou un logement un peu à l'écart. */
export const RESORT_NEAR_KM = 4;

/** La station au pied de laquelle on est, ou `null`. */
export function resortAt(point: GeoPoint, resorts: readonly SkiResort[], km = RESORT_NEAR_KM): SkiResort | null {
  let best: SkiResort | null = null;
  let least = km * 1000;
  for (const resort of resorts) {
    // Un degré de latitude : 111 km. On n'ouvre la trigonométrie que pour les voisines.
    if (Math.abs(resort.latitude - point.latitude) > km / 111) continue;
    const meters = haversineMeters(point, resort);
    if (meters > least) continue;
    least = meters;
    best = resort;
  }
  return best;
}

/** Une station de ski, celle du séjour comprise : elle a déjà sa carte (`SkiResortCard`), les autres n'intéressent pas. */
function isResort(place: Pick<Place, 'topKind' | 'wikidata'>, ids: ReadonlySet<string>): boolean {
  return place.topKind === 'ski' || (!!place.wikidata && ids.has(place.wikidata));
}

/** Les lieux d'un séjour en station : tous, sauf les stations. */
export function withoutResorts<T extends Pick<Place, 'topKind' | 'wikidata'>>(places: readonly T[], resorts: readonly Pick<SkiResort, 'id'>[]): T[] {
  const ids = new Set(resorts.map((resort) => resort.id));
  return places.filter((place) => !isResort(place, ids));
}

/** Une station vue comme un lieu de la famille « Neige ». Jamais de prix ni de neige : son nom, son point, son site. */
export function resortAsPlace(resort: SkiResort): Place {
  return {
    id: `${AROUND_ID}${resort.id}`, city: null, name: resort.name, ...SKI_PLACE, durationMin: null, price: null, priceNote: '', hours: '', description: '',
    address: '', escaleStars: null, bookingAdvised: false, source: 'catalog', wikidata: resort.id, website: resort.website, latitude: resort.latitude, longitude: resort.longitude,
  };
}

const SKI_PLACE = { kind: TOP_AS_PLACE.ski![0], topKind: 'ski', themes: [...TOP_AS_PLACE.ski![1]] } satisfies Partial<Place>;

/** Une montagne qui est surtout une station (Coronet Peak) se dit « Station de ski » ; une montagne très connue (le Ventoux) reste elle-même. */
export function mountainAsResort(place: Place, ids: ReadonlySet<string>): Place {
  return place.topKind === 'mountain' && ids.has(place.wikidata ?? '') && (place.fame ?? 0) < VERY_KNOWN ? { ...place, ...SKI_PLACE } : place;
}

/** À la saison du ski, les stations à moins de `km` d'une ville s'ajoutent à ses lieux, sans doublon. */
export function withResorts(places: readonly Place[], center: GeoPoint, resorts: readonly SkiResort[], km: number): Place[] {
  const near = resorts.filter((resort) => Math.abs(resort.latitude - center.latitude) <= km / 111 && haversineMeters(center, resort) <= km * 1000);
  if (near.length === 0) return [...places];
  const ids = new Set(near.map((resort) => resort.id));
  const all = places.map((place) => mountainAsResort(place, ids));
  const known = new Set(all.map((place) => place.wikidata));
  const names = new Set(all.filter((place) => place.topKind === 'ski').map((place) => normalizeSearch(place.name)));
  return [...all, ...near.filter((resort) => !known.has(resort.id) && !names.has(normalizeSearch(resort.name))).map(resortAsPlace)];
}

/** Les cercles d'un séjour en station : à pied ou en navette, puis la vallée. */
export const RESORT_RINGS_KM = [3, 5, 10] as const;
/** Assez d'activités dans chacun des deux premiers pour s'y tenir d'office. */
export const RESORT_ENOUGH = [40, 15] as const;

/**
 * Jusqu'où l'on regarde d'office : le plus petit cercle où il y a de quoi faire. À compter sur les ACTIVITÉS : des boutiques et des
 * restaurants, il y en a toujours au pied des pistes. `enough` : ce qu'il faut dans chaque cercle.
 */
export function resortReachKm(places: readonly GeoPoint[], center: GeoPoint, enough: readonly number[] = RESORT_ENOUGH): number {
  const meters = places.map((place) => haversineMeters(center, place));
  const last = RESORT_RINGS_KM.length - 1;
  return RESORT_RINGS_KM.find((km, index) => index < last && meters.filter((one) => one <= km * 1000).length >= (enough[index] ?? 0)) ?? RESORT_RINGS_KM[last];
}
