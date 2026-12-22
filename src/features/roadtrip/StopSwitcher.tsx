import { ScrollView } from 'react-native';

import { session } from '@/data/session';
import { parseRoute } from '@/domain/roadTrip';
import type { Trip } from '@/domain/types';
import { t } from '@/i18n';
import { Chip, useTheme } from '@/ui';

import { useFocusDestination } from './useFocusDestination';

/**
 * Road trip : de quelle étape parle-t-on ? Une pastille par étape (Activités, Transports). Le choix reste sur
 * ce téléphone ; sans choix, l'app prend l'étape du jour. Rien pour un voyage simple.
 */
export function StopSwitcher({ trip }: { trip: Pick<Trip, 'id' | 'destination' | 'startDate' | 'timezone'> }) {
  const { spacing } = useTheme();
  const focus = useFocusDestination(trip);
  const stops = parseRoute(trip.destination);
  if (stops.length === 0) return null;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: spacing.sm, paddingVertical: spacing.xs }}
      testID="stop-switcher">
      {stops.map((stop, index) => (
        <Chip
          key={`${index}-${stop.name}`}
          label={`${index + 1} · ${stop.name}`}
          selected={stop.name === focus}
          onPress={() => session.setRouteStop(trip.id, stop.name)}
          accessibilityLabel={t('roadtrip.focusA11y', { name: stop.name })}
          testID={`stop-switch-${index}`}
        />
      ))}
    </ScrollView>
  );
}
