import { useTripContext } from '@/data/hooks';
import { isRoadTrip } from '@/domain/roadTrip';

/** Le voyage affiché est-il un road trip ? (Chez soi : on y garde les dates du logement.) */
export function useIsRoadTrip(): boolean {
  const ctx = useTripContext();
  return !!ctx && isRoadTrip(ctx.trip.destination);
}
