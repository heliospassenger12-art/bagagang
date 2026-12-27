/**
 * Lieux connus autour de n'importe quelle ville, avec une photo créditée : une case d'un degré par fichier (docs/villes/ranger.py).
 * Logique PURE. Jamais de prix, d'horaires ni d'adresse ; « connu » = nombre d'articles, pas un avis.
 */
import { AROUND_ID, starsOf, TOP_AS_PLACE } from './aroundPlaces';
import { haversineMeters, isValidLatitude, isValidLongitude, type GeoPoint } from './itinerary';
import type { CommonsPhoto } from './placePhotos';
import type { Place, PlaceKind } from './places';
import { isTopKind } from './tops';
import type { InterestTheme } from './types';

/** Autour d'une ville : une demi-heure à trois quarts d'heure de route. */
export const SIGHT_KM = 30;

/** Genres que « Les tops » n'ont pas, ou nomment moins bien. */
const MORE: Readonly<Record<string, readonly [PlaceKind, readonly InterestTheme[]]>> = {
  zoo: ['zoo', ['funParks', 'family']],
  aquarium: ['aquarium', ['funParks', 'family']],
  waterpark: ['waterPark', ['funParks', 'family', 'water']],
  park: ['themePark', ['funParks', 'family']],
  viewpoint: ['viewpoint', ['viewpoints', 'photo', 'nature']],
  cityPark: ['park', ['nature', 'family']],
  oldtown: ['neighborhood', ['localCulture', 'history', 'photo']],
  square: ['monument', ['monuments', 'photo']],
  bridge: ['monument', ['monuments', 'photo']],
  stadium: ['stadium', ['sport']],
  monument: ['monument', ['monuments', 'history']],
};

export interface Sight {
  place: Place;
  photo: CommonsPhoto;
}

/** Cases à lire autour d'un point : « 45_6 », et ses voisines si le cercle déborde. */
export function tilesAround({ latitude, longitude }: GeoPoint, km = SIGHT_KM): string[] {
  const north = km / 111;
  const east = km / (111 * Math.max(0.05, Math.cos((latitude * Math.PI) / 180)));
  const keys = new Set<string>();
  for (let lat = Math.floor(latitude - north); lat <= Math.floor(latitude + north); lat += 1)
    for (let lon = Math.floor(longitude - east); lon <= Math.floor(longitude + east); lon += 1) keys.add(`${lat}_${((((lon + 180) % 360) + 360) % 360) - 180}`);
  return [...keys];
}

const isPhoto = (value: unknown): value is CommonsPhoto =>
  Array.isArray(value) && value.length === 6 && value.slice(0, 4).every((part) => typeof part === 'string') && value.slice(4).every((part) => typeof part === 'number');

/** Relit une case ; une ligne abîmée ou d'un genre inconnu est sautée. */
export function readSights(json: unknown): Sight[] {
  if (!Array.isArray(json)) return [];
  return json.flatMap((row: unknown) => {
    if (!Array.isArray(row)) return [];
    const [code, id, name, latitude, longitude, fame, photo] = row as unknown[];
    if (typeof code !== 'string' || typeof id !== 'string' || !/^Q\d+$/.test(id) || typeof name !== 'string' || typeof fame !== 'number') return [];
    if (!isValidLatitude(latitude) || !isValidLongitude(longitude) || !isPhoto(photo)) return [];
    const topKind = !(code in MORE) && isTopKind(code) ? code : undefined;
    const known = MORE[code] ?? (topKind && TOP_AS_PLACE[topKind]);
    if (!known) return [];
    const place: Place = {
      id: `${AROUND_ID}${id}`,
      city: null,
      name,
      kind: known[0],
      ...(topKind ? { topKind } : null),
      themes: [...known[1]],
      durationMin: null,
      price: null,
      priceNote: '',
      hours: '',
      description: '',
      address: '',
      escaleStars: starsOf(fame),
      fame,
      bookingAdvised: false,
      source: 'catalog',
      wikidata: id,
      latitude,
      longitude,
    };
    return [{ place, photo }];
  });
}

/** Les lieux à moins de `km` du point, sans doublon. */
export function sightsNear(sights: readonly Sight[], center: GeoPoint, km = SIGHT_KM): Place[] {
  const ids = new Set<string>();
  return sights.flatMap(({ place }) => {
    if (ids.has(place.id) || haversineMeters(center, place) > km * 1000) return [];
    ids.add(place.id);
    return [place];
  });
}
