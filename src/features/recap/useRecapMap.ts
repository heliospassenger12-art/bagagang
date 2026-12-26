import { useEffect, useMemo, useState } from 'react';

import { useRows } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { GLOBE_WORLD } from '@/data/globe/world';
import { buildGlobeLayer, type GlobeLayer } from '@/domain/globe';
import type { GeoPoint } from '@/domain/itinerary';
import { recapDeparture, recapMap, type RecapMapDrawing } from '@/domain/recap';
import { parseRoute } from '@/domain/roadTrip';
import type { PlanEvent } from '@/domain/types';
import { catalogCityFor } from '@/data/catalog';
import { useRoutePoints } from '@/features/roadtrip/routePoints';

import { recapView, type RecapView } from './recapView';

let cached: GlobeLayer | null = null;

/** Le dessin fait par l'app, et ce qu'il faut demander à la Terre en 3D pour le remplacer. */
export interface RecapMapPlan {
  drawing: RecapMapDrawing;
  view: RecapView;
}

/** La carte du trajet : mon départ, puis les étapes de la destination. `null` tant qu'aucun lieu n'est connu. */
export function useRecapMap(ctx: TripContext, events: readonly PlanEvent[], width: number, height: number): RecapMapPlan | null {
  const { trip, me } = ctx;
  const names = useMemo(() => {
    const stops = parseRoute(trip.destination).map((stop) => stop.name);
    return stops.length > 0 ? stops : trip.destination.trim() ? [trip.destination.trim()] : [];
  }, [trip.destination]);
  const found = useRoutePoints(names);
  const subgroups = useRows('subgroups', (row) => row.tripId === trip.id, [trip.id]);
  // Les contours sont préparés après le premier affichage : la page s'ouvre sans attendre.
  const [layer, setLayer] = useState<GlobeLayer | null>(cached);
  useEffect(() => {
    if (cached) return undefined;
    const id = setTimeout(() => {
      cached = buildGlobeLayer(GLOBE_WORLD.high);
      setLayer(cached);
    }, 50);
    return () => clearTimeout(id);
  }, []);
  return useMemo(() => {
    const stops = found.filter((point): point is GeoPoint => point !== null && point !== 'searching');
    const firstStop = stops[0];
    if (!layer || !firstStop) return null;
    const departure = recapDeparture({ trip, viewerId: me.id, events, subgroups, firstStop });
    const points = departure ? [departure, ...stops] : stops;
    const drawing = recapMap(points, layer, width, height);
    return drawing && { drawing, view: recapView(points, catalogCityFor(names[0] ?? '') !== null) };
  }, [found, names, layer, trip, me.id, events, subgroups, width, height]);
}
