/**
 * Catalogue du séjour : tout ce qu'OpenStreetMap connaît autour d'une étape (visites, restaurants,
 * loisirs, stades, commerces utiles), téléchargé d'avance dès qu'un voyage est prévu et gardé sur
 * le téléphone. Logique PURE (aucun réseau ici), testée dans tripCatalog.test.ts.
 *
 * Le téléchargement se fait par PARTIES, une demande à la fois : si le réseau ou le serveur manque,
 * ce qui est déjà arrivé reste, et le reste est repris plus tard (« Revenez plus tard… »).
 * Certaines parties élargissent leur cercle tant qu'elles n'ont pas trouvé assez : OpenStreetMap ne
 * sait pas trier par distance, c'est la seule façon d'avoir d'abord le plus proche.
 */
import { decodeAccess, encodeAccess } from './access';
import { tidyAddress } from './addressText';
import { decodeFood, encodeFood } from './foodTags';
import { saysClosed } from './closedPlaces';
import { haversineMeters, isValidLatitude, isValidLongitude, type GeoPoint } from './itinerary';
import {
  CATALOG_FILTERS,
  DAILY_FILTERS,
  ACCESS_GROUPS,
  DAILY_GROUPS,
  DAILY_RADIUS_KM,
  DEFAULT_DURATION_BY_KIND,
  dailyGroupOf,
  GUIDE_FILTERS,
  mergePlaces,
  safeWebsite,
  THRILL_RADIUS_KM,
  VENUE_FILTERS,
  type DailyGroup,
  type DogRule,
  type OsmMode,
  type OverpassBlock,
  type Place,
  type PlaceKind,
  type TableLabel,
} from './places';
import { normalizeSports } from './sports';
import { isTrade } from './trades';
import type { Nearby } from './themeGroups';
import type { InterestTheme, PlanEvent } from './types';

/** Parties téléchargées autour du CENTRE d'une étape. */
/** `extra` (ajoutée après coup) : sensations fortes, aires de jeux, parcs à chiens. `guide`, de même : guides et agences
 * (« Excursions »). Un téléphone qui a déjà le reste ne télécharge que ce qui manque. */
export const CATALOG_PARTS = ['visit', 'eat', 'fun', 'sport', 'extra', 'guide'] as const;
export type CatalogPart = (typeof CATALOG_PARTS)[number];
/** `daily` : commerces utiles, cherchés autour du LOGEMENT quand il est placé. */
export type CatalogJob = CatalogPart | 'daily';

/** Façon de lire la réponse de chaque partie. */
export const JOB_MODE: Readonly<Record<CatalogJob, OsmMode>> = {
  visit: 'places',
  eat: 'places',
  fun: 'places',
  sport: 'venues',
  extra: 'places',
  guide: 'guides',
  daily: 'daily',
};

/** Restaurants : d'abord à pied, puis le quartier, puis plus loin s'il y en a peu (village, station). */
const EAT_RINGS_KM = [0.6, 2, 6];
const EAT_ENOUGH = 40;
/**
 * Commerces utiles : d'abord le quartier, puis jusqu'à 15 km. Le premier cercle fait 2 km parce que
 * le point envoyé est arrondi à ~1 km (voir `dailySpotFor`) : il couvre toujours ce qui est à pied.
 */
export const DAILY_RINGS_KM: readonly number[] = [2, 5, DAILY_RADIUS_KM];
/** Par famille (courses, boulangerie, pharmacie) : on élargit tant qu'on en a moins de trois. */
export const DAILY_ENOUGH = 3;

export interface CatalogOptions {
  /** Station de ski ou voyage « Ski » : loueurs, écoles de ski et pistes de luge en plus. */
  snow?: boolean;
}

/**
 * Ce qu'il faut demander pour la manche `round` d'une partie (0 d'abord), d'après ce qui est déjà
 * trouvé. `null` : la partie est complète.
 */
