import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { RankedPlace } from '@/domain/places';
import type { ID, User } from '@/domain/types';
import { t } from '@/i18n';
import { AvatarStack, Card, Icon, RemoteImage, Text, useTheme } from '@/ui';

import { AccessLine } from './AccessLine';
import { accessLabel, placeLine, reasonOf, themeLabel, type AwayFrom } from './discoverDisplay';
import { EscaleStars } from './EscaleStars';
import { PlaceThumb } from './PlaceThumb';
import { usePlacePhoto } from './usePlacePhoto';

export interface PlaceCardProps {
  ranked: RankedPlace;
  usersById: Record<ID, User>;
  meId: ID;
  /** Combien on est (« Dans les goûts de tout le gang »). */
  gangSize: number;
  /** Ligne d'en-tête facultative (« Pour Malik »). */
  eyebrow?: string;
  /** Carte serrée (sous la carte de la ville) : petite vignette au lieu de la grande photo. */
  compact?: boolean;
  /** D'où partent les distances. */
  from?: AwayFrom;
  /** « Fermé le lundi » (`closedLabel`), pour le jour dont on parle. */
  closed?: string | null;
  /** Quelqu'un du gang est à mobilité réduite : l'accès en fauteuil se lit sur la carte. */
  access?: boolean;
  onPress: () => void;
  testID?: string;
}

/**
 * Carte d'un lieu suggéré : type, nom, distance, cuisine ou temps sur place, prix, coup de cœur ou renommée, qui ça peut plaire.
 * Avec une photo (Wikimedia Commons, crédit sur la fiche du lieu), elle s'affiche EN GRAND en tête
 * de carte : c'est elle qui donne envie. Sans photo, ou en version `compact`, une petite vignette.
 */
export function PlaceCard({ ranked, usersById, meId, gangSize, eyebrow, compact = false, from, closed, access = false, onPress, testID }: PlaceCardProps) {
  const { colors, spacing, radius } = useTheme();
  const photo = usePlacePhoto(ranked.place);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const bigPhoto = !compact && photo !== null && failedUrl !== photo.url ? photo : null;
  const { place, likedBy, wishedBy, matchedThemes } = ranked;
  const likers = likedBy.map((id) => usersById[id]).filter((user): user is User => !!user);
  const facts = placeLine(ranked, from);

  const reason = reasonOf(ranked, { meId, usersById, gangSize });

  return (
    <Card onPress={onPress} accessibilityLabel={[place.name, facts.join(', '), access ? accessLabel(place) : null, closed, reason].filter(Boolean).join('. ')} testID={testID}>
      {bigPhoto ? (
        <View style={[styles.photo, { borderRadius: radius.md, backgroundColor: colors.surfaceAlt, marginBottom: spacing.md }]} testID="place-card-photo">
          <RemoteImage
            source={{ uri: bigPhoto.url }}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
            onError={() => setFailedUrl(bigPhoto.url)}
            accessibilityIgnoresInvertColors
          />
          {bigPhoto.illustration ? (
            <View
              style={[styles.badge, { backgroundColor: colors.inverseSurface, borderRadius: radius.pill, paddingHorizontal: spacing.sm }]}
              accessible
              accessibilityLabel={t('discover.place.illustrationA11y', { dish: bigPhoto.illustration })}
              testID="place-card-illustration">
              <Text variant="caption" weight="semibold" style={{ color: colors.onInverseSurface }} numberOfLines={1}>
                {t('discover.place.illustration')}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}
      <View style={[styles.row, { gap: spacing.md }]}>
        {bigPhoto ? null : <PlaceThumb place={place} size={compact ? 56 : 88} />}
        <View style={[styles.flex, { gap: 2 }]}>
          {eyebrow ? (
            <Text variant="caption" tone="accent" weight="semibold">
              {eyebrow}
            </Text>
          ) : null}
          <Text variant="headline" numberOfLines={2}>
            {place.name}
          </Text>
          <Text variant="footnote" tone="secondary" numberOfLines={2}>
            {facts.join(' · ')}
          </Text>
          {access ? <AccessLine place={place} /> : null}
          {closed ? (
            <Text variant="footnote" weight="semibold" tone="danger" testID="place-card-closed">
              {closed}
            </Text>
          ) : null}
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
  reason: { borderTopWidth: StyleSheet.hairlineWidth },
  photo: { width: '100%', aspectRatio: 16 / 9, overflow: 'hidden' },
  badge: { position: 'absolute', top: 8, left: 8, paddingVertical: 3, opacity: 0.9 },
});
