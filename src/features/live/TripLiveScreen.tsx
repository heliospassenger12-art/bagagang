import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';

import { useRows } from '@/data/db';
import { useTripContext, type TripContext } from '@/data/hooks';
import { cityNetworkById, cityNetworkOf, isLive } from '@/data/transport/planNetworks';
import { haversineMeters } from '@/domain/itinerary';
import { canView } from '@/domain/permissions';
import { dailySpotFor } from '@/domain/tripCatalog';
import { useFocusDestination } from '@/features/roadtrip';
import { TripUnavailable } from '@/features/trip';

import { LiveScreen } from './LiveScreen';
import { NoLiveScreen } from './NoLiveScreen';
import { PlanScreen } from './PlanScreen';

/** « En direct » ou plan des lignes depuis un voyage : la ville regardée (ou `?network=`), et le logement s'il est placé. */
export function TripLiveScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  return <TripLive key={ctx.me.id} ctx={ctx} />;
}

function TripLive({ ctx }: { ctx: TripContext }) {
  const { trip, tripId, me } = ctx;
  const { network: asked } = useLocalSearchParams<{ network?: string }>();
  const city = useFocusDestination(trip);
  const network = (typeof asked === 'string' && cityNetworkById(asked)) || cityNetworkOf(city);
  const events = useRows('planEvents', (row) => row.tripId === tripId, [tripId]);
  const lodging = useMemo(() => {
    if (!network) return null;
    // Seulement un logement que cette personne voit, et vraiment dans la ville. Il ne quitte pas le téléphone.
    const spot = dailySpotFor(network.center, events.filter((event) => canView(event, me.id, trip)));
    return spot.lodging && haversineMeters(spot.exact, network.center) <= network.radiusKm * 1000 ? spot.exact : null;
  }, [network, events, me.id, trip]);

  if (!network) return <NoLiveScreen onPick={(id) => router.setParams({ network: id })} />;
  return isLive(network) ? <LiveScreen key={network.id} network={network} lodging={lodging} /> : <PlanScreen key={network.id} network={network} lodging={lodging} />;
}
