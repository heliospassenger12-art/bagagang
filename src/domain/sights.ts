/**
 * Lieux connus autour de n'importe quelle ville, avec une photo créditée : une case d'un degré par fichier (docs/villes/ranger.py).
 * Logique PURE. Jamais de prix, d'horaires ni d'adresse ; « connu » = popularité mesurée (docs/popularite), pas un avis.
 */
import { decodeAccess } from './access';
import { AROUND_ID, starsOf, TOP_AS_PLACE } from './aroundPlaces';
import { haversineMeters, isValidLatitude, isValidLongitude, type GeoPoint } from './itinerary';
import type { CommonsPhoto } from './placePhotos';
import type { Place, PlaceKind } from './places';
import { isOddKind, isTopKind, type OddKind, type TopKind } from './tops';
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
  ghosttown: ['monument', ['history', 'photo']],
  tree: ['viewpoint', ['nature', 'photo']],
  rock: ['viewpoint', ['nature', 'viewpoints', 'photo']],
  nature: ['viewpoint', ['nature', 'viewpoints', 'photo']],
  cemetery: ['monument', ['history']],
  library: ['monument', ['history', 'localCulture']],
  mine: ['monument', ['history']],
  ship: ['monument', ['history', 'family']],
  art: ['monument', ['art', 'photo']],
  street: ['neighborhood', ['localCulture', 'photo']],
};

/** Le genre à écrire sur la carte quand il est plus parlant que « Monument » ou « Point de vue ». */
function preciseKind(code: string): TopKind | OddKind | undefined {
  if (isOddKind(code) || code === 'bridge') return code;
  return !(code in MORE) && isTopKind(code) ? code : undefined;
}

export interface Sight {
  place: Place;
  /** `null` : lieu connu sans photo libre ; l'écran met le dessin de son genre. */
  photo: CommonsPhoto | null;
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

/** Relit une ligne ; `null` si elle est abîmée ou d'un genre inconnu. `odd` : la petite phrase d'un lieu insolite, parfois vide (0 : pas insolite). `access` : `encodeAccess`. */
export function readSight(row: unknown): Sight | null {
  if (!Array.isArray(row)) return null;
  const [code, id, name, latitude, longitude, fame, photo, odd, access] = row as unknown[];
  if (typeof code !== 'string' || typeof id !== 'string' || !/^Q\d+$/.test(id) || typeof name !== 'string' || typeof fame !== 'number') return null;
  if (!isValidLatitude(latitude) || !isValidLongitude(longitude) || (photo !== 0 && !isPhoto(photo))) return null;
  const topKind = preciseKind(code);
  const known = MORE[code] ?? (isTopKind(code) ? TOP_AS_PLACE[code] : undefined);
  if (!known) return null;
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
    ...(typeof odd === 'string' ? { odd } : null),
    ...(typeof access === 'string' ? decodeAccess(access) : null),
  };
  return { place, photo: photo === 0 ? null : photo };
}

/** Relit une case. */
export function readSights(json: unknown): Sight[] {
  return Array.isArray(json) ? json.flatMap((row: unknown) => readSight(row) ?? []) : [];
}

/**
 * Les lieux à moins de `km` du point, sans doublon. `reach` : l'étendue des îles, en km, par identifiant Wikidata ;
 * l'île où l'on dort n'est pas une visite (« La Réunion » à La Réunion).
 */
export function sightsNear(sights: readonly Sight[], center: GeoPoint, reach: Readonly<Record<string, number>> = {}, km = SIGHT_KM): Place[] {
  const ids = new Set<string>();
  return sights.flatMap(({ place }) => {
    const away = haversineMeters(center, place) / 1000;
    if (ids.has(place.id) || away > km || away < (reach[place.wikidata ?? ''] ?? 0)) return [];
    ids.add(place.id);
    return [place];
  });
}
