/**
 * Catalogue des transports : Rome (très complet), Paris, Lyon, Strasbourg, Barcelone, Lisbonne, Londres,
 * Amsterdam, New York, et des options génériques pour toute autre ville.
 */
import { DESTINATIONS, knownDestination } from '@/data/destinations';
import { townPoint } from '@/data/townPoints';
import { findDestination, sameCountry, type Destination } from '@/domain/destinations';
import { haversineMeters, type GeoPoint } from '@/domain/itinerary';
import type { CityTransit, TransportCity } from '@/domain/transport';

import {
  AMSTERDAM_TRANSPORT,
  BARCELONA_TRANSPORT,
  LISBON_TRANSPORT,
  LONDON_TRANSPORT,
  NEW_YORK_TRANSPORT,
  PARIS_TRANSPORT,
} from './cities';
import { CITY_TRANSIT } from './cityTransit';
import { cityTransitFor, genericTransportCity } from './generic';
import { LYON_TRANSPORT, STRASBOURG_TRANSPORT } from './lyonStrasbourg';
import { ROME_TRANSPORT } from './rome';

export const TRANSPORT_CITIES: readonly TransportCity[] = [
  ROME_TRANSPORT,
  PARIS_TRANSPORT,
  LYON_TRANSPORT,
  STRASBOURG_TRANSPORT,
  BARCELONA_TRANSPORT,
  LISBON_TRANSPORT,
  LONDON_TRANSPORT,
  AMSTERDAM_TRANSPORT,
  NEW_YORK_TRANSPORT,
];

export { genericTransportCity };

/** La ville d'une étape hors guide. Son réseau n'est pas celui d'un homonyme : « Valence (Drôme) » n'a pas celui de Valence, en Espagne. */
export function stopTransportCity(name: string, place: string): TransportCity {
  const network = cityTransitFor(name);
  const known = knownDestination(place);
  return genericTransportCity(name, !network || isNetworkOf(network, known, townPoint(place)) ? CITY_TRANSIT : [], known?.country === 'FR');
}

/** Une agglomération ; plus loin, c'est une autre ville du même pays (Portland, Oregon et Portland, Maine). */
const SAME_TOWN_M = 40_000;

/** Ce réseau est-il celui de cette ville ? `theirs` vide : elle n'est pas encore lue. */
export function isNetworkOf({ city, country, at }: Pick<CityTransit, 'city' | 'country' | 'at'>, theirs: Destination | null, point: GeoPoint | null): boolean {
  // Córdoba peut être en Espagne : on attend de savoir.
  if (country && at) return theirs !== null && sameCountry(theirs.country, country) && (!point || haversineMeters(point, { latitude: at[0], longitude: at[1] }) <= SAME_TOWN_M);
  const ours = findDestination(city, DESTINATIONS);
  // Pas encore lue : seul, un nom partagé est la ville de France.
  if (!theirs) return !ours?.frenchFirst;
  return !ours || ours.key === theirs.key;
}
