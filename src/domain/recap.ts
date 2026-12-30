/**
 * « Résumé du voyage » : quelques chiffres pour une image à partager. Rien de privé n'en sort : seulement
 * des NOMBRES (jamais un prénom, un montant ou un titre), calculés sur ce que la personne a le droit de voir.
 */
import { partyOf, type CompanionCounts } from './companions';
import { tripDurationDays } from './dates';
import { cameraToFit, landPaths, linePaths, projectPoint, routePath, type GlobeLayer, type GlobePoint, type GlobeViewport } from './globe';
import { haversineMeters, type GeoPoint } from './itinerary';
import { canView, canViewMedia } from './permissions';
import { tripHeadcount } from './plannedGuests';
import { parseRoute } from './roadTrip';
import { isAttending } from './subgroups';
import type { Album, ID, MediaItem, PlanEvent, Subgroup, Trip } from './types';

export interface TripRecap {
  days: number;
  /** Tout le monde : participants, personnes prévues, enfants de « Qui vient ? » (`partyOf`). */
  travellers: number;
  /** Road trip : ses étapes. Sinon ce qui est au programme et visible (hors transports et logements). */
  steps: number;
  /** Photos et vidéos visibles. */
  photos: number;
}

const NOT_A_STEP: readonly PlanEvent['type'][] = ['flight', 'train', 'bus', 'boat', 'car', 'lodging'];

export function tripRecap(input: {
  trip: Pick<Trip, 'id' | 'destination' | 'startDate' | 'endDate' | 'oneWay' | 'memberIds' | 'plannedGuests'>;
  viewerId: ID;
  /** Ce que la personne a dit dans « Qui vient ? ». */
  companions: CompanionCounts;
  events: readonly PlanEvent[];
  media: readonly MediaItem[];
  albums: readonly Album[];
}): TripRecap {
  const { trip, viewerId } = input;
  const albumsById = new Map(input.albums.map((album) => [album.id, album]));
  return {
    // Sans retour prévu, on ne connaît pas la durée : 0, le chiffre n'est pas montré.
    days: trip.oneWay ? 0 : tripDurationDays(trip.startDate, trip.endDate),
    travellers: partyOf(input.companions, tripHeadcount(trip)).total,
    steps:
      parseRoute(trip.destination).length ||
      input.events.filter((event) => event.tripId === trip.id && !NOT_A_STEP.includes(event.type) && canView(event, viewerId, trip)).length,
    photos: input.media.filter((item) => item.tripId === trip.id && canViewMedia(item, albumsById.get(item.albumId), viewerId, trip)).length,
  };
}

/**
 * Photos proposées comme fond de l'image : les MIENNES seulement (jamais la photo d'un autre, même
 * partagée : l'image sort de l'app), les plus récentes d'abord.
 */
export function recapPhotoChoices(
  media: readonly MediaItem[],
  albums: readonly Album[],
  trip: Pick<Trip, 'id' | 'memberIds'>,
  viewerId: ID,
  max = 8,
): MediaItem[] {
  const albumsById = new Map(albums.map((album) => [album.id, album]));
  return media
    .filter((item) => item.tripId === trip.id && item.kind === 'photo' && item.authorId === viewerId && canViewMedia(item, albumsById.get(item.albumId), viewerId, trip))
    .sort((a, b) => b.takenAt.localeCompare(a.takenAt))
    .slice(0, max);
}

// ---------------------------------------------------------------------------
// Carte du trajet
// ---------------------------------------------------------------------------

/** Plus près, ce n'est pas un départ de voyage (navette, gare d'à côté). */
const MIN_JOURNEY_METERS = 60_000;
/** Un point de départ est arrondi à environ 10 km : l'image sort de l'app, elle ne dit pas d'où l'on vient à la rue près. */
const DEPARTURE_STEP = 0.1;
const TRANSPORTS: readonly PlanEvent['type'][] = ['flight', 'train', 'bus', 'boat', 'car'];

const roundTo = (value: number) => Math.round(value / DEPARTURE_STEP) * DEPARTURE_STEP;

/**
 * D'où part MON voyage : le départ du premier trajet que je vois ET où je vais. `null` sans trajet placé.
 * Jamais un logement, jamais le trajet d'un autre.
 */
export function recapDeparture(input: {
  trip: Pick<Trip, 'id' | 'memberIds'>;
  viewerId: ID;
  events: readonly PlanEvent[];
  subgroups: readonly Subgroup[];
  firstStop: GeoPoint;
}): GeoPoint | null {
  const first = input.events
    .filter((event) => event.tripId === input.trip.id && TRANSPORTS.includes(event.type) && canView(event, input.viewerId, input.trip) && isAttending(event, input.viewerId, input.trip, input.subgroups))
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0];
  if (!first || typeof first.latitude !== 'number' || typeof first.longitude !== 'number') return null;
  const from = { latitude: first.latitude, longitude: first.longitude };
  if (haversineMeters(from, input.firstStop) < MIN_JOURNEY_METERS) return null;
  return { latitude: roundTo(from.latitude), longitude: roundTo(from.longitude) };
}

/** Bordure blanche du timbre, et taille des mentions écrites sur sa carte. */
export const RECAP_BORDER = 4;
export const RECAP_CREDIT = { size: 5.5, height: 9 };

/** La carte vue sur la Terre en 3D : une image finie, à la taille de l'intérieur du timbre. */
export interface RecapEarth {
  uri: string;
  stops: { x: number; y: number }[];
  /** Mention obligatoire des cartes ouvertes. */
  credit: string;
}

/**
 * Une petite carte prête à dessiner : des chemins SVG, les mêmes sur téléphone et dans un navigateur. `earth` la
 * remplace dès que la Terre en 3D a pu se dessiner.
 */
export interface RecapMapDrawing {
  width: number;
  height: number;
  /** Un chemin par couleur de pays. */
  lands: string[];
  border: string;
  coast: string;
  /** Vide pour un seul lieu. */
  route: string;
  stops: { x: number; y: number }[];
  earth?: RecapEarth | null;
}

export function recapMap(points: readonly GeoPoint[], layer: GlobeLayer, width: number, height: number): RecapMapDrawing | null {
  const globePoints: GlobePoint[] = points.map((point) => ({ lon: point.longitude, lat: point.latitude }));
  const fitted = cameraToFit(globePoints, 0.62);
  if (!fitted) return null;
  const viewport: GlobeViewport = { width, height, cx: width / 2, cy: height / 2, radius: Math.min(width, height) / 2 };
  // Un seul lieu : on recule jusqu'à reconnaître le pays.
  const camera = { ...fitted, zoom: Math.min(fitted.zoom, globePoints.length > 1 ? 40 : 11) };
  const lines = linePaths(layer, camera, viewport);
  return {
    width,
    height,
    lands: landPaths(layer, camera, viewport),
    border: lines.border,
    coast: lines.coast,
    route: globePoints.length > 1 ? routePath(globePoints, camera, viewport) : '',
    stops: globePoints.map((point) => {
      const { x, y } = projectPoint(camera, viewport, point.lon, point.lat);
      return { x, y };
    }),
  };
}

/** Tout ce que l'image du résumé contient, dans les unités de la carte à l'écran. */
export interface RecapPicture {
  width: number;
  height: number;
  /** Photo ou illustration du fond. */
  background: string;
  title: string;
  subtitle: string;
  stats: readonly { value: number; label: string }[];
  map: RecapMapDrawing | null;
}
