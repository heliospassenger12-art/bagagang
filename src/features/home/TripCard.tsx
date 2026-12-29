import { StyleSheet, View } from 'react-native';

import { countdownLabel, tripStatus } from '@/domain/dates';
import { formatTripDates } from '@/domain/oneWay';
import { routeLabel } from '@/domain/roadTrip';
import type { Trip, User } from '@/domain/types';
import { TripCoverImage } from '@/features/trip/TripCoverImage';
import { t, tn } from '@/i18n';
import { AvatarStack, Badge, BrandTitle, Icon, PressableScale, Text, useTheme } from '@/ui';

export interface TripCardProps {
  trip: Trip;
  /** La couleur du bandeau, et celle de ce qui est écrit dessus (`tripColors`). */
  colors: { fill: string; ink: string };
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

/** Hauteurs fixes : les cartes se rangent à la main (`TripList`). */
const ART_HEIGHT = 148;
export const TRIP_CARD_HEIGHT = ART_HEIGHT + 66;

/** Carte d'un voyage, comme les images d'Explorer : son illustration en grand, puis son nom et ses dates sur une couleur franche. */
export function TripCard({ trip, colors: band, members, onPress, accessibilityActions, onAccessibilityAction, pinned = false, editing = false, news = 0, testID }: TripCardProps) {
  const { colors, spacing, radius, shadow } = useTheme();
  const status = tripStatus(trip);
  const dates = formatTripDates(trip);
  const countdown = countdownLabel(trip);
  const place = routeLabel(trip.destination);
  // Les dates d'abord : s'il faut couper, c'est la destination. « Week-end à Rome » la dit déjà : pas deux fois.
  const city = place.split(',')[0] ?? '';
  const details = [dates, city && !trip.name.includes(city) ? place : null].filter(Boolean).join(' · ');

  return (
    <PressableScale
      onPress={onPress}
      accessibilityActions={accessibilityActions}
      onAccessibilityAction={(event) => onAccessibilityAction?.(event.nativeEvent.actionName)}
      accessibilityRole="button"
      accessibilityLabel={`${t('home.openTrip', { name: trip.name })}. ${place}. ${dates}. ${countdown}. ${news > 0 ? `${tn('home.news', news)}. ` : ''}${pinned ? `${t('home.pinned')}. ` : ''}${tn('home.membersCount', members.length)}`}
      style={[styles.card, shadow.md, { borderRadius: radius.xl, backgroundColor: band.fill }]}
      testID={testID}>
      <View style={[styles.cover, { borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl }]}>
        <TripCoverImage trip={trip} style={styles.image} />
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
        <AvatarStack users={members} max={4} size={30} ringColor={colors.onMedia} style={styles.people} />
      </View>
      <View style={[styles.caption, { paddingHorizontal: spacing.lg }]}>
        <BrandTitle size={22} color={band.ink} numberOfLines={1}>
          {trip.name}
        </BrandTitle>
        <Text variant="subhead" weight="semibold" numberOfLines={1} style={{ color: band.ink }}>
          {details}
        </Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: { height: TRIP_CARD_HEIGHT },
  cover: { height: ART_HEIGHT, overflow: 'hidden' },
  image: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' },
  people: { position: 'absolute', right: 12, bottom: 10 },
  caption: { flex: 1, justifyContent: 'center', paddingBottom: 2 },
  pin: { position: 'absolute', right: 12, top: 12, width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
});
