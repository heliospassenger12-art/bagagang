import type { InterestProfile } from './interests';
import { haversineMeters, type GeoPoint } from './itinerary';
import { rankPlaces, type Place, type PlaceKind, type RankedPlace } from './places';
import type { ID, InterestTheme } from './types';

/** Autour du logement : assez large pour toute une ville, les plus proches passant devant. */
export const SWIPE_RADIUS_KM = 15;
/** Un logement plus loin que cela du centre (autre étape d'un road trip) ne sert pas de repère. */
const LODGING_MAX_KM = 30;

export interface SwipeCenter {
  point: GeoPoint;
  /** Ce que l'écran dit : « autour de votre logement » ou « autour du centre ». */
  kind: 'lodging' | 'center';
}

/**
 * D'où l'on mesure les distances de « Ça vous tente ? » : le logement placé sur la carte (le mien d'abord), sinon
 * le centre de la destination. Le calcul se fait sur le téléphone : le point du logement n'est envoyé nulle part.
 */
export function swipeCenter(lodgings: readonly { ownerId: ID; point: GeoPoint }[], center: GeoPoint | null, userId: ID): SwipeCenter | null {
  const near = lodgings.filter((one) => !center || haversineMeters(one.point, center) <= LODGING_MAX_KM * 1000);
  const lodging = near.find((one) => one.ownerId === userId) ?? near[0];
  if (lodging) return { point: lodging.point, kind: 'lodging' };
  return center ? { point: center, kind: 'center' } : null;
}

/**
 * Idées à proposer : seulement celles de MES thèmes (`wide` : toutes), les plus proches du repère d'abord à
 * intérêt égal. Les goûts des autres et les coups de cœur continuent de jouer dans la note.
 * `kinds` : genres voulus par une envie d'événement (stade, théâtre, cinéma), même hors de mes thèmes ; ils comptent
 * alors comme un goût à moi, sinon les thèmes les repousseraient tout au bout du paquet.
 */
export function swipePool(
  places: readonly Place[],
  { themes, profiles, center, wide = false, kinds = [] }: { themes: readonly InterestTheme[]; kinds?: readonly PlaceKind[]; profiles: readonly InterestProfile[]; center: SwipeCenter | null; wide?: boolean },
): RankedPlace[] {
  const options = { profiles, anchor: center?.point ?? null, radiusKm: wide ? 500 : SWIPE_RADIUS_KM };
  if (wide || kinds.length === 0) return rankPlaces(places, { ...options, themes: wide ? [] : themes });
  const people = profiles.filter((profile) => profile.themes.length > 0).length;
  const mine = (place: Place) => place.themes.some((theme) => themes.includes(theme));
  const wanted = places.filter((place) => mine(place) || kinds.includes(place.kind));
  return rankPlaces(wanted, options)
    .map((entry) => (themes.length === 0 || mine(entry.place) ? entry : { ...entry, score: Math.min(100, entry.score + Math.round(55 / Math.max(1, people))) }))
    .sort((a, b) => b.score - a.score);
}

/** Nombre de cartes d'un paquet : assez pour choisir, pas assez pour se lasser. */
export const SWIPE_DECK_SIZE = 20;

export interface SwipeDeckOptions {
  /** Lieux déjà dans ses envies : on ne les repropose pas. */
  wishedIds: readonly string[];
  /** Lieux déjà passés sur ce téléphone. */
  skippedIds: readonly string[];
  /** Une carte se regarde : les lieux qui ont une photo passent d'abord. */
  hasPhoto: (entry: RankedPlace) => boolean;
  /** Pour compléter un paquet trop mince (petite ville) : photo encore à demander, ou carte avec l'icône du lieu. */
  canShow?: (entry: RankedPlace) => boolean;
  max?: number;
}

/**
 * Paquet de « Ça vous tente ? » : les lieux les mieux classés, ni déjà aimés ni déjà passés, ceux qui ont une photo
 * d'abord. L'ordre du classement est gardé.
 */
export function swipeDeck(ranked: readonly RankedPlace[], options: SwipeDeckOptions): RankedPlace[] {
  const seen = new Set([...options.wishedIds, ...options.skippedIds]);
  const max = options.max ?? SWIPE_DECK_SIZE;
  const deck: RankedPlace[] = [];
  for (const accept of [options.hasPhoto, options.canShow ?? (() => false)]) {
    for (const entry of ranked) {
      if (deck.length >= max) break;
      if (seen.has(entry.place.id) || !accept(entry)) continue;
      seen.add(entry.place.id);
      deck.push(entry);
    }
  }
  return deck;
}

/** Clé « ce voyage, cette personne » des lieux passés (gardés sur le téléphone). */
export function swipeKey(tripId: string, userId: string): string {
  return `${tripId}:${userId}`;
}

/** Les quatre réponses possibles à une carte. */
export type SwipeAction = 'like' | 'must' | 'maybe' | 'skip';

/**
 * Nombre d'incontournables permis par personne : un par jour de voyage (6 jours = 6). Ils peuvent tomber
 * le même jour dans le programme : la limite sert seulement à ce qu'un incontournable reste rare.
 */
export function mustQuota(tripDays: number): number {
  return Math.max(1, Math.floor(tripDays) || 1);
}

/** Incontournables encore disponibles pour cette personne. */
export function mustsLeft(wishes: readonly { must?: boolean }[], tripDays: number): number {
  return Math.max(0, mustQuota(tripDays) - wishes.filter((wish) => wish.must).length);
}
