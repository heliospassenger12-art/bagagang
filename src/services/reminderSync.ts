/**
 * Fait le lien entre le planning et les notifications du téléphone.
 *
 * Principe : on ne programme pas les rappels un par un. À chaque changement
 * (événement créé, modifié, supprimé, partage modifié, changement
 * d'identité), on recalcule la liste complète des rappels voulus et le
 * service de notifications aligne le téléphone dessus. Impossible ainsi
 * d'avoir un rappel « fantôme » pour un événement supprimé.
 *
 * Confidentialité : on ne programme que les rappels des événements que
 * l'identité affichée a le droit de voir.
 */
import { db } from '@/data/db';
import { session } from '@/data/session';
import { canView, isTripMember } from '@/domain/permissions';
import { upcomingReminders } from '@/domain/reminders';
import type { ID } from '@/domain/types';

import { cancelAllReminders, syncScheduledReminders } from './notifications';
import type { ReminderToSchedule } from './serviceHelpers';

/** Tous les rappels à venir visibles par cet utilisateur, tous voyages confondus. */
export function collectRemindersFor(userId: ID, now: Date = new Date()): ReminderToSchedule[] {
  const trips = new Map(db.list('trips', (trip) => isTripMember(trip, userId)).map((trip) => [trip.id, trip]));
  const events = db.list('planEvents', (event) => {
    const trip = trips.get(event.tripId);
    return !!trip && canView(event, userId, trip);
  });
  const tripByEvent = new Map(events.map((event) => [event.id, event.tripId]));
  return upcomingReminders(events, now).map((reminder) => ({
    key: reminder.key,
    fireAt: reminder.fireAt,
    title: reminder.title,
    body: reminder.body,
    data: { tripId: tripByEvent.get(reminder.eventId) ?? '', eventId: reminder.eventId },
  }));
}

/**
 * Aligne les notifications du téléphone sur le planning de l'identité
 * affichée. Ne lève jamais d'erreur et ne demande jamais l'autorisation
 * (c'est l'écran du planning qui la demande, au bon moment).
 */
export async function syncRemindersForCurrentUser(): Promise<void> {
  try {
    const userId = session.get().currentUserId;
    if (!userId) {
      await cancelAllReminders();
      return;
    }
    await syncScheduledReminders(collectRemindersFor(userId));
  } catch (error) {
    console.warn('[rappels] synchronisation impossible', error);
  }
}
