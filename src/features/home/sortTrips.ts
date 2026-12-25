import { tripStatus, todayISO, type TripStatus } from '@/domain/dates';
import type { ID, ISODate, Trip } from '@/domain/types';

import { applyOrder } from './tripOrder';

const ORDER: Record<TripStatus, number> = { ongoing: 0, upcoming: 1, past: 2 };

export interface SortedTrips {
  /** Voyages épinglés (même terminés), puis en cours, puis à venir (le plus proche d'abord). */
  current: Trip[];
  /** Voyages terminés (le plus récent d'abord). */
  past: Trip[];
}

/**
 * Range les voyages pour « Mes voyages » : en cours, puis à venir du plus
 * proche au plus lointain, et à part les voyages terminés, du plus récent au
 * plus ancien. `order` : l'ordre choisi à la main, qui passe avant les dates dans chacune des deux parties.
 * `pinned` : les voyages épinglés, toujours tout en haut.
 */
export function sortTrips(trips: readonly Trip[], today: ISODate = todayISO(), order: readonly ID[] = [], pinned: readonly ID[] = []): SortedTrips {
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
  const isPinned = (trip: Trip) => pinned.includes(trip.id);
  const all = [...current, ...past];
  return {
    current: [...applyOrder(all.filter(isPinned), order), ...applyOrder(current.filter((trip) => !isPinned(trip)), order)],
    past: applyOrder(past.filter((trip) => !isPinned(trip)), order),
  };
}
