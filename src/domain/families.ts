/**
 * Explorer range tout en FAMILLES (« À voir », « Bien manger »…) : une question, de grandes images. Logique PURE.
 * L'ordre des lieux dans une famille est celui de `rankPlaces` ; aucun partenaire n'y passe devant.
 */
import { isCompanionFilter, type CompanionFilter } from './companions';
import { SNOW_KINDS, type Place, type PlaceKind, type RankedPlace } from './places';
import { fitsShelf, type ShelfKey } from './shelves';
import { isSkiSeason } from './skiResorts';
import type { FunTrade } from './trades';
import type { TripStyle } from './themeGroups';

export const FAMILIES = ['see', 'eat', 'nature', 'fun', 'out', 'relax', 'shop'] as const;
export type FamilyKey = (typeof FAMILIES)[number] | 'snow';

/** Ce qu'une grande image peut ouvrir : une famille, ce qui a une date, les goûts du gang, « avec un enfant », ou tout ce qui est autour. */
export type ExploreKey = FamilyKey | 'events' | 'gang' | 'all' | CompanionFilter;

const SHELVES_OF: Readonly<Record<FamilyKey, readonly ShelfKey[]>> = {
  see: ['see', 'odd', 'culture'],
  eat: ['eat'],
  nature: ['nature'],
  fun: ['family', 'thrills', 'snow'],
  out: ['evening'],
  relax: ['relax'],
  shop: ['shops'],
  snow: ['snow'],
};

/** Genres en plus de ceux des rayons : tout lieu proposé a sa famille (testé). */
const ALSO: Readonly<Partial<Record<FamilyKey, readonly PlaceKind[]>>> = {
  see: ['harbor'],
  nature: ['park', 'viewpoint', 'lake', 'beach', 'harbor', 'horseRiding', 'nordicSki', 'snowshoe', 'skiTour'],
  fun: ['escapeGame', 'arcade', 'guide', 'travelAgency'],
  relax: ['gym', 'library'],
  shop: ['skiShop', 'localShop'],
};

/** Où va chaque activité de station ; sans précision, avec « S'amuser ». */
const TRADES_IN: Readonly<Partial<Record<FamilyKey, readonly FunTrade[]>>> = {
  fun: ['sledcoaster', 'dogsled', 'snowmobile', 'bobsleigh', 'curling', 'ride', 'sportscentre', 'racket', 'archery', 'skatepark', 'bikepark', 'fishing', 'casino'],
  snow: ['dogsled', 'snowmobile', 'bobsleigh', 'sledcoaster'],
  out: ['nightclub', 'casino'],
  nature: ['refuge', 'fishing', 'bikepark'],
};

/** Un genre que son rayon prend mais que la famille laisse à une autre : on ne s'amuse pas chez un loueur de skis. */
const NOT: Readonly<Partial<Record<FamilyKey, readonly PlaceKind[]>>> = { see: ['library'], fun: ['skiShop'] };

export function inFamily(key: FamilyKey, place: Place): boolean {
  // Une AMAP livre ses abonnés du quartier : rien à y acheter en passant.
  if (NOT[key]?.includes(place.kind) || (place.kind === 'farmShop' && /^AMAP\b/i.test(place.name))) return false;
  if (place.kind === 'resortFun') return place.topKind ? (TRADES_IN[key]?.some((trade) => trade === place.topKind) ?? false) : key === 'fun';
  return SHELVES_OF[key].some((shelf) => fitsShelf(shelf, place)) || (ALSO[key]?.includes(place.kind) ?? false);
}

/** Genres rangés là faute de mieux : on ne part pas en voyage pour une salle de sport ou une bibliothèque universitaire. */
const LAST: Readonly<Partial<Record<FamilyKey, readonly PlaceKind[]>>> = { relax: ['gym', 'library'] };

