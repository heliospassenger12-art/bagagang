/**
 * Les réseaux de transport que l'on voit bouger dans « En direct ».
 *
 * Pour en faire partie : des données OUVERTES publiées par le réseau lui-même, lisibles sans compte (la clé de
 * Bordeaux est la clé publique écrite dans le catalogue national, transport.data.gouv.fr), et un plan des lignes
 * fabriqué par `docs/transports/direct/gen.py`. L'app les lit directement ; elle n'y envoie rien sur la personne.
 */
import { knownDestination } from '@/data/destinations';
import { haversineMeters, type GeoPoint } from '@/domain/itinerary';

/** Une ville dont l'app a le plan des lignes. */
export interface CityNetwork {
  /** Nom du plan des lignes (`public/transit/<id>.json`) et de l'adresse (`/live/<id>`). */
  id: string;
  /** Clé de la ville dans `DESTINATIONS` (`null` : ville que l'app ne propose pas d'elle-même). */
  cityKey: string | null;
  city: string;
  center: GeoPoint;
  /** Au-delà, on n'est plus sur le réseau. */
  radiusKm: number;
}

export interface LiveNetwork extends CityNetwork {
  cityKey: string;
  /** Le nom que le réseau se donne. */
  brand: string;
  /** Fuseau des horaires. */
  timezone: string;
  /** Positions des véhicules (format GTFS-RT). */
  vehicles: string;
  /** Faux : le réseau ne dit pas l'heure de ses positions. « En direct » veut alors dire « vient de bouger ». */
  dated: boolean;
  /** Prochains passages à un quai (format SIRI) ; `null` si le réseau ne les donne pas ainsi. */
  board: ((quay: string) => string) | null;
  /** Sinon, les passages de tout le réseau en un seul fichier (format GTFS-RT) : il dit aussi où va chaque course. */
  times: string | null;
  /** À citer partout où ces données se voient (Licence Ouverte). */
  credit: string;
  /** La page officielle des données. */
  source: string;
}

/** Le relais officiel du catalogue national : il redonne tel quel ce que publie chaque réseau. */
const NATIONAL = 'https://proxy.transport.data.gouv.fr/resource';
const BORDEAUX = 'https://bdx.mecatran.com/utw/ws';
const BORDEAUX_KEY = 'opendata-bordeaux-metropole-flux-gtfs-rt';

export const LIVE_NETWORKS: readonly LiveNetwork[] = [
  {
    id: 'bordeaux',
    cityKey: 'bordeaux',
    city: 'Bordeaux',
    brand: 'TBM',
    center: { latitude: 44.8379, longitude: -0.5795 },
    timezone: 'Europe/Paris',
    radiusKm: 22,
    vehicles: `${BORDEAUX}/gtfsfeed/vehicles/bordeaux?apiKey=${BORDEAUX_KEY}`,
    dated: true,
    board: (quay) =>
      `${BORDEAUX}/siri/2.0/bordeaux/stop-monitoring.json?AccountKey=${BORDEAUX_KEY}&MonitoringRef=bordeaux:StopPoint:BP:${encodeURIComponent(quay)}:LOC&MaximumStopVisits=6`,
    times: null,
    credit: 'Bordeaux Métropole, TBM',
    source: 'https://transport.data.gouv.fr/datasets/offres-de-services-bus-tram-et-scolaire-au-format-gtfs-netex-gtfs-rt-siri-lite',
  },
  {
    id: 'brest',
    cityKey: 'brest',
    city: 'Brest',
    brand: 'Bibus',
    center: { latitude: 48.3903, longitude: -4.4863 },
    timezone: 'Europe/Paris',
    radiusKm: 17,
    vehicles: `${NATIONAL}/bibus-brest-gtfs-rt-vehicle-position`,
    dated: false,
    board: null,
    times: `${NATIONAL}/bibus-brest-gtfs-rt-trip-update`,
    credit: 'Brest métropole, Bibus',
    source: 'https://transport.data.gouv.fr/datasets/horaires-theoriques-et-temps-reel-des-bus-et-tramways-circulant-sur-le-territoire-de-brest-metropole',
  },
];

export const liveNetworkById = (id: string): LiveNetwork | null => LIVE_NETWORKS.find((network) => network.id === id) ?? null;

/** Le réseau en direct d'une ville écrite à la main (« Bordeaux, France »), sinon `null`. */
export function liveNetworkOfCity(name: string): LiveNetwork | null {
  const key = knownDestination(name)?.key;
  return key ? (LIVE_NETWORKS.find((network) => network.cityKey === key) ?? null) : null;
}

/** Le réseau en direct où se trouve ce point, sinon `null`. */
export function liveNetworkAt(point: GeoPoint): LiveNetwork | null {
  return LIVE_NETWORKS.find((network) => haversineMeters(network.center, point) <= network.radiusKm * 1000) ?? null;
}
