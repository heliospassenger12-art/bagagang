import { LinearGradient } from 'expo-linear-gradient';
import { Image, StyleSheet, View } from 'react-native';

import { countdownLabel, tripStatus } from '@/domain/dates';
import { formatTripDates } from '@/domain/oneWay';
import { routeLabel } from '@/domain/roadTrip';
import type { Trip, User } from '@/domain/types';
import { tripCover } from '@/features/trip/tripCover';
import { t, tn } from '@/i18n';
import { AvatarStack, Badge, Icon, PressableScale, Text, useTheme } from '@/ui';

export interface TripCardProps {
  trip: Trip;
  /** Participants du voyage (pour la pile d'avatars). */
  members: readonly User[];
  onPress: () => void;
  /** Gestes proposés à VoiceOver (monter, descendre, supprimer). */
  accessibilityActions?: { name: string; label: string }[];
  onAccessibilityAction?: (name: string) => void;
  /** Épinglé : le repère en haut à droite (masqué quand `TripList` y pose son bouton). */
  pinned?: boolean;
  /** Pendant le rangement : laisse la place au « − » dans le coin. */
  editing?: boolean;
  /** Ce que les autres ont ajouté depuis la dernière visite (« 3 nouveautés ») ; rien à zéro. */
  news?: number;
  testID?: string;
}

/** Hauteur fixe : les cartes se rangent à la main (`TripList`). */
export const TRIP_CARD_HEIGHT = 196;

/** Carte d'un voyage : l'illustration en grand, le nom, la destination et les dates posés dessus. */
export function TripCard({ trip, members, onPress, accessibilityActions, onAccessibilityAction, pinned = false, editing = false, news = 0, testID }: TripCardProps) {
  const { colors, spacing, radius, shadow } = useTheme();
  const status = tripStatus(trip);
  const dates = formatTripDates(trip);
  const countdown = countdownLabel(trip);
  const place = routeLabel(trip.destination);
  // Voyage nommé comme sa destination : on ne l'écrit pas deux fois.
  const details = [place && place !== trip.name ? place : null, dates].filter(Boolean).join(' · ');

  return (
    <PressableScale
      onPress={onPress}
      accessibilityActions={accessibilityActions}
      onAccessibilityAction={(event) => onAccessibilityAction?.(event.nativeEvent.actionName)}
      accessibilityRole="button"
      accessibilityLabel={`${t('home.openTrip', { name: trip.name })}. ${place}. ${dates}. ${countdown}. ${news > 0 ? `${tn('home.news', news)}. ` : ''}${pinned ? `${t('home.pinned')}. ` : ''}${tn('home.membersCount', members.length)}`}
      style={[shadow.md, { borderRadius: radius.xl, backgroundColor: colors.surfaceAlt }]}
      testID={testID}>
      <View style={[styles.cover, { borderRadius: radius.xl }]}>
        <Image source={tripCover(trip)} resizeMode="cover" style={styles.image} />
        {/* Fondu, pas de bandeau : le dessin reste entier et le texte blanc se lit. */}
        <LinearGradient colors={['transparent', colors.overlay, colors.overlay]} locations={[0, 0.62, 1]} style={styles.shade} />
        <View style={{ padding: spacing.md, paddingLeft: editing ? spacing.xxl : spacing.md, alignItems: 'flex-start' }}>
          {pinned ? (
            <View style={[styles.pin, { backgroundColor: colors.surface }]}>
              <Icon name="pin" size={16} tone="accent" />
            </View>
          ) : null}
          <View style={{ flexDirection: 'row', gap: spacing.xs }}>
            <Badge text={countdown} tone={status === 'past' ? 'neutral' : status === 'ongoing' ? 'success' : 'accent'} />
            {news > 0 ? <Badge text={tn('home.news', news)} tone="primary" /> : null}
          </View>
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
  cover: { height: TRIP_CARD_HEIGHT, overflow: 'hidden', justifyContent: 'space-between' },
  image: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' },
  shade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 124 },
  caption: { flexDirection: 'row', alignItems: 'center' },
  pin: { position: 'absolute', right: 12, top: 12, width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
});
