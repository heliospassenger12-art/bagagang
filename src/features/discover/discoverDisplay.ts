/** Libellés, icônes et adresses de « Découvrir » (le domaine reste sans texte d'interface). */
import { catalogPlace } from '@/data/catalog';
import { skiResorts } from '@/data/ski';
import { accessNote } from '@/domain/access';
import { AROUND_ID } from '@/domain/aroundPlaces';
import type { Cuisine, Diet } from '@/domain/foodTags';
import { formatDistance } from '@/domain/itinerary';
import { atTown, placeFrom } from '@/domain/placeNames';
import { isEatingPlace, normalizeSearch, type Place, type PlaceKind, type PreciseKind, type PriceLevel, type RankedPlace } from '@/domain/places';
import { mountainAsResort, resortAsPlace } from '@/domain/resortStay';
import type { ShelfKey } from '@/domain/shelves';
import type { EventTaste } from '@/domain/themeGroups';
import type { ID, InterestTheme } from '@/domain/types';
import { isTrade, type Trade } from '@/domain/trades';
import { sacredKindOf, worshipKindOf } from '@/domain/worship';
import { t, type TKey } from '@/i18n';
import { findAroundPlace } from '@/services/aroundPlaces';
import { findSight } from '@/services/sights';
import { useOsmCache } from '@/services/discoverOsm';
import { tripCatalogPlace } from '@/services/tripCatalog';
import type { IconName, Tone } from '@/ui';

export const THEME_ICONS: Record<InterestTheme, IconName> = {
  museums: 'library-outline',
  monuments: 'business-outline',
  history: 'hourglass-outline',
  art: 'color-palette-outline',
  localFood: 'restaurant-outline',
  streetFood: 'fast-food-outline',
  cafes: 'cafe-outline',
  nightlife: 'wine-outline',
  shopping: 'bag-handle-outline',
  markets: 'basket-outline',
  nature: 'leaf-outline',
  beaches: 'umbrella-outline',
  water: 'boat-outline',
  viewpoints: 'telescope-outline',
  sport: 'bicycle-outline',
  family: 'happy-outline',
  funParks: 'balloon-outline',
  games: 'dice-outline',
  thrills: 'flash-outline',
  fitness: 'barbell-outline',
  snow: 'snow-outline',
  wellness: 'flower-outline',
  photo: 'camera-outline',
  localCulture: 'people-outline',
};

/** Couleur de chaque thème, répartie pour que deux tuiles voisines (à côté ou dessous) n'aient pas la même. */
export const THEME_TONES: Record<InterestTheme, Tone> = {
  monuments: 'warning',
  museums: 'primary',
  history: 'success',
  art: 'accent',
  localFood: 'warning',
  streetFood: 'accent',
  cafes: 'primary',
  markets: 'success',
  viewpoints: 'warning',
  nature: 'success',
  photo: 'accent',
  localCulture: 'accent',
  shopping: 'success',
  nightlife: 'accent',
  beaches: 'warning',
  water: 'primary',
  sport: 'success',
  family: 'primary',
  funParks: 'warning',
  games: 'accent',
  thrills: 'warning',
  wellness: 'primary',
  fitness: 'accent',
  snow: 'primary',
};

