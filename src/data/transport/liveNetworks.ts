/**
 * Les réseaux de transport que l'on voit bouger dans « En direct ».
 *
 * Pour en faire partie : des données OUVERTES publiées par le réseau lui-même, lisibles sans compte (la clé de
 * Bordeaux est la clé publique écrite dans le catalogue national, transport.data.gouv.fr), et un plan des lignes
 * fabriqué par `docs/transports/direct/gen.py`. L'app les lit directement ; elle n'y envoie rien sur la personne.
 */
import { knownPlace } from '@/data/destinations';
import { destinationCityPart, isZone, normalizeDestination } from '@/domain/destinations';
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
  /** Autres lieux qu'il dessert et que l'on pourrait écrire à la place : stations, villages connus. */
  also?: readonly string[];
  /** Un nom de ville que d'autres lieux portent aussi : il faut avoir écrit cela avec (sans accents ni majuscules). */
  onlyIn?: RegExp;
  /** Le nom que le réseau se donne. */
  brand: string;
  /** Fuseau des horaires. */
  timezone: string;
  /** Positions des véhicules (format GTFS-RT). */
  vehicles: string;
  /** Un second fichier de positions, quand le réseau en sépare une partie (Kuala Lumpur : les navettes du métro). */
  moreVehicles?: string;
  /** Une demande au plus, par fichier, en ce temps (ms) : le service en limite le nombre. Sinon, toutes les quinze secondes. */
  everyMs?: number;
  /** Le direct ajoute quelque chose au nom de la ligne (« T155 Outbound ») : ce que l'on enlève. */
  aside?: RegExp;
  /** Faux : le réseau ne dit pas l'heure de ses positions. « En direct » veut alors dire « vient de bouger ». */
  dated: boolean;
  /** Vrai : le texte joint à chaque véhicule est sa destination. Faux : c'est son numéro, ou rien ; on n'en tient pas compte. */
  headsigns: boolean;
  /** Prochains passages à un quai (format SIRI) ; `null` si le réseau ne les donne pas ainsi. */
  board: ((quay: string) => string) | null;
  /** Sinon, les passages de tout le réseau en un seul fichier (format GTFS-RT) : il dit aussi où va chaque course. */
  times: string | null;
  /** Vrai : ce fichier ne dit que des retards, sans aucune heure (Prague). Il sert à savoir où va chaque course, pas à annoncer un départ. */
  delaysOnly?: boolean;
  /** Le service qui donne alors les prochains départs d'un arrêt, tous quais ensemble (Entur, en Norvège). */
  planner?: string;
  /** Genres de lignes dont le réseau ne donne ni les positions ni les passages (le métro de Rennes) : on le dit. */
  silent?: readonly LiveKind[];
  /**
   * Lignes à la demande (leur identifiant) : on n'y monte qu'après avoir réservé, et le réseau cite tous leurs arrêts possibles
   * à des heures de façade. Ni montrées, ni annoncées.
   */
  onDemand?: RegExp;
  /** Le service demande à chaque app de dire son nom (Entur, en Norvège). Rien sur la personne. */
  headers?: Readonly<Record<string, string>>;
  /** À citer partout où ces données se voient, avec leur licence. */
  credit: string;
  licence: 'Licence Ouverte' | 'ODbL' | 'CC BY 4.0' | 'NLOD 1.0';
  /** La page officielle des données. */
  source: string;
}

/** Le relais officiel du catalogue national : il redonne tel quel ce que publie chaque réseau. */
const NATIONAL = 'https://proxy.transport.data.gouv.fr/resource';
const BORDEAUX = 'https://bdx.mecatran.com/utw/ws';
const BORDEAUX_KEY = 'opendata-bordeaux-metropole-flux-gtfs-rt';

/** Les passages du Mans : même serveur, autre région ; clé publique, elle aussi écrite dans le catalogue national. */
const LE_MANS_TIMES = 'https://eur.mecatran.com/utw/ws/gtfsfeed/realtime/lemans?apiKey=73334a124f3a1654141d6979113106450f291d15';

type Named = Pick<LiveNetwork, 'id' | 'city' | 'brand' | 'center' | 'radiusKm' | 'credit' | 'source'> & Partial<LiveNetwork>;

