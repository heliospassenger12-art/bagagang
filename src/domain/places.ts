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
import { accessOf, type Access } from './access';
import { tidyAddress } from './addressText';
import { isChain } from './chains';
import { saysClosed } from './closedPlaces';
import { foodOf, type Cuisine, type Diet } from './foodTags';
import type { OddKind, TopKind } from './tops';
import { commonsFileOf, wikidataIdOf } from './placePhotos';
import { addDays, utcToZonedParts, zonedWallTimeToUtc } from './dates';
import type { InterestProfile } from './interests';
import { haversineMeters, isValidLatitude, isValidLongitude, type GeoPoint } from './itinerary';
import type { ID, ISODate, ISODateTime, InterestTheme, PlanEvent, TimeZone } from './types';
import { mainDestination } from './roadTrip';
import { capacityFromOsm, sportsFromOsm, type SpectatorSport } from './sports';
import { FUN_TRADE_THEMES, isShopTrade, tradeOf, type Trade } from './trades';
import { waterKind } from './waters';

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
  | 'lake'
  | 'harbor'
  | 'themePark'
  | 'waterPark'
  | 'zoo'
  | 'aquarium'
  | 'bowling'
  | 'miniGolf'
  | 'escapeGame'
  | 'arcade'
  | 'cinema'
  | 'theatre'
  | 'opera'
  | 'golf'
  | 'spa'
  | 'themedShop'
  | 'gym'
  | 'iceRink'
  | 'skiShop'
  | 'skiSchool'
  | 'sledRun'
  | 'sleighRide'
  | 'nordicSki'
  | 'snowshoe'
  | 'skiTour'
  | 'iceSkating'
  | 'snowPark'
  | 'zipLine'
  | 'paragliding'
  | 'skydiving'
  | 'bungee'
  | 'viaFerrata'
  | 'adventurePark'
  | 'climbing'
  | 'karting'
  | 'playground'
  | 'indoorPlay'
  | 'dogPark'
  | 'pool'
  | 'library'
  | 'artsCentre'
  | 'horseRiding'
  | 'winery'
  | 'farmShop'
  | 'stadium'
  | 'supermarket'
  | 'grocery'
  | 'bakery'
  | 'pharmacy'
  | 'vet'
  | 'petShop'
  | 'adaptedToilets'
  | 'medicalShop'
  | 'guide'
  | 'travelAgency'
  // Station de ski (`trades.ts`) : boutiques et services du village, activités que les autres genres ne disent pas.
  | 'localShop'
  | 'resortFun';

/** Genre plus précis que `PlaceKind` : « Cascade » (tops), « Rocher » (insolites), « Fromagerie » (métiers d'une station). */
export type PreciseKind = TopKind | OddKind | Trade;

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
  /** Le numéro de rue le plus proche (Base Adresse Nationale), quand l'adresse du lieu n'est pas connue : jamais présenté comme la sienne. */
  near?: string;
  /** Table reconnue par un label ou un guide sérieux (`docs/liens/main.json`), avec sa source : jamais une note, jamais un partenariat. */
  label?: TableLabel;
  /** Enseigne (« Basic-Fit »), telle qu'OpenStreetMap la donne (étiquette `brand`) ; rien si inconnue. */
  brand?: string | null;
  /** Téléphone écrit dans OpenStreetMap, sinon rien. Jamais inventé ni complété. */
  phone?: string | null;
  /** Site web écrit dans OpenStreetMap (toujours en https), sinon rien. */
  website?: string | null;
  /** Page du menu écrite dans OpenStreetMap (toujours en https), sinon rien. */
  menu?: string | null;
  /** Stade ou salle : sports qu'on y joue, d'après l'étiquette `sport` d'OpenStreetMap. */
  sports?: SpectatorSport[];
  /** Stade ou salle : nombre de places écrit dans OpenStreetMap. */
  capacity?: number | null;
  /** Coup de cœur Escale (sélection éditoriale), `null` pour OpenStreetMap. */
  escaleStars: 1 | 2 | 3 | 4 | 5 | null;
  /** Popularité mesurée (docs/popularite), sur l'échelle du nombre d'articles Wikipédia : départage deux lieux. */
  fame?: number;
  /** La même, pour un lieu écrit à la main : elle sert au classement seul, il garde ses étoiles. */
  renown?: number;
  /** Réservation conseillée. */
  bookingAdvised: boolean;
  source: PlaceSource;
  /** Fiche Wikidata du lieu (« Q12345 », donnée par OpenStreetMap) : sert à trouver sa photo. */
  wikidata?: string | null;
  /** Photo du lieu sur Wikimedia Commons donnée par OpenStreetMap (nom de fichier), sinon rien. */
  commonsFile?: string | null;
  /** Article Wikipédia (fr) d'où vient la description (CC BY-SA 4.0) : crédité sur la fiche du lieu. */
  wikipedia?: string | null;
  /** Son genre précis (« Cascade », « Lac », « Magasin de sport »), quand on le connaît. */
  topKind?: PreciseKind;
  /** Lieu insolite : sa petite phrase (Wikidata), '' si elle n'existe pas en français. Absent : lieu ordinaire. */
  odd?: string;
  /** Table à langer : seulement si OpenStreetMap l'écrit (`changing_table=yes`). Absent : on ne sait pas. */
  changingTable?: boolean;
  /** Chiens, d'après l'étiquette `dog` d'OpenStreetMap (acceptés, interdits, en laisse). Absent : on ne sait pas. */
  dogs?: DogRule;
  /** Accès en fauteuil roulant, écrit dans OpenStreetMap ou Acceslibre (`access.ts`). Absent : on ne sait pas. */
  wheelchair?: Access;
  adaptedToilets?: boolean;
  /** Resto, café, bar : cuisines et régimes écrits dans OpenStreetMap (`foodTags.ts`). Absent : on ne sait pas. */
  cuisines?: Cuisine[];
  diets?: Diet[];
}

/** « Bouchon lyonnais » (label), « Cuisine alsacienne » (office de tourisme, Michelin, Gault&Millau). */
export type TableLabel = 'bouchon' | 'winstub';

/** Ce qu'OpenStreetMap écrit sur les chiens (`dog=yes|no|leashed`). Rien d'autre n'en est déduit. */
export type DogRule = 'yes' | 'no' | 'leashed';

