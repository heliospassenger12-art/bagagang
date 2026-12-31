/**
 * Un séjour dans une station de ski : on reste tout près d'elle. Ni une autre station, ni une sortie à trente kilomètres ; en revanche,
 * le plus possible de boutiques et d'activités du village, les plus proches d'abord. Logique PURE.
 */
import { haversineMeters, type GeoPoint } from './itinerary';
import type { Place } from './places';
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