/** Un réseau ordinaire, français sauf mention contraire : il date ses positions et numérote ses véhicules. */
const direct = (vehicles: string, times: string | null, network: Named): LiveNetwork => ({
  cityKey: null,
  timezone: 'Europe/Paris',
  vehicles,
  dated: true,
  headsigns: false,
  board: null,
  times,
  licence: 'Licence Ouverte',
  ...network,
});

/** Un réseau que redonne le catalogue national. */
const national = (feed: string, network: Named) =>
  direct(`${NATIONAL}/${feed}-gtfs-rt-vehicle-position`, `${NATIONAL}/${feed}-gtfs-rt-trip-update`, network);

/** Le portail ouvert de Prague (Golemio) : ces deux fichiers se lisent sans clé. */
const PRAGUE = 'https://api.golemio.cz/v2/vehiclepositions/gtfsrt';
const SOFIA = 'https://gtfs.sofiatraffic.bg/api/v1';

/** Entur, le service public norvégien : un fichier par comté, sans clé. Oslo et Bergen n'y donnent aucune position. */
const ENTUR = 'https://api.entur.io/realtime/v1/gtfs-rt';
const norway = (county: string, network: Named) =>
  direct(`${ENTUR}/vehicle-positions?datasource=${county}`, `${ENTUR}/trip-updates?datasource=${county}`, {
    timezone: 'Europe/Oslo',
    headers: { 'ET-Client-Name': 'bagagang-app' },
    delaysOnly: true,
    planner: 'https://api.entur.io/journey-planner/v3/graphql',
    licence: 'NLOD 1.0',
    ...network,
    credit: `${network.credit}, Entur`,
  });

/**
 * Le portail de données du gouvernement malaisien : quatre demandes par minute au plus, positions refaites toutes les trente
 * secondes. Ni passages ni destinations. La barre avant « ? » évite une redirection, donc une demande de plus.
 */
const MALAYSIA = 'https://api.data.gov.my/gtfs-realtime/vehicle-position/prasarana/?category=';
const malaysia = (category: string, network: Named) =>
  direct(`${MALAYSIA}${category}`, null, { timezone: 'Asia/Kuala_Lumpur', licence: 'CC BY 4.0', everyMs: 30_000, ...network });

const AVIGNON = 'https://api.maas-fr.cityway.fr/dataflow';

