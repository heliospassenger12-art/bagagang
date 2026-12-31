import { db } from '@/data/db';
import { syncState } from '@/data/syncState';
import type { ID, Trip } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { confirm } from '@/ui';

import { tripDeleteMessage } from './tripDeleteMessage';
import { tripLeaveMessage } from './tripLeaveMessage';

/** « Supprimer ce voyage ? Êtes-vous sûr ? » : la même question depuis l'accueil et « Modifier le voyage ». */
export function confirmTripDelete(trip: Trip, meId: ID): Promise<boolean> {
  return confirm({
    title: t('trip.overview.deleteConfirmTitle', { name: trip.name }),
    message: tripDeleteMessage(trip, meId, {
      postcards: db.list('postcards', (row) => row.tripId === trip.id),
      montages: db.list('montages', (row) => row.tripId === trip.id),
      shared: syncState.isTripOnline(trip.id) && trip.memberIds.length > 1,
    }),
    confirmLabel: t('common.delete'),
    destructive: true,
  });
}

/** « Quitter ce voyage ? » : pour un voyage rejoint, depuis l'accueil et « Modifier le voyage ». */
export function confirmTripLeave(trip: Trip, meId: ID): Promise<boolean> {
  const inTrip = (row: { tripId: ID }) => row.tripId === trip.id;
  return confirm({
    title: t('trip.overview.leaveConfirmTitle', { name: trip.name }),
    message: tripLeaveMessage(trip, meId, {
      albums: db.list('albums', inTrip),
      media: db.list('media', inTrip),
      postcards: db.list('postcards', inTrip),
      montages: db.list('montages', inTrip),
      tickets: db.list('tickets', inTrip),
      checklists: db.list('checklists', inTrip),
      uploaded: syncState.get().uploadedFiles,
    }),
    confirmLabel: t('trip.overview.leaveConfirm'),
    destructive: true,
  });
}

/** Pourquoi on n'a pas pu quitter le voyage. */
export function tripLeaveError(error: unknown): string {
  return errorMessage(error, { invalid: t('trip.overview.leaveExpenses') });
}
