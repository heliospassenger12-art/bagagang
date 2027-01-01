/**
 * « Les tops » : les lieux les plus connus d'un genre, dans une région, un pays, un continent ou le monde (100 au plus).
 * Logique pure. « Connu » = popularité mesurée (docs/popularite), jamais une note ni un avis.
 */
import { decodeCommonsPhoto, type CommonsPhoto, type PlacePhoto } from './placePhotos';

export const TOP_MAX = 100;

/** Les genres, rangés par famille, dans l'ordre de l'écran. */
export const TOP_GROUPS = [
  { key: 'nature', kinds: ['mountain', 'nationalpark', 'volcano', 'canyon', 'cave', 'glacier', 'garden'] },
  { key: 'water', kinds: ['beach', 'island', 'lake', 'waterfall', 'hotspring'] },
  { key: 'fun', kinds: ['hike', 'park', 'coaster', 'ski', 'train', 'spa', 'market'] },
  { key: 'heritage', kinds: ['unesco', 'castle', 'village', 'ruins', 'sacred', 'bridge', 'tower', 'lighthouse', 'spatown'] },
  { key: 'city', kinds: ['city', 'museum', 'theatre', 'stadium'] },
] as const;
export type TopGroup = (typeof TOP_GROUPS)[number]['key'];
export type TopKind = (typeof TOP_GROUPS)[number]['kinds'][number];
export const TOP_KINDS: readonly TopKind[] = TOP_GROUPS.flatMap((group): readonly TopKind[] => group.kinds);
export const isTopKind = (value: unknown): value is TopKind => (TOP_KINDS as readonly unknown[]).includes(value);

/**
 * Genres précis que « Les tops » n'ont pas : ceux des lieux insolites (docs/villes/insolites.py), et la place d'une ville.
 */
export const ODD_KINDS = ['ghosttown', 'tree', 'rock', 'nature', 'cemetery', 'library', 'mine', 'ship', 'art', 'street', 'square'] as const;
export type OddKind = (typeof ODD_KINDS)[number];
export const isOddKind = (value: unknown): value is OddKind => (ODD_KINDS as readonly unknown[]).includes(value);

export type Continent = 'EU' | 'AF' | 'AS' | 'NA' | 'SA' | 'OC';
export const CONTINENTS: readonly Continent[] = ['EU', 'AF', 'AS', 'NA', 'SA', 'OC'];

/** Ligne du fichier généré, écrite court. Chaîne vide = la source ne le dit pas. */
export type TopRow = readonly [
  id: string,
  name: string,
  town: string,
  /** « FR:Corse » ; plusieurs pays ou régions pour un long sentier : « FR:Occitanie|ES:Aragon ». */
  where: string,
  /** 0 et 0 : point inconnu. */
  latitude: number,
  longitude: number,
  fame: number,
  /** 0 : pas de photo sûre (sans auteur ou sans licence libre, elle n'est pas montrée). */
  photo: 0 | CommonsPhoto,
  /** « fr:Titre de l'article », ou vide. */
  article: string,
  /**
   * 1 : choisi pour le top d'Europe (liste validée à la main).
   * 2 : pareil, mais absent du top du monde (montagne, lac… : relevés en Europe seulement, la comparaison serait faussée).
   */
  picked: 0 | 1 | 2,
];

export interface TopArea {
  /** Code pays ISO à 2 lettres. */
  country: string;
  region: string | null;
  continent: Continent | null;
}

export interface TopPlace {
  id: string;
  name: string;
  town: string | null;
  areas: readonly TopArea[];
  point: { latitude: number; longitude: number } | null;
  fame: number;
  photo: PlacePhoto | null;
  articleUrl: string | null;
  picked: boolean;
  inWorld: boolean;
}

/** Pays (code ISO) → nom français et continent ; `regions` : terres d'outre-mer, sur un autre continent que leur pays. */
export interface TopAtlas {
  countries: Readonly<Record<string, readonly [name: string, continent: Continent]>>;
  regions: Readonly<Record<string, Continent>>;
}

