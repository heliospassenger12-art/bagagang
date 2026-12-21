/**
 * « Résumé du voyage » : quelques chiffres pour une image à partager. Rien de privé n'en sort : seulement
 * des NOMBRES (jamais un prénom, un montant ou un titre), calculés sur ce que la personne a le droit de voir.
 */
import { tripDurationDays } from './dates';
import { canView, canViewMedia } from './permissions';
import type { Album, ID, MediaItem, PlanEvent, Trip } from './types';

export interface TripRecap {
  days: number;
  travellers: number;
  /** Étapes du programme visibles (hors transports et logements). */
  steps: number;
  /** Photos et vidéos visibles. */
  photos: number;
}

const NOT_A_STEP: readonly PlanEvent['type'][] = ['flight', 'train', 'bus', 'boat', 'car', 'lodging'];

export function tripRecap(input: {
  trip: Pick<Trip, 'id' | 'startDate' | 'endDate' | 'memberIds'>;
  viewerId: ID;
  events: readonly PlanEvent[];
  media: readonly MediaItem[];
  albums: readonly Album[];
}): TripRecap {
  const { trip, viewerId } = input;
  const albumsById = new Map(input.albums.map((album) => [album.id, album]));
  return {
    days: tripDurationDays(trip.startDate, trip.endDate),
    travellers: trip.memberIds.length,
    steps: input.events.filter((event) => event.tripId === trip.id && !NOT_A_STEP.includes(event.type) && canView(event, viewerId, trip)).length,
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
