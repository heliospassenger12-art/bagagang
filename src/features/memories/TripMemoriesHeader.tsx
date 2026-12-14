import { Image, Pressable, StyleSheet, View } from 'react-native';

import { countdownLabel, formatDateRange } from '@/domain/dates';
import type { MemoryCounts } from '@/domain/memories';
import type { Trip } from '@/domain/types';
import { t } from '@/i18n';
import { Badge, Card, COVERS, Divider, Icon, Text, useTheme } from '@/ui';

import { countsLine } from './memoriesText';

export interface TripMemoriesHeaderProps {
  trip: Trip;
  /** Voyage terminé : ses souvenirs restent là. */
  finished: boolean;
  /** Compteurs de ce que l'identité affichée voit dans ce voyage (avant tout filtre). */
  counts: MemoryCounts;
  onOpenTrip: () => void;
  onOpenOffline: () => void;
}

const COVER = 56;

/**
 * En-tête d'un voyage dans « Souvenirs » : illustration, nom, dates, état (« Terminé »…), compteurs,
 * et le rappel « Gardé sur ce téléphone » qui mène à l'écran Hors ligne de CE voyage.
 */
export function TripMemoriesHeader({ trip, finished, counts, onOpenTrip, onOpenOffline }: TripMemoriesHeaderProps) {
  const { colors, spacing, radius } = useTheme();
  const dates = formatDateRange(trip.startDate, trip.endDate);
  const status = countdownLabel(trip);
  const place = trip.destination ? `${trip.destination} · ${dates}` : dates;

  return (
    <Card padding="none" testID={`memories-trip-header-${trip.id}`}>
      <Pressable
        onPress={onOpenTrip}
        accessibilityRole="button"
        accessibilityLabel={t('memories.trip.openA11y', { name: trip.name, dates, status })}
        testID={`memories-trip-open-${trip.id}`}
        style={({ pressed }) => [
          styles.row,
          styles.top,
          { padding: spacing.md, gap: spacing.md, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg },
          pressed ? { backgroundColor: colors.pressed } : null,
        ]}>
        <Image
          source={COVERS[trip.coverKey]}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
          style={[styles.cover, { borderRadius: radius.md, backgroundColor: colors.surfaceAlt }]}
        />
        <View style={[styles.texts, { gap: 2 }]}>
          {/* Le nom garde toute la largeur : l'état du voyage (« Terminé »…) passe sur sa propre ligne. */}
          <Text variant="headline" numberOfLines={2} accessibilityRole="header">
            {trip.name}
          </Text>
          <Text variant="footnote" tone="secondary" numberOfLines={1}>
            {place}
          </Text>
          <Badge
            text={status}
            tone={finished ? 'neutral' : 'success'}
            style={{ marginVertical: spacing.xs }}
          />
          <Text variant="footnote" tone="secondary" numberOfLines={2} testID={`memories-trip-counts-${trip.id}`}>
            {countsLine(counts)}
          </Text>
        </View>
        <Icon name="chevron-forward" size={18} tone="tertiary" style={styles.chevron} />
      </Pressable>
      <Divider inset={spacing.md} />
      <Pressable
        onPress={onOpenOffline}
        accessibilityRole="button"
        accessibilityLabel={t('memories.trip.offlineA11y', { name: trip.name })}
        testID={`memories-trip-offline-${trip.id}`}
        style={({ pressed }) => [
          styles.row,
          styles.offline,
          {
            paddingHorizontal: spacing.md,
            gap: spacing.sm,
            borderBottomLeftRadius: radius.lg,
            borderBottomRightRadius: radius.lg,
          },
          pressed ? { backgroundColor: colors.pressed } : null,
        ]}>
        <Icon name="cloud-done-outline" size={18} tone="success" />
        <Text variant="footnote" tone="secondary" numberOfLines={1} style={styles.texts}>
          {t('memories.trip.kept')}
        </Text>
        <Text variant="footnote" weight="semibold" tone="primary" numberOfLines={1}>
          {t('memories.trip.offline')}
        </Text>
        <Icon name="chevron-forward" size={14} tone="primary" />
      </Pressable>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  // L'illustration reste en haut quand le texte prend plusieurs lignes ; la flèche reste au milieu.
  top: { alignItems: 'flex-start' },
  chevron: { alignSelf: 'center' },
  texts: { flex: 1 },
  cover: { width: COVER, height: COVER },
  // Zone de toucher d'au moins 44 pt.
  offline: { minHeight: 44 },
});
