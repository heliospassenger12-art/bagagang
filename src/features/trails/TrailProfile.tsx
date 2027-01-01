import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { t } from '@/i18n';
import { SectionHeader, Text, useTheme } from '@/ui';

import { kmText, metersText, plain } from './trailLook';

const HEIGHT = 110;

/** Le relief du parcours, du départ à l'arrivée. */
export function TrailProfile({ profile, km, color }: { profile: readonly number[]; km: number; color: string }) {
  const { colors, radius, spacing } = useTheme();
  const [width, setWidth] = useState(0);
  if (profile.length < 3) return null;
  const low = Math.min(...profile);
  const high = Math.max(...profile);
  // Un chemin plat reste plat : au moins 150 m d'écart de haut en bas.
  const span = Math.max(150, high - low);
  const points = profile.map((value, index) => `${((index / (profile.length - 1)) * width).toFixed(1)},${(HEIGHT - 8 - ((value - low) / span) * (HEIGHT - 20)).toFixed(1)}`);
  return (
    <View>
      <SectionHeader title={t('trails.profile')} />
      <View
        style={[styles.box, { backgroundColor: colors.surface, borderRadius: radius.lg }]}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        accessible
        accessibilityRole="image"
        accessibilityLabel={t('trails.profileA11y', { low: plain(low), high: plain(high) })}
        testID="trail-profile">
        {width > 0 ? (
          <Svg width={width} height={HEIGHT}>
            <Path d={`M0,${HEIGHT} L${points.join(' L')} L${width},${HEIGHT} Z`} fill={color} fillOpacity={0.28} />
            <Path d={`M${points.join(' L')}`} fill="none" stroke={color} strokeWidth={3} strokeLinejoin="round" />
          </Svg>
        ) : null}
      </View>
      <View style={[styles.legend, { paddingTop: spacing.xs }]}>
        <Text variant="caption" tone="secondary">
          {metersText(low)} → {metersText(high)}
        </Text>
        <Text variant="caption" tone="secondary">
          {kmText(km)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({ box: { height: HEIGHT, overflow: 'hidden' }, legend: { flexDirection: 'row', justifyContent: 'space-between' } });
