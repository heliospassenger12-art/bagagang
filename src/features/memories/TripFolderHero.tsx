import { Image as ExpoImage } from 'expo-image';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { countdownLabel } from '@/domain/dates';
import { formatTripDates } from '@/domain/oneWay';
import type { MemoryCounts, TripCover } from '@/domain/memories';
import type { Trip } from '@/domain/types';
import { tripCover } from '@/features/trip/tripCover';
import { t } from '@/i18n';
import { Badge, Button, Card, Divider, Icon, Text, useTheme } from '@/ui';

import { countsLine } from './memoriesText';
import { useCoverUri } from './useCoverUri';
import { routeLabel } from '@/domain/roadTrip';

export interface TripFolderHeroProps {
  trip: Trip;
  finished: boolean;
  /** Ce que l'identité affichée voit dans ce voyage (jamais plus). */
  counts: MemoryCounts;
  cover: TripCover | undefined;
  onOpenTrip: () => void;
  onOpenOffline: () => void;
}

const COVER_HEIGHT = 168;

/**
 * En-tête d'un dossier ouvert : grande couverture avec le nom et les dates, le résumé
 * (« 2 cartes postales · 3 vidéos… »), le bouton « Ouvrir le voyage » pour le reprendre, et le
 * rappel « Gardé sur ce téléphone » qui mène à l'écran Hors ligne de CE voyage.
 */
export function TripFolderHero({ trip, finished, counts, cover, onOpenTrip, onOpenOffline }: TripFolderHeroProps) {
  const { colors, spacing, radius } = useTheme();
  const dates = formatTripDates(trip);
  const status = countdownLabel(trip);
  // Photo qui ne se charge pas : on revient à l'illustration du voyage.
  const { uri: coverUri, onError: onCoverError } = useCoverUri(cover);
  const place = trip.destination ? `${routeLabel(trip.destination)} · ${dates}` : dates;

  return (
    <Card padding="none" testID={`memories-trip-header-${trip.id}`}>
      <View
        style={[
          styles.cover,
          { height: COVER_HEIGHT, backgroundColor: colors.surfaceAlt, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg },
        ]}>
        {coverUri ? (
          <ExpoImage
            source={{ uri: coverUri }}
            contentFit="cover"
            accessible={false}
            onError={onCoverError}
            style={StyleSheet.absoluteFill}
          />
        ) : (
          <Image source={tripCover(trip)} resizeMode="cover" accessibilityIgnoresInvertColors style={styles.fill} />
        )}
        {/* Voile sombre : le texte blanc reste lisible sur n'importe quelle photo. */}
        <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]} />
        <View style={[styles.coverText, { padding: spacing.lg, gap: spacing.xs }]}>
          <Badge text={status} tone={finished ? 'neutral' : 'success'} style={styles.badge} />
          <Text variant="title2" tone="inverse" numberOfLines={2} accessibilityRole="header">
            {trip.name}
          </Text>
          <Text variant="subhead" tone="inverse" numberOfLines={1}>
            {place}
          </Text>
        </View>
      </View>
      <View style={{ padding: spacing.lg, gap: spacing.md }}>
        <Text variant="subhead" tone="secondary" testID={`memories-trip-counts-${trip.id}`}>
          {countsLine(counts)}
        </Text>
        <Button
          title={t('memories.folder.openTrip')}
          accessibilityLabel={t('memories.trip.openA11y', { name: trip.name, dates, status })}
          icon="airplane-outline"
          onPress={onOpenTrip}
          fullWidth
          testID={`memories-trip-open-${trip.id}`}
        />
      </View>
      <Divider inset={spacing.lg} />
      <Pressable
        onPress={onOpenOffline}
        accessibilityRole="button"
        accessibilityLabel={t('memories.trip.offlineA11y', { name: trip.name })}
        testID={`memories-trip-offline-${trip.id}`}
        style={({ pressed }) => [
          styles.row,
          {
            paddingHorizontal: spacing.lg,
            gap: spacing.sm,
            borderBottomLeftRadius: radius.lg,
            borderBottomRightRadius: radius.lg,
          },
          pressed ? { backgroundColor: colors.pressed } : null,
        ]}>
        <Icon name="cloud-done-outline" size={18} tone="success" />
        <Text variant="footnote" tone="secondary" numberOfLines={1} style={styles.flex}>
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
  cover: { overflow: 'hidden', justifyContent: 'flex-end' },
  fill: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  coverText: { alignItems: 'flex-start' },
  badge: { marginBottom: 2 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 48 },
  flex: { flex: 1 },
});