export function catalogBlocks(job: CatalogJob, round: number, found: readonly Place[], options: CatalogOptions = {}): OverpassBlock[] | null {
  if (round < 0) return null;
  switch (job) {
    case 'visit': {
      // Quatre demandes légères plutôt qu'une lourde : le serveur gratuit refuse les grosses demandes.
      const rounds: OverpassBlock[][] = [
        [{ filters: CATALOG_FILTERS.sights, radiusKm: 6, limit: 220 }],
        [{ filters: CATALOG_FILTERS.gardens, radiusKm: 4, limit: 80 }],
        // On fait volontiers de la route pour un parc d'attractions ou un zoo.
        [{ filters: CATALOG_FILTERS.funParks, radiusKm: 25, limit: 60 }],
        [{ filters: CATALOG_FILTERS.water, radiusKm: 15, limit: 100 }],
      ];
      return rounds[round] ?? null;
    }
    case 'eat':
      if (round >= EAT_RINGS_KM.length || (round >= 2 && found.length >= EAT_ENOUGH)) return null;
      return [
        { filters: CATALOG_FILTERS.food, radiusKm: EAT_RINGS_KM[round], limit: round === 0 ? 120 : 200 },
        // La cuisine du coin en plus, à part : la réponse est limitée et OpenStreetMap ne trie pas, elle ne doit pas céder sa place.
        { filters: CATALOG_FILTERS.regionalFood, radiusKm: Math.max(2, EAT_RINGS_KM[round]), limit: 80 },
      ];
    case 'fun':
      return round > 0
        ? null
        : [
            { filters: [...CATALOG_FILTERS.leisure, ...(options.snow ? CATALOG_FILTERS.snow : [])], radiusKm: 10, limit: 200 },
            // Salles de sport : celles du quartier (une grande ville en compte des centaines).
            { filters: CATALOG_FILTERS.gyms, radiusKm: 4, limit: 100 },
            // Piscine, bibliothèque, centre équestre, ferme… : ce qu'il y a même dans une petite commune.
            { filters: CATALOG_FILTERS.everyday, radiusKm: 10, limit: 120 },
          ];
    case 'sport':
      return round > 0
        ? null
        : [
            { filters: VENUE_FILTERS.known, radiusKm: 15, limit: 60 },
            { filters: VENUE_FILTERS.other, radiusKm: 15, limit: 40 },
          ];
    case 'extra': {
      const rounds: OverpassBlock[][] = [
        // Sensations fortes : souvent hors des villes, on fait de la route pour elles.
        [{ filters: CATALOG_FILTERS.thrills, radiusKm: THRILL_RADIUS_KM, limit: 120 }],
        // Aires de jeux et jeux d'intérieur du quartier, parcs à chiens un peu plus loin.
        [
          { filters: CATALOG_FILTERS.kids, radiusKm: 4, limit: 120 },
          { filters: CATALOG_FILTERS.dogParks, radiusKm: 8, limit: 40 },
        ],
      ];
      return rounds[round] ?? null;
    }
    case 'guide':
      return round > 0
        ? null
        : [
            // Un bureau de guides est souvent hors de la ville ; une agence, dans la ville.
            { filters: GUIDE_FILTERS.guides, radiusKm: 30, limit: 60 },
            { filters: GUIDE_FILTERS.agencies, radiusKm: 10, limit: 60 },
          ];
    case 'daily': {
      if (round >= DAILY_RINGS_KM.length) return null;
      const lacking = round === 0 ? [...DAILY_GROUPS] : lackingDailyGroups(found);
      if (lacking.length === 0) return null;
      // Premier cercle : large limite, pour avoir presque tout le quartier (OpenStreetMap ne trie pas par distance).
      return lacking.map((group) => ({ filters: DAILY_FILTERS[group], radiusKm: DAILY_RINGS_KM[round], limit: round === 0 ? 80 : 40, unnamed: true }));
    }
  }
}

/** Familles de commerces utiles pour lesquelles on a moins de trois adresses (toilettes adaptées et matériel médical ne font pas chercher plus loin). */
export function lackingDailyGroups(found: readonly Pick<Place, 'kind'>[]): DailyGroup[] {
  return DAILY_GROUPS.filter((group) => !ACCESS_GROUPS.includes(group) && found.filter((place) => dailyGroupOf(place.kind) === group).length < DAILY_ENOUGH);
}

// ---------------------------------------------------------------------------
// Où chercher
// ---------------------------------------------------------------------------

/** Centre d'une étape (ville, station : une information publique), arrondi à ~100 m. */
export function catalogPoint(point: GeoPoint): GeoPoint {
  return { latitude: Number(point.latitude.toFixed(3)), longitude: Number(point.longitude.toFixed(3)) };
}

/** Point d'un logement tel qu'il PART du téléphone : arrondi à ~1 km (le quartier, jamais l'adresse). */
export function dailySearchPoint(point: GeoPoint): GeoPoint {
  return { latitude: Number(point.latitude.toFixed(2)), longitude: Number(point.longitude.toFixed(2)) };
}

/** Clé d'un point du catalogue (le même pour deux voyages au même endroit). */
export function catalogKey(point: GeoPoint): string {
  return `${point.latitude.toFixed(3)},${point.longitude.toFixed(3)}`;
}

/** Au-delà, un logement n'est pas « à cette étape » : les commerces utiles se cherchent autour du centre. */
const LODGING_MAX_KM = 40;

type LodgingEvent = Pick<PlanEvent, 'type' | 'latitude' | 'longitude' | 'startsAt'>;

/** Où chercher les commerces utiles d'une étape. */
export interface DailySpot {
  /** Le point exact (logement ou centre) : il RESTE sur le téléphone et sert à mesurer les distances. */
  exact: GeoPoint;
  /** Le point envoyé à OpenStreetMap : le logement arrondi à ~1 km, ou le centre de l'étape. */
  search: GeoPoint;
  /** `true` : un logement placé a été trouvé (« autour de votre logement »). */
  lodging: boolean;
}