/** Dehors et dans l'eau, ou dans les arbres : l'hiver, ce n'est pas ce qu'on propose d'abord. */
const COLD_LAST: readonly PlaceKind[] = ['waterSport', 'swimming', 'beach', 'adventurePark'];

/** De novembre à mars, au nord des tropiques (l'inverse au sud). Lieu ou date inconnus : non. */
export function isColdThere(center: { latitude: number } | null | undefined, startDate: string | null): boolean {
  if (!center || !startDate || Math.abs(center.latitude) < 38) return false;
  const month = Number(startDate.slice(5, 7));
  return center.latitude > 0 ? month >= 11 || month <= 3 : month >= 5 && month <= 9;
}

/** Les lieux d'une famille, dans l'ordre reçu ; `cold` : ceux de l'été derrière ; un genre de `LAST` passe derrière, sauf si quelqu'un du gang l'aime ou l'a choisi. */
export function placesInFamily(key: FamilyKey, ranked: readonly RankedPlace[], cold = false): RankedPlace[] {
  const list = ranked.filter(({ place }) => inFamily(key, place));
  const isLast = (entry: RankedPlace) => ((LAST[key]?.includes(entry.place.kind) ?? false) || (cold && COLD_LAST.includes(entry.place.kind))) && entry.likedBy.length + entry.wishedBy.length === 0;
  return [...list.filter((entry) => !isLast(entry)), ...list.filter(isLast)];
}

export const isExploreKey = (value: unknown): value is ExploreKey =>
  typeof value === 'string' && ((FAMILIES as readonly string[]).includes(value) || ['snow', 'events', 'gang', 'all'].includes(value) || isCompanionFilter(value));

export const isFamily = (key: ExploreKey): key is FamilyKey => key === 'snow' || (FAMILIES as readonly string[]).includes(key);

const FIRST: Readonly<Partial<Record<TripStyle, FamilyKey>>> = { beach: 'nature', boat: 'nature', trek: 'nature', bivouac: 'nature', festival: 'eat' };

/** La neige dans ce voyage : ce qu'on vient y faire, une idée parmi d'autres, ou rien. */
export type Snowy = 'first' | 'some' | 'none';

/** De décembre à avril, de juin à septembre au sud de l'équateur : la neige peut faire partie du voyage. */
export const inSnowMonths = isSkiSeason;

/** Ski ou station : devant. Ailleurs : en hiver, là où il y a des pistes et des traîneaux (pas pour une seule patinoire). */
export function snowyFor(style: TripStyle, resort: boolean, startDate: string, ranked: readonly RankedPlace[]): Snowy {
  if (style === 'ski' || resort) return 'first';
  return inSnowMonths(startDate, ranked[0]?.place.latitude) && ranked.filter(({ place }) => SNOW_KINDS.includes(place.kind) && place.kind !== 'iceRink').length >= 5 ? 'some' : 'none';
}

/** Les familles qui ont vraiment des lieux ici, la plus utile à ce voyage devant. */
export function familiesOf(ranked: readonly RankedPlace[], style: TripStyle, snowy: Snowy): FamilyKey[] {
  const first = snowy === 'first' ? 'snow' : FIRST[style];
  const all: FamilyKey[] = snowy === 'some' ? [...FAMILIES.slice(0, 3), 'snow', ...FAMILIES.slice(3)] : [...FAMILIES];
  return [...(first ? [first] : []), ...all.filter((key) => key !== first)].filter((key) => ranked.some(({ place }) => inFamily(key, place)));
}

/** Genres d'une liste, les plus nombreux d'abord : de quoi trier « À voir » en musées, monuments… Rien s'il n'y en a pas deux. */
export function kindsIn(ranked: readonly RankedPlace[], labelOf: (place: Place) => string, most = 8): { label: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const { place } of ranked) counts.set(labelOf(place), (counts.get(labelOf(place)) ?? 0) + 1);
  const list = [...counts].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count).slice(0, most);
  return list.length > 1 ? list : [];
}