export const KIND_ICONS: Record<PlaceKind, IconName> = {
  monument: 'business-outline',
  museum: 'library-outline',
  church: 'home-outline',
  park: 'leaf-outline',
  viewpoint: 'telescope-outline',
  market: 'basket-outline',
  restaurant: 'restaurant-outline',
  pizzeria: 'pizza-outline',
  streetFood: 'fast-food-outline',
  gelateria: 'ice-cream-outline',
  cafe: 'cafe-outline',
  bar: 'wine-outline',
  neighborhood: 'map-outline',
  experience: 'sparkles-outline',
  shopping: 'bag-handle-outline',
  beach: 'umbrella-outline',
  waterSport: 'boat-outline',
  swimming: 'water-outline',
  lake: 'water-outline',
  harbor: 'boat-outline',
  themePark: 'balloon-outline',
  waterPark: 'water-outline',
  zoo: 'paw-outline',
  aquarium: 'fish-outline',
  bowling: 'bowling-ball-outline',
  miniGolf: 'golf-outline',
  escapeGame: 'extension-puzzle-outline',
  arcade: 'game-controller-outline',
  cinema: 'film-outline',
  theatre: 'ticket-outline',
  opera: 'musical-notes-outline',
  sleighRide: 'paw-outline',
  nordicSki: 'snow-outline',
  snowshoe: 'footsteps-outline',
  skiTour: 'trending-up-outline',
  iceSkating: 'snow-outline',
  snowPark: 'snow-outline',
  zipLine: 'swap-horizontal-outline',
  paragliding: 'cloud-outline',
  skydiving: 'airplane-outline',
  bungee: 'arrow-down-circle-outline',
  viaFerrata: 'trending-up-outline',
  adventurePark: 'leaf-outline',
  climbing: 'trending-up-outline',
  karting: 'speedometer-outline',
  playground: 'happy-outline',
  indoorPlay: 'happy-outline',
  dogPark: 'paw-outline',
  pool: 'water-outline',
  library: 'book-outline',
  artsCentre: 'color-palette-outline',
  horseRiding: 'ribbon-outline',
  winery: 'wine-outline',
  farmShop: 'nutrition-outline',
  golf: 'golf-outline',
  spa: 'rose-outline',
  themedShop: 'storefront-outline',
  gym: 'barbell-outline',
  iceRink: 'snow-outline',
  skiShop: 'pricetags-outline',
  skiSchool: 'school-outline',
  sledRun: 'trending-down-outline',
  stadium: 'trophy-outline',
  supermarket: 'cart-outline',
  grocery: 'basket-outline',
  bakery: 'storefront-outline',
  pharmacy: 'medkit-outline',
  vet: 'medkit-outline',
  petShop: 'paw-outline',
  adaptedToilets: 'accessibility-outline',
  medicalShop: 'bandage-outline',
  guide: 'compass-outline',
  travelAgency: 'briefcase-outline',
  localShop: 'storefront-outline',
  resortFun: 'sparkles-outline',
};

/** Boutiques et activités d'une station : une icône par métier. */
const TRADE_ICONS: Record<Trade, IconName> = {
  sportshop: 'pricetags-outline', bikeshop: 'bicycle-outline', supermarket: 'cart-outline', grocery: 'basket-outline', bakery: 'cafe-outline', butcher: 'restaurant-outline',
  cheese: 'nutrition-outline', deli: 'nutrition-outline', greengrocer: 'leaf-outline', winestore: 'wine-outline', sweets: 'ice-cream-outline', gifts: 'gift-outline', toys: 'happy-outline',
  clothes: 'shirt-outline', jewelry: 'diamond-outline', beauty: 'rose-outline', hairdresser: 'cut-outline', optician: 'glasses-outline', drugstore: 'medical-outline',
  pharmacy: 'medkit-outline', press: 'newspaper-outline', tobacco: 'storefront-outline', books: 'book-outline', florist: 'flower-outline', homeshop: 'home-outline',
  hardware: 'hammer-outline', electronics: 'phone-portrait-outline', photo: 'camera-outline', gallery: 'color-palette-outline', laundry: 'water-outline', passes: 'ticket-outline',
  touristoffice: 'information-circle-outline', postoffice: 'mail-outline', bank: 'card-outline', doctor: 'medkit-outline', hospital: 'medkit-outline', veterinary: 'medkit-outline',
  lockers: 'lock-closed-outline', sledcoaster: 'trending-down-outline', dogsled: 'paw-outline', snowmobile: 'snow-outline', bobsleigh: 'trending-down-outline', curling: 'disc-outline',
  ride: 'happy-outline', sportscentre: 'basketball-outline', racket: 'tennisball-outline', archery: 'disc-outline', skatepark: 'happy-outline', bikepark: 'bicycle-outline',
  fishing: 'fish-outline', nightclub: 'musical-notes-outline', casino: 'dice-outline', refuge: 'home-outline',
};

