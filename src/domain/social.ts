/**
 * Partage vers les réseaux sociaux : formats prêts à publier, recadrage
 * centré et légende pré-remplie (toujours modifiable par l'utilisateur).
 */
import { formatTripDates } from './oneWay';
import type { Trip, TripType } from './types';
import { shortPlaceName } from './placeNames';
import { mainDestination, routeLabel } from './roadTrip';

export type SocialFormatId = 'original' | '1:1' | '4:5' | '9:16';

export interface SocialFormat {
  id: SocialFormatId;
  label: string;
  /** Largeur / hauteur. `null` = pas de recadrage. */
  ratio: number | null;
  width: number | null;
  height: number | null;
  hint: string;
}

export const SOCIAL_FORMATS: SocialFormat[] = [
  { id: 'original', label: 'Original', ratio: null, width: null, height: null, hint: 'Sans recadrage' },
  { id: '1:1', label: 'Carré 1:1', ratio: 1, width: 1080, height: 1080, hint: 'Publication Instagram, Facebook' },
  { id: '4:5', label: 'Portrait 4:5', ratio: 4 / 5, width: 1080, height: 1350, hint: 'Publication Instagram plein écran' },
  { id: '9:16', label: 'Vertical 9:16', ratio: 9 / 16, width: 1080, height: 1920, hint: 'Story, Reels, TikTok, Snapchat' },
];

export function getSocialFormat(id: SocialFormatId): SocialFormat {
  return SOCIAL_FORMATS.find((format) => format.id === id) ?? SOCIAL_FORMATS[0];
}

/** Un carrousel Instagram accepte 10 photos au maximum. */
export const MAX_CAROUSEL = 10;

export interface CropRect {
  originX: number;
  originY: number;
  width: number;
  height: number;
}

/**
 * Plus grand rectangle au bon format, centré dans l'image.
 * `ratio` = largeur / hauteur (1 pour un carré, 0,8 pour 4:5, 0,5625 pour 9:16).
 * Le résultat est en pixels entiers et ne dépasse jamais l'image.
 */
export function computeCenterCrop(srcWidth: number, srcHeight: number, ratio: number): CropRect {
  const sourceWidth = Math.max(1, Math.floor(srcWidth));
  const sourceHeight = Math.max(1, Math.floor(srcHeight));
  if (!Number.isFinite(ratio) || ratio <= 0) {
    return { originX: 0, originY: 0, width: sourceWidth, height: sourceHeight };
  }
  let width = sourceWidth;
  let height = sourceHeight;
  if (sourceWidth / sourceHeight > ratio) {
    // Image trop large : on coupe les côtés.
    width = Math.min(sourceWidth, Math.max(1, Math.round(sourceHeight * ratio)));
  } else {
    // Image trop haute : on coupe le haut et le bas.
    height = Math.min(sourceHeight, Math.max(1, Math.round(sourceWidth / ratio)));
  }
  return {
    originX: Math.floor((sourceWidth - width) / 2),
    originY: Math.floor((sourceHeight - height) / 2),
    width,
    height,
  };
}

/** « Côte d'Azur » → « #CoteDAzur ». Renvoie une chaîne vide s'il ne reste rien. */
export function hashtagify(text: string): string {
  const words = text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1));
  return words.length > 0 ? `#${words.join('')}` : '';
}

const TYPE_HASHTAG: Record<TripType, string> = {
  beach: '#Plage',
  boat: '#Bateau',
  trek: '#Rando',
  ski: '#Ski',
  city: '#CityTrip',
  weekend: '#WeekEnd',
  other: '',
};

/** Hashtags proposés : destination, type de voyage, puis des classiques. */
export function buildHashtags(trip: Pick<Trip, 'destination' | 'type'>, albumName?: string): string[] {
  const tags = [hashtagify(shortPlaceName(mainDestination(trip.destination)))];
  // Un nom d'album court et sans chiffre fait un bon hashtag (« Plage »), pas « Jour 1 – Rome ».
  if (albumName && !/\d/.test(albumName) && albumName.trim().split(/\s+/).length <= 2) {
    tags.push(hashtagify(albumName));
  }
  tags.push(TYPE_HASHTAG[trip.type], '#Voyage', '#BagaGang');
  return Array.from(new Set(tags.filter(Boolean)));
}

/**
 * Légende pré-remplie :
 * « 📍 Rome · 12–15 mai 2027 » / nom de l'album / hashtags.
 */
export function buildCaption(input: {
  trip: Pick<Trip, 'destination' | 'type' | 'startDate' | 'endDate' | 'oneWay'>;
  albumName?: string;
}): string {
  const { trip, albumName } = input;
  const lines = [`📍 ${routeLabel(trip.destination)} · ${formatTripDates(trip)}`];
  if (albumName?.trim()) lines.push(albumName.trim());
  return `${lines.join('\n')}\n\n${buildHashtags(trip, albumName).join(' ')}`;
}
