import type { RankedPlace } from './places';

/** Nombre de cartes d'un paquet : assez pour choisir, pas assez pour se lasser. */
export const SWIPE_DECK_SIZE = 20;

export interface SwipeDeckOptions {
  /** Lieux déjà dans ses envies : on ne les repropose pas. */
  wishedIds: readonly string[];
  /** Lieux déjà passés sur ce téléphone. */
  skippedIds: readonly string[];
  /** Une carte se regarde : seuls les lieux qui ont une photo entrent dans le paquet. */
  hasPhoto: (entry: RankedPlace) => boolean;
  max?: number;
}

/**
 * Paquet de « Ça vous tente ? » : les lieux les mieux classés, avec photo, ni déjà aimés ni déjà passés.
 * L'ordre du classement est gardé.
 */
export function swipeDeck(ranked: readonly RankedPlace[], options: SwipeDeckOptions): RankedPlace[] {
  const seen = new Set([...options.wishedIds, ...options.skippedIds]);
  const max = options.max ?? SWIPE_DECK_SIZE;
  const deck: RankedPlace[] = [];
  for (const entry of ranked) {
    if (deck.length >= max) break;
    if (seen.has(entry.place.id) || !options.hasPhoto(entry)) continue;
    seen.add(entry.place.id);
    deck.push(entry);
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