/** L'icône d'un lieu : celle de son métier quand on le connaît, sinon celle de son genre. */
export const placeIcon = (place: Pick<Place, 'kind' | 'topKind'>): IconName => (isTrade(place.topKind) ? TRADE_ICONS[place.topKind] : KIND_ICONS[place.kind]);

export const EVENT_TASTE_ICONS: Record<EventTaste, IconName> = {
  matches: 'trophy-outline',
  concerts: 'musical-notes-outline',
  festivals: 'sparkles-outline',
  shows: 'ticket-outline',
  cinema: 'film-outline',
};

export function eventTasteLabel(taste: EventTaste): string {
  return t(`discover.eventTastes.${taste}`);
}

export function themeLabel(theme: InterestTheme): string {
  return t(`discover.themes.${theme}` as TKey);
}

/** « Grande synagogue de Lyon » n'est pas une église : le nom le dit, sinon rien n'est deviné. */
function worshipLabel(name: string): string | null {
  const kind = worshipKindOf(name);
  return kind ? t(`discover.worship.${kind}` as TKey) : null;
}

/** Genre d'un lieu ; `topKind` est plus précis : « Cascade », pas « Point de vue » ; « Fromagerie », pas « Boutique ». */
export function kindLabel(kind: PlaceKind, topKind?: PreciseKind, name = ''): string {
  if (isTrade(topKind)) return t(`discover.trades.${topKind}` as TKey);
  if (topKind) {
    const said = topKind === 'sacred' ? sacredKindOf(name) : null;
    if (said) return said === 'church' ? t('discover.kinds.church') : t(`discover.worship.${said}` as TKey);
    return t(`discover.topKinds.${topKind}` as TKey);
  }
  return (kind === 'church' ? worshipLabel(name) : null) ?? t(`discover.kinds.${kind}` as TKey);
}

/** « Gratuit », « € », « €€ »… */
export function priceLabel(price: PriceLevel | null): string {
  if (price === null) return t('discover.price.unknown');
  if (price === 0) return t('discover.price.free');
  return t(`discover.price.level${price}` as TKey);
}

/** Prix lu à voix haute (« Petit prix » plutôt que « euro »). */
export function priceA11y(price: PriceLevel | null): string {
  if (price === null || price === 0) return priceLabel(price);
  return t(`discover.price.a11y${price}` as TKey);
}

