/**
 * Idées pour une destination HORS catalogue (Laponie, Islande, Kiruna…) : les lieux les plus connus de la région ou du
 * pays, tirés des mêmes relevés que « Les tops » (docs/tops/autour.py). Logique pure : jamais de prix, d'horaires, ni d'adresse.
 */
import { normalizeDestination, destinationCityPart } from './destinations';
import { haversineMeters, type GeoPoint } from './itinerary';
import type { CommonsPhoto } from './placePhotos';
import type { Place, PlaceKind } from './places';
import type { TopKind, TopRow } from './tops';
import type { InterestTheme } from './types';

/** Ligne générée : le genre, puis la ligne des « tops ». */
export type AroundRow = readonly [kind: TopKind, ...row: TopRow];
/** Ville la plus connue d'une région ou d'un pays, et son point. */
export type AreaCenter = readonly [city: string, latitude: number, longitude: number];

/** Autour d'un lieu précis (Kiruna) : une bonne heure de route. Une région ou un pays se prend en entier. */
export const AROUND_KM = 100;

/** Endroit reconnu dans le texte : un pays (« IS ») ou une région (« FI:Laponie »). */
export interface AroundArea {
  key: string;
  country: string;
  center: GeoPoint;
}

/** Autres écritures, là où le nom français de la région ne suffit pas. */
const ALIASES: Readonly<Record<string, string>> = {
  'laponie finlandaise': 'FI:Laponie',
  lapland: 'FI:Laponie',
  'finnish lapland': 'FI:Laponie',
  lappi: 'FI:Laponie',
  // Nom de l'idée dans « Où partir ? ».
  'rovaniemi et la laponie': 'FI:Laponie',
  'laponie suedoise': 'SE:Norrbotten',
};

/**
 * Pays ou région écrits par la personne (« Laponie », « Islande », « Toscane, Italie »), sinon `null`. Le pays passe
 * avant une région du même nom ; une région au nom porté par plusieurs pays (« Centre ») n'est pas devinée.
 */
export function findArea(
  text: string,
  countries: Readonly<Record<string, readonly [name: string, ...rest: unknown[]]>>,
  centers: Readonly<Record<string, AreaCenter>>,
): AroundArea | null {
  const needle = destinationCityPart(text);
  if (needle.length < 3) return null;
  const at = (key: string): AroundArea | null => {
    const center = centers[key];
    return center ? { key, country: key.slice(0, 2), center: { latitude: center[1], longitude: center[2] } } : null;
  };
  if (ALIASES[needle]) return at(ALIASES[needle]);
  const country = Object.keys(countries).find((code) => normalizeDestination(countries[code][0]) === needle);
  if (country) return at(country);
  const regions = Object.keys(centers).filter((key) => key.length > 3 && normalizeDestination(key.slice(3)) === needle);
  return regions.length === 1 ? at(regions[0]) : null;
}

