/**
 * Lieux à découvrir (« Activités proches de la vôtre ») : logique PURE, testée dans places.test.ts.
 *
 * Deux sources de lieux, même format (`Place`) :
 * - le CATALOGUE Escale (src/data/catalog) : sélection éditoriale avec coordonnées GPS réelles,
 *   durée conseillée, prix et horaires indicatifs et une note « coup de cœur Escale » (1 à 3 étoiles).
 *   Ces étoiles sont un CHOIX DE LA RÉDACTION, pas des avis de clients ;
 * - OpenStreetMap (API Overpass, gratuite et sans compte) pour les autres villes : nom, type et point
 *   GPS seulement, SANS note.
 *
 * Ce fichier sait : retrouver la ville d'un voyage, mesurer les distances, classer les lieux selon les
 * goûts du groupe (`rankPlaces`), équilibrer les envies de chacun (`balancedPicks`), proposer où manger
 * après une activité (`mealSuggestions`) et lire une réponse d'OpenStreetMap (`placesFromOverpass`).
 */
import { commonsFileOf, wikidataIdOf } from './placePhotos';
import { addDays, utcToZonedParts, zonedWallTimeToUtc } from './dates';
import type { InterestProfile } from './interests';
import { haversineMeters, isValidLatitude, isValidLongitude, type GeoPoint } from './itinerary';
import type { ID, ISODate, ISODateTime, InterestTheme, PlanEvent, TimeZone } from './types';
import { mainDestination } from './roadTrip';

export type PlaceKind =
  | 'monument'
  | 'museum'
  | 'church'
  | 'park'
  | 'viewpoint'
  | 'market'
  | 'restaurant'
  | 'pizzeria'
  | 'streetFood'
  | 'gelateria'
  | 'cafe'
  | 'bar'
  | 'neighborhood'
  | 'experience'
  | 'shopping'
  | 'beach'
  | 'waterSport'
  | 'swimming'
  | 'harbor'
  | 'themePark'
  | 'waterPark'
  | 'zoo'
  | 'aquarium'
  | 'bowling'
  | 'miniGolf'
  | 'escapeGame'
  | 'arcade'
  | 'golf'
  | 'spa'
  | 'themedShop'
  | 'gym';

/** 0 = gratuit, 1 = € (petit prix), 2 = €€, 3 = €€€. */
export type PriceLevel = 0 | 1 | 2 | 3;
export type PlaceSource = 'catalog' | 'osm';

export interface Place extends GeoPoint {
  /** `rome-colosseum` (catalogue) ou `osm:node/123456` (OpenStreetMap). */
  id: string;
  /** Ville du catalogue (`rome`), `null` pour un lieu d'OpenStreetMap. */
  city: string | null;
  name: string;
  kind: PlaceKind;
  themes: InterestTheme[];
  /** Durée conseillée sur place, en minutes (`null` : inconnue). */
  durationMin: number | null;
  price: PriceLevel | null;
  /** Précision sur le prix (« 18 € plein tarif »), '' sinon. */
  priceNote: string;
  /** Horaires indicatifs, '' si inconnus. */
  hours: string;
  description: string;
  address: string;
  /** Enseigne (« Basic-Fit »), telle qu'OpenStreetMap la donne (étiquette `brand`) ; rien si inconnue. */
  brand?: string | null;
  /** Coup de cœur Escale (sélection éditoriale), `null` pour OpenStreetMap. */
  escaleStars: 1 | 2 | 3 | 4 | 5 | null;
  /** Réservation conseillée. */
  bookingAdvised: boolean;
  source: PlaceSource;
  /** Fiche Wikidata du lieu (« Q12345 », donnée par OpenStreetMap) : sert à trouver sa photo. */
  wikidata?: string | null;
  /** Photo du lieu sur Wikimedia Commons donnée par OpenStreetMap (nom de fichier), sinon rien. */
  commonsFile?: string | null;
  /** Article Wikipédia (fr) d'où vient la description (CC BY-SA 4.0) : crédité sur la fiche du lieu. */
  wikipedia?: string | null;
}

/** Ville du catalogue. */
export interface CatalogCity {
  key: string;
  name: string;
  /** Noms possibles dans la destination d'un voyage (« Roma », « Rome »), sans accents, en minuscules. */
  aliases: string[];
  center: GeoPoint;
  timezone: TimeZone;
}