/** 45 → « 45 min », 90 → « 1 h 30 », 120 → « 2 h » : d'un seul tenant, jamais « 1 » en bout de ligne. */
export function durationLabel(minutes: number | null): string {
  if (minutes === null || minutes <= 0) return '';
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest}\u00a0min`;
  return rest === 0 ? `${hours}\u00a0h` : `${hours}\u00a0h\u00a0${String(rest).padStart(2, '0')}`;
}

/** D'où part la distance écrite sous un lieu ; `town` : une région n'a pas de centre, on part d'une de ses villes. Absent : le point dit en tête de l'écran. */
export type AwayFrom = 'center' | 'me' | 'lodging' | { town: string };
/** En dessous, des mètres ne disent plus rien (« 0 m »). */
export const CLOSE_BY_M = 100;

/** « de Brest », « du Havre » */
export const fromTown = (town: string): string => placeFrom(atTown(town));

/** « 300 m du centre », « 38 km de Brest », « tout près » : on sait d'où, et ce n'est pas un temps de marche. */
export function awayLabel(meters: number, from?: AwayFrom): string {
  if (typeof from === 'object') return meters < CLOSE_BY_M ? atTown(from.town) : `${formatDistance(meters)} ${fromTown(from.town)}`;
  if (meters < CLOSE_BY_M) return t(from === 'center' ? 'discover.away.atCenter' : 'discover.away.close');
  const distance = formatDistance(meters);
  return from ? t(`discover.away.${from}`, { distance }) : distance;
}

/** Ce que regarde une liste : depuis où, et jusqu'où. */
export interface Reach {
  /** Le point choisi (`city` : la destination ; `me` : ma position) ; `null` : aucun. */
  anchor: { key: string; label: string } | null;
  from?: AwayFrom;
  placeName: string;
  /** La destination est une région, une île ou un pays. */
  wide: boolean;
  reachKm: number;
  /** Le rayon d'office depuis ce point. */
  usualKm: number;
}

/** En tête d'une liste : « Lyon · 30 km autour ». Une région entière : son nom suffit, puis « Bretagne · 3 km autour de Brest ». */
export function reachLabel({ anchor, from, placeName: place, wide, reachKm: km, usualKm }: Reach): string | undefined {
  if (!anchor) return place || undefined;
  if (anchor.key === 'me') return t('discover.screen.withinMe', { km });
  if (wide && anchor.key === 'city' && km === usualKm) return place;
  if (typeof from === 'object') return t('discover.screen.withinTown', { place, km, from: fromTown(from.town) });
  return t('discover.screen.within', { place: from === 'center' ? place : anchor.label, km });
}

/** La distance d'un lieu, si elle apprend quelque chose : Brest n'est pas « à Brest ». */
export function awayOf({ place, distanceMeters }: Pick<RankedPlace, 'place' | 'distanceMeters'>, from?: AwayFrom): string | null {
  if (distanceMeters === null || (typeof from === 'object' && from.town === place.name)) return null;
  return awayLabel(distanceMeters, from);
}

/** Ce que le genre du lieu dit déjà : « Pizzeria · Pizza » n'apprend rien. */
const SAID_BY_KIND: Partial<Record<PlaceKind, readonly Cuisine[]>> = { pizzeria: ['pizza'], gelateria: ['iceCream'], streetFood: ['sandwich'] };

/** « Français, fondue ou fromage » : la cuisine qu'OpenStreetMap écrit ; vide s'il n'en écrit pas. */
export function cuisineNames(cuisines: readonly Cuisine[], most: number): string {
  const names = cuisines.slice(0, most).map((one) => t(`discover.cuisines.${one}`));
  return names.map((name, index) => (index === 0 ? name : name.charAt(0).toLowerCase() + name.slice(1))).join(', ');
}

export const dietLabel = (diet: Diet): string => t(`discover.diets.names.${diet}`);

/** Sous le nom d'un lieu : son genre, son enseigne, où il est, sa cuisine ou le temps qu'on y passe, son prix.
 * `brief` (petite tuile) : pas de durée, et la cuisine à la place du mot « Restaurant ». */
export function placeLine(entry: Pick<RankedPlace, 'place' | 'distanceMeters'>, from?: AwayFrom, { brief = false }: { brief?: boolean } = {}): string[] {
  const { place } = entry;
  // Enseigne (« Basic-Fit ») : seulement si le nom ne la dit pas déjà.
  const brand = place.brand && !normalizeSearch(place.name).includes(normalizeSearch(place.brand)) ? place.brand : null;
  // Le temps d'un achat (« 10 min » à la boulangerie) ne sert à personne.
  const staying = brief || isEatingPlace(place) || (place.durationMin ?? 0) < 20 ? '' : durationLabel(place.durationMin);
  const food = place.label ? t(`discover.labelsShort.${place.label}`) : cuisineNames((place.cuisines ?? []).filter((one) => !SAID_BY_KIND[place.kind]?.includes(one)), 2);
  const foodFirst = brief && place.kind === 'restaurant' && !!food;
  return [
    foodFirst ? food : kindLabel(place.kind, place.topKind, place.name),
    brand,
    awayOf(entry, from),
    foodFirst ? null : food,
    staying ? t('discover.place.staying', { duration: staying }) : null,
    place.price !== null ? priceLabel(place.price) : null,
  ].filter((part): part is string => !!part);
}

/** « Léa », « Léa et Malik », « Léa, Malik et Chloé ». */
/** Accès en fauteuil : ce que la carte écrit, ou « à vérifier ». Jamais une supposition. */
export const accessLabel = (place: Pick<Place, 'wheelchair'>): string => t(`discover.place.access.${accessNote(place)}`);

export function joinNames(names: readonly string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} ${t('discover.and')} ${names[names.length - 1]}`;
}