/**
 * Le lieu où l'on dort à cette étape : le premier logement PLACÉ sur la carte à moins de 40 km du
 * centre, parmi les événements que la personne VOIT (à filtrer avant). Sans logement placé : le centre.
 * `heart` : la place centrale quand le point de la ville est à côté (Strasbourg). Elle ne sert QU'À MESURER : le point demandé reste
 * celui de la ville, dont dépendent les fichiers déjà préparés (`stayPacks.ts`, `transitPacks.ts`, `ridePacks.ts`).
 */
export function dailySpotFor(center: GeoPoint, visibleEvents: readonly LodgingEvent[], heart: GeoPoint | null = null): DailySpot {
  const lodging = visibleEvents
    .filter((event) => event.type === 'lodging' && isValidLatitude(event.latitude) && isValidLongitude(event.longitude))
    .map((event) => ({ startsAt: event.startsAt, point: { latitude: event.latitude as number, longitude: event.longitude as number } }))
    .filter((event) => haversineMeters(center, event.point) <= LODGING_MAX_KM * 1000)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0];
  return lodging
    ? { exact: lodging.point, search: dailySearchPoint(lodging.point), lodging: true }
    : { exact: heart ?? center, search: catalogPoint(center), lodging: false };
}

/**
 * Destination que l'app ne sait pas placer (« Chez mamie ») : le premier logement PLACÉ parmi les
 * événements que la personne voit sert de centre, ARRONDI à ~1 km. `null` sans logement placé.
 */
export function lodgingCenter(visibleEvents: readonly LodgingEvent[]): GeoPoint | null {
  const lodging = visibleEvents
    .filter((event) => event.type === 'lodging' && isValidLatitude(event.latitude) && isValidLongitude(event.longitude))
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0];
  return lodging ? dailySearchPoint({ latitude: lodging.latitude as number, longitude: lodging.longitude as number }) : null;
}

// ---------------------------------------------------------------------------
// Ce qui est gardé sur le téléphone
// ---------------------------------------------------------------------------

/** Une lettre par goût : le code ne change JAMAIS (des téléphones gardent ces lettres). */
const THEME_CODES: Readonly<Record<InterestTheme, string>> = {
  museums: 'm',
  monuments: 'o',
  history: 'h',
  art: 'a',
  localFood: 'f',
  streetFood: 's',
  cafes: 'c',
  nightlife: 'n',
  shopping: 'p',
  markets: 'k',
  nature: 'u',
  beaches: 'b',
  water: 'w',
  viewpoints: 'v',
  sport: 't',
  family: 'y',
  funParks: 'r',
  games: 'g',
  fitness: 'i',
  snow: 'x',
  wellness: 'l',
  thrills: 'z',
  photo: 'e',
  localCulture: 'd',
};
const THEME_OF_CODE = new Map(Object.entries(THEME_CODES).map(([theme, code]) => [code, theme as InterestTheme]));

const DOG_CODES: Readonly<Record<DogRule, string>> = { yes: 'y', no: 'n', leashed: 'l' };

/** Table reconnue (`docs/liens/main.json`) : « b » bouchon lyonnais, « w » cuisine alsacienne. */
const LABEL_CODES: Readonly<Record<TableLabel, string>> = { bouchon: 'b', winstub: 'w' };
/** Devant une adresse : ce n'est que le numéro de rue le plus proche. */
const NEAR = '~';

const ID_PREFIXES: readonly (readonly [short: string, long: string])[] = [
  ['n', 'osm:node/'],
  ['w', 'osm:way/'],
  ['r', 'osm:relation/'],
  // Stade lu sur Wikidata (scripts/stay/stades.mjs) : OpenStreetMap ne le range pas parmi les stades.
  ['q', 'wikidata:Q'],
];

/**
 * Un lieu d'OpenStreetMap en une ligne courte (des milliers tiennent sur le téléphone) :
 * identifiant, nom, genre, latitude, longitude, goûts (minuscules) puis cuisines et régimes (`foodTags.ts`), horaires, adresse, enseigne, fiche Wikidata,
 * (« ~ » devant une adresse : la plus proche, pas la sienne) photo Commons, téléphone, site, sports, places, faits (« c » table à langer ; chiens : « y » acceptés,
 * « n » interdits, « l » en laisse ; table reconnue : « b », « w » ; accès en fauteuil : « A », « P », « N », toilettes adaptées « T », `access.ts`), métier d'une boutique ou d'une activité de station (`trades.ts`), page du menu.
 * Les champs vides de la fin sont omis.
 */
export type CatalogRow = readonly (string | number)[];

