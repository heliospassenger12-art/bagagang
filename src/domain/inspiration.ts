/**
 * « Où partir ? » : des idées de destinations pour ceux qui ne savent pas encore où aller,
 * rangées par envie (Grand Nord, îles, montagne…). Les destinations aimées (« Ça me tente ») sont
 * gardées sur le téléphone seulement. Logique PURE, testée dans inspiration.test.ts.
 */
import type { PlacePhoto } from './placePhotos';

export interface InspirationDestination {
  id: string;
  name: string;
  /** Pays, en toutes lettres. */
  country: string;
  /** Une phrase courte : ce qu'on y trouve. */
  pitch: string;
  /** Photo libre (Wikimedia Commons, créditée) ; `null` = icône. */
  photo: PlacePhoto | null;
}

export interface InspirationTheme {
  key: string;
  title: string;
  /** Nom d'icône (Ionicons). */
  icon: string;
  cover: PlacePhoto | null;
  destinations: readonly InspirationDestination[];
}

export function findInspirationTheme(themes: readonly InspirationTheme[], key: string | undefined): InspirationTheme | null {
  return themes.find((theme) => theme.key === key) ?? null;
}

export function findInspiration(themes: readonly InspirationTheme[], id: string): InspirationDestination | null {
  for (const theme of themes) {
    const found = theme.destinations.find((destination) => destination.id === id);
    if (found) return found;
  }
  return null;
}

/** Paquet d'une envie : ses destinations dans l'ordre, sans celles déjà aimées. */
export function inspirationDeck(theme: InspirationTheme, likedIds: readonly string[]): InspirationDestination[] {
  return theme.destinations.filter((destination) => !likedIds.includes(destination.id));
}

/** « Mes idées de voyage » : les destinations aimées, la plus récente d'abord ; un identifiant inconnu est ignoré. */
export function likedInspirations(themes: readonly InspirationTheme[], likedIds: readonly string[]): InspirationDestination[] {
  const list: InspirationDestination[] = [];
  for (const id of [...likedIds].reverse()) {
    const found = findInspiration(themes, id);
    if (found && !list.includes(found)) list.push(found);
  }
  return list;
}

/** Ajoute ou retire une destination des idées, sans doublon. */
export function withInspiration(likedIds: readonly string[], id: string, liked: boolean): string[] {
  const rest = likedIds.filter((value) => value !== id);
  return liked ? [...rest, id] : rest;
}

/** Combien de destinations d'une envie sont déjà dans mes idées. */
export function likedCount(theme: InspirationTheme, likedIds: readonly string[]): number {
  return theme.destinations.filter((destination) => likedIds.includes(destination.id)).length;
}
