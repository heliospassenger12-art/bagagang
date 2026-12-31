/**
 * Un lieu d'Explorer envoyé dans la discussion : sa fiche voyage avec le message (scellée), pour s'ouvrir aussi sur un téléphone
 * qui n'a jamais chargé ce lieu. Elle vient alors d'un AUTRE téléphone : chaque champ est vérifié, comme avant de partir. Ni le
 * site web ni le numéro ne voyagent (inventés, ils passeraient pour ceux du lieu), ni la distance ou la position de qui l'envoie.
 *
 * Fichier PUR (aucun import React ni Expo).
 */
import { isAccess } from './access';
import { CUISINES, DIETS } from './foodTags';
import { normalizeThemes } from './interests';
import { isValidLatitude, isValidLongitude, roundCoordinate } from './itinerary';
import { commonsFileOf, wikidataIdOf } from './placePhotos';
import { isPlaceKind, type DogRule, type Place, type PriceLevel } from './places';
import { isSpectatorSport } from './sports';
import { isOddKind, isTopKind } from './tops';
import { isTrade } from './trades';
import type { ChatMessage, PlaceAttachment, WishPlace } from './types';

/** `rome-colosseum`, `osm:node/123` : ni espace, ni « % » (l'identifiant passe dans l'adresse de la fiche). */
const PLACE_ID = /^[^\s%\\<>]{1,120}$/;
const DOG_RULES: readonly DogRule[] = ['yes', 'no', 'leashed'];

const words = (value: unknown, max: number): string => (typeof value === 'string' ? value.trim().slice(0, max) : '');
const known = <T>(list: readonly T[], value: unknown): T[] => (Array.isArray(value) ? list.filter((one) => value.includes(one)) : []);
/** Nombre entier entre deux bornes, sinon `null`. */
const whole = (value: unknown, min: number, max: number): number | null =>
  typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max ? Math.round(value) : null;

/** Remet en forme un lieu, venu de l'écran ou d'un autre téléphone. `null` : il ne tient pas debout, on ne montre rien. */
export function readPlace(value: unknown): Place | null {
  if (typeof value !== 'object' || value === null) return null;
  const raw = value as Record<string, unknown>;
  const name = words(raw.name, 120);
  const { id, kind, latitude, longitude } = raw;
  if (typeof id !== 'string' || !PLACE_ID.test(id) || !name || !isPlaceKind(kind)) return null;
  if (!isValidLatitude(latitude) || !isValidLongitude(longitude)) return null;
  const place: Place = {
    id,
    city: words(raw.city, 80) || null,
    name,
    kind,
    themes: Array.isArray(raw.themes) ? normalizeThemes(raw.themes) : [],
    latitude: roundCoordinate(latitude),
    longitude: roundCoordinate(longitude),
    durationMin: whole(raw.durationMin, 1, 2880),
    price: whole(raw.price, 0, 3) as PriceLevel | null,
    priceNote: words(raw.priceNote, 120),
    hours: words(raw.hours, 200),
    description: words(raw.description, 1500),
    address: words(raw.address, 160),
    escaleStars: whole(raw.escaleStars, 1, 5) as Place['escaleStars'],
    bookingAdvised: raw.bookingAdvised === true,
    source: raw.source === 'catalog' ? 'catalog' : 'osm',
  };
  // Le reste n'est écrit que s'il est là : absent veut dire « on ne sait pas ».
  const brand = words(raw.brand, 80);
  const wikipedia = words(raw.wikipedia, 200);
  const wikidata = wikidataIdOf({ wikidata: words(raw.wikidata, 20) });
  const commonsFile = commonsFileOf({ wikimedia_commons: `File:${words(raw.commonsFile, 250)}` });
  const [capacity, fame] = [whole(raw.capacity, 1, 1_000_000), whole(raw.fame, 0, 1000)];
  const sports = Array.isArray(raw.sports) ? [...new Set(raw.sports.filter(isSpectatorSport))] : [];
  const [cuisines, diets] = [known(CUISINES, raw.cuisines), known(DIETS, raw.diets)];
  const near = words(raw.near, 160);
  if (near && !place.address) place.near = near;
  if (raw.label === 'bouchon' || raw.label === 'winstub') place.label = raw.label;
  if (brand) place.brand = brand;
  if (wikipedia) place.wikipedia = wikipedia;
  if (wikidata) place.wikidata = wikidata;
  if (commonsFile) place.commonsFile = commonsFile;
  if (capacity) place.capacity = capacity;
  if (fame) place.fame = fame;
  if (sports.length) place.sports = sports;
  if (cuisines.length) place.cuisines = cuisines;
  if (diets.length) place.diets = diets;
  if (isTopKind(raw.topKind) || isOddKind(raw.topKind) || isTrade(raw.topKind)) place.topKind = raw.topKind;
  if (typeof raw.odd === 'string') place.odd = words(raw.odd, 300);
  if (raw.changingTable === true) place.changingTable = true;
  if (DOG_RULES.includes(raw.dogs as DogRule)) place.dogs = raw.dogs as DogRule;
  if (isAccess(raw.wheelchair)) place.wheelchair = raw.wheelchair;
  if (raw.adaptedToilets === true) place.adaptedToilets = true;
  return place;
}

/** Le lieu porté par un message, s'il en porte un. */
export function placeIn(message: Pick<ChatMessage, 'kind' | 'attachment'> | null | undefined): PlaceAttachment | null {
  return message?.kind === 'attachment' && message.attachment?.type === 'place' ? message.attachment : null;
}

/** « 📍 Colisée ». */
export function placeTitle(place: Pick<Place, 'name'>): string {
  return `📍 ${place.name}`;
}

/** Le message du chat, tel qu'une ancienne version de l'app l'affiche : « 📍 Colisée · Piazza del Colosseo ». */
export function placeText(place: Pick<Place, 'name' | 'address'>): string {
  return [placeTitle(place), place.address].filter(Boolean).join(' · ');
}

/** Ce qu'une envie dit de son lieu : assez pour ouvrir sa fiche. `null` : envie d'une ancienne version, sans son genre. */
export function placeFromWish(wish: WishPlace): Place | null {
  return readPlace({ ...wish, id: wish.placeId, source: wish.placeId.startsWith('osm:') ? 'osm' : 'catalog' });
}