export function encodeCatalogPlace(place: Place): CatalogRow {
  const prefix = ID_PREFIXES.find(([, long]) => place.id.startsWith(long));
  const row: (string | number)[] = [
    prefix ? `${prefix[0]}${place.id.slice(prefix[1].length)}` : place.id,
    place.name,
    place.kind,
    Number(place.latitude.toFixed(5)),
    Number(place.longitude.toFixed(5)),
    `${place.themes.map((theme) => THEME_CODES[theme] ?? '').join('')}${encodeFood(place)}`,
    place.hours,
    place.address || (place.near ? `${NEAR}${place.near}` : ''),
    place.brand ?? '',
    place.wikidata ?? '',
    place.commonsFile ?? '',
    place.phone ?? '',
    place.website ?? '',
    (place.sports ?? []).join(';'),
    place.capacity ?? 0,
    `${place.changingTable ? 'c' : ''}${place.dogs ? DOG_CODES[place.dogs] : ''}${place.label ? LABEL_CODES[place.label] : ''}${encodeAccess(place)}`,
    isTrade(place.topKind) ? place.topKind : '',
    place.menu ?? '',
  ];
  while (row.length > 5 && (row[row.length - 1] === '' || row[row.length - 1] === 0)) row.pop();
  return row;
}

/**
 * Les fichiers du site ont gagné quelque chose ce jour-là : une liste gardée avant est RELUE sur le site (sans rien demander à
 * OpenStreetMap). Stades de Wikidata ; cuisine et régimes des restos ; puis,
 * partout, l'adresse la plus proche, des sites, des menus et des tables reconnues (`scripts/stay/adresses.mjs`) ; l'accès en fauteuil,
 * les toilettes adaptées et le matériel médical (`scripts/stay/acces.mjs`) ; les lacs à part des baignades (`docs/baignade`).
 */
const SITE_SINCE = Date.parse('2027-01-01T19:53:00Z');
/** Relevé d'avant ce jour : la partie est datée du jour où on l'a lue. Sans cela, elle serait relue à chaque ouverture. */
export const datedWhenRead = (at: string): boolean => Date.parse(at) < SITE_SINCE;
const isOld = (entry: { at: string } | undefined): boolean => !!entry && datedWhenRead(entry.at);
/** Le fichier du site en sait plus qu'OpenStreetMap demandé d'ici : stades de Wikidata, village d'une station. Une mise à jour le relit. */
export const siteKnowsBest = (job: CatalogJob, snow = false): boolean => job === 'sport' || (job === 'fun' && snow);

const text = (value: unknown, max: number): string => (typeof value === 'string' ? value.slice(0, max) : '');

/** Relit une ligne gardée sur le téléphone. `null` si elle est abîmée (on ne montre jamais un lieu à moitié lu) ou si le lieu se dit fermé. */
export function decodeCatalogPlace(row: unknown): Place | null {
  if (!Array.isArray(row) || row.length < 5) return null;
  const [rawId, name, kind, latitude, longitude] = row as unknown[];
  if (typeof rawId !== 'string' || typeof name !== 'string' || typeof kind !== 'string') return null;
  if (!Object.prototype.hasOwnProperty.call(DEFAULT_DURATION_BY_KIND, kind)) return null;
  if (!isValidLatitude(latitude) || !isValidLongitude(longitude)) return null;
  // Fermé d'après sa propre fiche : les listes gardées avant ce contrôle en sont débarrassées aussi.
  if (saysClosed(name, text(row[6], 120), kind as PlaceKind)) return null;
  const prefix = ID_PREFIXES.find(([short]) => rawId.startsWith(short) && /^\d+$/.test(rawId.slice(short.length)));
  const id = prefix ? `${prefix[1]}${rawId.slice(prefix[0].length)}` : rawId;
  const fromWikidata = id.startsWith('wikidata:');
  if (!id.startsWith('osm:') && !fromWikidata) return null;
  const codes = text(row[5], 30);
  const themes = [...codes].map((code) => THEME_OF_CODE.get(code)).filter((theme): theme is InterestTheme => !!theme);
  const phone = text(row[11], 30);
  const website = safeWebsite(row[12]);
  const menu = safeWebsite(row[17]);
  const sports = normalizeSports(text(row[13], 200).split(';'));
  const capacity = typeof row[14] === 'number' && row[14] > 0 ? row[14] : null;
  const placeKind = kind as PlaceKind;
  const facts = text(row[15], 8);
  const dogs = (Object.keys(DOG_CODES) as DogRule[]).find((rule) => facts.includes(DOG_CODES[rule]));
  const label = (Object.keys(LABEL_CODES) as TableLabel[]).find((one) => facts.includes(LABEL_CODES[one]));
  const written = text(row[7], 120);
  const near = written.startsWith(NEAR) ? tidyAddress(written.slice(NEAR.length)) : '';
  return {
    id,
    city: null,
    name: name.slice(0, 80),
    kind: placeKind,
    ...(isTrade(row[16]) ? { topKind: row[16] } : {}),
    themes,
    latitude,
    longitude,
    durationMin: DEFAULT_DURATION_BY_KIND[placeKind],
    price: null,
    priceNote: '',
    hours: text(row[6], 120),
    description: '',
    address: near ? '' : tidyAddress(written),
    ...(near ? { near } : {}),
    ...(label ? { label } : {}),
    brand: text(row[8], 40) || null,
    ...(phone ? { phone } : {}),
    ...(website ? { website } : {}),
    ...(menu ? { menu } : {}),
    ...(placeKind === 'stadium' ? { sports, capacity } : {}),
    escaleStars: null,
    bookingAdvised: false,
    source: fromWikidata ? 'catalog' : 'osm',
    wikidata: text(row[9], 20) || null,
    commonsFile: text(row[10], 200) || null,
    ...(facts.includes('c') ? { changingTable: true } : {}),
    ...(dogs ? { dogs } : {}),
    ...decodeAccess(facts),
    ...decodeFood(codes),
  };
}