/** Ville du catalogue. */
export interface CatalogCity {
  key: string;
  name: string;
  /** Noms possibles dans la destination d'un voyage (« Roma », « Rome »), sans accents, en minuscules. */
  aliases: string[];
  center: GeoPoint;
  /** Le cœur de la ville, quand le point de Wikipédia tombe à côté : distances et classement partent d'ici (les fichiers prêts gardent `center`). */
  heart?: GeoPoint;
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
  /** Personnes dont au moins un thème correspond (sauf la personne affichée, si elle a refusé ce lieu). */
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
/**
 * Un restaurant n'a pas de renommée relevée : ce que l'on sait de lui l'aide à passer devant le café le plus proche, jamais une note. Plats
 * d'ici, label officiel, un site, un menu, des horaires ; une chaîne passe après.
 */
export const VERY_KNOWN = 45;
const ACROSS_TOWN = 10_000;

function tablePart(place: Place): number {
  if (!EATING_KINDS.includes(place.kind)) return 0;
  // On ne part pas à Auckland pour une enseigne qu'on a chez soi.
  if (place.brand || isChain(place.name)) return -0.1;
  // Un nom qu'on ne sait pas lire (« 十二颯 », sans écriture latine dans la carte) reste, mais après ceux qu'on peut demander à un passant.
  return (LATIN.test(place.name) ? 0 : -0.2) + (place.label ? 0.4 : 0) + (place.themes.includes('localFood') ? 0.35 : 0) + (place.website ? 0.08 : 0) + (place.menu ? 0.05 : 0) + (place.hours ? 0.04 : 0);
}

/** Notoriété relevée. Celle d'un stade vient de ses matchs (« Stade olympique de Rome », rangé monument, passait devant le Colisée). */
function knownAs(place: Pick<Place, 'kind' | 'themes' | 'fame' | 'renown'>): number | undefined {
  const fame = place.fame ?? place.renown;
  const stadium = place.kind === 'stadium' || (place.kind === 'monument' && place.themes.includes('sport'));
  return fame !== undefined && stadium ? fame / 4 : fame;
}

export function scorePlace(
  place: Place,
  profiles: readonly InterestProfile[],
  distanceMeters: number | null,
  radiusKm: number = DEFAULT_RADIUS_KM,
): Omit<RankedPlace, 'place' | 'distanceMeters'> {
  const people = profiles.filter((profile) => profile.themes.length > 0);
  // Un lieu refusé dans « Ça vous tente ? » n'est plus « dans vos goûts », même si son thème l'est.
  const fans = people.filter((profile) => !profile.passed?.includes(place.id) && profile.themes.some((theme) => place.themes.includes(theme)));
  const likedBy = fans.map((profile) => profile.userId);
  const matched = new Set<InterestTheme>();
  for (const profile of fans) for (const theme of profile.themes) if (place.themes.includes(theme)) matched.add(theme);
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
  // Un lieu d'OpenStreetMap n'a pas de note : il passe APRÈS tout lieu noté à distance comparable (une statue sans nom
  // au pied du centre ne doit pas devancer un lieu célèbre à dix minutes). 5 étoiles = 1 ; 1 étoile = 0,35 ; sans note = 0,15.
  // Notoriété relevée : plus fine que les étoiles (le château d'une petite ville a peu d'articles, mais plus que ses voisins).
  // Un stade est lu pour ses matchs, pas pour sa visite : il ne passe pas devant la Mosquée bleue (Istanbul).
  const fame = knownAs(place);
  const picked = place.fame === undefined && place.escaleStars ? 0.35 + (0.65 * (place.escaleStars - 1)) / 4 : 0;
  const starPart = fame !== undefined ? Math.max(picked, 0.35 + 0.65 * Math.min(1, Math.log2(1 + fame) / 6.5)) : picked || 0.15 + tablePart(place);
  // Un lieu très connu vaut de traverser la ville : ses dix premiers kilomètres ne comptent pas (le Sensō-ji de Tokyo est à dix de la mairie).
  const veryKnown = (fame ?? 0) >= VERY_KNOWN || (fame === undefined && place.escaleStars === 5);
  const far = distanceMeters === null ? null : Math.max(0, distanceMeters - (veryKnown ? ACROSS_TOWN : 0));
  const distancePart = far === null ? 0.5 : Math.max(0, 1 - far / (radiusKm * 1000));
  const score = Math.round(55 * matchPart + 25 * starPart + 10 * distancePart + (wishedBy.length > 0 ? 10 : 0) + (mustBy.length > 0 ? 5 : 0));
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
      // À note égale, le plus connu (à New York, tout ce qui est très célèbre a la même note), puis le plus proche.
      (knownAs(b.place) ?? 0) - (knownAs(a.place) ?? 0) ||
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
/**
 * Serveurs publics d'OpenStreetMap, essayés dans l'ordre. Mêmes données,
 * même demande. Tout hôte ajouté ici s'ajoute aussi à `scripts/web-security.mjs`.
 */
export const OVERPASS_URLS: readonly string[] = [
  OVERPASS_URL,
  // Secours tenu par l'association OpenStreetMap France : le plus régulier (27/12/2026).
  'https://overpass.openstreetmap.fr/api/interpreter',
  // Ancien nom : overpass.kumi.systems (déménagé, ne répond plus).
  'https://overpass.private.coffee/api/interpreter',
];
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
 * Loisirs du quotidien (bowling, mini-golf, escape game, salle d'arcade, cinéma, golf, spa et hammam, boutique à
 * thème, salle de sport) et de la neige (patinoire, magasin de ski, école de ski, piste de luge) : leurs
 * thèmes. Ils viennent d'OpenStreetMap, par une recherche À PART (`buildLeisureQuery`) pour ne pas
 * prendre la place des monuments et des restaurants.
 */
export const LEISURE_THEMES = {
  bowling: ['games', 'family'],
  miniGolf: ['games', 'family'],
  escapeGame: ['games'],
  arcade: ['games', 'family'],
  cinema: ['localCulture', 'family'],
  golf: ['sport', 'nature'],
  spa: ['wellness'],
  themedShop: ['shopping'],
  gym: ['fitness'],
  iceRink: ['snow', 'family'],
  skiShop: ['snow'],
  skiSchool: ['snow'],
  sledRun: ['snow', 'family'],
  // Activités polaires : pistes dessinées dans OpenStreetMap (`piste:type`), jamais devinées d'après le nom.
  sleighRide: ['snow', 'nature'],
  nordicSki: ['snow', 'sport', 'nature'],
  snowshoe: ['snow', 'nature'],
  skiTour: ['snow', 'sport', 'nature'],
  iceSkating: ['snow', 'sport'],
  snowPark: ['snow', 'sport'],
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
  ice_rink: 'iceRink',
};
/**
 * Neige (étiquettes d'OpenStreetMap) : loueurs et magasins de skis, écoles de ski, pistes de luge.
 * Demandés seulement autour d'une station de ski ou pour un voyage « Ski » (`snow`) : ailleurs, un
 * magasin de sport n'est pas une activité.
 */
export const SNOW_KINDS: readonly PlaceKind[] = [
  'iceRink', 'skiShop', 'skiSchool', 'sledRun', 'sleighRide', 'nordicSki', 'snowshoe', 'skiTour', 'iceSkating', 'snowPark',
];
/**
 * « Activités polaires » : valeur de l'étiquette `piste:type` → genre. Luge, balade en traîneau (chiens, rennes,
 * chevaux), ski de fond, raquettes et marche sur neige, ski de randonnée, patinage sur piste de glace, snowpark.
 * Le ski alpin (`downhill`) n'y est pas : la station a déjà sa carte. La motoneige, la pêche sur glace, les
 * aurores boréales et les hôtels de glace n'ont pas d'étiquette fiable : l'app n'en propose pas.
 */
const PISTE_KINDS = {
  sled: 'sledRun',
  sleigh: 'sleighRide',
  nordic: 'nordicSki',
  hike: 'snowshoe',
  skitour: 'skiTour',
  ice_skate: 'iceSkating',
  snow_park: 'snowPark',
} as const satisfies Readonly<Record<string, PlaceKind>>;
/** Activités en plein air sans règle connue de l'app : l'écran dit « conditions à vérifier sur place ». */
export const POLAR_KINDS: readonly PlaceKind[] = Object.values(PISTE_KINDS);
const SNOW_FILTERS = [
  '["amenity"~"^(ski_rental|ski_school)$"]',
  '["shop"="ski"]',
  '["shop"="sports"]["sport"~"ski"]',
  '["shop"="rental"]["rental"~"ski"]',
  `["piste:type"~"^(${Object.keys(PISTE_KINDS).join('|')})$"]`,
];
/**
 * « Sensations fortes » : tyrolienne, parapente et vol libre, parachutisme, saut à l'élastique, via ferrata,
 * parc aventure (accrobranche), escalade, karting. Le genre vient des ÉTIQUETTES d'OpenStreetMap seulement
 * (jamais du nom). Aucune règle n'est connue de l'app (âge, poids, encadrement, prix) : l'écran dit
 * « à vérifier sur place ».
 */
export const THRILL_THEMES = {
  zipLine: ['thrills', 'nature'],
  paragliding: ['thrills', 'sport', 'nature'],
  skydiving: ['thrills', 'sport'],
  bungee: ['thrills'],
  viaFerrata: ['thrills', 'sport', 'nature'],
  adventurePark: ['thrills', 'sport', 'nature'],
  climbing: ['thrills', 'sport'],
  karting: ['thrills', 'sport'],
} as const satisfies Partial<Record<PlaceKind, readonly InterestTheme[]>>;

export type ThrillKind = keyof typeof THRILL_THEMES;
export const THRILL_KINDS = Object.keys(THRILL_THEMES) as ThrillKind[];

export function isThrillKind(kind: PlaceKind): kind is ThrillKind {
  return Object.prototype.hasOwnProperty.call(THRILL_THEMES, kind);
}

/** Sensations fortes et activités polaires : la fiche rappelle « Encadrement et conditions à vérifier sur place ». */
export function needsOnSiteCheck(kind: PlaceKind): boolean {
  return isThrillKind(kind) || POLAR_KINDS.includes(kind);
}

/** Ces activités sont souvent hors des villes : on les cherche jusqu'à 25 km (comme les parcs d'attractions). */
export const THRILL_RADIUS_KM = 25;

/** Valeur de l'étiquette `sport` → genre (une valeur parmi plusieurs suffit : « climbing;climbing_adventure »). */
const THRILL_SPORTS: Readonly<Record<string, ThrillKind>> = {
  // `free_flying` est la valeur décrite par le wiki (parapente ET deltaplane) ; `paragliding` existe aussi sur la carte.
  free_flying: 'paragliding',
  paragliding: 'paragliding',
  parachuting: 'skydiving',
  bungee_jumping: 'bungee',
  climbing_adventure: 'adventurePark',
  karting: 'karting',
};
const sportAmong = (values: readonly string[]) => `["sport"~"(^|;) ?(${values.join('|')}) ?(;|$)"]`;
/** Escalade : seulement une salle (`leisure=sports_centre`) ou un site (`climbing=crag|area`), pas chaque voie ni chaque bloc. */
const CLIMBING_SITES = ['crag', 'area'];
const THRILL_FILTERS = [
  '["aerialway"="zip_line"]',
  '["highway"="via_ferrata"]',
  sportAmong(Object.keys(THRILL_SPORTS)),
  `${sportAmong(['climbing'])}["leisure"="sports_centre"]`,
  `${sportAmong(['climbing'])}["climbing"~"^(${CLIMBING_SITES.join('|')})$"]`,
];

function sportValues(tags: Record<string, string>): string[] {
  return (tags.sport ?? '').split(';').map((one) => one.trim()).filter(Boolean);
}

/** Genre « sensations fortes » d'un élément OpenStreetMap, ou `null`. Un magasin de matériel n'en est pas un. */
function thrillKind(tags: Record<string, string>): ThrillKind | null {
  if (tags.shop) return null;
  if (tags.aerialway === 'zip_line') return 'zipLine';
  if (tags.highway === 'via_ferrata') return 'viaFerrata';
  const sports = sportValues(tags);
  for (const sport of sports) {
    if (Object.prototype.hasOwnProperty.call(THRILL_SPORTS, sport)) return THRILL_SPORTS[sport];
  }
  if (sports.includes('climbing') && (tags.leisure === 'sports_centre' || CLIMBING_SITES.includes(tags.climbing ?? ''))) return 'climbing';
  return null;
}

/**
 * Avec un enfant : aires de jeux (`leisure=playground`) et jeux d'intérieur (`leisure=indoor_play`).
 * Avec un animal : parcs à chiens (`leisure=dog_park`). Étiquettes seulement ; l'app n'affirme jamais
 * qu'un lieu est « adapté » (voir `src/domain/companions.ts`).
 */
const KID_TAGS: Readonly<Record<string, 'playground' | 'indoorPlay'>> = { playground: 'playground', indoor_play: 'indoorPlay', trampoline_park: 'indoorPlay' };
const KID_FILTERS = [`["leisure"~"^(${Object.keys(KID_TAGS).join('|')})$"]`];
const DOG_PARK_FILTERS = ['["leisure"="dog_park"]'];

/**
 * Ce qu'on fait près de chez soi, jusque dans une petite commune : piscine, bibliothèque, centre culturel, centre équestre, domaine
 * viticole, vente à la ferme. Étiquettes seulement, jamais le nom.
 */
export const EVERYDAY_THEMES = {
  pool: ['sport', 'family'],
  library: ['localCulture', 'family'],
  artsCentre: ['localCulture', 'art'],
  horseRiding: ['sport', 'nature', 'family'],
  winery: ['localCulture'],
  farmShop: ['markets', 'localCulture'],
} as const satisfies Partial<Record<PlaceKind, readonly InterestTheme[]>>;
export type EverydayKind = keyof typeof EVERYDAY_THEMES;
export const EVERYDAY_KINDS = Object.keys(EVERYDAY_THEMES) as EverydayKind[];
/** Un bassin seul est souvent celui d'un hôtel ou d'une maison : gardé seulement si la carte dit qu'il est ouvert à tous. */
const OPEN_ACCESS = ['yes', 'public', 'permissive'];
const MILLS = ['windmill', 'watermill'];
const EVERYDAY_FILTERS = [
  `["leisure"="sports_centre"]${sportAmong(['swimming'])}`,
  `["leisure"="swimming_pool"]["access"~"^(${OPEN_ACCESS.join('|')})$"]`,
  '["leisure"="horse_riding"]',
  '["amenity"~"^(library|arts_centre)$"]',
  '["craft"="winery"]',
  '["shop"="farm"]',
  `["man_made"~"^(${MILLS.join('|')})$"]`,
];

function everydayKind(tags: Record<string, string>): EverydayKind | null {
  const { leisure, amenity } = tags;
  if (leisure === 'sports_centre' && sportValues(tags).includes('swimming')) return 'pool';
  if (leisure === 'swimming_pool' && OPEN_ACCESS.includes(tags.access ?? '')) return 'pool';
  if (leisure === 'horse_riding') return 'horseRiding';
  if (amenity === 'library') return 'library';
  if (amenity === 'arts_centre') return 'artsCentre';
  if (tags.craft === 'winery') return 'winery';
  return tags.shop === 'farm' ? 'farmShop' : null;
}

/** Salles de cinéma (étiquette `amenity`). Jamais de film ni de séance : OpenStreetMap ne les donne pas. */
const CINEMA_AMENITY = 'cinema';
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

/**
 * Commerces utiles sur place : courses (supermarché, épicerie), boulangerie, pharmacie. Ce ne sont PAS
 * des activités : aucun thème, jamais dans les suggestions ; l'écran les range à part (« Sur place »).
 * `pets` (vétérinaires, animaleries) est téléchargé avec le reste, mais l'écran ne le montre qu'à qui a dit
 * voyager avec un animal (`dailyGroupsFor`).
 */
export const DAILY_GROUPS = ['groceries', 'bakery', 'pharmacy', 'toilets', 'medical', 'pets'] as const;
export type DailyGroup = (typeof DAILY_GROUPS)[number];
/** Toilettes adaptées et matériel médical : seulement pour qui a coché « Mobilité réduite » dans « Qui vient ? ». */
export const ACCESS_GROUPS: readonly DailyGroup[] = ['toilets', 'medical'];
export const DAILY_KINDS = ['supermarket', 'grocery', 'bakery', 'pharmacy', 'vet', 'petShop', 'adaptedToilets', 'medicalShop'] as const satisfies readonly PlaceKind[];
export type DailyKind = (typeof DAILY_KINDS)[number];
const DAILY_GROUP_OF: Readonly<Record<DailyKind, DailyGroup>> = {
  supermarket: 'groceries',
  grocery: 'groceries',
  bakery: 'bakery',
  pharmacy: 'pharmacy',
  vet: 'pets',
  petShop: 'pets',
  adaptedToilets: 'toilets',
  medicalShop: 'medical',
};
/** Étiquettes d'OpenStreetMap de chaque famille (`shop=chemist` est une parapharmacie : pas une pharmacie). */
export const DAILY_FILTERS: Readonly<Record<DailyGroup, readonly string[]>> = {
  groceries: ['["shop"~"^(supermarket|convenience)$"]'],
  bakery: ['["shop"="bakery"]'],
  pharmacy: ['["amenity"="pharmacy"]'],
  toilets: ['["amenity"="toilets"]["wheelchair"~"^(yes|designated)$"]'],
  medical: ['["shop"="medical_supply"]'],
  pets: ['["amenity"="veterinary"]', '["shop"="pet"]'],
};

/** Familles à MONTRER dans « Sur place » : les animaux pour qui voyage avec un animal, toilettes adaptées et matériel médical avec une personne à mobilité réduite. */
export function dailyGroupsFor(withPet: boolean, needsAccess = false): DailyGroup[] {
  return DAILY_GROUPS.filter((group) => (group !== 'pets' || withPet) && (!ACCESS_GROUPS.includes(group) || needsAccess));
}
/** On cherche jusqu'à 15 km du lieu où l'on dort. */
export const DAILY_RADIUS_KM = 15;

export function isDailyKind(kind: PlaceKind): kind is DailyKind {
  return (DAILY_KINDS as readonly PlaceKind[]).includes(kind);
}

/** Famille d'un commerce utile (`null` pour tout autre lieu). */
export function dailyGroupOf(kind: PlaceKind): DailyGroup | null {
  return isDailyKind(kind) ? DAILY_GROUP_OF[kind] : null;
}

function dailyKind(tags: Record<string, string>): DailyKind | null {
  if (tags.shop === 'supermarket') return 'supermarket';
  if (tags.shop === 'convenience') return 'grocery';
  if (tags.shop === 'bakery') return 'bakery';
  if (tags.amenity === 'pharmacy') return 'pharmacy';
  if (tags.amenity === 'veterinary') return 'vet';
  if (tags.shop === 'pet') return 'petShop';
  if (tags.amenity === 'toilets') return ['yes', 'designated'].includes(tags.wheelchair ?? '') && !['private', 'no', 'customers'].includes(tags.access ?? '') ? 'adaptedToilets' : null;
  if (tags.shop === 'medical_supply') return 'medicalShop';
  return null;
}

/** À partir de combien de places une salle de sport ou une patinoire compte comme une salle de MATCH. */
const VENUE_MIN_CAPACITY = 1000;
const VENUE_HALLS = ['sports_centre', 'sports_hall', 'ice_rink'];
/**
 * Stades et grandes salles où l'on vient VOIR du sport. Deux familles pour la demande : ceux qu'on
 * reconnaît (fiche Wikidata ou nombre de places écrit), puis les autres stades nommés.
 */
export const VENUE_FILTERS = {
  known: [
    '["leisure"="stadium"]["wikidata"]',
    '["leisure"="stadium"]["capacity"]',
    `["leisure"~"^(${VENUE_HALLS.join('|')})$"]["capacity"~"^[0-9]{4,6}$"]`,
  ],
  other: ['["leisure"="stadium"]'],
} as const;

function isVenue(tags: Record<string, string>): boolean {
  if (tags.leisure === 'stadium') return true;
  return VENUE_HALLS.includes(tags.leisure ?? '') && (capacityFromOsm(tags.capacity) ?? 0) >= VENUE_MIN_CAPACITY;
}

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
 * Cuisine « du coin », d'après l'étiquette `cuisine` d'OpenStreetMap seulement (jamais d'après le nom) : `regional`,
 * `local`, ou une cuisine de région nommée. « french », « italian »… ne suffisent pas : trop larges.
 */
const REGIONAL_CUISINES = ['regional', 'local', 'traditional', 'lyonnaise', 'bouchon', 'alsatian', 'tarte_flambee', 'flammkuchen', 'savoyard', 'breton', 'basque', 'provencal', 'corsican', 'auvergnat', 'occitan', 'bavarian', 'swabian', 'tuscan', 'sicilian', 'neapolitan', 'andalusian', 'galician', 'catalan'] as const;
/** Pour la demande Overpass : restaurants à la cuisine du coin. */
export const REGIONAL_FOOD_FILTER = `["amenity"="restaurant"]["cuisine"~"(^|;) *(${REGIONAL_CUISINES.join('|')}) *(;|$)"]`;

export function isRegionalCuisine(cuisine: string | undefined): boolean {
  if (!cuisine) return false;
  return cuisine
    .toLowerCase()
    .split(';')
    .some((one) => (REGIONAL_CUISINES as readonly string[]).includes(one.trim()));
}

/**
 * Familles de lieux du « catalogue du séjour » (`src/domain/tripCatalog.ts`) : les mêmes étiquettes
 * que les recherches à la main, rangées par famille pour que chacune ait sa place dans la réponse.
 * Mémoriaux et lieux de culte : seulement ceux qui ont une fiche Wikidata (sinon chaque plaque et
 * chaque chapelle d'une grande ville passeraient devant les musées).
 */
export const CATALOG_FILTERS = {
  sights: [
    '["tourism"~"^(museum|attraction|viewpoint|gallery)$"]',
    '["historic"~"^(monument|castle|ruins|archaeological_site|city_gate|fort)$"]',
    '["historic"="memorial"]["wikidata"]',
    '["amenity"="place_of_worship"]["wikidata"]',
    '["amenity"~"^(theatre|marketplace)$"]',
  ],
  gardens: ['["leisure"~"^(park|garden)$"]'],
  water: [
    '["leisure"~"^(beach_resort|swimming_area|marina)$"]',
    '["natural"="beach"]',
    '["natural"="water"]["water"~"^(lake|reservoir)$"]',
    `["sport"~"^(${WATER_SPORTS.join('|')})$"]`,
    '["shop"~"^(scuba_diving|water_sports)$"]',
    '["amenity"~"^(boat_rental|dive_centre)$"]',
  ],
  funParks: ['["tourism"~"^(theme_park|zoo|aquarium)$"]', '["leisure"="water_park"]'],
  food: ['["amenity"~"^(restaurant|cafe|bar|pub|ice_cream|fast_food)$"]'],
  regionalFood: [REGIONAL_FOOD_FILTER],
  gyms: ['["leisure"="fitness_centre"]'],
  leisure: [
    `["leisure"~"^(${Object.keys(LEISURE_TAGS)
      .filter((tag) => tag !== 'fitness_centre')
      .join('|')})$"]`,
    `["amenity"~"^(${[...BATH_AMENITIES, CINEMA_AMENITY].join('|')})$"]`,
    `["shop"~"^(${FAN_SHOPS.join('|')})$"]`,
    `["shop"]["brand"~"${THEMED_BRANDS_QUERY}",i]`,
    `["shop"]["name"~"${THEMED_BRANDS_QUERY}",i]`,
  ],
  snow: SNOW_FILTERS,
  thrills: THRILL_FILTERS,
  kids: KID_FILTERS,
  dogParks: DOG_PARK_FILTERS,
  everyday: EVERYDAY_FILTERS,
} as const;

/** Une famille dans une demande : ses étiquettes, son rayon, sa limite. */
export interface OverpassBlock {
  filters: readonly string[];
  radiusKm: number;
  limit: number;
  /** Éléments sans nom acceptés (une boulangerie sans nom reste utile). */
  unnamed?: boolean;
}

/**
 * Plusieurs familles dans UNE demande, chacune avec son rayon et sa limite : elles ne se prennent
 * pas la place les unes aux autres, et le serveur n'est sollicité qu'une fois.
 */
export function overpassBlocksQuery(center: GeoPoint, blocks: readonly OverpassBlock[]): string {
  const body = blocks
    .map((block) => {
      const around = aroundClause(center, block.radiusKm);
      const named = block.unnamed ? '' : '["name"]';
      const parts = block.filters.flatMap((filter) => [`node${filter}${named}${around};`, `way${filter}${named}${around};`]);
      return `(${parts.join('')});out center ${Math.max(1, Math.round(block.limit))};`;
    })
    .join('');
  return `[out:json][timeout:25];${body}`;
}

/**
 * Seconde requête, À PART : bowlings, mini-golfs, escape games, salles d'arcade, golfs, spas et
 * hammams, boutiques à thème, salles de sport. Séparée de la première pour que ces lieux ne prennent
 * pas la place des monuments et des restaurants (la réponse est limitée), et pour qu'un souci ici ne
 * casse jamais la recherche principale.
 */
export function buildLeisureQuery(center: GeoPoint, radiusKm: number, options: { limit?: number; snow?: boolean } = {}): string {
  const filters = [
    `["leisure"~"^(${Object.keys(LEISURE_TAGS).join('|')})$"]`,
    `["amenity"~"^(${[...BATH_AMENITIES, CINEMA_AMENITY].join('|')})$"]`,
    `["shop"~"^(${FAN_SHOPS.join('|')})$"]`,
    `["shop"]["brand"~"${THEMED_BRANDS_QUERY}",i]`,
    `["shop"]["name"~"${THEMED_BRANDS_QUERY}",i]`,
    // Station de ski ou voyage « Ski » : loueurs, écoles et pistes de luge en plus.
    ...(options.snow ? SNOW_FILTERS : []),
  ];
  return overpassQuery(filters, aroundClause(center, radiusKm), options.limit ?? 120);
}

/**
 * Troisième requête, À PART elle aussi : sensations fortes (jusqu'à 25 km, souvent hors des villes), aires de
 * jeux, jeux d'intérieur et parcs à chiens (dans le rayon choisi). Son échec ne casse rien.
 */
export function buildExtrasQuery(center: GeoPoint, radiusKm: number): string {
  return overpassBlocksQuery(center, [
    { filters: THRILL_FILTERS, radiusKm: Math.max(radiusKm, THRILL_RADIUS_KM), limit: 80 },
    { filters: KID_FILTERS, radiusKm, limit: 80 },
    { filters: DOG_PARK_FILTERS, radiusKm, limit: 30 },
  ]);
}

/** Genres trouvés par `buildExtrasQuery`. */
export const EXTRA_KINDS: readonly PlaceKind[] = [...THRILL_KINDS, 'playground', 'indoorPlay', 'dogPark'];

/** En dessous, deux lieux de même nom et de même genre sont le MÊME lieu (un point et son bâtiment). */
const SAME_PLACE_METERS = 150;
/** Une via ferrata, une tyrolienne ou une piste est dessinée en plusieurs tronçons du même nom : un seul lieu à moins de 2 km. */
const SAME_LINE_METERS = 2000;
/** Un zoo ou un parc est vaste : son entrée et son dessin sont parfois à 200 m l'un de l'autre. */
const SAME_PARK_METERS = 600;
const LINE_KINDS: readonly PlaceKind[] = ['viaFerrata', 'zipLine', ...POLAR_KINDS];

/**
 * Écarte les doublons au fil de l'eau : même identifiant, ou même nom et même genre AU MÊME ENDROIT.
 * Deux magasins d'une même enseigne dans deux rues restent deux lieux.
 */
function placeDeduper(): (place: Pick<Place, 'id' | 'name' | 'kind' | 'latitude' | 'longitude'>) => boolean {
  const ids = new Set<string>();
  const byName = new Map<string, GeoPoint[]>();
  return (place) => {
    if (ids.has(place.id)) return false;
    const label = normalizeSearch(place.name);
    if (label) {
      const key = `${label}|${place.kind}`;
      const points = byName.get(key) ?? [];
      const near = LINE_KINDS.includes(place.kind) ? SAME_LINE_METERS : FUN_PARK_KINDS.includes(place.kind) ? SAME_PARK_METERS : SAME_PLACE_METERS;
      if (points.some((point) => haversineMeters(point, place) < near)) return false;
      points.push({ latitude: place.latitude, longitude: place.longitude });
      byName.set(key, points);
    }
    ids.add(place.id);
    return true;
  };
}

/** Lieux de deux recherches réunis : sans doublon d'identifiant ni de « nom + genre » au même endroit. */
export function mergePlaces(first: readonly Place[], second: readonly Place[]): Place[] {
  const fresh = placeDeduper();
  return [...first, ...second].filter((place) => fresh(place));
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
  if (amenity === CINEMA_AMENITY) return 'cinema';
  // Neige : seulement ce que les étiquettes disent (jamais deviné d'après le nom).
  if (amenity === 'ski_school') return 'skiSchool';
  if (amenity === 'ski_rental' || shop === 'ski') return 'skiShop';
  if (shop === 'sports' && /ski/.test(tags.sport ?? '')) return 'skiShop';
  if (shop === 'rental' && /ski/.test(tags.rental ?? '')) return 'skiShop';
  const piste = tags['piste:type'];
  if (piste && Object.prototype.hasOwnProperty.call(PISTE_KINDS, piste)) return PISTE_KINDS[piste as keyof typeof PISTE_KINDS];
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
  // Sensations fortes : d'après les étiquettes seulement (une salle d'escalade est un `sports_centre`).
  const thrill = thrillKind(tags);
  if (thrill) return { kind: thrill, themes: [...THRILL_THEMES[thrill]] };
  if (leisure && Object.prototype.hasOwnProperty.call(KID_TAGS, leisure)) return { kind: KID_TAGS[leisure], themes: ['family'] };
  // Parc à chiens : aucun goût (il n'apparaît que dans « Avec un animal »).
  if (leisure === 'dog_park') return { kind: 'dogPark', themes: [] };
  // Loisirs d'abord : un bowling qui sert à boire reste un bowling.
  const fun = leisureKind(tags);
  if (fun) return { kind: fun, themes: [...LEISURE_THEMES[fun]] };
  const everyday = everydayKind(tags);
  if (everyday) return { kind: everyday, themes: [...EVERYDAY_THEMES[everyday]] };
  if (amenity === 'restaurant') {
    // « Plats typiques » = cuisine du coin écrite dans OpenStreetMap ; les autres restaurants n'ont pas de goût (visibles sous « Tous »).
    const themes: InterestTheme[] = isRegionalCuisine(cuisine) ? ['localFood'] : [];
    return cuisine && /pizza/.test(cuisine) ? { kind: 'pizzeria', themes } : { kind: 'restaurant', themes };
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
    // Un club de natation (sport=swimming sans plan d'eau ni piscine) n'est pas une baignade : ignoré.
    if (sport === 'swimming' && leisure !== 'swimming_area' && natural !== 'water' && natural !== 'beach') return null;
    if (natural !== 'beach') return { kind: 'waterSport', themes: ['water', 'sport'] };
  }
  // Un lac se regarde ; on n'y nage que si la carte le dit, et jamais dans un bassin d'eaux de pluie (`waters.ts`).
  if (natural === 'water' && (water === 'lake' || water === 'reservoir')) {
    const kind = waterKind(tags);
    return kind && { kind, themes: kind === 'lake' ? ['nature'] : ['water', 'nature'] };
  }
  // Salle de spectacle : opéra seulement si l'étiquette le dit (jamais deviné d'après le nom). Aucun programme ni séance.
  if (amenity === 'theatre') {
    const opera = /opera/.test(`${tags['theatre:genre'] ?? ''} ${tags['theatre:type'] ?? ''}`);
    return { kind: opera ? 'opera' : 'theatre', themes: ['localCulture', 'art'] };
  }
  if (tourism === 'museum' || tourism === 'gallery') return { kind: 'museum', themes: ['museums', 'art', 'history'] };
  if (tourism === 'viewpoint') return { kind: 'viewpoint', themes: ['viewpoints', 'photo'] };
  // Parcs de loisirs : chacun son genre, pour pouvoir les trier.
  if (leisure === 'water_park') return { kind: 'waterPark', themes: [...FUN_PARK_THEMES.waterPark] };
  if (tourism === 'theme_park') return { kind: 'themePark', themes: [...FUN_PARK_THEMES.themePark] };
  if (tourism === 'zoo') return { kind: 'zoo', themes: [...FUN_PARK_THEMES.zoo] };
  if (tourism === 'aquarium') return { kind: 'aquarium', themes: [...FUN_PARK_THEMES.aquarium] };
  if (tourism === 'attraction') return { kind: 'monument', themes: ['monuments', 'photo'] };
  if (historic || MILLS.includes(tags.man_made ?? '')) return { kind: 'monument', themes: ['monuments', 'history'] };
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
  lake: 60,
  harbor: 45,
  themePark: 300,
  waterPark: 240,
  zoo: 180,
  aquarium: 90,
  bowling: 90,
  miniGolf: 60,
  escapeGame: 90,
  arcade: 60,
  cinema: 150,
  theatre: 150,
  opera: 180,
  golf: 240,
  spa: 120,
  themedShop: 45,
  gym: 75,
  iceRink: 90,
  skiShop: 30,
  skiSchool: 120,
  sledRun: 90,
  sleighRide: 60,
  nordicSki: 120,
  snowshoe: 120,
  skiTour: 240,
  iceSkating: 60,
  snowPark: 120,
  zipLine: 60,
  paragliding: 120,
  skydiving: 180,
  bungee: 60,
  viaFerrata: 180,
  adventurePark: 150,
  climbing: 120,
  karting: 60,
  playground: 45,
  indoorPlay: 90,
  dogPark: 30,
  pool: 120,
  library: 60,
  artsCentre: 90,
  horseRiding: 120,
  winery: 75,
  farmShop: 30,
  stadium: 150,
  supermarket: 30,
  grocery: 15,
  bakery: 10,
  pharmacy: 15,
  vet: 30,
  petShop: 20,
  adaptedToilets: 10,
  medicalShop: 20,
  guide: 30,
  travelAgency: 30,
  localShop: 20,
  resortFun: 90,
};

export function isPlaceKind(value: unknown): value is PlaceKind {
  return typeof value === 'string' && Object.keys(DEFAULT_DURATION_BY_KIND).includes(value);
}

/** Boutiques d'une station (et loueurs de skis) : on les cherche, on ne les propose pas comme une envie. */
export const isShopKind = (kind: PlaceKind): boolean => kind === 'localShop' || kind === 'skiShop';

/** Guides et agences (« Excursions ») : l'étiquette le dit (`office=guide`, `shop=travel_agency`), jamais le nom. */
export const GUIDE_FILTERS = { guides: ['["office"="guide"]'], agencies: ['["shop"="travel_agency"]'] } as const;

function guideKind(tags: Record<string, string>): PlaceKind | null {
  if (tags.office === 'guide') return 'guide';
  return tags.shop === 'travel_agency' ? 'travelAgency' : null;
}

/**
 * Façon de lire une réponse : `places` (lieux à visiter, restaurants, loisirs), `daily` (commerces
 * utiles : supermarché, épicerie, boulangerie, pharmacie), `venues` (stades et salles de match),
 * `guides` (guides et agences de voyages : aucun goût, jamais mélangés aux idées de sortie) ou `resort` (tout ce
 * qu'il y a au pied d'une station de ski, sauf les tables : boutiques, services, activités).
 * Le même élément n'a pas le même rôle selon la demande : une boulangerie-café est un café dans les
 * idées de sortie, une boulangerie dans « Sur place ».
 */
export type OsmMode = 'places' | 'daily' | 'venues' | 'guides' | 'resort';

interface ReadKind {
  kind: PlaceKind;
  themes: InterestTheme[];
  topKind?: Trade;
}

/** Une boutique qui garde son genre à elle, même en station : un loueur de skis se cherche parmi la neige. */
const OWN_SHOPS: readonly PlaceKind[] = ['skiShop', 'themedShop', 'farmShop'];
/** Activités gardées même sans nom sur la carte : une patinoire reste une patinoire. L'app écrit alors leur genre. */
const NAMELESS: readonly (PlaceKind | Trade)[] = [
  'iceRink', 'iceSkating', 'bowling', 'miniGolf', 'arcade', 'escapeGame', 'cinema', 'sledRun', 'sleighRide', 'snowPark', 'zipLine', 'viaFerrata', 'adventurePark', 'paragliding', 'karting', 'pool',
  'horseRiding', 'golf', 'skiSchool', 'skiShop', 'playground', 'indoorPlay', 'library',
  'sledcoaster', 'dogsled', 'snowmobile', 'bobsleigh', 'curling', 'ride', 'racket', 'archery', 'skatepark', 'bikepark', 'fishing',
  'bakery', 'supermarket', 'grocery', 'pharmacy', 'laundry', 'passes', 'touristoffice', 'postoffice', 'lockers', 'press', 'tobacco',
];
const CLOSED_TO_ALL = ['private', 'no', 'customers', 'members', 'permit'];

function resortKind(tags: Record<string, string>): ReadKind | null {
  const guide = guideKind(tags);
  if (guide) return { kind: guide, themes: [] };
  const known = osmKind(tags);
  const trade = tradeOf(tags);
  const precise = (): ReadKind | null =>
    trade === null ? null : isShopTrade(trade) ? { kind: 'localShop', themes: [], topKind: trade } : { kind: 'resortFun', themes: [...FUN_TRADE_THEMES[trade]], topKind: trade };
  if (tags.shop) return known && OWN_SHOPS.includes(known.kind) ? known : precise();
  // Une luge sur rails est aussi une « attraction » : le métier dit mieux.
  if (trade && (tags.attraction || !known)) return precise();
  // Les tables sont déjà dans les cases du séjour, avec leur cuisine.
  return known && !EATING_KINDS.includes(known.kind) ? known : null;
}

function kindFor(tags: Record<string, string>, mode: OsmMode): ReadKind | null {
  if (mode === 'resort') return resortKind(tags);
  if (mode === 'daily') {
    const kind = dailyKind(tags);
    return kind ? { kind, themes: [] } : null;
  }
  if (mode === 'guides') {
    const kind = guideKind(tags);
    return kind ? { kind, themes: [] } : null;
  }
  if (mode === 'venues') return isVenue(tags) ? { kind: 'stadium', themes: ['sport'] } : null;
  return osmKind(tags);
}

/** Téléphone tel qu'OpenStreetMap l'écrit (le premier s'il y en a plusieurs), ou `null`. */
function phoneOf(tags: Record<string, string>): string | null {
  const raw = (tags.phone ?? tags['contact:phone'] ?? '').split(';')[0].trim();
  return /^\+?[0-9][0-9 ().-]{5,22}$/.test(raw) ? raw : null;
}

/**
 * Site web sûr à ouvrir : https seulement (un « http:// » ou un nom de domaine seul est réécrit en
 * https), sans identifiant ni espace, 200 caractères au plus. `null` sinon.
 */
export function safeWebsite(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  let raw = value.split(';')[0].trim();
  if (!raw || raw.length > 200 || /\s/.test(raw)) return null;
  // Une adresse e-mail glissée dans le lien : celle de quelqu'un, on ne la recopie pas.
  if (/(@|%40)[a-z0-9-]+\.[a-z]{2,}/i.test(raw)) return null;
  if (/^http:\/\//i.test(raw)) raw = `https://${raw.slice(7)}`;
  else if (!/^https:\/\//i.test(raw)) {
    if (!/^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}(\/.*)?$/i.test(raw)) return null;
    raw = `https://${raw}`;
  }
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || url.username || url.password || !url.hostname.includes('.')) return null;
  // « prenomhotmail.com » : la même adresse e-mail, écrite sans son arobase.
  if (/[a-z0-9](g|hot)mail\.[a-z]{2,3}$/i.test(url.hostname)) return null;
  return url.toString();
}

