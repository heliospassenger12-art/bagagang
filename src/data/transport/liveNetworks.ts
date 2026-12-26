/**
 * Les réseaux de transport que l'on voit bouger dans « En direct ».
 *
 * Pour en faire partie : des données OUVERTES publiées par le réseau lui-même, lisibles sans compte (la clé de
 * Bordeaux est la clé publique écrite dans le catalogue national, transport.data.gouv.fr), et un plan des lignes
 * fabriqué par `docs/transports/direct/gen.py`. L'app les lit directement ; elle n'y envoie rien sur la personne.
 */
import { knownDestination } from '@/data/destinations';
import { destinationCityPart, normalizeDestination } from '@/domain/destinations';
import { haversineMeters, type GeoPoint } from '@/domain/itinerary';
import type { LiveKind } from '@/domain/liveTransit';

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
  /** Le nom que le réseau se donne. */
  brand: string;
  /** Fuseau des horaires. */
  timezone: string;
  /** Positions des véhicules (format GTFS-RT). */
  vehicles: string;
  /** Faux : le réseau ne dit pas l'heure de ses positions. « En direct » veut alors dire « vient de bouger ». */
  dated: boolean;
  /** Vrai : le texte joint à chaque véhicule est sa destination. Faux : c'est son numéro, ou rien ; on n'en tient pas compte. */
  headsigns: boolean;
  /** Prochains passages à un quai (format SIRI) ; `null` si le réseau ne les donne pas ainsi. */
  board: ((quay: string) => string) | null;
  /** Sinon, les passages de tout le réseau en un seul fichier (format GTFS-RT) : il dit aussi où va chaque course. */
  times: string | null;
  /** Genres de lignes dont le réseau ne donne ni les positions ni les passages (le métro de Rennes) : on le dit. */
  silent?: readonly LiveKind[];
  /** À citer partout où ces données se voient, avec leur licence. */
  credit: string;
  licence: 'Licence Ouverte' | 'ODbL';
  /** La page officielle des données. */
  source: string;
}

/** Le relais officiel du catalogue national : il redonne tel quel ce que publie chaque réseau. */
const NATIONAL = 'https://proxy.transport.data.gouv.fr/resource';
const BORDEAUX = 'https://bdx.mecatran.com/utw/ws';
const BORDEAUX_KEY = 'opendata-bordeaux-metropole-flux-gtfs-rt';

/** Les passages du Mans : même serveur, autre région ; clé publique, elle aussi écrite dans le catalogue national. */
const LE_MANS_TIMES = 'https://eur.mecatran.com/utw/ws/gtfsfeed/realtime/lemans?apiKey=73334a124f3a1654141d6979113106450f291d15';