/** Une partie téléchargée : sa date et ses lieux. */
export interface CatalogPartEntry {
  at: string;
  rows: CatalogRow[];
  /** Partie « loisirs » demandée avec la neige (loueurs, écoles de ski, luge). */
  snow?: boolean;
  /** Le cercle le plus large n'a pas répondu : on montre déjà le plus proche, le reste est redemandé. */
  partial?: boolean;
}

/** Tout ce qui est gardé pour le centre d'une étape. */
export interface CatalogArea {
  center: GeoPoint;
  /** Dernière fois que ce centre a servi à un voyage ouvert : les plus anciens sont oubliés d'abord. */
  usedAt: string;
  parts: Partial<Record<CatalogPart, CatalogPartEntry>>;
}

/** Commerces utiles autour d'un point (logement ou centre). */
export interface CatalogDaily {
  point: GeoPoint;
  usedAt: string;
  at: string;
  rows: CatalogRow[];
  partial?: boolean;
  /** Demandé AVEC vétérinaires et animaleries (ajoutés après coup) : sans cette marque, on redemande. */
  pets?: boolean;
}

export interface CatalogState {
  areas: Record<string, CatalogArea>;
  daily: Record<string, CatalogDaily>;
}

export const EMPTY_CATALOG: CatalogState = { areas: {}, daily: {} };

/** Un catalogue de plus de 30 jours est rafraîchi quand le réseau est là (l'ancien reste en attendant). */
export const CATALOG_FRESH_MS = 30 * 24 * 3_600_000;

/** Une partie incomplète (cercle large sans réponse) est redemandée au plus tôt dix minutes après. */
export const CATALOG_PARTIAL_RETRY_MS = 10 * 60_000;

function isFresh(entry: { at: string; partial?: boolean }, now: number): boolean {
  const time = Date.parse(entry.at);
  return Number.isFinite(time) && now - time < (entry.partial ? CATALOG_PARTIAL_RETRY_MS : CATALOG_FRESH_MS);
}

/** Ce qu'un voyage veut avoir : le centre de chaque étape et le point des commerces utiles. */
export interface CatalogTarget {
  /** Centre de l'étape (ville, station…), arrondi (`catalogPoint`). */
  center: GeoPoint;
  /** Point de recherche des commerces utiles (`DailySpot.search`). */
  daily: GeoPoint;
  snow: boolean;
}

/** Une demande à faire. */
export interface CatalogTask {
  job: CatalogJob;
  /** Clé de `areas` (parties) ou de `daily`. */
  key: string;
  point: GeoPoint;
  snow: boolean;
  /** `true` : on a déjà une version (ancienne) ; un échec ne manque à personne. */
  refresh: boolean;
  /** La version gardée n'est pas vieille, il lui MANQUE quelque chose que le site a maintenant : on la relit là. */
  reread: boolean;
}

/**
 * Ce qu'il reste à télécharger pour ces étapes : d'abord ce qui MANQUE (étape par étape, les
 * commerces utiles en dernier), puis ce qui a plus de 30 jours. `force` : tout redemander.
 */
export function catalogTasks(state: CatalogState, targets: readonly CatalogTarget[], now: number, force = false): CatalogTask[] {
  const missing: CatalogTask[] = [];
  const stale: CatalogTask[] = [];
  const seen = new Set<string>();
  const push = (task: Omit<CatalogTask, 'refresh' | 'reread'>, entry: { at: string; partial?: boolean } | undefined, outdated: boolean) => {
    const id = `${task.job}|${task.key}`;
    if (seen.has(id)) return;
    seen.add(id);
    if (!entry) missing.push({ ...task, refresh: false, reread: false });
    else if (force || outdated || !isFresh(entry, now)) stale.push({ ...task, refresh: true, reread: outdated && !force });
  };
  for (const target of targets) {
    const key = catalogKey(target.center);
    const area = state.areas[key];
    for (const job of CATALOG_PARTS) {
      const entry = area?.parts[job];
      // Les loisirs demandés sans la neige ne suffisent plus si le voyage est devenu un séjour au ski.
      push({ job, key, point: target.center, snow: target.snow }, entry, (job === 'fun' && target.snow && !entry?.snow) || isOld(entry));
    }
  }
  for (const target of targets) {
    const key = catalogKey(target.daily);
    push({ job: 'daily', key, point: target.daily, snow: false }, state.daily[key], (!!state.daily[key] && !state.daily[key].pets) || isOld(state.daily[key]));
  }
  return [...missing, ...stale];
}

