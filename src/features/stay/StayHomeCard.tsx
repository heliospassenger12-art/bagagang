import { router } from 'expo-router';
import { useMemo } from 'react';

import { useRows } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { isValidLatitude, isValidLongitude } from '@/domain/itinerary';
import { canView } from '@/domain/permissions';
import { t } from '@/i18n';
import { Card, Icon, ListRow } from '@/ui';

/**
 * « Où dormez-vous ? » : tout le monde ne réserve pas (amis, famille). Sans logement placé parmi ce que
 * la personne voit, cette carte propose de donner une adresse ; elle crée un logement PRIVÉ au programme.
 * C'est lui qui sert ensuite aux commerces « Sur place », aux transports et à « Je suis arrivé ».
 * L'adresse exacte reste sur le téléphone (seul un point arrondi part vers OpenStreetMap).
 */
export function StayHomeCard({ ctx }: { ctx: TripContext }) {
  const { tripId, trip, me } = ctx;
  const events = useRows('planEvents', (event) => event.tripId === tripId && event.type === 'lodging', [tripId]);
  const placed = useMemo(
    () => events.some((event) => canView(event, me.id, trip) && (event.location.trim() !== '' || (isValidLatitude(event.latitude) && isValidLongitude(event.longitude)))),
    [events, me.id, trip],
  );
  if (placed) return null;
  return (
    <Card padding="none" testID="stay-home-card">
      <ListRow
        title={t('stay.home.title')}
        subtitle={t('stay.home.hint')}
        left={<Icon name="home-outline" tone="primary" />}
        onPress={() => router.push(`/trip/${tripId}/planning/new?stay=1`)}
        accessibilityLabel={t('stay.home.a11y')}
        chevron
        testID="stay-home-add"
      />
    </Card>
  );
}
