/** Libellés, icônes et adresses de « Découvrir » (le domaine reste sans texte d'interface). */
import { catalogPlace } from '@/data/catalog';
import type { PlaceKind, Place, PriceLevel } from '@/domain/places';
import type { ShelfKey } from '@/domain/shelves';
import type { EventTaste } from '@/domain/themeGroups';
import type { ID, InterestTheme } from '@/domain/types';
import type { OddKind, TopKind } from '@/domain/tops';
import { worshipKindOf } from '@/domain/worship';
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
  guide: 'compass-outline',
  travelAgency: 'briefcase-outline',
};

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

/** Genre d'un lieu ; `topKind` (destination hors catalogue) est plus précis : « Cascade », pas « Point de vue ». */
export function kindLabel(kind: PlaceKind, topKind?: TopKind | OddKind, name = ''): string {
  if (topKind) return t(`discover.topKinds.${topKind}` as TKey);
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

/** 45 → « 45 min », 90 → « 1 h 30 », 120 → « 2 h ». */
export function durationLabel(minutes: number | null): string {
  if (minutes === null || minutes <= 0) return '';
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} h` : `${hours} h ${String(rest).padStart(2, '0')}`;
}

/** « Léa », « Léa et Malik », « Léa, Malik et Chloé ». */
export function joinNames(names: readonly string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} ${t('discover.and')} ${names[names.length - 1]}`;
}

export function discoverPath(tripId: ID, around?: string): string {
  return around ? `/trip/${tripId}/discover?around=${encodeURIComponent(around)}` : `/trip/${tripId}/discover`;
}

/** Explorer, volet « Agenda » (le numéro change à chaque appel : l'onglet, déjà ouvert, y revient bien). */
export function agendaPath(tripId: ID): string {
  return `/trip/${tripId}/discover?panel=agenda-${Date.now()}`;
}

/** Explorer ouvert sur un rayon (« Bien manger ») ; même numéro changeant. */
export function shelfPath(tripId: ID, shelf: ShelfKey): string {
  return `/trip/${tripId}/discover?panel=rayon-${shelf}-${Date.now()}`;
}

export const SHELF_LOOKS: Readonly<Record<ShelfKey, { icon: IconName; tone: Tone }>> = {
  see: { icon: 'star', tone: 'accent' },
  odd: { icon: 'sparkles', tone: 'primary' },
  nature: { icon: 'leaf', tone: 'success' },
  eat: { icon: 'restaurant', tone: 'warning' },
  thrills: { icon: 'flash', tone: 'accent' },
  family: { icon: 'balloon', tone: 'primary' },
  culture: { icon: 'business', tone: 'warning' },
  snow: { icon: 'snow', tone: 'primary' },
  evening: { icon: 'wine', tone: 'accent' },
  relax: { icon: 'flower', tone: 'success' },
  shops: { icon: 'bag-handle', tone: 'primary' },
};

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
  if (fromAround) return fromAround;
  const fromStay = tripCatalogPlace(id);
  if (fromStay) return fromStay;
  for (const entry of Object.values(useOsmCache.getState().entries)) {
    const found = entry.places.find((place) => place.id === id);
    if (found) return found;
  }
  return undefined;
}
