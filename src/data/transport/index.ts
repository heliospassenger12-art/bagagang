/**
 * Catalogue des transports : Rome (très complet), Paris, Lyon, Strasbourg, Barcelone, Lisbonne, Londres,
 * Amsterdam, New York, et des options génériques pour toute autre ville.
 */
import { DESTINATIONS, knownDestination } from '@/data/destinations';
import { findDestination } from '@/domain/destinations';
import type { TransportCity } from '@/domain/transport';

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
  const same = !network || isThatNetwork(network.city, place);
  return genericTransportCity(name, same ? CITY_TRANSIT : [], knownDestination(place)?.country === 'FR');
}

function isThatNetwork(city: string, place: string): boolean {
  const [ours, theirs] = [findDestination(city, DESTINATIONS), knownDestination(place)];
  // Pas encore lue : seul, un nom partagé est la ville de France.
  if (!theirs) return !ours?.frenchFirst;
  return !ours || ours.key === theirs.key;
}
