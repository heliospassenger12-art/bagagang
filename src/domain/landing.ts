/**
 * « Lancez l'avion ! » (« Idées de voyage ») : où il se pose, et les mondes qu'il survole avant. Logique PURE.
 * Un monde = une affiche dessinée de « Où partir ? » (`envieColors`).
 */
import type { PlacePhoto } from './placePhotos';
import type { Place } from './places';

export type World = 'cartes-postales' | 'mer' | 'montagne' | 'grand-nord' | 'villes' | 'iles' | 'histoire' | 'nature' | 'vignobles' | 'hors-sentiers';
export const WORLDS: readonly World[] = ['mer', 'villes', 'montagne', 'iles', 'histoire', 'nature', 'cartes-postales', 'grand-nord', 'vignobles', 'hors-sentiers'];

export interface Landing {
  id: string;
  name: string;
  /** Pays, en toutes lettres. */
  land: string;
  /** Une phrase courte : ce qu'on y trouve. */
  line: string;
  photo: PlacePhoto;
  world: World;
}

const WORLD_OF: Readonly<Record<string, World>> = {
  mountain: 'montagne', volcano: 'montagne', glacier: 'montagne', hike: 'montagne', ski: 'montagne',
  nationalpark: 'nature', lake: 'nature', waterfall: 'nature', garden: 'nature', hotspring: 'nature', tree: 'nature', nature: 'nature', viewpoint: 'nature', park: 'nature',
  canyon: 'hors-sentiers', cave: 'hors-sentiers', rock: 'hors-sentiers', ghosttown: 'hors-sentiers',
  island: 'iles',
  beach: 'mer', lighthouse: 'mer', ship: 'mer',
  village: 'cartes-postales', spatown: 'cartes-postales',
  tower: 'villes', city: 'villes', museum: 'villes', theatre: 'villes', stadium: 'villes', square: 'villes', street: 'villes', neighborhood: 'villes', art: 'villes', library: 'villes', train: 'villes', zoo: 'villes', aquarium: 'villes', themePark: 'villes',
};
/** Au-dessus, c'est le Grand Nord, quel que soit le lieu. */
const NORTH = 62;

export function worldOf({ topKind, kind, latitude }: Pick<Place, 'topKind' | 'kind' | 'latitude'>): World {
  if (latitude >= NORTH) return 'grand-nord';
  return WORLD_OF[topKind ?? kind] ?? 'histoire';
}

/**
 * Pays en guerre ou en crise : ils restent dans les listes, mais l'avion n'y envoie personne au hasard.
 * Choix de prudence de BagaGang, pas une liste officielle : les conseils aux voyageurs sont sur la page de chaque pays.
 */
const NOT_BY_CHANCE = new Set(['AF', 'BY', 'BF', 'CD', 'CF', 'ER', 'HT', 'IL', 'IQ', 'IR', 'KP', 'LB', 'LY', 'ML', 'MM', 'NE', 'PS', 'RU', 'SD', 'SO', 'SS', 'SY', 'UA', 'VE', 'YE']);
const NOT_A_TRIP = new Set(['cemetery', 'mine', 'ghosttown']);
/** Une statue ou une rue insolite ne fait pas un voyage à elle seule : parmi les insolites, seulement les grands paysages. */
const ODD_BUT_GRAND = new Set(['cave', 'rock', 'nature', 'island', 'volcano', 'mountain', 'lake', 'canyon', 'waterfall', 'hotspring', 'glacier', 'beach', 'castle']);

/** Un lieu où l'on peut envoyer quelqu'un par surprise, avec une vraie photo (une image de satellite ne fait pas rêver). */
export function isGoodSurprise({ topKind = '', odd }: { topKind?: string; odd?: string }, country: string, author = ''): boolean {
  return !NOT_BY_CHANCE.has(country) && !NOT_A_TRIP.has(topKind) && (!odd || ODD_BUT_GRAND.has(topKind)) && !/NASA|ESA|Sentinel|Landsat/.test(author);
}

/** Un tirage : jamais deux fois le même tant qu'il en reste. `null` : rien à tirer. */
export function drawLanding<T extends { id: string }>(pool: readonly T[], seen: ReadonlySet<string>, random: () => number = Math.random): T | null {
  const fresh = pool.filter(({ id }) => !seen.has(id));
  const from = fresh.length > 0 ? fresh : pool;
  return from[Math.min(from.length - 1, Math.floor(random() * from.length))] ?? null;
}

/** Les mondes traversés, celui de l'arrivée compris : jamais deux fois le même de suite. */
export function flightOver(from: World, to: World, between = 4, random: () => number = Math.random): World[] {
  const others = WORLDS.filter((world) => world !== from && world !== to);
  for (let index = others.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [others[index], others[other]] = [others[other]!, others[index]!];
  }
  return [...others.slice(0, between), to];
}
