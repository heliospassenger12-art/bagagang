import { router } from 'expo-router';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { TOP_COVERS } from '@/data/catalog/tops/covers';
import { decodeCommonsPhoto, thumbUrl, type PlacePhoto } from '@/domain/placePhotos';
import { TOP_KINDS, type TopKind } from '@/domain/tops';
import { t } from '@/i18n';
import { Icon, PressableScale, RemoteImage, Text, useTheme } from '@/ui';

import { TOP_ICONS } from './topKinds';

export const COVERS = Object.fromEntries(
  TOP_KINDS.map((kind) => {
    const { photo } = TOP_COVERS[kind];
    return [kind, photo ? decodeCommonsPhoto(photo) : null];
  }),
) as Record<TopKind, PlacePhoto | null>;

/** Une catégorie en photo. `country` : ouvre directement le top de ce pays. `style` : sa taille dans une rangée à faire défiler. */
export function KindTile({ kind, country, style }: { kind: TopKind; country?: string; style?: StyleProp<ViewStyle> }) {
  const { colors, radius, spacing } = useTheme();
  const cover = COVERS[kind];
  const label = t(`tops.kinds.${kind}`);
  return (
    <PressableScale
      onPress={() => router.push(`/tops/${kind}${country ? `?country=${country}` : ''}`)}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[styles.tile, { borderRadius: radius.lg, backgroundColor: colors.primary }, style]}
      testID={`top-kind-${kind}`}>
      {cover ? <RemoteImage source={{ uri: thumbUrl(cover, 500) }} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityIgnoresInvertColors /> : null}
      <View style={[styles.caption, { backgroundColor: colors.overlay, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, gap: spacing.sm }]}>
        <Icon name={TOP_ICONS[kind]} size={18} color={colors.onMedia} />
        <Text variant="subhead" weight="semibold" numberOfLines={2} style={[styles.label, { color: colors.onMedia }]}>
          {label}
        </Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  tile: { width: '47%', flexGrow: 1, height: 128, overflow: 'hidden', justifyContent: 'flex-end' },
  caption: { flexDirection: 'row', alignItems: 'center' },
  label: { flex: 1 },
});
