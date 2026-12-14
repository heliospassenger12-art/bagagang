/**
 * Lectures communes aux écrans des montages. Tout passe par les règles de visibilité : chacun ne
 * reçoit que les montages qu'il voit, et dans un montage, que les médias qu'il a le droit de voir.
 */
import { useMemo } from 'react';

import { useRows } from '@/data/db';
import {
  exportableMontageMedia,
  montageCandidates,
  visibleMontageMedia,
  visibleMontages,
  type MontageCandidateGroup,
  type MontageMedia,
} from '@/domain/montage';
import type { Album, ID, MediaItem, Montage, Trip, User } from '@/domain/types';

export interface TripMediaRows {
  albums: Album[];
  media: MediaItem[];
}

/** Lignes brutes des albums et des médias du voyage (à filtrer ensuite avec les règles de visibilité). */
export function useTripMediaRows(tripId: ID): TripMediaRows {
  const albums = useRows('albums', (album) => album.tripId === tripId, [tripId]);
  const media = useRows('media', (item) => item.tripId === tripId, [tripId]);
  return useMemo(() => ({ albums, media }), [albums, media]);
}

/** Montages du voyage visibles par l'identité affichée, les plus récents d'abord. */
export function useVisibleMontages(trip: Trip, me: User): Montage[] {
  const rows = useRows('montages', (montage) => montage.tripId === trip.id, [trip.id]);
  return useMemo(() => visibleMontages(rows, me.id, trip), [rows, me.id, trip]);
}

/**
 * Ce que l'identité affichée voit de la sélection d'un montage.
 * - l'auteur : les médias qu'il peut encore diffuser (ceux qui partiront vers Photos) ;
 * - les autres : seulement les médias des albums partagés avec eux.
 */
export function useMontageMedia(
  montage: Pick<Montage, 'mediaIds' | 'ownerId'> | undefined,
  trip: Trip,
  me: User,
  rows: TripMediaRows,
): MontageMedia {
  return useMemo(() => {
    if (!montage) return { items: [], unavailable: 0 };
    const input = { mediaIds: montage.mediaIds, media: rows.media, albums: rows.albums, userId: me.id, trip };
    return montage.ownerId === me.id ? exportableMontageMedia(input) : visibleMontageMedia(input);
  }, [montage, rows, me.id, trip]);
}

/** Tout ce que l'identité affichée peut mettre dans un montage, rangé par album. */
export function useMontageCandidates(trip: Trip, me: User, rows: TripMediaRows): MontageCandidateGroup[] {
  return useMemo(
    () => montageCandidates({ media: rows.media, albums: rows.albums, userId: me.id, trip }),
    [rows, me.id, trip],
  );
}
