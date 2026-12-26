import { router, type Href } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { journeyPhase } from '@/domain/journey';
import { journeyTrack } from '@/domain/journeyPath';
import { ridesForToday, type Ride } from '@/domain/onTheWay';
import { useWatching } from '@/features/live/useLiveTransit';
import { t, tn } from '@/i18n';
import { elevation, Icon, PressableScale, Text, useTheme } from '@/ui';

import { journeyPath, rideLabel, rideStatus } from './journeyDisplay';
import { RideLine } from './RideLine';
import { SkyScene } from './SkyScene';
import { stageRides } from './stageRide';
import { momentOf, useJourneys, useSkies } from './useJourneys';

const SCENE = 148;

/** Sur la page du voyage, seulement quand quelqu'un voyage ou part dans la journée : son véhicule, sous son ciel. */
export function JourneyTripCard({ ctx }: { ctx: TripContext }) {
  const { rides, now } = useJourneys(ctx);
  const today = useMemo(() => ridesForToday(rides, ctx.me.id), [rides, ctx.me.id]);
  if (today.length === 0) return null;
  return <TodayCard ctx={ctx} rides={today} now={now} />;
}

function TodayCard({ ctx, rides, now }: { ctx: TripContext; rides: Ride[]; now: number }) {
  const { tripId, usersById, me } = ctx;
  const theme = useTheme();
  const { colors, radius, spacing } = theme;
  const { watching, looking } = useWatching();
  const [first] = useMemo(() => stageRides(rides.slice(0, 1), usersById, me), [rides, usersById, me]);
  const { id, journey, names, color } = first;
  const asked = useMemo(() => [{ id, journey }], [id, journey]);
  const skies = useSkies(asked, now, watching);
  const track = useMemo(() => journeyTrack(journey), [journey]);
  const { sun, sky } = momentOf(journey, track, skies.get(id), now);
  const others = rides.length - 1;
  return (
    <PressableScale
      onPress={() => router.push(journeyPath(tripId, others > 0 ? undefined : id) as Href)}
      haptic="selection"
      scaleTo={0.98}
      accessibilityRole="button"
      accessibilityLabel={[rideLabel(names, journey, now), others > 0 ? tn('journey.more', others) : null, t('journey.map.open')].filter(Boolean).join(' ')}
      style={[elevation(theme, 'md'), { backgroundColor: colors.surface, borderRadius: radius.lg }]}
      testID="journey-trip-card">
      <View style={[styles.scene, { borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg }]}>
        <SkyScene vehicle={journey.vehicle} sun={sun} sky={sky} rolling={journeyPhase(journey, now) === 'moving'} frozen={!looking} height={SCENE} />
      </View>
      <View style={{ padding: spacing.lg, gap: spacing.sm }}>
        <View style={[styles.row, { gap: spacing.sm }]}>
          <View style={styles.flex}>
            <Text variant="headline" numberOfLines={1}>
              {names}
            </Text>
            <Text variant="subhead" weight="medium" tone="secondary" numberOfLines={1}>
              {rideStatus(journey, now)}
              {others > 0 ? ` · ${tn('journey.more', others)}` : ''}
            </Text>
          </View>
          <Icon name="arrow-forward-circle" size={32} tone="primary" />
        </View>
        <RideLine journey={journey} now={now} color={color} compact />
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  scene: { overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1, minWidth: 0 },
});
