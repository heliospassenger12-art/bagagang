import { router } from 'expo-router';

import { AIRPORTS } from '@/data/airports';
import { departureAirportOf } from '@/domain/airportAccess';
import type { ID, PlanEvent } from '@/domain/types';
import { t } from '@/i18n';
import { Card, Icon, ListRow } from '@/ui';

export interface AirportAccessCardProps {
  tripId: ID;
  event: PlanEvent;
}

export function airportAccessPath(tripId: ID, eventId: ID): string {
  return `/trip/${tripId}/planning/access/${eventId}`;
}

/** Sur la fiche d'un vol : entrée vers « Aller à l'aéroport ». Rien pour les autres événements. */
export function AirportAccessCard({ tripId, event }: AirportAccessCardProps) {
  if (event.type !== 'flight') return null;
  const airport = departureAirportOf(event, AIRPORTS);
  const name = airport?.name ?? event.location ?? '';
  return (
    <Card padding="sm">
      <ListRow
        title={t('airport.cardTitle')}
        subtitle={t('airport.cardHint')}
        left={<Icon name="car-outline" size={22} tone="primary" />}
        onPress={() => router.push(airportAccessPath(tripId, event.id))}
        chevron
        accessibilityLabel={t('airport.cardA11y', { airport: name })}
        testID="airport-access-card"
      />
    </Card>
  );
}