/** Où l'on regarde : le monde, un continent, un pays, une région. Chaque niveau garde ceux du dessus. */
export interface TopScope {
  continent: Continent | null;
  country: string | null;
  region: string | null;
}

export const WORLD_SCOPE: TopScope = { continent: null, country: null, region: null };
export const EUROPE_SCOPE: TopScope = { continent: 'EU', country: null, region: null };

export function decodeTop(row: TopRow, atlas: TopAtlas): TopPlace {
  const [id, name, town, where, latitude, longitude, fame, photo, article, picked] = row;
  const [, lang, title] = /^([a-z]{2,3}):(.+)$/.exec(article) ?? [];
  return {
    id,
    name,
    town: town || null,
    // Sans région : un territoire que l'atlas ne range nulle part (île Bouvet). Il reste dans le top du monde.
    areas: where.split('|').filter(Boolean).map((area) => {
      const country = area.slice(0, 2);
      const region = area.slice(3) || null;
      return { country, region, continent: atlas.regions[area] ?? atlas.countries[country]?.[1] ?? null };
    }),
    point: latitude === 0 && longitude === 0 ? null : { latitude, longitude },
    fame,
    photo: photo ? decodeCommonsPhoto(photo) : null,
    articleUrl: lang && title ? `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}` : null,
    picked: picked !== 0,
    inWorld: picked !== 2,
  };
}

function isIn(area: TopArea, scope: TopScope): boolean {
  if (scope.country) return area.country === scope.country && (!scope.region || area.region === scope.region);
  return !scope.continent || area.continent === scope.continent;
}

/**
 * Le top d'un endroit, les plus connus d'abord. À égalité : ceux qui ont une photo, puis l'ordre alphabétique.
 * Europe : seulement la liste choisie à la main, quand il y en a une.
 */
export function topOf(places: readonly TopPlace[], scope: TopScope): TopPlace[] {
  const world = !scope.continent && !scope.country;
  const chosen = scope.continent === 'EU' && !scope.country && places.some((place) => place.picked);
  return places
    .filter((place) => (world ? place.inWorld : chosen ? place.picked : place.areas.some((area) => isIn(area, scope))))
    .sort(
      (a, b) =>
        b.fame - a.fame || Number(!!b.photo) - Number(!!a.photo) || a.name.localeCompare(b.name, 'fr') || a.id.localeCompare(b.id),
    )
    .slice(0, TOP_MAX);
}

/** Destination d'un nouveau voyage : la commune, sinon le nom du lieu sans sa précision entre parenthèses. */
export function topDestination(place: Pick<TopPlace, 'name' | 'town'>): string {
  return place.town ?? place.name.replace(/\s*\([^)]*\)/g, '').trim();
}

export interface TopChoice {
  value: string;
  count: number;
}

/** Ce qu'on peut choisir juste en dessous d'un endroit (continents, pays, régions), avec le nombre de lieux montrés. */
export function topChoices(places: readonly TopPlace[], scope: TopScope): TopChoice[] {
  if (scope.region) return [];
  const counts = new Map<string, number>();
  for (const place of places) {
    const values = new Set<string>();
    for (const area of place.areas) {
      const value = scope.country ? area.region : scope.continent ? area.country : area.continent;
      if (value && isIn(area, scope)) values.add(value);
    }
    for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return [...counts].map(([value, count]) => ({ value, count: Math.min(count, TOP_MAX) }));
}

/** L'endroit le plus proche qui a au moins un lieu, en remontant : région → pays → continent → monde. */
export function widenScope(places: readonly TopPlace[], scope: TopScope): TopScope {
  const steps: TopScope[] = [scope, { ...scope, region: null }, { ...scope, country: null, region: null }];
  return steps.find((step) => topOf(places, step).length > 0) ?? WORLD_SCOPE;
}