/** Restaurants « pour un repas ». */
export const MEAL_KINDS: readonly PlaceKind[] = ['restaurant', 'pizzeria', 'streetFood'];
/** Pause gourmande hors des heures de repas. */
export const SNACK_KINDS: readonly PlaceKind[] = ['gelateria', 'cafe', 'streetFood'];
/** Lieux où l'on mange ou boit : ce ne sont pas des « activités ». */
export const EATING_KINDS: readonly PlaceKind[] = ['restaurant', 'pizzeria', 'streetFood', 'gelateria', 'cafe', 'bar'];

export function isEatingPlace(place: Pick<Place, 'kind'>): boolean {
  return EATING_KINDS.includes(place.kind);
}

/** Rayons proposés (km) ; 3 km par défaut. */
export const RADIUS_CHOICES_KM: readonly number[] = [1, 3, 5, 10];
export const DEFAULT_RADIUS_KM = 3;

export function normalizeRadiusKm(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0.5 && value <= 50
    ? value
    : DEFAULT_RADIUS_KM;
}

// ---------------------------------------------------------------------------
// Ville du voyage
// ---------------------------------------------------------------------------

/** « Lisbonne, Portugal » → « lisbonne portugal » (sans accents ni ponctuation). */
export function normalizeSearch(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Ville du catalogue citée dans la destination du voyage, ou `null`. */
export function matchCity(destination: string, cities: readonly CatalogCity[]): CatalogCity | null {
  // Road trip (« Lisbonne → Porto ») : la première étape, pas la première ville du catalogue citée.
  const words = ` ${normalizeSearch(mainDestination(destination))} `;
  if (words.trim() === '') return null;
  return cities.find((city) => city.aliases.some((alias) => words.includes(` ${alias} `))) ?? null;
}

/** Lieux dont le nom ou l'adresse contient la recherche (sans tenir compte des accents). */
export function searchPlaces(places: readonly Place[], query: string): Place[] {
  const wanted = normalizeSearch(query);
  if (wanted === '') return [...places];
  return places.filter((place) => normalizeSearch(`${place.name} ${place.address}`).includes(wanted));
}

// ---------------------------------------------------------------------------
// Classement selon les goûts du groupe
// ---------------------------------------------------------------------------

export interface RankOptions {
  profiles: readonly InterestProfile[];
  /** Point « Autour de… » ; sans point, pas de filtre de distance. */
  anchor?: GeoPoint | null;
  radiusKm?: number;
  /** Ne garder que les lieux d'au moins un de ces thèmes (vide = tous). */
  themes?: readonly InterestTheme[];
  /** Ne garder que ces types de lieu. */
  kinds?: readonly PlaceKind[];
  /** Lieux à écarter (déjà au programme, le point d'ancrage lui-même…). */
  excludeIds?: readonly string[];
}

export interface RankedPlace {
  place: Place;
  /** Adéquation au groupe, de 0 à 100. */
  score: number;
  /** Distance au point « Autour de… », en mètres (`null` sans point). */
  distanceMeters: number | null;
  /** Personnes dont au moins un thème correspond. */
  likedBy: ID[];
  /** Thèmes du lieu aimés par quelqu'un. */
  matchedThemes: InterestTheme[];
  /** Personnes qui ont mis ce lieu dans leurs envies. */
  wishedBy: ID[];
  /** Parmi elles, celles pour qui c'est un incontournable. */
  mustBy: ID[];
  /** Personnes qui ont répondu « Pourquoi pas ». */
  maybeBy: ID[];
}

/** Note d'adéquation d'un lieu (0 à 100) : goûts du groupe, coup de cœur Escale, proximité, envies. */
export function scorePlace(
  place: Place,
  profiles: readonly InterestProfile[],
  distanceMeters: number | null,
  radiusKm: number = DEFAULT_RADIUS_KM,
): Omit<RankedPlace, 'place' | 'distanceMeters'> {
  const people = profiles.filter((profile) => profile.themes.length > 0);
  const likedBy = people
    .filter((profile) => profile.themes.some((theme) => place.themes.includes(theme)))
    .map((profile) => profile.userId);
  const matched = new Set<InterestTheme>();
  for (const profile of people) for (const theme of profile.themes) if (place.themes.includes(theme)) matched.add(theme);
  const matchedThemes = place.themes.filter((theme) => matched.has(theme));
  const wishedBy = profiles
    .filter((profile) => profile.wishes.some((wish) => wish.placeId === place.id))
    .map((profile) => profile.userId);
  const mustBy = profiles
    .filter((profile) => profile.wishes.some((wish) => wish.placeId === place.id && wish.must))
    .map((profile) => profile.userId);
  const maybeBy = profiles
    .filter((profile) => (profile.maybes ?? []).some((wish) => wish.placeId === place.id))
    .map((profile) => profile.userId);

  const matchPart = people.length > 0 ? likedBy.length / people.length : 0.5;
  // Un lieu d'OpenStreetMap n'a pas de note : on le place « au milieu », jamais devant un coup de cœur.
  // 5 étoiles = 1 ; 1 étoile = 0.
  const starPart = place.escaleStars ? (place.escaleStars - 1) / 4 : 0.3;
  const distancePart = distanceMeters === null ? 0.5 : Math.max(0, 1 - distanceMeters / (radiusKm * 1000));
  const score = Math.round(55 * matchPart + 20 * starPart + 15 * distancePart + (wishedBy.length > 0 ? 10 : 0) + (mustBy.length > 0 ? 5 : 0));
  return { score: Math.min(100, Math.max(0, score)), likedBy, matchedThemes, wishedBy, mustBy, maybeBy };
}

/** Lieux filtrés (rayon, thèmes, types) et classés du plus adapté au moins adapté. */
export function rankPlaces(places: readonly Place[], options: RankOptions): RankedPlace[] {
  const radiusKm = options.radiusKm ?? DEFAULT_RADIUS_KM;
  const anchor = options.anchor ?? null;
  const excluded = new Set(options.excludeIds ?? []);
  const themes = options.themes ?? [];
  const kinds = options.kinds ?? [];
  const ranked: RankedPlace[] = [];
  for (const place of places) {
    if (excluded.has(place.id)) continue;
    if (kinds.length > 0 && !kinds.includes(place.kind)) continue;
    if (themes.length > 0 && !place.themes.some((theme) => themes.includes(theme))) continue;
    const distanceMeters = anchor ? haversineMeters(anchor, place) : null;
    if (distanceMeters !== null && distanceMeters > radiusKm * 1000) continue;
    ranked.push({ place, distanceMeters, ...scorePlace(place, options.profiles, distanceMeters, radiusKm) });
  }
  return ranked.sort(
    (a, b) =>
      b.score - a.score ||
      (a.distanceMeters ?? 0) - (b.distanceMeters ?? 0) ||
      a.place.name.localeCompare(b.place.name, 'fr'),
  );
}

export interface BalancedPick {
  /** Personne pour qui ce lieu est choisi. */
  userId: ID;
  ranked: RankedPlace;
}

/**
 * Programme équilibré : chacun son tour (dans l'ordre des profils), la personne « reçoit » le lieu
 * qui correspond le mieux à CE QUI LA DISTINGUE (un thème qu'elle est seule à aimer compte plus qu'un
 * thème partagé par tous), parmi les mieux classés et pas encore choisis. Ainsi Léa qui aime visiter
 * et Malik qui veut manger typique ont chacun leurs propositions, au lieu que le thème le plus
 * populaire prenne toute la place.
 */
export function balancedPicks(ranked: readonly RankedPlace[], profiles: readonly InterestProfile[], count: number): BalancedPick[] {
  const people = profiles.filter((profile) => profile.themes.length > 0);
  const fans = new Map<InterestTheme, number>();
  for (const person of people) for (const theme of person.themes) fans.set(theme, (fans.get(theme) ?? 0) + 1);
  // Les mieux classés seulement : une adresse moyenne ne doit pas passer devant un incontournable.
  const pool = ranked.slice(0, Math.max(30, count * 6));
  const picks: BalancedPick[] = [];
  const taken = new Set<string>();
  let progressed = true;
  while (picks.length < count && progressed) {
    progressed = false;
    for (const person of people) {
      if (picks.length >= count) break;
      let best: RankedPlace | null = null;
      let bestWeight = 0;
      for (const entry of pool) {
        if (taken.has(entry.place.id)) continue;
        const weight = person.themes
          .filter((theme) => entry.place.themes.includes(theme))
          .reduce((sum, theme) => sum + 1 / (fans.get(theme) ?? 1), 0);
        // À poids égal, l'ordre du classement décide (on ne remplace que si strictement mieux).
        if (weight > bestWeight) {
          best = entry;
          bestWeight = weight;
        }
      }
      if (!best) continue;
      taken.add(best.place.id);
      picks.push({ userId: person.userId, ranked: best });
      progressed = true;
    }
  }
  return picks;
}

// ---------------------------------------------------------------------------
// « Où manger ensuite ? »
// ---------------------------------------------------------------------------

export type MealMoment = 'lunch' | 'dinner' | 'snack';

/** Moment de la journée à l'heure locale : déjeuner (11 h–15 h), dîner (18 h–23 h), sinon pause. */
export function mealMoment(hour: number): MealMoment {
  if (hour >= 11 && hour < 15) return 'lunch';
  if (hour >= 18 && hour < 23) return 'dinner';
  return 'snack';
}

const QUARTER_MS = 15 * 60_000;
/** Durée d'une activité sans heure de fin. */
const DEFAULT_ACTIVITY_MS = 90 * 60_000;

/** Heure du repas : fin de l'activité (ou début + 1 h 30), arrondie au quart d'heure suivant. */
export function nextMealStart(event: Pick<PlanEvent, 'startsAt' | 'endsAt'>): ISODateTime {
  const start = Date.parse(event.startsAt);
  const end = event.endsAt ? Date.parse(event.endsAt) : start + DEFAULT_ACTIVITY_MS;
  return new Date(Math.ceil(end / QUARTER_MS) * QUARTER_MS).toISOString();
}

/** Heure locale (0–23) d'un instant dans un fuseau. */
export function localHour(iso: ISODateTime, tz: TimeZone): number {
  return utcToZonedParts(iso, tz).hour;
}

/**
 * Trois adresses (ou `count`) près d'une activité : du bon type selon le moment, les mieux notées
 * par Escale, au goût du groupe, et proches. On élargit le cercle (800 m, 1,5 km, 3 km, 6 km) tant
 * qu'on n'en a pas assez.
 */
export function mealSuggestions(
  point: GeoPoint,
  places: readonly Place[],
  profiles: readonly InterestProfile[],
  moment: MealMoment,
  count = 3,
): RankedPlace[] {
  const kinds = moment === 'snack' ? SNACK_KINDS : MEAL_KINDS;
  const candidates = places.filter((place) => kinds.includes(place.kind));
  let found: RankedPlace[] = [];
  for (const radiusMeters of [800, 1500, 3000, 6000]) {
    found = candidates
      .map((place) => {
        const distanceMeters = haversineMeters(point, place);
        const base = scorePlace(place, profiles, distanceMeters, radiusMeters / 1000);
        // Pour un repas, la note Escale compte autant que les goûts : on veut les MEILLEURES adresses.
        const stars = place.escaleStars ?? 0;
        const score = Math.round(base.score * 0.6 + Math.max(0, stars - 1) * 9 + (1 - distanceMeters / radiusMeters) * 4);
        return { place, distanceMeters, ...base, score: Math.min(100, score) };
      })
      .filter((entry) => entry.distanceMeters <= radiusMeters);
    if (found.length >= count) break;
  }
  return found
    .sort((a, b) => b.score - a.score || (a.distanceMeters ?? 0) - (b.distanceMeters ?? 0))
    .slice(0, count);
}

/** Un événement du planning est une « activité » après laquelle proposer un repas. */
export function isMealAnchor(event: Pick<PlanEvent, 'type' | 'latitude' | 'longitude'>): boolean {
  return (
    (event.type === 'activity' || event.type === 'other') &&
    isValidLatitude(event.latitude) &&
    isValidLongitude(event.longitude)
  );
}

// ---------------------------------------------------------------------------
// OpenStreetMap (API Overpass)
// ---------------------------------------------------------------------------

export const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';
/** Au plus 25 km autour du point : au-delà, la réponse serait énorme. */
const MAX_OSM_RADIUS_M = 25_000;

/** Sports nautiques reconnus dans OpenStreetMap (étiquette `sport`). */
const WATER_SPORTS = [
  'scuba_diving',
  'diving',
  'free_diving',
  'canoe',
  'kayak',
  'sailing',
  'surfing',
  'windsurfing',
  'kitesurfing',
  'paddle_sports',
  'rowing',
  'water_ski',
  'wakeboarding',
  'swimming',
];

/**
 * Loisirs du quotidien (bowling, mini-golf, escape game, salle d'arcade, golf, spa et hammam, boutique à
 * thème, salle de sport) : leurs thèmes. Ils viennent d'OpenStreetMap, par une recherche À PART
 * (`buildLeisureQuery`) pour ne pas prendre la place des monuments et des restaurants.
 */
export const LEISURE_THEMES = {
  bowling: ['games', 'family'],
  miniGolf: ['games', 'family'],
  escapeGame: ['games'],
  arcade: ['games', 'family'],
  golf: ['sport', 'nature'],
  spa: ['wellness'],
  themedShop: ['shopping'],
  gym: ['fitness'],
} as const satisfies Partial<Record<PlaceKind, readonly InterestTheme[]>>;

export type LeisureKind = keyof typeof LEISURE_THEMES;
export const LEISURE_KINDS = Object.keys(LEISURE_THEMES) as LeisureKind[];

/** Étiquette `leisure` d'OpenStreetMap → genre de loisir. */
const LEISURE_TAGS: Readonly<Record<string, LeisureKind>> = {
  bowling_alley: 'bowling',
  miniature_golf: 'miniGolf',
  escape_game: 'escapeGame',
  amusement_arcade: 'arcade',
  golf_course: 'golf',
  fitness_centre: 'gym',
  spa: 'spa',
  sauna: 'spa',
};
/** Bains publics, hammams et thermes (étiquette `amenity`). */
const BATH_AMENITIES = ['public_bath', 'spa', 'sauna'];
/** Boutiques de passionnés (étiquette `shop`) : mangas, objets de collection, BD, jeux, jeux vidéo, maquettes. */
const FAN_SHOPS = ['anime', 'collector', 'comics', 'games', 'video_games', 'model'];
/**
 * Enseignes « à thème » (tout un univers : briques, dessins animés, films, jeux vidéo…), écrites comme
 * `normalizeSearch` les rend. Une boutique d'une autre sorte n'est gardée que si son enseigne ou son nom
 * en cite une. La liste ne sert qu'à TRIER ce que donne OpenStreetMap : elle n'ajoute aucun lieu.
 */
const THEMED_BRANDS = [
  'lego', 'pokemon', 'nintendo', 'disney', 'm m s', 'harry potter', 'ghibli', 'sanrio', 'hello kitty',
  'hamleys', 'warhammer', 'funko', 'build a bear', 'playmobil', 'star wars', 'marvel',
];
/** Les mêmes enseignes pour la requête (le « . » remplace une lettre accentuée ou un signe). */
const THEMED_BRANDS_QUERY =
  'LEGO|Pok.{1,2}mon|Nintendo|Disney|M&M|Harry Potter|Ghibli|Sanrio|Hello Kitty|Hamleys|Warhammer|Funko|Build-A-Bear|Playmobil|Star Wars|Marvel';

/** « (around:3000,41.89021,12.49223) » : le cercle de recherche, 25 km au plus. */
function aroundClause(center: GeoPoint, radiusKm: number): string {
  const r = Math.round(Math.min(MAX_OSM_RADIUS_M, Math.max(200, radiusKm * 1000)));
  return `(around:${r},${center.latitude.toFixed(5)},${center.longitude.toFixed(5)})`;
}

/** Requête complète : chaque filtre pour les points et pour les contours, nommés seulement. */
function overpassQuery(filters: readonly string[], around: string, limit: number): string {
  const parts = filters.flatMap((filter) => [`node${filter}["name"]${around};`, `way${filter}["name"]${around};`]);
  return `[out:json][timeout:25];(${parts.join('')});out center ${limit};`;
}

/** Requête Overpass : lieux nommés utiles à un voyageur autour d'un point. */
export function buildOverpassQuery(center: GeoPoint, radiusKm: number, limit = 120): string {
  const filters = [
    '["tourism"~"^(museum|attraction|viewpoint|gallery|zoo|theme_park|aquarium)$"]',
    '["historic"~"^(monument|castle|ruins|archaeological_site|memorial|city_gate|fort)$"]',
    '["amenity"~"^(restaurant|cafe|bar|pub|ice_cream|fast_food|marketplace|place_of_worship|theatre|boat_rental|dive_centre)$"]',
    '["leisure"~"^(park|garden|beach_resort|water_park|swimming_area|marina)$"]',
    '["natural"="beach"]',
    // Eau : lacs nommés, clubs et loueurs (kayak, paddle, voile, plongée, surf…).
    '["natural"="water"]["water"~"^(lake|reservoir)$"]',
    `["sport"~"^(${WATER_SPORTS.join('|')})$"]`,
    '["shop"~"^(scuba_diving|water_sports)$"]',
  ];
  return overpassQuery(filters, aroundClause(center, radiusKm), limit);
}

/**
 * Seconde requête, À PART : bowlings, mini-golfs, escape games, salles d'arcade, golfs, spas et
 * hammams, boutiques à thème, salles de sport. Séparée de la première pour que ces lieux ne prennent
 * pas la place des monuments et des restaurants (la réponse est limitée), et pour qu'un souci ici ne
 * casse jamais la recherche principale.
 */
export function buildLeisureQuery(center: GeoPoint, radiusKm: number, limit = 120): string {
  const filters = [
    `["leisure"~"^(${Object.keys(LEISURE_TAGS).join('|')})$"]`,
    `["amenity"~"^(${BATH_AMENITIES.join('|')})$"]`,
    `["shop"~"^(${FAN_SHOPS.join('|')})$"]`,
    `["shop"]["brand"~"${THEMED_BRANDS_QUERY}",i]`,
    `["shop"]["name"~"${THEMED_BRANDS_QUERY}",i]`,
  ];
  return overpassQuery(filters, aroundClause(center, radiusKm), limit);
}

/** Lieux de deux recherches réunis : sans doublon d'identifiant ni de « nom + genre ». */
export function mergePlaces(first: readonly Place[], second: readonly Place[]): Place[] {
  const seen = new Set<string>();
  const merged: Place[] = [];
  for (const place of [...first, ...second]) {
    const same = `${normalizeSearch(place.name)}|${place.kind}`;
    if (seen.has(place.id) || seen.has(same)) continue;
    seen.add(place.id);
    seen.add(same);
    merged.push(place);
  }
  return merged;
}

/** Élément d'une réponse Overpass (seuls les champs utilisés). */
export interface OverpassElement {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

/** Parcs de loisirs (attractions, aquatique, zoo, aquarium) : leurs thèmes, les mêmes au catalogue et sur OpenStreetMap. */
export const FUN_PARK_THEMES = {
  themePark: ['funParks', 'family'],
  waterPark: ['funParks', 'family', 'water'],
  zoo: ['funParks', 'family', 'nature'],
  aquarium: ['funParks', 'family'],
} as const satisfies Partial<Record<PlaceKind, readonly InterestTheme[]>>;

/** Genres « parc de loisirs ». */
export const FUN_PARK_KINDS: readonly PlaceKind[] = ['themePark', 'waterPark', 'zoo', 'aquarium'];

/** Genre de loisir d'un élément OpenStreetMap, ou `null`. */
function leisureKind(tags: Record<string, string>): LeisureKind | null {
  const { leisure, amenity, shop } = tags;
  if (leisure && Object.prototype.hasOwnProperty.call(LEISURE_TAGS, leisure)) return LEISURE_TAGS[leisure];
  if (amenity && BATH_AMENITIES.includes(amenity)) return 'spa';
  if (!shop) return null;
  if (FAN_SHOPS.includes(shop)) return 'themedShop';
  const label = ` ${normalizeSearch(`${tags.brand ?? ''} ${tags['name:fr'] ?? ''} ${tags.name ?? ''}`)} `;
  return THEMED_BRANDS.some((brand) => label.includes(` ${brand} `)) ? 'themedShop' : null;
}

/** Enseigne d'un élément OpenStreetMap (« Basic-Fit »), ou `null`. Jamais devinée depuis le nom. */
function brandOf(tags: Record<string, string>): string | null {
  const brand = (tags.brand ?? '').trim();
  return brand && brand.length <= 40 ? brand : null;
}

/** Enseignes des lieux donnés, de la plus fréquente à la plus rare (« Basic-Fit », 3 salles). */
export function brandsOf(places: readonly Pick<Place, 'brand'>[]): { brand: string; count: number }[] {
  const counts = new Map<string, { brand: string; count: number }>();
  for (const place of places) {
    if (!place.brand) continue;
    const key = normalizeSearch(place.brand);
    if (!key) continue;
    const entry = counts.get(key) ?? { brand: place.brand, count: 0 };
    entry.count += 1;
    counts.set(key, entry);
  }
  return [...counts.values()].sort((a, b) => b.count - a.count || a.brand.localeCompare(b.brand, 'fr'));
}

/** `true` si le lieu porte cette enseigne (comparaison sans accents ni majuscules). */
export function hasBrand(place: Pick<Place, 'brand'>, brand: string): boolean {
  return !!place.brand && normalizeSearch(place.brand) === normalizeSearch(brand);
}

function osmKind(tags: Record<string, string>): { kind: PlaceKind; themes: InterestTheme[] } | null {
  const { tourism, historic, amenity, leisure, natural, cuisine, sport, shop, water } = tags;
  // Loisirs d'abord : un bowling qui sert à boire reste un bowling.
  const fun = leisureKind(tags);
  if (fun) return { kind: fun, themes: [...LEISURE_THEMES[fun]] };
  if (amenity === 'restaurant') {
    return cuisine && /pizza/.test(cuisine)
      ? { kind: 'pizzeria', themes: ['localFood'] }
      : { kind: 'restaurant', themes: ['localFood'] };
  }
  if (amenity === 'fast_food') return { kind: 'streetFood', themes: ['streetFood'] };
  if (amenity === 'ice_cream') return { kind: 'gelateria', themes: ['streetFood', 'cafes'] };
  if (amenity === 'cafe') return { kind: 'cafe', themes: ['cafes'] };
  if (amenity === 'bar' || amenity === 'pub') return { kind: 'bar', themes: ['nightlife'] };
  if (amenity === 'marketplace') return { kind: 'market', themes: ['markets', 'localCulture'] };
  if (amenity === 'place_of_worship') return { kind: 'church', themes: ['monuments', 'history', 'art'] };
  // Eau : loueurs de bateaux, clubs de plongée, de voile, de kayak… avant les autres catégories de loisirs.
  if (amenity === 'boat_rental' || amenity === 'dive_centre' || shop === 'scuba_diving' || shop === 'water_sports') {
    return { kind: 'waterSport', themes: ['water', 'sport'] };
  }
  if (leisure === 'swimming_area') return { kind: 'swimming', themes: ['water', 'nature'] };
  if (leisure === 'marina') return { kind: 'harbor', themes: ['water', 'viewpoints', 'photo'] };
  if (sport && sport.split(';').some((one) => WATER_SPORTS.includes(one.trim()))) {
    // Une piscine (sport=swimming sans plan d'eau) n'est pas une baignade de vacances : ignorée.
    if (sport === 'swimming' && leisure !== 'swimming_area' && natural !== 'water' && natural !== 'beach') return null;
    if (natural !== 'beach') return { kind: 'waterSport', themes: ['water', 'sport'] };
  }
  if (natural === 'water' && (water === 'lake' || water === 'reservoir')) return { kind: 'swimming', themes: ['water', 'nature'] };
  if (amenity === 'theatre') return { kind: 'experience', themes: ['localCulture', 'art'] };
  if (tourism === 'museum' || tourism === 'gallery') return { kind: 'museum', themes: ['museums', 'art', 'history'] };
  if (tourism === 'viewpoint') return { kind: 'viewpoint', themes: ['viewpoints', 'photo'] };
  // Parcs de loisirs : chacun son genre, pour pouvoir les trier.
  if (leisure === 'water_park') return { kind: 'waterPark', themes: [...FUN_PARK_THEMES.waterPark] };
  if (tourism === 'theme_park') return { kind: 'themePark', themes: [...FUN_PARK_THEMES.themePark] };
  if (tourism === 'zoo') return { kind: 'zoo', themes: [...FUN_PARK_THEMES.zoo] };
  if (tourism === 'aquarium') return { kind: 'aquarium', themes: [...FUN_PARK_THEMES.aquarium] };
  if (tourism === 'attraction') return { kind: 'monument', themes: ['monuments', 'photo'] };
  if (historic) return { kind: 'monument', themes: ['monuments', 'history'] };
  if (natural === 'beach' || leisure === 'beach_resort') return { kind: 'beach', themes: ['beaches', 'water', 'nature'] };
  if (leisure === 'park' || leisure === 'garden') return { kind: 'park', themes: ['nature', 'family'] };
  return null;
}

/** Durée conseillée par défaut selon le type de lieu (minutes). */
export const DEFAULT_DURATION_BY_KIND: Record<PlaceKind, number> = {
  monument: 60,
  museum: 120,
  church: 30,
  park: 60,
  viewpoint: 30,
  market: 60,
  restaurant: 90,
  pizzeria: 75,
  streetFood: 30,
  gelateria: 20,
  cafe: 30,
  bar: 90,
  neighborhood: 120,
  experience: 120,
  shopping: 90,
  beach: 180,
  waterSport: 150,
  swimming: 120,
  harbor: 45,
  themePark: 300,
  waterPark: 240,
  zoo: 180,
  aquarium: 90,
  bowling: 90,
  miniGolf: 60,
  escapeGame: 90,
  arcade: 60,
  golf: 240,
  spa: 120,
  themedShop: 45,
  gym: 75,
};

/** Réponse Overpass → lieux (sans note : OpenStreetMap ne donne pas d'avis). Ignore le reste. */
export function placesFromOverpass(json: unknown): Place[] {
  const elements = (json as { elements?: unknown })?.elements;
  if (!Array.isArray(elements)) return [];
  const seen = new Set<string>();
  const places: Place[] = [];
  for (const raw of elements as OverpassElement[]) {
    const tags = raw?.tags ?? {};
    const name = (tags['name:fr'] || tags.name || '').trim();
    const latitude = raw?.lat ?? raw?.center?.lat;
    const longitude = raw?.lon ?? raw?.center?.lon;
    if (!name || !isValidLatitude(latitude) || !isValidLongitude(longitude)) continue;
    const kind = osmKind(tags);
    if (!kind) continue;
    const id = `osm:${raw.type}/${raw.id}`;
    // Un même lieu nommé deux fois (nœud et bâtiment) : on garde le premier.
    const dedupe = `${normalizeSearch(name)}|${kind.kind}`;
    if (seen.has(id) || seen.has(dedupe)) continue;
    seen.add(id);
    seen.add(dedupe);
    const street = [tags['addr:street'], tags['addr:housenumber']].filter(Boolean).join(' ');
    places.push({
      id,
      city: null,
      name,
      kind: kind.kind,
      themes: kind.themes,
      latitude,
      longitude,
      durationMin: DEFAULT_DURATION_BY_KIND[kind.kind],
      price: null,
      priceNote: '',
      hours: (tags.opening_hours ?? '').slice(0, 120),
      description: '',
      address: street,
      brand: brandOf(tags),
      escaleStars: null,
      bookingAdvised: false,
      source: 'osm',
      wikidata: wikidataIdOf(tags),
      commonsFile: commonsFileOf(tags),
    });
  }
  return places;
}

/** Clé de cache d'une recherche : point arrondi à ~1 km et rayon. */
export function osmCacheKey(center: GeoPoint, radiusKm: number): string {
  return `${center.latitude.toFixed(2)},${center.longitude.toFixed(2)},${radiusKm}`;
}

/** Centre d'un ensemble de points (moyenne), `null` si vide. */
export function centerOf(points: readonly GeoPoint[]): GeoPoint | null {
  if (points.length === 0) return null;
  const sum = points.reduce(
    (acc, point) => ({ latitude: acc.latitude + point.latitude, longitude: acc.longitude + point.longitude }),
    { latitude: 0, longitude: 0 },
  );
  return { latitude: sum.latitude / points.length, longitude: sum.longitude / points.length };
}

// ---------------------------------------------------------------------------
// « Ajouter au programme » : jours et heures proposés
// ---------------------------------------------------------------------------

/** Jours du voyage (au plus `max`), du premier au dernier. Vide si les dates sont incohérentes. */
export function tripDayList(startDate: ISODate, endDate: ISODate, max = 31): ISODate[] {
  const days: ISODate[] = [];
  if (!startDate || !endDate || endDate < startDate) return days;
  for (let day = startDate; day <= endDate && days.length < max; day = addDays(day, 1)) days.push(day);
  return days;
}

/** Heures proposées, de 8 h à 22 h par demi-heure (en minutes depuis minuit). */
export const SLOT_MINUTES: readonly number[] = Array.from({ length: 29 }, (_, index) => 8 * 60 + index * 30);

/** Durées proposées (minutes). */
export const DURATION_CHOICES: readonly number[] = [30, 60, 90, 120, 180, 240];

/** Durée proposée la plus proche de la durée conseillée du lieu. */
export function closestDuration(minutes: number | null): number {
  const wanted = minutes ?? 90;
  return DURATION_CHOICES.reduce((best, value) => (Math.abs(value - wanted) < Math.abs(best - wanted) ? value : best));
}

/** « 10:30 » à partir de minutes depuis minuit. */
export function slotLabel(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

/** Instant UTC d'un jour et d'une heure « au mur » dans le fuseau du voyage. */
export function slotInstant(day: ISODate, minutes: number, tz: TimeZone): ISODateTime {
  const [year, month, dayOfMonth] = day.split('-').map(Number);
  return zonedWallTimeToUtc({ year, month, day: dayOfMonth, hour: Math.floor(minutes / 60), minute: minutes % 60 }, tz);
}

/** Jour et heure locaux (minutes depuis minuit) d'un instant, pour pré-remplir le choix. */
export function slotOf(iso: ISODateTime, tz: TimeZone): { day: ISODate; minutes: number } {
  const parts = utcToZonedParts(iso, tz);
  const day = `${parts.year}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`;
  return { day, minutes: parts.hour * 60 + parts.minute };
}
