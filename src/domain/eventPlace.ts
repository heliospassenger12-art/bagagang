/**
 * Retrouver le lieu connu d'une étape du programme (« Visite du Colisée » → le Colisée), pour montrer sa photo.
 * Il faut les DEUX : être au même endroit ET porter le même nom. Au moindre doute, pas de photo plutôt qu'une fausse.
 */
import { haversineMeters } from './itinerary';
import { normalizeSearch, type Place } from './places';
import type { PlanEvent } from './types';

const SAME_SPOT_METERS = 400;
const NOT_A_VISIT: readonly PlanEvent['type'][] = ['flight', 'train', 'bus', 'boat', 'car', 'lodging'];

export function placeOfEvent(
  event: Pick<PlanEvent, 'type' | 'title' | 'location' | 'latitude' | 'longitude'>,
  places: readonly Place[],
): Place | null {
  if (NOT_A_VISIT.includes(event.type) || typeof event.latitude !== 'number' || typeof event.longitude !== 'number') return null;
  const point = { latitude: event.latitude, longitude: event.longitude };
  const text = ` ${normalizeSearch(event.title)} ${normalizeSearch(event.location)} `;
  let best: Place | null = null;
  let bestMeters = SAME_SPOT_METERS;
  for (const place of places) {
    // Tri grossier d'abord : le catalogue compte des milliers de lieux.
    if (Math.abs(place.latitude - point.latitude) > 0.01) continue;
    const name = normalizeSearch(place.name);
    if (name.length < 4 || !text.includes(` ${name} `)) continue;
    const meters = haversineMeters(point, place);
    if (meters <= bestMeters) {
      best = place;
      bestMeters = meters;
    }
  }
  return best;
}
