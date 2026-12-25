import { db } from '@/data/db';
import { syncState } from '@/data/syncState';
import type { ID, Trip } from '@/domain/types';
import { t } from '@/i18n';
import { confirm } from '@/ui';

import { tripDeleteMessage } from './tripDeleteMessage';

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
