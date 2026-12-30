import { shortPlaceName } from '@/domain/placeNames';
import { parseRoute } from '@/domain/roadTrip';
import type { Trip } from '@/domain/types';
import { t } from '@/i18n';
import { CategoryTiles } from '@/ui';

import { pickStop, useFocusDestination } from './useFocusDestination';

/**
 * Road trip : de quelle étape parle-t-on ? Une pastille par étape (Activités, Transports). Le choix reste sur
 * ce téléphone ; sans choix, l'app prend l'étape du jour. Rien pour un voyage simple.
 */
export function StopSwitcher({ trip }: { trip: Pick<Trip, 'id' | 'destination' | 'startDate' | 'endDate' | 'timezone'> }) {
  const focus = useFocusDestination(trip);
  const stops = parseRoute(trip.destination);
  if (stops.length === 0) return null;
  return (
    <CategoryTiles
      options={stops.map((stop, index) => ({
        value: String(index),
        label: `${index + 1} · ${shortPlaceName(stop.name)}`,
        icon: 'location-outline',
        accessibilityLabel: t('roadtrip.focusA11y', { name: shortPlaceName(stop.name) }),
        testID: `stop-switch-${index}`,
      }))}
      value={String(stops.findIndex((stop) => stop.name === focus))}
      onChange={(index) => pickStop(trip.id, stops[Number(index)].name)}
      accessibilityLabel={t('transport.cities')}
      quiet
      testID="stop-switcher"
    />
  );
}
