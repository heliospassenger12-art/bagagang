/**
 * « Les tops » : les lieux les plus connus d'un genre, dans une région, un pays ou un continent (100 au plus).
 * Logique pure. « Connu » = nombre de Wikipédia qui ont un article, jamais une note ni un avis.
 */
export const TOP_MAX = 100;

export type TopKind = 'beach' | 'park';

/** Ligne du fichier généré, écrite court. Chaîne vide = la source ne le dit pas. */
export type TopRow = readonly [
  id: string,
  name: string,
  town: string,
  country: string,
  region: string,
  latitude: number,
  longitude: number,
  fame: number,
  /** 1 : sa fiche Wikidata a une photo (chargée seulement à l'ouverture). */
  photo: 0 | 1,
  /** « fr:Titre de l'article », ou vide. */
  article: string,
  /** 1 : choisi pour le top d'Europe (liste validée à la main). */
  picked: 0 | 1,
];

export interface TopPlace {
  id: string;
  name: string;
  town: string | null;
  /** Code pays ISO à 2 lettres. */
  country: string;
  region: string | null;
  latitude: number;
  longitude: number;
  fame: number;
  hasPhoto: boolean;
  articleUrl: string | null;
  picked: boolean;
}

/** Où l'on regarde : toute l'Europe, un pays, ou une région de ce pays. */
export interface TopScope {
  country: string | null;
  region: string | null;
}

export const EUROPE_SCOPE: TopScope = { country: null, region: null };

export function decodeTop(row: TopRow): TopPlace {
  const [id, name, town, country, region, latitude, longitude, fame, photo, article, picked] = row;
  const [, lang, title] = /^([a-z]{2,3}):(.+)$/.exec(article) ?? [];
  return {
    id,
    name,
    town: town || null,
    country,
    region: region || null,
    latitude,
    longitude,
    fame,
    hasPhoto: photo === 1,
    articleUrl: lang && title ? `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}` : null,
    picked: picked === 1,
  };
}

/**
 * Le top d'un endroit, les plus connus d'abord. À égalité : ceux qui ont une photo, puis l'ordre alphabétique.
 * Europe : seulement la liste choisie à la main, quand il y en a une.
 */
export function topOf(places: readonly TopPlace[], scope: TopScope): TopPlace[] {
  const chosen = places.some((place) => place.picked);
  return places
    .filter((place) =>
      scope.country ? place.country === scope.country && (!scope.region || place.region === scope.region) : !chosen || place.picked,
    )
    .sort(
      (a, b) =>
        b.fame - a.fame || Number(b.hasPhoto) - Number(a.hasPhoto) || a.name.localeCompare(b.name, 'fr') || a.id.localeCompare(b.id),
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

function counted(values: readonly (string | null)[]): TopChoice[] {
  const counts = new Map<string, number>();
  for (const value of values) if (value) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts].map(([value, count]) => ({ value, count: Math.min(count, TOP_MAX) }));
}

/** Pays qui ont au moins un lieu (codes ISO), avec le nombre de lieux montrés. */
export function topCountries(places: readonly TopPlace[]): TopChoice[] {
  return counted(places.map((place) => place.country));
}

/** Régions d'un pays, par ordre alphabétique ; vide quand la source ne donne pas les régions. */
export function topRegions(places: readonly TopPlace[], country: string): TopChoice[] {
  return counted(places.filter((place) => place.country === country).map((place) => place.region)).sort((a, b) =>
    a.value.localeCompare(b.value, 'fr'),
  );
}
