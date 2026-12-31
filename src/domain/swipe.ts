import { INTEREST_THEMES, type InterestProfile } from './interests';
import { haversineMeters, type GeoPoint } from './itinerary';
import { EATING_KINDS, normalizeSearch, rankPlaces, type Place, type PlaceKind, type RankedPlace } from './places';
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
export function swipeCenter(lodgings: readonly { ownerId: ID; point: GeoPoint }[], center: GeoPoint | null, userId: ID, reachKm: number | null = null): SwipeCenter | null {
  const maxKm = Math.max(LODGING_MAX_KM, reachKm ?? 0);
  const near = lodgings.filter((one) => !center || haversineMeters(one.point, center) <= maxKm * 1000);
  const lodging = near.find((one) => one.ownerId === userId) ?? near[0];
  if (lodging) return { point: lodging.point, kind: 'lodging' };
  return center ? { point: center, kind: 'center' } : null;
}

/**
 * Idées à proposer : seulement celles de MES thèmes (`wide` : toutes), les plus proches du repère d'abord à
 * intérêt égal. Les goûts des autres et les coups de cœur continuent de jouer dans la note.
 * `kinds` : genres voulus par une envie d'événement (stade, théâtre, cinéma), même hors de mes thèmes ; ils comptent
 * alors comme un goût à moi, sinon les thèmes les repousseraient tout au bout du paquet.
 * `reachKm` : destination hors catalogue (une région entière), où l'on va plus loin que 15 km. `closeKm` : station de ski, où l'on reste tout près.
 */
export function swipePool(
  places: readonly Place[],
  { themes, profiles, center, wide = false, kinds = [], reachKm = null, closeKm = null }: { themes: readonly InterestTheme[]; kinds?: readonly PlaceKind[]; profiles: readonly InterestProfile[]; center: SwipeCenter | null; wide?: boolean; reachKm?: number | null; closeKm?: number | null },
): RankedPlace[] {
  const options = { profiles, anchor: center?.point ?? null, radiusKm: closeKm !== null && !wide ? closeKm : Math.max(wide ? 500 : SWIPE_RADIUS_KM, reachKm ?? 0) };
  if (wide || kinds.length === 0) return rankPlaces(places, { ...options, themes: wide ? [] : themes });
  const people = profiles.filter((profile) => profile.themes.length > 0).length;
  const mine = (place: Place) => place.themes.some((theme) => themes.includes(theme));
  const wanted = places.filter((place) => mine(place) || kinds.includes(place.kind));
  return rankPlaces(wanted, options)
    .map((entry) => (themes.length === 0 || mine(entry.place) ? entry : { ...entry, score: Math.min(100, entry.score + Math.round(55 / Math.max(1, people))) }))
    .sort((a, b) => b.score - a.score);
}

/**
 * Utiles aux habitants, pas des idées de voyage : l'épicerie de producteurs, l'AMAP, la bibliothèque de quartier. Une grande
 * bibliothèque (elle a sa fiche Wikidata) reste. Dans Explorer, tous restent, sauf l'AMAP.
 */
export function isEverydayPlace(place: Pick<Place, 'kind' | 'wikidata'>): boolean {
  return place.kind === 'farmShop' || (place.kind === 'library' && !place.wikidata);
}

/**
 * Restos, cafés et bars de chaîne (enseigne écrite par OpenStreetMap) : on les trouve partout, ce ne sont pas des idées de
 * voyage. À Lyon, le McDonald's arrivait en deuxième carte. Ils restent dans Explorer. Même nom sans enseigne écrite : pareil.
 */
export function withoutFoodChains(places: readonly Place[]): Place[] {
  const food = (place: Place) => EATING_KINDS.includes(place.kind);
  const chains = new Set(places.filter((place) => food(place) && place.brand).flatMap((place) => [normalizeSearch(place.brand!), normalizeSearch(place.name)]));
  return places.filter((place) => !food(place) || !(place.brand || (place.source === 'osm' && chains.has(normalizeSearch(place.name)))));
}

/** Nombre de cartes d'un paquet (demande du 29/12 : 100 au lieu de 20). */
export const SWIPE_DECK_SIZE = 100;

export interface SwipeDeckOptions {
  /** Lieux déjà dans ses envies : on ne les repropose pas. */
  wishedIds: readonly string[];
  /** Lieux déjà passés sur ce téléphone. */
  skippedIds: readonly string[];
  /** Une carte se regarde : les lieux qui ont une photo passent d'abord. */
  hasPhoto: (entry: RankedPlace) => boolean;
  /** Pour compléter un paquet trop mince (petite ville) : photo encore à demander, ou carte avec l'icône du lieu. */
  canShow?: (entry: RankedPlace) => boolean;
  /** En dernier recours, un thème CHOISI qui n'a plus rien d'autre (bars, restaurants…) : l'icône du lieu, sans photo. */
  iconOnly?: (entry: RankedPlace) => boolean;
  max?: number;
  /** MES thèmes et genres d'événements : chacun a ses cartes, à tour de rôle. Absent : tous les thèmes. */
  themes?: readonly InterestTheme[];
  kinds?: readonly PlaceKind[];
}

