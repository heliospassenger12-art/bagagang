/** Adresses des écrans de l'itinéraire. */
import { formatCoordinatesPlain, type GeoPoint } from '@/domain/itinerary';
import type { ID, ISODate } from '@/domain/types';

/** Écran de l'itinéraire ; `day` ouvre directement ce jour, `step` y sélectionne une étape. */
export function itineraryPath(tripId: ID, options: { day?: ISODate | null; step?: ID | null } = {}): string {
  const query: string[] = [];
  if (options.day) query.push(`day=${encodeURIComponent(options.day)}`);
  if (options.step) query.push(`step=${encodeURIComponent(options.step)}`);
  return `/trip/${tripId}/itinerary${query.length > 0 ? `?${query.join('&')}` : ''}`;
}

/** Création d'une étape depuis l'itinéraire : jour et point GPS préremplis s'ils sont connus. */
export function newStepPath(tripId: ID, options: { day?: ISODate | null; point?: GeoPoint | null } = {}): string {
  const query: string[] = [];
  if (options.day) query.push(`day=${encodeURIComponent(options.day)}`);
  if (options.point) {
    const [lat, lng] = formatCoordinatesPlain(options.point).split(', ');
    query.push(`lat=${lat}`, `lng=${lng}`);
  }
  return `/trip/${tripId}/itinerary/new${query.length > 0 ? `?${query.join('&')}` : ''}`;
}
