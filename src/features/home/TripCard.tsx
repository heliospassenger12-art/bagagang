import { Image, StyleSheet, View } from 'react-native';

import { countdownLabel, formatDateRange, tripStatus } from '@/domain/dates';
import type { Trip, User } from '@/domain/types';
import { t, tn } from '@/i18n';
import { AvatarStack, Badge, Card, COVERS, Icon, Text, useTheme } from '@/ui';
import { routeLabel } from '@/domain/roadTrip';

export interface TripCardProps {
  trip: Trip;
  /** Participants du voyage (pour la pile d'avatars). */
  members: readonly User[];
  onPress: () => void;
  testID?: string;
}

const COVER_HEIGHT = 132;

/** Carte d'un voyage dans « Mes voyages » : illustration, nom, destination, dates, compte à rebours, participants. */
export function TripCard({ trip, members, onPress, testID }: TripCardProps) {
  const theme = useTheme();
  const { colors, spacing, radius } = theme;
  const status = tripStatus(trip);
  const dates = formatDateRange(trip.startDate, trip.endDate);
  const countdown = countdownLabel(trip);

  return (
    <Card
      onPress={onPress}
      padding="none"
      accessibilityLabel={`${t('home.openTrip', { name: trip.name })}. ${routeLabel(trip.destination)}. ${dates}. ${countdown}. ${tn('home.membersCount', members.length)}`}
      testID={testID}>
      <View
        style={[
          styles.cover,
          { backgroundColor: colors.surfaceAlt, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg },
        ]}>
        <Image source={COVERS[trip.coverKey]} resizeMode="cover" style={styles.image} />
        <View style={[styles.badge, { top: spacing.md, left: spacing.md }]}>
          <Badge text={countdown} tone={status === 'past' ? 'neutral' : status === 'ongoing' ? 'success' : 'accent'} />
        </View>
      </View>
      <View style={{ padding: spacing.lg, gap: spacing.xs }}>
        <Text variant="title2" numberOfLines={1}>
          {trip.name}
        </Text>
        {trip.destination ? (
          <View style={[styles.inline, { gap: spacing.xs }]}>
            <Icon name="location-outline" size={16} tone="secondary" />
            <Text variant="callout" tone="secondary" numberOfLines={1} style={styles.flexShrink}>
              {routeLabel(trip.destination)}
            </Text>
          </View>
        ) : null}
        <View style={[styles.inline, { marginTop: spacing.sm, gap: spacing.sm }]}>
          <View style={[styles.inline, styles.flex, { gap: spacing.xs }]}>
            <Icon name="calendar-outline" size={16} tone="secondary" />
            <Text variant="subhead" tone="secondary" numberOfLines={1} style={styles.flexShrink}>
              {dates}
            </Text>
          </View>
          <AvatarStack users={members} max={4} size={28} />
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  cover: { height: COVER_HEIGHT, overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
  badge: { position: 'absolute' },
  inline: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  flexShrink: { flexShrink: 1 },
});