/** Les navettes d'une station de ski, chez Zenbus : positions et passages dans le même fichier. */
const ski = (dataset: string, network: Named) => {
  const feed = `https://zenbus.net/gtfs/rt/poll.proto?dataset=${dataset}`;
  return direct(feed, feed, network);
};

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
  national('lemet-metz', {
    id: 'metz',
    city: 'Metz',
    brand: 'Le Met’',
    center: { latitude: 49.11911, longitude: 6.17269 },
    radiusKm: 13,
    credit: 'Eurométropole de Metz, Le Met’',
    source: 'https://transport.data.gouv.fr/datasets/fichiers-gtfs-eurometropole-de-metz',
  }),
  national('mat-st-malo', {
    id: 'saint-malo',
    city: 'Saint-Malo',
    also: ['Cancale'],
    brand: 'MAT',
    center: { latitude: 48.64738, longitude: -2.00877 },
    radiusKm: 18,
    vehicles: `${NATIONAL}/mat-st-malo-gtfs-rt`,
    times: `${NATIONAL}/mat-st-malo-gtfs-rt`,
    credit: 'Saint-Malo Agglomération, MAT',
    source: 'https://transport.data.gouv.fr/datasets/reseau-urbain-mat',
  }),
  national('lila-presquile-cap-atlantique', {
    id: 'la-baule',
    city: 'La Baule',
    also: ['La Baule-Escoublac', 'Guérande', 'Le Croisic', 'Le Pouliguen', 'Batz-sur-Mer', 'Pornichet', 'La Turballe', 'Piriac-sur-Mer'],
    brand: 'Lila Presqu’île',
    center: { latitude: 47.29221, longitude: -2.36395 },
    radiusKm: 23,
    credit: 'Cap Atlantique, Lila Presqu’île',
    licence: 'ODbL',
    source: 'https://transport.data.gouv.fr/datasets/reseau-urbain-scolaire-lila',
  }),
  national('zest-menton-riviera', {
    id: 'menton',
    city: 'Menton',
    also: ['Roquebrune-Cap-Martin', 'Sospel'],
    brand: 'Zest',
    center: { latitude: 43.77649, longitude: 7.50435 },
    radiusKm: 36,
    credit: 'Communauté de la Riviera Française, Zest',
    source: 'https://transport.data.gouv.fr/datasets/horaires-reseau-zest',
  }),
  national('transpor', {
    id: 'pays-de-l-or',
    city: 'Mauguio',
    also: ['La Grande-Motte', 'Palavas-les-Flots', 'Carnon'],
    brand: 'Transp’Or',
    onDemand: /^TAD/,
    center: { latitude: 43.61692, longitude: 4.00739 },
    radiusKm: 13,
    credit: 'Pays de l’Or Agglomération, Transp’Or',
    source: 'https://transport.data.gouv.fr/datasets/offre-transport-en-commun-du-reseau-transpor-gtfs',
  }),
  national('rtca-carcassonne', {
    id: 'carcassonne',
    city: 'Carcassonne',
    brand: 'RTCA',
    center: { latitude: 43.21649, longitude: 2.34863 },
    radiusKm: 23,
    credit: 'Carcassonne Agglo, RTCA',
    source: 'https://transport.data.gouv.fr/datasets/reseau-rtca',
  }),
  national('rubis-bourg-en-bresse', {
    id: 'bourg-en-bresse',
    city: 'Bourg-en-Bresse',
    brand: 'Rubis',
    center: { latitude: 46.20574, longitude: 5.2258 },
    radiusKm: 29,
    credit: 'Grand Bourg Agglomération, Rubis',
    source: 'https://transport.data.gouv.fr/datasets/rubis-grand-bourg-mobilites-offre-de-transport-theorique-et-temps-reel',
  }),
  // « vienne » est le plan de Vienne en Autriche.
  national('lva-vienne', {
    id: 'vienne-isere',
    city: 'Vienne',
    brand: 'L’va',
    center: { latitude: 45.52569, longitude: 4.87484 },
    radiusKm: 20,
    vehicles: `${NATIONAL}/lva-vienne-gtfs-rt`,
    times: `${NATIONAL}/lva-vienne-gtfs-rt`,
    credit: 'Vienne Condrieu Agglomération, L’va',
    licence: 'ODbL',
    source: 'https://transport.data.gouv.fr/datasets/reseau-lva',
  }),
  national('mobivie-vichy', {
    id: 'vichy',
    city: 'Vichy',
    brand: 'Mobivie',
    center: { latitude: 46.12709, longitude: 3.42577 },
    radiusKm: 6,
    credit: 'Vichy Communauté, Mobivie',
    source: 'https://transport.data.gouv.fr/datasets/mobivie-reseau-urbain-vichy-communaute',
  }),
  national('mouveo-saint-omer', {
    id: 'saint-omer',
    city: 'Saint-Omer',
    brand: 'Mouvéo',
    onDemand: /^TAD/,
    center: { latitude: 50.74834, longitude: 2.26091 },
    radiusKm: 21,
    credit: 'Communauté d’agglomération du Pays de Saint-Omer, Mouvéo',
    source: 'https://transport.data.gouv.fr/datasets/transports-en-commun-audomarois-1',
  }),
  national('montelibus-montelimar', {
    id: 'montelimar',
    city: 'Montélimar',
    brand: 'Montélibus',
    center: { latitude: 44.55468, longitude: 4.75469 },
    radiusKm: 20,
    credit: 'Montélimar Agglomération, Montélibus',
    source: 'https://transport.data.gouv.fr/datasets/horaires-montelibus',
  }),
  national('riom-rlv-mobilites', {
    id: 'riom',
    city: 'Riom',
    brand: 'RLV Mobilités',
    center: { latitude: 45.89362, longitude: 3.11264 },
    radiusKm: 9,
    credit: 'Riom Limagne et Volcans, RLV Mobilités',
    source: 'https://transport.data.gouv.fr/datasets/horaires-rlv-mobilites',
  }),
  national('tgd-dole', {
    id: 'dole',
    city: 'Dole',
    brand: 'Grandole Mobilités',
    center: { latitude: 47.09225, longitude: 5.48966 },
    radiusKm: 15,
    credit: 'Grand Dole, Grandole Mobilités',
    source: 'https://transport.data.gouv.fr/datasets/reseau-de-transport-du-grand-dole',
  }),
  national('le-vib-vierzon', {
    id: 'vierzon',
    city: 'Vierzon',
    brand: 'Le Vib’',
    center: { latitude: 47.22186, longitude: 2.0684 },
    radiusKm: 5,
    credit: 'Vierzon Mobilités, Le Vib’',
    licence: 'ODbL',
    source: 'https://transport.data.gouv.fr/datasets/reseau-urbain-le-vib',
  }),
  national('jybus-rumilly', {
    id: 'rumilly',
    city: 'Rumilly',
    brand: 'J’ybus',
    center: { latitude: 45.86116, longitude: 5.94513 },
    radiusKm: 12,
    credit: 'Rumilly Terre de Savoie, J’ybus',
    source: 'https://transport.data.gouv.fr/datasets/offre-de-transports-jybus-a-rumilly',
  }),
  national('moova-vesoul', {
    id: 'vesoul',
    city: 'Vesoul',
    brand: 'moova',
    center: { latitude: 47.62604, longitude: 6.14251 },
    radiusKm: 8,
    credit: 'Communauté d’agglomération de Vesoul, moova',
    source: 'https://transport.data.gouv.fr/datasets/horaires-theoriques-du-reseau-moova-communaute-dagglomeration-de-vesoul-gtfs',
  }),
  national('axeo-guingamp', {
    id: 'guingamp',
    city: 'Guingamp',
    also: ['Paimpol'],
    brand: 'Guingamp-Paimpol Mobilité',
    center: { latitude: 48.56259, longitude: -3.15289 },
    radiusKm: 28,
    credit: 'Armor Argoat Mobilité, Guingamp-Paimpol Mobilité',
    licence: 'ODbL',
    source: 'https://transport.data.gouv.fr/datasets/reseau-urbain-scolaire-guingamp-paimpol-mobilite',
  }),
  national('surf-fougeres', {
    id: 'fougeres',
    city: 'Fougères',
    brand: 'SURF',
    center: { latitude: 48.35157, longitude: -1.19961 },
    radiusKm: 5,
    credit: 'Fougères Agglomération, SURF',
    licence: 'ODbL',
    source: 'https://transport.data.gouv.fr/datasets/reseau-urbain-surf',
  }),
  national('moca-caux-austreberthe', {
    id: 'barentin',
    city: 'Barentin',
    brand: 'MOCA',
    center: { latitude: 49.54533, longitude: 0.95515 },
    radiusKm: 5,
    credit: 'Caux-Austreberthe, MOCA',
    source: 'https://transport.data.gouv.fr/datasets/moca-communaute-de-communes-caux-austreberthe',
  }),
  // Le sud de l'île seulement. Il y a d'autres Saint-Pierre : il faut avoir écrit « La Réunion ».
  national('alterneo-civis', {
    id: 'saint-pierre-reunion',
    city: 'Saint-Pierre',
    also: ['La Réunion', 'Cilaos', 'L’Étang-Salé', 'Petite-Île', 'Les Avirons'],
    onlyIn: /\breunion\b/,
    timezone: 'Indian/Reunion',
    brand: 'Alternéo',
    center: { latitude: -21.3393, longitude: 55.47811 },
    radiusKm: 22,
    credit: 'CIVIS, Alternéo',
    source: 'https://transport.data.gouv.fr/datasets/donnees-du-reseau-alterneo',
  }),
  // Publiés par le réseau à sa propre adresse, qu'un site web a le droit de lire. Mêmes habitudes que le relais national.
  direct(`${AVIGNON}/vehicule-tc-tr/download?provider=ORIZO&dataFormat=gtfs-rt`, `${AVIGNON}/horaire-tc-tr/download?provider=ORIZO&dataFormat=gtfs-rt`, {
    id: 'avignon',
    city: 'Avignon',
    brand: 'Orizo',
    center: { latitude: 43.9483, longitude: 4.8089 },
    radiusKm: 18,
    credit: 'Grand Avignon, Orizo',
    source: 'https://transport.data.gouv.fr/datasets/reseau-orizo-grand-avignon',
  }),
  // Les navettes des stations ne roulent que l'hiver.
  ski('tignes', {
    id: 'tignes',
    cityKey: 'ski-Q330899',
    city: 'Tignes',
    brand: 'Navettes de Tignes',
    center: { latitude: 45.4697, longitude: 6.9094 },
    radiusKm: 6,
    credit: 'Haute-Tarentaise, navettes de Tignes',
    source: 'https://transport.data.gouv.fr/datasets/navettes-tignes',
  }),
  ski('valdisere', {
    id: 'val-disere',
    cityKey: 'ski-Q207589',
    city: 'Val-d’Isère',
    brand: 'Navettes de Val-d’Isère',
    center: { latitude: 45.4497, longitude: 6.9772 },
    radiusKm: 7,
    credit: 'Haute-Tarentaise, navettes de Val-d’Isère',
    source: 'https://transport.data.gouv.fr/datasets/navettes-val-disere',
  }),
  ski('alpe-huez', {
    id: 'alpe-dhuez',
    cityKey: 'ski-Q214364',
    city: 'Alpe d’Huez',
    also: ['L’Alpe d’Huez', 'Huez'],
    brand: 'Resalp',
    center: { latitude: 45.09, longitude: 6.07 },
    radiusKm: 4,
    credit: 'Zenbus, Resalp',
    licence: 'ODbL',
    source: 'https://transport.data.gouv.fr/datasets/horaires-theoriques-et-temps-reel-des-navettes-hivernales-de-lalpe-dhuez-gtfs-gtfs-rt',
  }),
  ski('valmorel', {
    id: 'valmorel',
    cityKey: 'ski-Q2509456',
    city: 'Valmorel',
    brand: 'Valmobus',
    center: { latitude: 45.4617, longitude: 6.4433 },
    radiusKm: 9,
    credit: 'Zenbus, Valmobus',
    licence: 'ODbL',
    source: 'https://transport.data.gouv.fr/datasets/horaires-theoriques-et-temps-reel-de-la-station-de-ski-valmorel-gtfs-gtfs-rt',
  }),
  direct(`${PRAGUE}/vehicle_positions.pb`, `${PRAGUE}/trip_updates.pb`, {
    id: 'prague',
    cityKey: 'prague',
    city: 'Prague',
    brand: 'PID',
    center: { latitude: 50.084, longitude: 14.424 },
    radiusKm: 25,
    timezone: 'Europe/Prague',
    delaysOnly: true,
    credit: 'Pražská integrovaná doprava (PID), Golemio',
    licence: 'CC BY 4.0',
    source: 'https://pid.cz/o-systemu/opendata/',
  }),
  direct(`${SOFIA}/vehicle-positions`, `${SOFIA}/trip-updates`, {
    id: 'sofia',
    cityKey: 'sofia',
    city: 'Sofia',
    brand: 'Sofia Traffic',
    center: { latitude: 42.6941, longitude: 23.3151 },
    radiusKm: 20,
    timezone: 'Europe/Sofia',
    silent: ['metro'],
    credit: 'Център за градска мобилност, Sofia Traffic',
    licence: 'CC BY 4.0',
    source: 'https://www.sofiatraffic.bg/',
  }),
  norway('TRO', {
    id: 'tromso',
    cityKey: 'tromso',
    city: 'Tromsø',
    brand: 'Svipper',
    center: { latitude: 69.6489, longitude: 18.95508 },
    radiusKm: 30,
    credit: 'Svipper',
    source: 'https://developer.entur.org/stops-and-timetable-data',
  }),
  norway('ATB', {
    id: 'trondheim',
    city: 'Trondheim',
    brand: 'AtB',
    center: { latitude: 63.43049, longitude: 10.39506 },
    radiusKm: 25,
    credit: 'AtB',
    source: 'https://developer.entur.org/stops-and-timetable-data',
  }),
  norway('KOL', {
    id: 'stavanger',
    city: 'Stavanger',
    also: ['Sandnes'],
    brand: 'Kolumbus',
    center: { latitude: 58.97005, longitude: 5.73332 },
    radiusKm: 30,
    credit: 'Kolumbus',
    source: 'https://developer.entur.org/stops-and-timetable-data',
  }),
  norway('AKT', {
    id: 'kristiansand',
    city: 'Kristiansand',
    brand: 'AKT',
    center: { latitude: 58.14671, longitude: 7.9956 },
    radiusKm: 25,
    credit: 'Agder Kollektivtrafikk',
    source: 'https://developer.entur.org/stops-and-timetable-data',
  }),
  norway('MOR', {
    id: 'alesund',
    city: 'Ålesund',
    brand: 'FRAM',
    center: { latitude: 62.47225, longitude: 6.15492 },
    radiusKm: 25,
    credit: 'FRAM',
    source: 'https://developer.entur.org/stops-and-timetable-data',
  }),
  malaysia('rapid-bus-kl', {
    id: 'kuala-lumpur',
    city: 'Kuala Lumpur',
    also: ['Petaling Jaya', 'Shah Alam', 'Putrajaya'],
    brand: 'Rapid KL',
    center: { latitude: 3.1412, longitude: 101.68653 },
    radiusKm: 40,
    moreVehicles: `${MALAYSIA}rapid-bus-mrtfeeder`,
    // Deux fichiers à chaque fois : un peu moins souvent, pour rester sous quatre demandes par minute.
    everyMs: 35_000,
    aside: / (Out|In)bound$/,
    silent: ['metro'],
    credit: 'Prasarana (Rapid KL), data.gov.my',
    source: 'https://developer.data.gov.my/realtime-api/gtfs-realtime',
  }),
  malaysia('rapid-bus-penang', {
    id: 'penang',
    city: 'George Town',
    // Il y a une George Town aux îles Caïmans, une autre aux Bahamas.
    onlyIn: /malaisie|malaysia|penang/,
    also: ['Penang', 'Batu Ferringhi', 'Butterworth'],
    brand: 'Rapid Penang',
    center: { latitude: 5.41123, longitude: 100.33543 },
    radiusKm: 45,
    credit: 'Prasarana (Rapid Penang), data.gov.my',
    source: 'https://developer.data.gov.my/realtime-api/gtfs-realtime',
  }),
];