export interface CatalogProgress {
  /** Parties attendues pour ces étapes (6 par étape + les commerces utiles). */
  total: number;
  /** Parties déjà sur le téléphone (même anciennes). */
  done: number;
}

export function catalogProgress(state: CatalogState, targets: readonly CatalogTarget[]): CatalogProgress {
  const wanted = new Set<string>();
  let done = 0;
  for (const target of targets) {
    const key = catalogKey(target.center);
    for (const job of CATALOG_PARTS) {
      const id = `${job}|${key}`;
      if (wanted.has(id)) continue;
      wanted.add(id);
      if (state.areas[key]?.parts[job]) done += 1;
    }
    const dailyKey = catalogKey(target.daily);
    if (!wanted.has(`daily|${dailyKey}`)) {
      wanted.add(`daily|${dailyKey}`);
      if (state.daily[dailyKey]) done += 1;
    }
  }
  return { total: wanted.size, done };
}

/**
 * Range le résultat d'une demande. `partial` : le cercle le plus large n'a pas répondu (on garde le
 * plus proche, le reste sera redemandé). Ne modifie pas `state`.
 */
export function withCatalogResult(state: CatalogState, task: CatalogTask, places: readonly Place[], nowISO: string, partial = false): CatalogState {
  const rows = places.map(encodeCatalogPlace);
  const flag = partial ? { partial: true } : {};
  if (task.job === 'daily') {
    return { ...state, daily: { ...state.daily, [task.key]: { point: task.point, usedAt: nowISO, at: nowISO, rows, pets: true, ...flag } } };
  }
  const area: CatalogArea = state.areas[task.key] ?? { center: task.point, usedAt: nowISO, parts: {} };
  const entry: CatalogPartEntry = { at: nowISO, rows, ...(task.job === 'fun' && task.snow ? { snow: true } : {}), ...flag };
  return { ...state, areas: { ...state.areas, [task.key]: { ...area, usedAt: nowISO, parts: { ...area.parts, [task.job]: entry } } } };
}

/** Note que ces étapes servent encore (elles seront oubliées en dernier). Ne modifie pas `state`. */
export function touchCatalog(state: CatalogState, targets: readonly CatalogTarget[], nowISO: string): CatalogState {
  const areas = { ...state.areas };
  const daily = { ...state.daily };
  // Le jour suffit : inutile de réécrire tout le catalogue à chaque ouverture d'écran.
  const today = nowISO.slice(0, 10);
  let changed = false;
  for (const target of targets) {
    const key = catalogKey(target.center);
    if (areas[key] && areas[key].usedAt.slice(0, 10) !== today) {
      areas[key] = { ...areas[key], usedAt: nowISO };
      changed = true;
    }
    const dailyKey = catalogKey(target.daily);
    if (daily[dailyKey] && daily[dailyKey].usedAt.slice(0, 10) !== today) {
      daily[dailyKey] = { ...daily[dailyKey], usedAt: nowISO };
      changed = true;
    }
  }
  // Rien à noter : le MÊME objet revient (l'appelant n'a alors rien à enregistrer).
  return changed ? { areas, daily } : state;
}

/** Lieux gardés au plus sur le téléphone, toutes étapes confondues (≈ 1,2 Mo de texte). */
export const MAX_CATALOG_PLACES = 9000;

/** Nombre de lieux gardés, toutes étapes confondues. */
export function catalogSize(state: CatalogState): number {
  let count = 0;
  for (const area of Object.values(state.areas)) for (const part of Object.values(area.parts)) count += part?.rows.length ?? 0;
  for (const entry of Object.values(state.daily)) count += entry.rows.length;
  return count;
}

/**
 * Oublie les étapes les plus anciennement utilisées tant que le catalogue dépasse `max` lieux.
 * Les clés de `keep` (voyage en cours de téléchargement) ne sont jamais oubliées.
 */
