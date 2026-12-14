import { StyleSheet, View } from 'react-native';

import { formatDistance } from '@/domain/itinerary';
import type { RankedPlace } from '@/domain/places';
import type { ID, User } from '@/domain/types';
import { t } from '@/i18n';
import { AvatarStack, Card, Icon, Text, useTheme } from '@/ui';

import { durationLabel, joinNames, KIND_ICONS, kindLabel, priceLabel, themeLabel } from './discoverDisplay';
import { EscaleStars } from './EscaleStars';

export interface PlaceCardProps {
  ranked: RankedPlace;
  usersById: Record<ID, User>;
  meId: ID;
  /** Nombre de personnes dont les goûts sont connus (pour « Plaît à tout le groupe »). */
  peopleWithThemes: number;
  /** Ligne d'en-tête facultative (« Pour Malik »). */
  eyebrow?: string;
  onPress: () => void;
  testID?: string;
}

/** Carte d'un lieu suggéré : type, nom, distance, durée, prix, note Escale, qui ça peut plaire. */
export function PlaceCard({ ranked, usersById, meId, peopleWithThemes, eyebrow, onPress, testID }: PlaceCardProps) {
  const { colors, radius, spacing } = useTheme();
  const { place, distanceMeters, likedBy, wishedBy, matchedThemes } = ranked;
  const name = (id: ID) => (id === meId ? t('discover.group.you') : (usersById[id]?.name ?? '?'));
  const likers = likedBy.map((id) => usersById[id]).filter((user): user is User => !!user);
  const facts = [
    kindLabel(place.kind),
    distanceMeters !== null ? formatDistance(distanceMeters) : null,
    durationLabel(place.durationMin) || null,
    place.price !== null ? priceLabel(place.price) : null,
  ].filter((part): part is string => !!part);

  const reason =
    wishedBy.length > 0
      ? t('discover.screen.wishOf', { names: joinNames(wishedBy.map(name)) })
      : likedBy.length > 0
        ? likedBy.length === peopleWithThemes && peopleWithThemes > 1
          ? t('discover.screen.matchEveryone')
          : t('discover.screen.matchFor', { names: joinNames(likedBy.map(name)) })
        : null;

  return (
    <Card onPress={onPress} accessibilityLabel={`${place.name}. ${facts.join(', ')}. ${reason ?? ''}`} testID={testID}>
      <View style={[styles.row, { gap: spacing.md }]}>
        <View style={[styles.icon, { backgroundColor: colors.primarySoft, borderRadius: radius.md }]}>
          <Icon name={KIND_ICONS[place.kind]} size={24} tone="primary" />
        </View>
        <View style={[styles.flex, { gap: 2 }]}>
          {eyebrow ? (
            <Text variant="caption" tone="accent" weight="semibold">
              {eyebrow}
            </Text>
          ) : null}
          <Text variant="headline" numberOfLines={2}>
            {place.name}
          </Text>
          <Text variant="footnote" tone="secondary" numberOfLines={1}>
            {facts.join(' · ')}
          </Text>
          <View style={[styles.row, { gap: spacing.sm, marginTop: 2 }]}>
            <EscaleStars place={place} />
            {matchedThemes.length > 0 ? (
              <Text variant="caption" tone="primary" weight="medium" numberOfLines={1} style={styles.flex}>
                {matchedThemes.slice(0, 2).map(themeLabel).join(' · ')}
              </Text>
            ) : null}
          </View>
        </View>
        <Icon name="chevron-forward" size={18} tone="tertiary" />
      </View>
      {reason ? (
        <View
          style={[
            styles.row,
            styles.reason,
            { gap: spacing.sm, marginTop: spacing.md, paddingTop: spacing.sm, borderTopColor: colors.border },
          ]}>
          {likers.length > 0 ? <AvatarStack users={likers} size={22} max={4} ringColor={colors.surface} /> : (
            <Icon name="heart" size={16} tone="accent" />
          )}
          <Text variant="footnote" tone={wishedBy.length > 0 ? 'accent' : 'secondary'} weight="medium" style={styles.flex} numberOfLines={2}>
            {reason}
          </Text>
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  icon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  reason: { borderTopWidth: StyleSheet.hairlineWidth },
});