/** « Camille et vous » : les autres d'abord, moi à la fin. */
export function namesWithMe(ids: readonly ID[], meId: ID, usersById: Readonly<Record<ID, { name: string }>>): string {
  const others = ids.filter((id) => id !== meId).map((id) => usersById[id]?.name ?? '?');
  return joinNames(ids.includes(meId) ? [...others, t('discover.group.andYou')] : others);
}

/** Ce qui fait proposer ce lieu : un incontournable, une envie, des goûts. `gangSize` : « tout le gang » ne se dit que s'ils y sont tous. */
export function reasonOf(
  { mustBy, wishedBy, likedBy }: Pick<RankedPlace, 'mustBy' | 'wishedBy' | 'likedBy'>,
  { meId, usersById, gangSize }: { meId: ID; usersById: Readonly<Record<ID, { name: string }>>; gangSize: number },
): string | null {
  const say = (ids: readonly ID[], mine: TKey, of: TKey) => (ids.length === 1 && ids[0] === meId ? t(mine) : t(of, { names: namesWithMe(ids, meId, usersById) }));
  if (mustBy.length > 0) return say(mustBy, 'discover.screen.mustMine', 'discover.screen.mustOf');
  if (wishedBy.length > 0) return say(wishedBy, 'discover.screen.wishMine', 'discover.screen.wishOf');
  if (likedBy.length === 0) return null;
  if (gangSize > 1 && likedBy.length >= gangSize) return t('discover.screen.tasteEveryone');
  return say(likedBy, 'discover.screen.tasteMine', 'discover.screen.tasteOf');
}

export function discoverPath(tripId: ID): string {
  return `/trip/${tripId}/discover`;
}

export const shelfLabel = (shelf: ShelfKey): string => t(`discover.shelves.${shelf}` as TKey);

/** « Proposition de séjour » : la suite quand l'app connaît peu d'idées ici. */
export function programPath(tripId: ID): string {
  return `/trip/${tripId}/wishes/organize`;
}

export function placePath(tripId: ID, placeId: string, from?: string): string {
  const base = `/trip/${tripId}/discover/place/${encodeURIComponent(placeId)}`;
  return from ? `${base}?from=${encodeURIComponent(from)}` : base;
}

/** « Ça vous tente ? » : les idées une par une. */
export function swipePath(tripId: ID): string {
  return `/trip/${tripId}/discover/swipe`;
}

/** L'étape « Envies » : les thèmes, puis `swipePath`. */
export function themesPath(tripId: ID): string {
  return `/trip/${tripId}/discover/interests?then=ideas`;
}

export function interestsPath(tripId: ID, welcome = false): string {
  return `/trip/${tripId}/discover/interests${welcome ? '?welcome=1' : ''}`;
}

export function groupPath(tripId: ID): string {
  return `/trip/${tripId}/discover/group`;
}

/** Lieu du catalogue, du catalogue du séjour, ou d'OpenStreetMap déjà trouvé (cache du téléphone). */
export function findPlace(id: string): Place | undefined {
  const fromCatalog = catalogPlace(id);
  if (fromCatalog) return fromCatalog;
  const fromAround = findAroundPlace(id) ?? findSight(id);
  const resort = id.startsWith(AROUND_ID) ? skiResorts().find((one) => one.id === id.slice(AROUND_ID.length)) : undefined;
  if (fromAround) return resort ? mountainAsResort(fromAround, new Set([resort.id])) : fromAround;
  if (resort) return resortAsPlace(resort);
  const fromStay = tripCatalogPlace(id);
  if (fromStay) return fromStay;
  for (const entry of Object.values(useOsmCache.getState().entries)) {
    const found = entry.places.find((place) => place.id === id);
    if (found) return found;
  }
  return undefined;
}