/** Le site écrit sur la carte, quelle que soit l'étiquette qui le porte ; la première adresse sûre gagne. */
export function websiteOf(tags: Readonly<Record<string, string>>): string | null {
  for (const key of ['website', 'contact:website', 'url', 'contact:url', 'website:fr']) {
    const site = safeWebsite(tags[key]);
    if (site) return site;
  }
  return null;
}

/** La page du menu, quand la carte la donne. */
export function menuOf(tags: Readonly<Record<string, string>>): string | null {
  return safeWebsite(tags['website:menu']) ?? safeWebsite(tags['menu:url']) ?? safeWebsite(tags['contact:menu']);
}

/** Chiens : seulement les trois valeurs claires de l'étiquette `dog` ; toute autre valeur est ignorée. */
function dogRuleOf(tags: Record<string, string>): DogRule | null {
  const value = tags.dog;
  return value === 'yes' || value === 'no' || value === 'leashed' ? value : null;
}

/** « 12 rue du Lac, Annecy » : ce qu'OpenStreetMap donne de l'adresse, sans rien compléter. */
function addressOf(tags: Record<string, string>): string {
  const street = [tags['addr:street'], tags['addr:housenumber']].filter(Boolean).join(' ');
  const city = (tags['addr:city'] ?? '').trim();
  return tidyAddress([street, city].filter(Boolean).join(', ')).slice(0, 120);
}

