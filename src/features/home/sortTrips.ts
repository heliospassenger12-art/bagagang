import { tripStatus, todayISO, type TripStatus } from '@/domain/dates';
import type { ISODate, Trip } from '@/domain/types';

const ORDER: Record<TripStatus, number> = { ongoing: 0, upcoming: 1, past: 2 };

export interface SortedTrips {
  /** Voyages en cours puis à venir (le plus proche d'abord). */
  current: Trip[];
  /** Voyages terminés (le plus récent d'abord). */
  past: Trip[];
}

/**
 * Range les voyages pour « Mes voyages » : en cours, puis à venir du plus
 * proche au plus lointain, et à part les voyages terminés, du plus récent au
 * plus ancien.
 */
export function sortTrips(trips: readonly Trip[], today: ISODate = todayISO()): SortedTrips {
  const withStatus = trips.map((trip) => ({ trip, status: tripStatus(trip, today) }));
  const current = withStatus
    .filter((entry) => entry.status !== 'past')
    .sort(
      (a, b) =>
        ORDER[a.status] - ORDER[b.status] ||
        a.trip.startDate.localeCompare(b.trip.startDate) ||
        a.trip.createdAt.localeCompare(b.trip.createdAt),
    )
    .map((entry) => entry.trip);
  const past = withStatus
    .filter((entry) => entry.status === 'past')
    .sort((a, b) => b.trip.endDate.localeCompare(a.trip.endDate) || b.trip.createdAt.localeCompare(a.trip.createdAt))
    .map((entry) => entry.trip);
  return { current, past };
}