/** On ne descend pas plus bas dans un thème pour varier les genres : une adresse moyenne ne passe pas devant. */
const VARIETY_WINDOW = 40;

/**
 * Paquet de « Ça vous tente ? » : ni déjà aimés ni déjà passés, UN THÈME APRÈS L'AUTRE. Un parc va avec la nature, les
 * photos et la famille à la fois : au seul classement, les parcs prenaient tout le paquet (retour d'une testeuse, 25/12).
 * Dans un thème, le genre le moins vu passe devant, puis le classement ; une photo d'abord, sinon ce qu'on peut montrer.
 */
export function swipeDeck(ranked: readonly RankedPlace[], options: SwipeDeckOptions): RankedPlace[] {
  const seen = new Set([...options.wishedIds, ...options.skippedIds]);
  const max = options.max ?? SWIPE_DECK_SIZE;
  const kinds = options.kinds ?? [];
  const themes = options.themes && options.themes.length + kinds.length > 0 ? options.themes : INTEREST_THEMES;
  const fresh = ranked.filter((entry) => !seen.has(entry.place.id));
  const withPhoto = fresh.filter(options.hasPhoto);
  const others = options.canShow ? fresh.filter((entry) => !options.hasPhoto(entry) && options.canShow!(entry)) : [];
  const belongs = [...themes.map((theme) => ({ place }: RankedPlace) => place.themes.includes(theme)), ...kinds.map((kind) => ({ place }: RankedPlace) => place.kind === kind)];
  const icons = options.iconOnly ? fresh.filter((entry) => !options.hasPhoto(entry) && !options.canShow?.(entry) && options.iconOnly!(entry)) : [];
  const lanes = belongs.map((mine) => [withPhoto, others, icons].map((list) => list.filter(mine)));
  // À chaque tour, les thèmes qui ont de vraies photos parlent d'abord : la cathédrale ouvre le paquet, pas le dessin d'un resto.
  lanes.sort((a, b) => Number(b[0]!.length > 0) - Number(a[0]!.length > 0));
  // Un lieu sans aucun de ces thèmes (élargissement) garde sa place, en dernier.
  lanes.push([withPhoto, others].map((list) => list.filter((entry) => !belongs.some((mine) => mine(entry)))));

  const deck: RankedPlace[] = [];
  const shown = new Map<PlaceKind, number>();
  const next = (list: readonly RankedPlace[]): RankedPlace | undefined => {
    let best: RankedPlace | undefined;
    let looked = 0;
    for (const entry of list) {
      if (seen.has(entry.place.id)) continue;
      if (!best || (shown.get(entry.place.kind) ?? 0) < (shown.get(best.place.kind) ?? 0)) best = entry;
      looked += 1;
      if (looked >= VARIETY_WINDOW) break;
    }
    return best;
  };
  for (let found = true; found && deck.length < max; ) {
    found = false;
    for (const tiers of lanes) {
      if (deck.length >= max) break;
      const entry = tiers.reduce<RankedPlace | undefined>((found, list) => found ?? next(list), undefined);
      if (!entry) continue;
      seen.add(entry.place.id);
      shown.set(entry.place.kind, (shown.get(entry.place.kind) ?? 0) + 1);
      deck.push(entry);
      found = true;
    }
  }
  return deck;
}

/** Mes thèmes d'abord, puis les autres idées, des plus proches aux plus lointaines, jusqu'à remplir le paquet. */
export function fullSwipeDeck(mine: readonly RankedPlace[], others: readonly (readonly RankedPlace[])[], options: SwipeDeckOptions): RankedPlace[] {
  const max = options.max ?? SWIPE_DECK_SIZE;
  const deck = swipeDeck(mine, options);
  for (const pool of others) {
    if (deck.length >= max) break;
    const skippedIds = [...options.skippedIds, ...deck.map((entry) => entry.place.id)];
    deck.push(...swipeDeck(pool, { ...options, themes: undefined, kinds: undefined, skippedIds, max: max - deck.length }));
  }
  return deck;
}

/** Thèmes choisis pour lesquels aucun lieu n'est connu ici : on le dit à la fin, au lieu de laisser croire à un oubli. */
export function themesWithoutIdeas(ranked: readonly RankedPlace[], themes: readonly InterestTheme[]): InterestTheme[] {
  return themes.filter((theme) => !ranked.some(({ place }) => place.themes.includes(theme)));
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