export function trimCatalog(state: CatalogState, keep: ReadonlySet<string>, max = MAX_CATALOG_PLACES): CatalogState {
  if (catalogSize(state) <= max) return state;
  const areas = { ...state.areas };
  const daily = { ...state.daily };
  const oldest = [
    ...Object.entries(areas).map(([key, entry]) => ({ key, usedAt: entry.usedAt, from: 'areas' as const })),
    ...Object.entries(daily).map(([key, entry]) => ({ key, usedAt: entry.usedAt, from: 'daily' as const })),
  ]
    .filter((entry) => !keep.has(entry.key))
    .sort((a, b) => a.usedAt.localeCompare(b.usedAt));
  for (const entry of oldest) {
    if (catalogSize({ areas, daily }) <= max) break;
    if (entry.from === 'areas') delete areas[entry.key];
    else delete daily[entry.key];
  }
  return { areas, daily };
}

// ---------------------------------------------------------------------------
// Lecture
// ---------------------------------------------------------------------------

function decodeRows(rows: readonly CatalogRow[] | undefined): Place[] {
  return (rows ?? []).map(decodeCatalogPlace).filter((place): place is Place => place !== null);
}

/** Lieux à proposer autour d'une étape (visites, loisirs, sensations fortes, restaurants…), sans doublon. Les stades sont à part. */
export function areaPlaces(area: CatalogArea | undefined): Place[] {
  if (!area) return [];
  const outings = mergePlaces(mergePlaces(decodeRows(area.parts.visit?.rows), decodeRows(area.parts.fun?.rows)), decodeRows(area.parts.extra?.rows));
  return mergePlaces(outings, decodeRows(area.parts.eat?.rows));
}

/** « Autour du séjour » pour choisir des thèmes. Au-delà, seuls les parcs et les sensations fortes valent la route. */
const NEARBY_KM = 15;
const WORTH_THE_ROAD: readonly InterestTheme[] = ['thrills', 'funParks'];

/**
 * Ce qui existe vraiment autour des étapes. `null` tant qu'une partie manque ou n'est arrivée qu'à moitié : on ne
 * retire pas un thème sur une réponse incomplète. La neige n'est jugée que si on l'a demandée.
 */
export function nearbyFromCatalog(state: CatalogState, targets: readonly CatalogTarget[]): Nearby | null {
  if (targets.length === 0) return null;
  const themes = new Set<InterestTheme>();
  const kinds = new Set<PlaceKind>();
  for (const target of targets) {
    const area = state.areas[catalogKey(target.center)];
    if (!area || NEARBY_PARTS.some((part) => !area.parts[part] || area.parts[part]?.partial)) return null;
    if (!area.parts.fun?.snow) themes.add('snow');
    for (const place of [...areaPlaces(area), ...decodeRows(area.parts.sport?.rows)]) {
      const near = haversineMeters(area.center, place) <= NEARBY_KM * 1000;
      if (near) kinds.add(place.kind);
      for (const theme of place.themes) if (near || WORTH_THE_ROAD.includes(theme)) themes.add(theme);
    }
  }
  return { themes, kinds };
}

const NEARBY_PARTS: readonly CatalogPart[] = ['visit', 'eat', 'fun', 'sport', 'extra'];

export interface Venue {
  place: Place;
  distanceMeters: number;
}

/**
 * Stades et salles d'une étape, les plus grands d'abord : ceux dont le nombre de places est écrit,
 * puis ceux qui ont une fiche Wikidata, puis les plus proches du centre.
 */
export function areaVenues(area: CatalogArea | undefined): Venue[] {
  if (!area) return [];
  return decodeRows(area.parts.sport?.rows)
    .map((place) => ({ place, distanceMeters: haversineMeters(area.center, place) }))
    .sort(
      (a, b) =>
        (b.place.capacity ?? 0) - (a.place.capacity ?? 0) ||
        Number(!!b.place.wikidata) - Number(!!a.place.wikidata) ||
        a.distanceMeters - b.distanceMeters,
    );
}

/** Guides d'abord, puis agences de voyages, du plus proche au plus loin du centre de l'étape. */
export function areaGuides(area: CatalogArea | undefined): Venue[] {
  if (!area) return [];
  return decodeRows(area.parts.guide?.rows)
    .map((place) => ({ place, distanceMeters: haversineMeters(area.center, place) }))
    .sort((a, b) => Number(b.place.kind === 'guide') - Number(a.place.kind === 'guide') || a.distanceMeters - b.distanceMeters);
}

export interface DailyPlace {
  place: Place;
  distanceMeters: number;
}

/**
 * Commerces utiles d'une famille, du plus proche au plus loin de `from` (le point EXACT où l'on dort,
 * connu du téléphone seul ; par défaut le point de la recherche), à 15 km au plus.
 */
export function dailyPlaces(entry: CatalogDaily | undefined, group: DailyGroup, from: GeoPoint | null = null): DailyPlace[] {
  if (!entry) return [];
  const origin = from ?? entry.point;
  return decodeRows(entry.rows)
    .filter((place) => dailyGroupOf(place.kind) === group)
    .map((place) => ({ place, distanceMeters: haversineMeters(origin, place) }))
    .filter((item) => item.distanceMeters <= DAILY_RADIUS_KM * 1000)
    .sort((a, b) => a.distanceMeters - b.distanceMeters);
}