/** Un réseau que redonne le catalogue national : il date ses positions, dit le sens, et numérote ses véhicules. */
const national = (feed: string, network: Pick<LiveNetwork, 'id' | 'city' | 'brand' | 'center' | 'radiusKm' | 'credit' | 'source'> & Partial<LiveNetwork>): LiveNetwork => ({
  cityKey: null,
  timezone: 'Europe/Paris',
  vehicles: `${NATIONAL}/${feed}-gtfs-rt-vehicle-position`,
  dated: true,
  headsigns: false,
  board: null,
  times: `${NATIONAL}/${feed}-gtfs-rt-trip-update`,
  licence: 'Licence Ouverte',
  ...network,
});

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
    headsigns: true,
    board: (quay) =>
      `${BORDEAUX}/siri/2.0/bordeaux/stop-monitoring.json?AccountKey=${BORDEAUX_KEY}&MonitoringRef=bordeaux:StopPoint:BP:${encodeURIComponent(quay)}:LOC&MaximumStopVisits=6`,
    times: null,
    credit: 'Bordeaux Métropole, TBM',
    licence: 'Licence Ouverte',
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
    headsigns: false,
    board: null,
    times: `${NATIONAL}/bibus-brest-gtfs-rt-trip-update`,
    credit: 'Brest métropole, Bibus',
    licence: 'Licence Ouverte',
    source: 'https://transport.data.gouv.fr/datasets/horaires-theoriques-et-temps-reel-des-bus-et-tramways-circulant-sur-le-territoire-de-brest-metropole',
  },
  national('star-rennes-integration', {
    id: 'rennes',
    city: 'Rennes',
    brand: 'STAR',
    center: { latitude: 48.1146, longitude: -1.6805 },
    radiusKm: 18,
    silent: ['metro'],
    credit: 'Rennes Métropole, STAR',
    licence: 'ODbL',
    source: 'https://transport.data.gouv.fr/datasets/versions-des-horaires-theoriques-des-lignes-de-bus-et-de-metro-du-reseau-star-dans-les-formats-gtfs-et-netex-ainsi-que-les-urls-dacces-au-gtfs-rt-1',
  }),
  national('divia-dijon', {
    id: 'dijon',
    city: 'Dijon',
    brand: 'Divia',
    center: { latitude: 47.3238, longitude: 5.0342 },
    radiusKm: 11,
    credit: 'Dijon métropole, Divia Mobilités',
    source: 'https://transport.data.gouv.fr/datasets/gtfs-diviamobilites',
  }),
  national('setram-lemans', {
    id: 'le-mans',
    city: 'Le Mans',
    brand: 'Setram',
    center: { latitude: 48.001, longitude: 0.1974 },
    radiusKm: 13,
    times: LE_MANS_TIMES,
    credit: 'Le Mans Métropole, Setram',
    source: 'https://transport.data.gouv.fr/datasets/gtfs-du-reseau-des-transports-bus-et-tramway-setram-circulant-sur-le-territoire-le-mans-metropole',
  }),
  national('ametis-amiens', {
    id: 'amiens',
    city: 'Amiens',
    brand: 'Ametis',
    center: { latitude: 49.89117, longitude: 2.30684 },
    radiusKm: 10,
    credit: 'Amiens Métropole, Ametis',
    source: 'https://transport.data.gouv.fr/datasets/ametis',
  }),
  national('palmbus-cannes', {
    id: 'cannes',
    city: 'Cannes',
    brand: 'Palmbus',
    center: { latitude: 43.55135, longitude: 7.01275 },
    radiusKm: 10,
    credit: 'Cannes Pays de Lérins, Palmbus',
    source: 'https://transport.data.gouv.fr/datasets/horaires-theoriques-et-temps-reel-gtfs-gtfs-rt-du-reseau-palmbus-cannes-pays-de-lerins',
  }),
  // « valence » est le plan de Valence en Espagne.
  national('citea-valence', {
    id: 'valence-drome',
    city: 'Valence',
    brand: 'Citéa',
    center: { latitude: 44.93131, longitude: 4.89488 },
    radiusKm: 28,
    credit: 'Valence Romans Mobilités, Citéa',
    source: 'https://transport.data.gouv.fr/datasets/ce-jeu-de-donnees-contient-la-liste-des-arrets-des-horaires-et-des-parcours-theoriques-du-reseau-de-transport-urbain-et-interurbain-de-vrm',
  }),
  national('kiceo-vannes', {
    id: 'vannes',
    city: 'Vannes',
    brand: 'Kicéo',
    center: { latitude: 47.65688, longitude: -2.76205 },
    radiusKm: 20,
    credit: 'Golfe du Morbihan - Vannes agglomération, Kicéo',
    source: 'https://transport.data.gouv.fr/datasets/reseau-urbain-kiceo',
  }),
];

export const liveNetworkById = (id: string): LiveNetwork | null => LIVE_NETWORKS.find((network) => network.id === id) ?? null;

/** Le réseau en direct d'une ville écrite à la main (« Bordeaux, France »), sinon `null`. */
export function liveNetworkOfCity(name: string): LiveNetwork | null {
  const key = knownDestination(name)?.key;
  if (key) {
    const known = LIVE_NETWORKS.find((network) => network.cityKey === key);
    if (known) return known;
    // Deux villes du même nom (Valence) : « Valence » seul est celle que l'app propose, en Espagne ; « Valence, France » non.
    if (!/\b(france|drome)\b/.test(normalizeDestination(name))) return null;
  }
  const said = destinationCityPart(name);
  return (said !== '' && LIVE_NETWORKS.find((network) => network.cityKey === null && normalizeDestination(network.city) === said)) || null;
}

/** Le réseau en direct où se trouve ce point, sinon `null`. */
export function liveNetworkAt(point: GeoPoint): LiveNetwork | null {
  return LIVE_NETWORKS.find((network) => haversineMeters(network.center, point) <= network.radiusKm * 1000) ?? null;
}
