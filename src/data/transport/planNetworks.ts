/**
 * Les villes dont l'app montre le PLAN des lignes (métros, trams, funiculaires, bateaux…) sans leurs véhicules : leur
 * réseau ne publie pas ses positions, ou l'app ne sait pas encore les lire. Liste et plans fabriqués depuis
 * OpenStreetMap par `docs/transports/direct/osm.py`.
 */
import { knownPlace } from '@/data/destinations';
import { townInBook } from '@/data/townBook';
import { destinationCityPart, normalizeDestination } from '@/domain/destinations';
import { haversineMeters, type GeoPoint } from '@/domain/itinerary';

import { LINE_PLANS, type LinePlan } from './linePlans';
import { LIVE_NETWORKS, liveNetworkById, liveNetworkOfCity, type CityNetwork, type LiveNetwork } from './liveNetworks';

export interface PlanNetwork extends CityNetwork {
  /** Combien de lignes de chaque genre. */
  lines: LinePlan['lines'];
}

/** Sans celles que l'on voit rouler : leur plan est déjà dans « En direct ». */
export const PLAN_NETWORKS: readonly PlanNetwork[] = LINE_PLANS.filter(({ id }) => !liveNetworkById(id)).map(
  ({ id, cityKey, city, at: [latitude, longitude], radiusKm, lines }) => ({ id, cityKey, city, center: { latitude, longitude }, radiusKm, lines }),
);

export const planNetworkById = (id: string): PlanNetwork | null => PLAN_NETWORKS.find((network) => network.id === id) ?? null;

/** Le plan d'une ville écrite à la main (« Lyon, France », « Grenoble »), sinon `null`. */
export function planNetworkOfCity(name: string): PlanNetwork | null {
  const key = knownPlace(name)?.key;
  const known = key && PLAN_NETWORKS.find((network) => network.cityKey === key);
  if (known) return known;
  // « Cagliari » mène à la Sardaigne dans la liste des destinations : son nom suffit.
  const said = destinationCityPart(name);
  return (said !== '' && PLAN_NETWORKS.find((network) => normalizeDestination(network.city) === said)) || null;
}

/** Ce que l'app sait montrer d'une ville : ses véhicules en direct, sinon le plan de ses lignes. */
export const cityNetworkById = (id: string): LiveNetwork | PlanNetwork | null => liveNetworkById(id) ?? planNetworkById(id);
export const cityNetworkOf = (name: string): LiveNetwork | PlanNetwork | null => liveNetworkOfCity(name) ?? planNetworkOfCity(name);
/** Un endroit cherché sur le globe : la ville dont il est au cœur (son nom ne suffit pas, il y a deux Valence). */
export const cityNetworkAt = (point: GeoPoint, km = 5): LiveNetwork | PlanNetwork | null =>
  [...LIVE_NETWORKS, ...PLAN_NETWORKS].find((network) => haversineMeters(network.center, point) <= km * 1000) ?? null;
/** Le réseau d'une destination ou d'une étape : celui de son point quand la ville est déjà lue (il y a deux Valence), sinon celui de son nom. */
export function cityNetworkFor(place: string): LiveNetwork | PlanNetwork | null {
  const town = knownPlace(place) ? null : townInBook(place);
  return town ? cityNetworkAt(town.point) : cityNetworkOf(place);
}
export const isLive = (network: LiveNetwork | PlanNetwork): network is LiveNetwork => 'vehicles' in network;
