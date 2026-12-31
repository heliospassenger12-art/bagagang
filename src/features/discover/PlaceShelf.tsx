import { useState } from 'react';
import { FlatList, Image, StyleSheet, View } from 'react-native';

import { thumbUrl } from '@/domain/placePhotos';
import type { Place, RankedPlace } from '@/domain/places';
import { t } from '@/i18n';
import { Icon, iconColors, PressableScale, RemoteImage, solid, Text, elevation, useTheme } from '@/ui';

import { awayOf, placeIcon, kindLabel, type AwayFrom } from './discoverDisplay';
import { kindDrawing } from './kindArt';
import { usePlacePhoto } from './usePlacePhoto';

export interface PlaceShelfProps {
  title: string;
  places: readonly RankedPlace[];
  /** D'où partent les distances. */
  from: AwayFrom | undefined;
  onOpen: (placeId: string) => void;
  /** « Tout voir » ; absent quand tout est déjà là. */
  onAll?: () => void;
  allLabel?: string;
  testID: string;
  cardTestID?: (placeId: string) => string;
}

/** Un rayon : son nom, « Tout voir », et des cartes en photo à faire défiler. Prend toute la largeur de l'écran. */
export function PlaceShelf({ title, places, from, onOpen, onAll, allLabel, testID, cardTestID }: PlaceShelfProps) {
  const { spacing } = useTheme();
  return (
    <View style={{ gap: spacing.sm }} testID={testID}>
      <PressableScale
        disabled={!onAll}
        disabledOpacity={1}
        onPress={onAll}
        accessibilityRole={onAll ? 'button' : 'header'}
        accessibilityLabel={allLabel ?? title}
        style={[styles.head, { paddingHorizontal: spacing.lg }]}
        testID={`${testID}-all`}>
        <Text variant="title2" numberOfLines={1} style={styles.flex}>
          {title}
        </Text>
        {onAll ? (
          <>
            <Text variant="subhead" weight="semibold" tone="primary">
              {t('discover.mustSee.all')}
            </Text>
            <Icon name="chevron-forward" size={16} tone="primary" />
          </>
        ) : null}
      </PressableScale>
      {/* Seules les cartes proches de l'écran sont montées : une ville a sept rayons, et chaque carte sa photo. */}
      <FlatList
        horizontal
        data={places}
        keyExtractor={(entry) => entry.place.id}
        renderItem={({ item: entry }) => <ShelfCard entry={entry} from={from} onPress={() => onOpen(entry.place.id)} testID={cardTestID?.(entry.place.id) ?? `${testID}-${entry.place.id}`} />}
        initialNumToRender={3}
        maxToRenderPerBatch={4}
        windowSize={3}
        showsHorizontalScrollIndicator={false}
        accessibilityLabel={title}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.md, paddingBottom: spacing.sm }}
      />
    </View>
  );
}

function ShelfCard({ entry, from, onPress, testID }: { entry: RankedPlace; from: AwayFrom | undefined; onPress: () => void; testID: string }) {
  const theme = useTheme();
  const { colors, radius, spacing } = theme;
  const { place } = entry;
  const kind = kindLabel(place.kind, place.topKind, place.name);
  const facts = [kind, awayOf(entry, from)].filter(Boolean).join(' · ');
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${place.name}. ${facts}`}
      style={[styles.card, { backgroundColor: colors.surface, borderRadius: radius.lg }, elevation(theme, 'md')]}
      testID={testID}>
      <ShelfPhoto place={place} />
      <View style={{ padding: spacing.sm, gap: 2 }}>
        <Text variant="callout" weight="semibold" numberOfLines={2} style={styles.name}>
          {place.name}
        </Text>
        <Text variant="caption" tone="secondary" numberOfLines={1}>
          {facts}
        </Text>
      </View>
    </PressableScale>
  );
}

/** Photo du lieu (crédit sur sa fiche), sinon le dessin de son genre, sinon son icône. */
function ShelfPhoto({ place }: { place: Place }) {
  const icon = placeIcon(place);
  const { fill, ink } = iconColors(icon);
  const { colors, radius, spacing } = useTheme();
  const photo = usePlacePhoto(place);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const shown = photo && failedUrl !== photo.url ? photo : null;
  const drawing = shown ? null : kindDrawing(place);
  return (
    <View style={[styles.photo, { backgroundColor: fill, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg }]}>
      <Icon name={solid(icon)} size={44} color={ink} />
      {shown ? (
        <RemoteImage source={{ uri: thumbUrl(shown, 500) }} style={StyleSheet.absoluteFill} resizeMode="cover" onError={() => setFailedUrl(shown.url)} accessibilityIgnoresInvertColors />
      ) : drawing ? (
        <Image source={drawing.mini} style={styles.drawing} resizeMode="cover" accessibilityIgnoresInvertColors />
      ) : null}
      {shown?.illustration || drawing ? (
        <View style={[styles.badge, { backgroundColor: colors.inverseSurface, borderRadius: radius.pill, paddingHorizontal: spacing.sm }]}>
          <Text variant="caption" weight="semibold" style={{ color: colors.onInverseSurface }}>
            {t('discover.place.illustration')}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 44 },
  card: { width: 200 },
  name: { minHeight: 40 },
  photo: { width: '100%', height: 132, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  drawing: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  badge: { position: 'absolute', top: 6, left: 6, paddingVertical: 2, opacity: 0.9 },
});
