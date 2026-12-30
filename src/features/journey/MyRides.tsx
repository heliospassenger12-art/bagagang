import { router, type Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { formatDateTime, formatDayShort, zonedDayOf } from '@/domain/dates';
import { sourceTimes } from '@/domain/journeyPlan';
import { t } from '@/i18n';
import { Button, Card, Divider, SwitchRow, Text, useTheme } from '@/ui';

import { journeySharePath, rideTitle, VEHICLE_ICONS } from './journeyDisplay';
import { useMyRides, useShowRide, type MyRide } from './useMyRides';

/** Le jour et l'heure de départ, à l'heure de la ville ; le jour seul si le billet n'en dit pas plus. */
function whenOf({ journey, transport: { source } }: MyRide): string {
  if (journey) return formatDateTime(journey.departsAt, journey.from.timezone);
  return sourceTimes(source!).start ? formatDateTime(source!.startsAt, source!.startTimezone) : formatDayShort(zonedDayOf(source!.startsAt, source!.startTimezone));
}

export interface MyRidesProps {
  ctx: TripContext;
  now: number;
  /** Avant d'ouvrir un autre écran (la feuille se ferme d'abord). */
  onLeave?: (go: () => void) => void;
}

/** « Mes trajets » : un interrupteur par billet, éteint d'office. Personne ne voit rien tant qu'il l'est. */
export function MyRides({ ctx, now, onLeave = (go) => go() }: MyRidesProps) {
  const { tripId, me } = ctx;
  const { spacing } = useTheme();
  const rides = useMyRides(ctx, now);
  const { show, hide } = useShowRide(tripId, me.id);
  const open = (path: string) => onLeave(() => router.push(path as Href));

  const toggle = (ride: MyRide) => {
    const { transport, journey, shown } = ride;
    if (shown) void hide(transport.shown!.id);
    else if (journey) void show(transport, journey);
    else open(journeySharePath(tripId, transport));
  };

  return (
    <View style={{ gap: spacing.md }} testID="my-rides">
      {rides && rides.length > 0 ? (
        <Card padding="none" elevated={false} style={styles.list}>
          {rides.map((ride, index) => (
            <View key={ride.transport.id}>
              {index > 0 ? <Divider /> : null}
              <SwitchRow
                icon={VEHICLE_ICONS[ride.vehicle]}
                label={ride.journey ? rideTitle(ride.journey) : (ride.transport.source?.title ?? t('journey.mine.unknown'))}
                description={ride.journey ? whenOf(ride) : `${whenOf(ride)} · ${t('journey.mine.choose')}`}
                value={ride.shown}
                onValueChange={() => toggle(ride)}
                testID={`my-ride-${ride.transport.id}`}
              />
            </View>
          ))}
        </Card>
      ) : null}
      <Text variant="footnote" tone="secondary" align="center">
        {t(rides?.length === 0 ? 'journey.mine.none' : 'journey.mine.help')}
      </Text>
      <View style={[styles.buttons, { gap: spacing.sm }]}>
        <Button title={t('journey.mine.addTicket')} icon="add" variant="tonal" onPress={() => open(`/trip/${tripId}/tickets/new`)} testID="my-rides-ticket" />
        <Button title={t('journey.mine.byCar')} icon="car-outline" variant="tonal" onPress={() => open(journeySharePath(tripId, {}))} testID="my-rides-car" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { overflow: 'hidden' },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
});
