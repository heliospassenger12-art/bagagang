import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

import { INSPIRATION } from '@/data/inspirationThemes';
import { t } from '@/i18n';
import { COVERS, globeColors, PressableScale, Text, useTheme } from '@/ui';
import { brand } from '@/ui/brand';

/** « Pas encore d'idée ? » : deux tuiles côte à côte, « Où partir ? » (photo) et « Le globe » (dessin). */
export function IdeaTiles() {
  const { spacing } = useTheme();
  const cover = INSPIRATION.find((theme) => theme.cover)?.cover ?? null;
  return (
    <View style={[styles.row, { gap: spacing.md }]}>
      <Tile
        title={t('inspiration.title')}
        hint={t('inspiration.entryHint')}
        label={t('inspiration.entryA11y')}
        onPress={() => router.push('/inspiration')}
        testID="open-inspiration">
        {/* Illustration embarquée dessous : sans réseau, la tuile n'est jamais vide. */}
        <Image source={COVERS.nature} style={styles.image} resizeMode="cover" accessibilityIgnoresInvertColors />
        {cover ? <Image source={{ uri: cover.url }} style={styles.image} resizeMode="cover" accessibilityIgnoresInvertColors /> : null}
      </Tile>
      <Tile
        title={t('globe.title')}
        hint={t('globe.entryHint')}
        label={t('globe.entryA11y')}
        onPress={() => router.push('/globe')}
        testID="open-globe">
        <View style={[styles.image, styles.sky]}>
          <Svg width={150} height={150} viewBox="0 0 56 56" style={styles.globe}>
            <Circle cx={28} cy={28} r={24} fill={globeColors.ocean} stroke={globeColors.outline} strokeWidth={1.5} />
            <Path d="M17 14c5-3 9-1 9 3s-4 4-3 8 6 3 6 8-5 8-9 6-6-9-6-14 1-9 3-11z" fill={globeColors.land[0]} />
            <Path d="M35 12c4 1 8 5 9 9s-2 5-5 4-3-4-5-6-2-6 1-7z" fill={globeColors.land[1]} />
            <Path d="M36 31c3-1 7 1 7 4s-3 7-6 7-4-4-4-6 1-4 3-5z" fill={globeColors.land[3]} />
            <Ellipse cx={20} cy={17} rx={8} ry={4} fill={globeColors.shine} opacity={0.3} transform="rotate(-32 20 17)" />
            <Circle cx={30} cy={22} r={2.6} fill={globeColors.pins.city} stroke={globeColors.pinBorder} strokeWidth={1} />
          </Svg>
        </View>
      </Tile>
    </View>
  );
}

function Tile({ title, hint, label, onPress, testID, children }: {
  title: string;
  hint: string;
  label: string;
  onPress: () => void;
  testID: string;
  children: ReactNode;
}) {
  const { colors, spacing, radius, shadow } = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      testID={testID}
      style={[styles.tile, shadow.md, { borderRadius: radius.xl, backgroundColor: colors.surface }]}>
      <View style={[styles.picture, { borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl }]}>{children}</View>
      <View style={{ padding: spacing.md }}>
        <Text variant="headline" numberOfLines={1}>
          {title}
        </Text>
        <Text variant="footnote" tone="secondary" numberOfLines={2}>
          {hint}
        </Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  tile: { flex: 1 },
  picture: { height: 104, overflow: 'hidden' },
  image: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' },
  sky: { backgroundColor: brand.colors.nuit, alignItems: 'center' },
  globe: { marginTop: 16 },
});