/** Retrouve un lieu gardé par son identifiant (`osm:node/123`) : idées de sortie et stades d'abord. */
export function findCatalogPlace(state: CatalogState, id: string): Place | null {
  const prefix = ID_PREFIXES.find(([, long]) => id.startsWith(long));
  if (!prefix) return null;
  const short = `${prefix[0]}${id.slice(prefix[1].length)}`;
  const scan = (rows: readonly CatalogRow[] | undefined): Place | null => {
    for (const row of rows ?? []) {
      if (row[0] !== short) continue;
      const place = decodeCatalogPlace(row);
      if (place) return place;
    }
    return null;
  };
  for (const area of Object.values(state.areas)) {
    for (const job of CATALOG_PARTS) {
      const found = scan(area.parts[job]?.rows);
      if (found) return found;
    }
  }
  for (const entry of Object.values(state.daily)) {
    const found = scan(entry.rows);
    if (found) return found;
  }
  return null;
}

/** Nombre de lieux gardés pour ces étapes : idées de sortie, stades, commerces utiles. */
export function catalogCounts(state: CatalogState, targets: readonly CatalogTarget[]): { places: number; venues: number; daily: number } {
  const areas = new Set(targets.map((target) => catalogKey(target.center)));
  const points = new Set(targets.map((target) => catalogKey(target.daily)));
  let places = 0;
  let venues = 0;
  let daily = 0;
  for (const key of areas) {
    const area = state.areas[key];
    places += areaPlaces(area).length;
    venues += area?.parts.sport?.rows.length ?? 0;
  }
  for (const key of points) daily += state.daily[key]?.rows.length ?? 0;
  return { places, venues, daily };
}

/** Date du plus ancien morceau gardé pour ces étapes (`null` si rien) : « mis à jour le… ». */
export function catalogDate(state: CatalogState, targets: readonly CatalogTarget[]): string | null {
  const dates: string[] = [];
  for (const target of targets) {
    for (const part of Object.values(state.areas[catalogKey(target.center)]?.parts ?? {})) if (part) dates.push(part.at);
    const daily = state.daily[catalogKey(target.daily)];
    if (daily) dates.push(daily.at);
  }
  return dates.length > 0 ? dates.sort()[0] : null;
}

/** Remet en forme ce qui est relu sur le téléphone (jamais de plantage sur des données abîmées). */
export function sanitizeCatalog(value: unknown): CatalogState {
  const state: CatalogState = { areas: {}, daily: {} };
  const source = (value ?? {}) as { areas?: unknown; daily?: unknown };
  const point = (raw: unknown): GeoPoint | null => {
    const candidate = raw as { latitude?: unknown; longitude?: unknown } | null;
    return candidate && isValidLatitude(candidate.latitude) && isValidLongitude(candidate.longitude)
      ? { latitude: candidate.latitude, longitude: candidate.longitude }
      : null;
  };
  const rowsOf = (raw: unknown): CatalogRow[] => (Array.isArray(raw) ? (raw.filter((row) => decodeCatalogPlace(row) !== null) as CatalogRow[]) : []);
  if (source.areas && typeof source.areas === 'object') {
    for (const [key, raw] of Object.entries(source.areas as Record<string, unknown>)) {
      const entry = raw as { center?: unknown; usedAt?: unknown; parts?: unknown } | null;
      const center = point(entry?.center);
      if (!entry || !center || typeof entry.usedAt !== 'string') continue;
      const parts: CatalogArea['parts'] = {};
      for (const job of CATALOG_PARTS) {
        const part = (entry.parts as Record<string, unknown> | undefined)?.[job] as
          | { at?: unknown; rows?: unknown; snow?: unknown; partial?: unknown }
          | undefined;
        if (!part || typeof part.at !== 'string') continue;
        parts[job] = {
          at: part.at,
          rows: rowsOf(part.rows),
          ...(part.snow === true ? { snow: true } : {}),
          ...(part.partial === true ? { partial: true } : {}),
        };
      }
      state.areas[key] = { center, usedAt: entry.usedAt, parts };
    }
  }
  if (source.daily && typeof source.daily === 'object') {
    for (const [key, raw] of Object.entries(source.daily as Record<string, unknown>)) {
      const entry = raw as { point?: unknown; usedAt?: unknown; at?: unknown; rows?: unknown; partial?: unknown; pets?: unknown } | null;
      const where = point(entry?.point);
      if (!entry || !where || typeof entry.usedAt !== 'string' || typeof entry.at !== 'string') continue;
      state.daily[key] = { point: where, usedAt: entry.usedAt, at: entry.at, rows: rowsOf(entry.rows), ...(entry.partial === true ? { partial: true } : {}), ...(entry.pets === true ? { pets: true } : {}) };
    }
  }
  return state;
}