const LATIN = /[A-Za-z\u00c0-\u024f\u1e00-\u1eff]/;

/** Un nom que l'on peut lire : « Ichiran (一蘭) » quand la carte donne aussi l'écriture latine, sinon le nom tel quel. */
function readableName(tags: Record<string, string>): string {
  const own = tags.name ?? '';
  if (!own || LATIN.test(own)) return own;
  const latin = [tags['name:en'], tags.int_name, tags['name:latin'], tags['name:ja_rm'], tags['name:ja-Latn'], tags['name:ko-Latn'], tags['name:zh-Latn-pinyin']].find((one) => one && LATIN.test(one));
  return latin ? `${latin} (${own})` : own;
}

/**
 * Réponse Overpass → lieux (sans note : OpenStreetMap ne donne pas d'avis). Ignore le reste.
 * Un commerce utile sans nom est gardé (son enseigne sert de nom, sinon l'écran écrit son genre).
 */
export function placesFromOverpass(json: unknown, mode: OsmMode = 'places'): Place[] {
  const elements = (json as { elements?: unknown })?.elements;
  if (!Array.isArray(elements)) return [];
  const fresh = placeDeduper();
  const places: Place[] = [];
  for (const raw of elements as OverpassElement[]) {
    const tags = raw?.tags ?? {};
    const brand = brandOf(tags);
    const name = (tags['name:fr'] || readableName(tags) || (mode === 'daily' || mode === 'resort' ? (brand ?? '') : '')).trim().slice(0, 80);
    const latitude = raw?.lat ?? raw?.center?.lat;
    const longitude = raw?.lon ?? raw?.center?.lon;
    if ((!name && mode !== 'daily' && mode !== 'resort') || !isValidLatitude(latitude) || !isValidLongitude(longitude)) continue;
    const kind = kindFor(tags, mode);
    if (!name && mode === 'resort' && (!kind || !NAMELESS.includes(kind.topKind ?? kind.kind) || CLOSED_TO_ALL.includes(tags.access ?? ''))) continue;
    if (!kind || saysClosed(name, tags.opening_hours ?? '', kind.kind)) continue;
    const id = `osm:${raw.type}/${raw.id}`;
    // Un même lieu nommé deux fois (nœud et bâtiment) : on garde le premier.
    if (!fresh({ id, name, kind: kind.kind, latitude, longitude })) continue;
    const phone = phoneOf(tags);
    const website = websiteOf(tags);
    const menu = EATING_KINDS.includes(kind.kind) ? menuOf(tags) : null;
    const dogs = dogRuleOf(tags);
    places.push({
      id,
      city: null,
      name,
      kind: kind.kind,
      ...(kind.topKind ? { topKind: kind.topKind } : {}),
      themes: kind.themes,
      latitude,
      longitude,
      durationMin: DEFAULT_DURATION_BY_KIND[kind.kind],
      price: null,
      priceNote: '',
      hours: (tags.opening_hours ?? '').slice(0, 120),
      description: '',
      address: addressOf(tags),
      brand,
      ...(phone ? { phone } : {}),
      ...(website ? { website } : {}),
      ...(menu ? { menu } : {}),
      ...(mode === 'venues' ? { sports: sportsFromOsm(tags.sport), capacity: capacityFromOsm(tags.capacity) } : {}),
      escaleStars: null,
      bookingAdvised: false,
      source: 'osm',
      wikidata: wikidataIdOf(tags),
      commonsFile: commonsFileOf(tags),
      // Faits écrits sur la carte, rien de plus : absent = on ne sait pas.
      ...(tags.changing_table === 'yes' ? { changingTable: true } : {}),
      ...(dogs ? { dogs } : {}),
      ...accessOf(tags),
      ...(EATING_KINDS.includes(kind.kind) ? foodOf(tags) : {}),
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
