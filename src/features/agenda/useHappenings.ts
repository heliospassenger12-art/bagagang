import { useEffect, useMemo, useState } from 'react';

import { CATALOG_CITIES } from '@/data/catalog';
import { SEASONAL_EVENTS } from '@/data/catalog/seasonalEvents';
import { happeningsDuring, ofSeasonal, type DatedHappening, type DayWindow, type Happening } from '@/domain/agenda';
import { inView, type FillView } from '@/domain/globeFill';
import type { GeoPoint } from '@/domain/itinerary';
import { eventsDuringStay } from '@/domain/seasonalEvents';
import { seasonalWhen } from '@/features/discover/seasonalDisplay';
import { loadHappenings } from '@/services/agenda';

let cityPoints: Map<string, GeoPoint> | null = null;

/** Les rendez-vous de chaque année (fêtes, festivals, marchés de Noël) qui tombent dans ces dates, partout dans le monde. */
export function seasonalHappenings({ start, end }: DayWindow): Happening[] {
  cityPoints ??= new Map(CATALOG_CITIES.map((city) => [city.key, city.heart ?? city.center]));
  const points = cityPoints;
  return eventsDuringStay(SEASONAL_EVENTS, start, end).flatMap(({ event, occurrence }) => {
    const point = event.at ? { latitude: event.at[0], longitude: event.at[1] } : points.get(event.city);
    return point ? [{ ...ofSeasonal(event, occurrence, point), habit: seasonalWhen(event, occurrence) }] : [];
  });
}

export interface Happenings {
  list: DatedHappening[];
  state: 'loading' | 'ready' | 'offline';
}

const NOTHING: DatedHappening[] = [];

/** Ce qui se passe sous cette vue pendant ces dates (`view` gardée telle quelle d'un rendu à l'autre ; `null` : rien à chercher). */
export function useHappenings(view: FillView | null, { start, end }: DayWindow, yearly = true): Happenings {
  const [read, setRead] = useState<{ view: FillView; list: readonly Happening[] | null } | null>(null);
  useEffect(() => {
    if (!view) return undefined;
    let here = true;
    loadHappenings(view).then(
      (list) => here && setRead({ view, list }),
      () => here && setRead({ view, list: null }),
    );
    return () => {
      here = false;
    };
  }, [view]);

  return useMemo(() => {
    if (!view) return { list: NOTHING, state: 'ready' };
    const seasonal = yearly ? seasonalHappenings({ start, end }) : [];
    // En glissant, ce que l'on sait déjà reste affiché pendant que la suite arrive.
    const known = [...(read?.list ?? []), ...seasonal].filter(({ point }) => inView(view, point));
    const state = read?.view !== view ? 'loading' : read.list === null ? 'offline' : 'ready';
    return { list: happeningsDuring(known, { start, end }), state };
  }, [view, read, start, end, yearly]);
}
