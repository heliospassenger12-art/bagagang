import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { useRows } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { eventDay } from '@/domain/eventTime';
import { startPointOf } from '@/domain/itinerary';
import { canManage, canView } from '@/domain/permissions';
import { datedStops, isRoadTrip, parseRoute, stopOnDay } from '@/domain/roadTrip';
import { AddressNote } from '@/features/itinerary/AddressNote';
import { StepPointChooser } from '@/features/itinerary/StepPointChooser';
import { t } from '@/i18n';
import { Card, Icon, ListRow, useTheme } from '@/ui';

export interface StayHomeCardProps {
  ctx: TripContext;
  /** La ville regardée (road trip), et si l'on y connaît déjà le point du logement. */
  place: string;
  located: boolean;
}

/**
 * « Où dormez-vous ? » : tout le monde ne réserve pas (amis, famille). Sans logement parmi ce que la personne voit, cette carte propose de
 * donner une adresse. Mon logement a une adresse mais pas de point : elle propose de le placer, pour voir autour de LUI plutôt que du centre
 * (l'adresse ne part au service de l'État qu'à ce toucher, `AddressNote` le dit). Ensuite, seul un point arrondi part vers OpenStreetMap.
 */
export function StayHomeCard({ ctx, place, located }: StayHomeCardProps) {
  const { tripId, trip, me } = ctx;
  const { spacing } = useTheme();
  const [placing, setPlacing] = useState(false);
  const events = useRows('planEvents', (event) => event.tripId === tripId && event.type === 'lodging', [tripId]);
  const { housed, mine } = useMemo(() => {
    const seen = events.filter((event) => canView(event, me.id, trip) && (event.location.trim() !== '' || startPointOf(event)));
    const stops = isRoadTrip(trip.destination) ? datedStops(parseRoute(trip.destination), trip.startDate) : [];
    const here = seen.filter((event) => {
      const stop = stops.length > 0 ? stopOnDay(stops, eventDay(event), trip.endDate) : null;
      return !stop || stop.name === place;
    });
    return { housed: seen.length > 0, mine: here.find((event) => canManage(event, me.id) && event.location.trim() !== '' && !startPointOf(event)) ?? null };
  }, [events, me.id, trip, place]);

  if (housed && (located || !mine)) return null;
  return (
    <>
      <Card padding="none" testID="stay-home-card">
        <ListRow
          title={t(mine ? 'stay.home.placeTitle' : 'stay.home.title')}
          subtitle={t(mine ? 'stay.home.placeHint' : 'stay.home.hint')}
          left={<Icon name={mine ? 'location-outline' : 'home-outline'} tone="primary" />}
          onPress={() => (mine ? setPlacing(true) : router.push(`/trip/${tripId}/planning/new?stay=1`))}
          accessibilityLabel={mine ? undefined : t('stay.home.a11y')}
          chevron
          testID={mine ? 'stay-home-place' : 'stay-home-add'}
        />
        {mine ? (
          <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.md }}>
            <AddressNote texts={[mine.location]} day={eventDay(mine)} stepId={mine.id} />
          </View>
        ) : null}
      </Card>
      <StepPointChooser event={mine} which="start" visible={placing} onClose={() => setPlacing(false)} actorId={me.id} around={null} noted />
    </>
  );
}