/** Ce réseau annonce-t-il ses prochains départs ? */
export const tellsDepartures = ({ board, planner, times, delaysOnly }: LiveNetwork) => !!(board || planner || (times && !delaysOnly));

export const liveNetworkById = (id: string): LiveNetwork | null => LIVE_NETWORKS.find((network) => network.id === id) ?? null;

/** Le réseau en direct d'une ville écrite à la main (« Bordeaux, France »), sinon `null`. */
export function liveNetworkOfCity(name: string): LiveNetwork | null {
  const place = knownPlace(name);
  const key = place && !isZone(place) ? place.key : null;
  if (key) {
    const known = LIVE_NETWORKS.find((network) => network.cityKey === key);
    if (known) return known;
    // Deux villes du même nom (Valence, Vienne) : « Valence » seul est celle que l'app propose, en Espagne ; « Valence, France » non.
    if (!/\b(france|drome|isere|reunion)\b/.test(normalizeDestination(name))) return null;
  }
  const said = destinationCityPart(name);
  const whole = normalizeDestination(name);
  const called = ({ city, also = [], onlyIn }: LiveNetwork) => (normalizeDestination(city) === said && (!onlyIn || onlyIn.test(whole))) || also.some((one) => normalizeDestination(one) === said);
  return (said !== '' && LIVE_NETWORKS.find((network) => (network.cityKey === null || network.also) && called(network))) || null;
}

/** Le réseau en direct où se trouve ce point, sinon `null`. Deux réseaux se touchent (Montélimar, Valence) : le plus proche. */
export function liveNetworkAt(point: GeoPoint): LiveNetwork | null {
  const metres = (network: LiveNetwork) => haversineMeters(network.center, point);
  return LIVE_NETWORKS.filter((network) => metres(network) <= network.radiusKm * 1000).sort((a, b) => metres(a) - metres(b))[0] ?? null;
}