/** Pays à lire autour d'un point : ceux des régions les plus proches (Tromsø : la Norvège, et ses voisines). */
export function countriesNear(point: GeoPoint, centers: Readonly<Record<string, AreaCenter>>, max = 3): string[] {
  const near = Object.entries(centers)
    .filter(([key]) => key.length > 3)
    .map(([key, [, latitude, longitude]]) => ({ country: key.slice(0, 2), distance: haversineMeters(point, { latitude, longitude }) }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 6);
  return [...new Set(near.map((entry) => entry.country))].slice(0, max);
}

const SIGHTS: readonly InterestTheme[] = ['nature', 'viewpoints', 'photo'];
const HERITAGE: readonly InterestTheme[] = ['monuments', 'history'];
export const TOP_AS_PLACE: Partial<Record<TopKind, readonly [PlaceKind, readonly InterestTheme[]]>> = {
  nationalpark: ['park', SIGHTS],
  waterfall: ['viewpoint', SIGHTS],
  volcano: ['viewpoint', SIGHTS],
  canyon: ['viewpoint', SIGHTS],
  cave: ['viewpoint', ['nature', 'family']],
  glacier: ['viewpoint', [...SIGHTS, 'snow']],
  mountain: ['viewpoint', SIGHTS],
  lake: ['viewpoint', ['nature', 'water', 'photo']],
  island: ['viewpoint', ['nature', 'photo']],
  hotspring: ['viewpoint', ['nature', 'wellness']],
  garden: ['park', ['nature']],
  beach: ['beach', ['beaches', 'nature']],
  park: ['themePark', ['funParks', 'family']],
  museum: ['museum', ['museums', 'history']],
  castle: ['monument', [...HERITAGE, 'photo']],
  ruins: ['monument', HERITAGE],
  unesco: ['monument', HERITAGE],
  sacred: ['church', HERITAGE],
  village: ['neighborhood', ['localCulture', 'photo']],
  city: ['neighborhood', ['localCulture', 'photo']],
  market: ['market', ['markets', 'localFood']],
  train: ['experience', ['viewpoints', 'family']],
  ski: ['snowPark', ['snow', 'sport']],
  spa: ['spa', ['wellness']],
  theatre: ['theatre', ['localCulture', 'art']],
  lighthouse: ['viewpoint', ['viewpoints', 'photo']],
  // Un gratte-ciel se range dans « À voir », pas dans « Nature » (essai à Mexico, 01/01/2027).
  tower: ['monument', ['monuments', 'viewpoints', 'photo']],
};

/** Notoriété → étoiles : mêmes seuils que la sélection des villes (`stars_of` de docs/destinations/gen.py). */
export const starsOf = (fame: number): 2 | 3 | 4 | 5 => (fame >= 90 ? 5 : fame >= 55 ? 4 : fame >= 30 ? 3 : 2);

export interface AroundPlace {
  place: Place;
  areas: readonly string[];
  photo: 0 | CommonsPhoto;
}

export const AROUND_ID = 'top-';

export function aroundPlace(row: AroundRow): AroundPlace | null {
  const [topKind, id, name, town, where, latitude, longitude, fame, photo] = row;
  const known = TOP_AS_PLACE[topKind];
  if (!known) return null;
  return {
    areas: where.split('|'),
    photo,
    place: {
      id: `${AROUND_ID}${id}`,
      city: null,
      name,
      kind: known[0],
      topKind,
      themes: [...known[1]],
      durationMin: null,
      price: null,
      priceNote: '',
      hours: '',
      description: '',
      address: town,
      escaleStars: starsOf(fame),
      fame,
      bookingAdvised: false,
      source: 'catalog',
      wikidata: id,
      latitude,
      longitude,
    },
  };
}

/**
 * Les lieux d'une région ou d'un pays, sinon ceux à moins de `AROUND_KM` du point ; et jusqu'où ils vont (km). Autour d'une ville, une
 * AUTRE ville n'est pas une activité : Genève n'est pas « à ne pas manquer à Annecy ».
 */
export function placesAround(all: readonly AroundPlace[], area: AroundArea | null, center: GeoPoint, reach: Readonly<Record<string, number>> = {}): { places: Place[]; reachKm: number } {
  const ids = new Set<string>();
  const places: Place[] = [];
  let far = AROUND_KM;
  for (const { place, areas } of all) {
    const km = haversineMeters(center, place) / 1000;
    const inside = area ? areas.some((key) => key === area.key || (area.key.length === 2 && key.startsWith(area.key))) : km <= AROUND_KM;
    // L'île où l'on est ne se « visite » pas (`reach` : son étendue, en km).
    if (!inside || km < (reach[place.wikidata ?? ''] ?? 0) || ids.has(place.id) || (!area && place.topKind === 'city')) continue;
    ids.add(place.id);
    places.push(place);
    far = Math.max(far, Math.ceil(km));
  }
  return { places, reachKm: far };
}
