import { LinearGradient } from 'expo-linear-gradient';
import { Image, StyleSheet, View } from 'react-native';

import { countdownLabel, formatDateRange, tripStatus } from '@/domain/dates';
import { routeLabel } from '@/domain/roadTrip';
import type { Trip, User } from '@/domain/types';
import { tripCover } from '@/features/trip/tripCover';
import { t, tn } from '@/i18n';
import { AvatarStack, Badge, PressableScale, Text, useTheme } from '@/ui';

export interface TripCardProps {
  trip: Trip;
  /** Participants du voyage (pour la pile d'avatars). */
  members: readonly User[];
  onPress: () => void;
  testID?: string;
}

/** Carte d'un voyage : l'illustration en grand, le nom, la destination et les dates posés dessus. */
export function TripCard({ trip, members, onPress, testID }: TripCardProps) {
  const { colors, spacing, radius, shadow } = useTheme();
  const status = tripStatus(trip);
  const dates = formatDateRange(trip.startDate, trip.endDate);
  const countdown = countdownLabel(trip);
  const place = routeLabel(trip.destination);
  // Voyage nommé comme sa destination : on ne l'écrit pas deux fois.
  const details = [place && place !== trip.name ? place : null, dates].filter(Boolean).join(' · ');

  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${t('home.openTrip', { name: trip.name })}. ${place}. ${dates}. ${countdown}. ${tn('home.membersCount', members.length)}`}
      style={[shadow.md, { borderRadius: radius.xl, backgroundColor: colors.surfaceAlt }]}
      testID={testID}>
      <View style={[styles.cover, { borderRadius: radius.xl }]}>
        <Image source={tripCover(trip)} resizeMode="cover" style={styles.image} />
        {/* Fondu, pas de bandeau : le dessin reste entier et le texte blanc se lit. */}
        <LinearGradient colors={['transparent', colors.overlay, colors.overlay]} locations={[0, 0.62, 1]} style={styles.shade} />
        <View style={{ padding: spacing.md, alignItems: 'flex-start' }}>
          <Badge text={countdown} tone={status === 'past' ? 'neutral' : status === 'ongoing' ? 'success' : 'accent'} />
        </View>
        <View style={[styles.caption, { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.sm }]}>
          <View style={styles.flex}>
            <Text variant="title2" numberOfLines={1} style={{ color: colors.onMedia }}>
              {trip.name}
            </Text>
            <Text variant="subhead" numberOfLines={1} style={{ color: colors.onMedia }}>
              {details}
            </Text>
          </View>
          <AvatarStack users={members} max={4} size={30} />
        </View>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  cover: { height: 196, overflow: 'hidden', justifyContent: 'space-between' },
  image: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' },
  shade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 124 },
  caption: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
