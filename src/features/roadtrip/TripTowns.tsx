import { useTripContext } from '@/data/hooks';
import { useTripTowns } from '@/services/towns';

/** Les villes du voyage se lisent dès qu'il s'ouvre : leur point et leur pays servent partout. */
export function TripTowns() {
  const trip = useTripContext()?.trip;
  useTripTowns(trip?.destination ?? '', trip?.timezone);
  return null;
}
