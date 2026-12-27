import { Image as ExpoImage } from 'expo-image';
import { Image, StyleSheet, View } from 'react-native';

import { countdownLabel } from '@/domain/dates';
import { formatTripDates } from '@/domain/oneWay';
import type { MemoryCounts, TripCover } from '@/domain/memories';
import type { Trip } from '@/domain/types';
import { tripCover } from '@/features/trip/tripCover';
import { t } from '@/i18n';
import { Badge, Icon, PressableScale, Text, useTheme, type IconName } from '@/ui';

import { countsLine } from './memoriesText';
import { useCoverUri } from './useCoverUri';

export interface TripFolderProps {
  trip: Trip;
  finished: boolean;
  /** Ce que l'identité affichée voit dans ce voyage (jamais plus). */
  counts: MemoryCounts;
  /** Vraie photo du voyage (album visible) ; sinon l'illustration du voyage. */
  cover: TripCover | undefined;
  width: number;
  onOpen: () => void;
}

/** Hauteur de l'onglet du dossier (la petite languette en haut à gauche). */
const TAB = 12;

/**
 * Un voyage dans « Souvenirs », dessiné comme un DOSSIER : une languette, la photo de couverture
 * glissée dedans, puis le nom, les dates et le nombre de cartes, vidéos et photos.
 */
export function TripFolder({ trip, finished, counts, cover, width, onOpen }: TripFolderProps) {
  const { colors, spacing, radius } = useTheme();
  const dates = formatTripDates(trip);
  const status = countdownLabel(trip);
  // Photo qui ne se charge pas : on revient à l'illustration du voyage.
  const { uri: coverUri, onError: onCoverError } = useCoverUri(cover);
  const inner = width - 12;
  const imageHeight = Math.round(inner * 0.75);
  const summary = counts.all > 0 ? countsLine(counts) : t('memories.folder.empty');
  const stats: { icon: IconName; value: number; key: string }[] = [
    { icon: 'mail-outline', value: counts.postcards, key: 'postcards' },
    { icon: 'videocam-outline', value: counts.videos, key: 'videos' },
    { icon: 'image-outline', value: counts.photos, key: 'photos' },
  ];
  const shownStats = stats.filter((stat) => stat.value > 0);

  return (
    <PressableScale
      onPress={onOpen}
      scaleTo={0.97}
      accessibilityRole="button"
      accessibilityLabel={t('memories.folder.a11y', { name: trip.name, dates, status, summary })}
      style={{ width }}
      testID={`memories-folder-${trip.id}`}>
      {/* Languette du dossier */}
      <View
        style={[
          styles.tab,
          { width: Math.round(width * 0.42), backgroundColor: colors.primarySoft, borderTopLeftRadius: radius.md, borderTopRightRadius: radius.md },
        ]}
      />
      <View style={[styles.body, { backgroundColor: colors.primarySoft, borderRadius: radius.lg, borderTopLeftRadius: 0 }]}>
        <View style={[styles.imageBox, { height: imageHeight, borderRadius: radius.md, backgroundColor: colors.surfaceAlt }]}>
          {coverUri ? (
            <ExpoImage
              source={{ uri: coverUri }}
              contentFit="cover"
              accessible={false}
              onError={onCoverError}
              style={StyleSheet.absoluteFill}
              testID={`memories-folder-photo-${trip.id}`}
            />
          ) : (
            <Image
              source={tripCover(trip)}
              resizeMode="cover"
              accessibilityIgnoresInvertColors
              style={styles.fill}
              testID={`memories-folder-illustration-${trip.id}`}
            />
          )}
          <Badge text={status} tone={finished ? 'neutral' : 'success'} style={[styles.status, { top: spacing.sm, left: spacing.sm }]} />
        </View>
      </View>
      <View style={{ paddingHorizontal: spacing.xs, paddingTop: spacing.sm, gap: 2 }}>
        <Text variant="headline" numberOfLines={2}>
          {trip.name}
        </Text>
        <Text variant="footnote" tone="secondary" numberOfLines={1}>
          {dates}
        </Text>
        {shownStats.length > 0 ? (
          <View style={[styles.stats, { gap: spacing.sm, marginTop: 2 }]} testID={`memories-folder-counts-${trip.id}`}>
            {shownStats.map((stat) => (
              <View key={stat.key} style={[styles.stat, { gap: 3 }]}>
                <Icon name={stat.icon} size={14} tone="secondary" />
                <Text variant="footnote" weight="semibold" tone="secondary">
                  {stat.value}
                </Text>
              </View>
            ))}
          </View>
        ) : (
          <Text variant="footnote" tone="tertiary" numberOfLines={1} style={{ marginTop: 2 }}>
            {t('memories.folder.empty')}
          </Text>
        )}
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  tab: { height: TAB },
  body: { padding: 6 },
  imageBox: { overflow: 'hidden' },
  fill: { width: '100%', height: '100%' },
  status: { position: 'absolute' },
  stats: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  stat: { flexDirection: 'row', alignItems: 'center' },
});
