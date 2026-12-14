import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import { PressableScale, Text, useTheme } from '@/ui';

import { MAP_MAX_PLACES, type DiscoverMapProps } from './discoverMapTypes';

const DOT = 26;
const METERS_PER_DEGREE = 111_320;

/**
 * Plan simplifié dessiné par l'app (sans Internet, et dans un navigateur) : le point de départ au
 * centre, le cercle du rayon, et les lieux numérotés comme dans la liste.
 */
export function DiscoverSchema({ center, centerLabel, radiusKm, places, height, onOpen, testID }: DiscoverMapProps) {
  const { colors, radius, spacing } = useTheme();
  const [width, setWidth] = useState(0);
  const size = Math.min(width, height);
  const half = size / 2;
  const scale = size > 0 ? (half - DOT) / (radiusKm * 1000) : 0;
  const cosLat = Math.cos((center.latitude * Math.PI) / 180);
  const shown = places.slice(0, MAP_MAX_PLACES);

  return (
    <View
      style={[styles.root, { height, borderRadius: radius.lg, backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      accessibilityLabel={t('discover.screen.mapA11y')}
      testID={testID}>
      <Text
        variant="caption"
        tone="secondary"
        style={[
          styles.title,
          { top: spacing.sm, left: spacing.sm, backgroundColor: colors.surface, borderRadius: radius.pill, paddingHorizontal: spacing.sm, zIndex: 1 },
        ]}>
        {t('discover.screen.mapSchemaTitle')}
      </Text>
      {size > 0 ? (
        <View style={{ width: size, height: size }}>
          <View
            style={[
              styles.circle,
              {
                left: DOT / 2,
                top: DOT / 2,
                width: size - DOT,
                height: size - DOT,
                borderRadius: size,
                borderColor: colors.primary,
                backgroundColor: colors.primarySoft,
              },
            ]}
          />
          <View
            style={[styles.center, { left: half - 8, top: half - 8, backgroundColor: colors.accent, borderColor: colors.surface }]}
            accessible
            accessibilityLabel={`${t('discover.screen.mapCenter')} : ${centerLabel}`}
          />
          {shown.map((entry, index) => {
            const dx = (entry.place.longitude - center.longitude) * METERS_PER_DEGREE * cosLat * scale;
            const dy = (entry.place.latitude - center.latitude) * METERS_PER_DEGREE * scale;
            return (
              <PressableScale
                key={entry.place.id}
                onPress={() => onOpen(entry.place.id)}
                accessibilityRole="button"
                accessibilityLabel={t('discover.screen.openPlace', { name: entry.place.name })}
                hitSlop={9}
                style={[
                  styles.dot,
                  {
                    left: half + dx - DOT / 2,
                    top: half - dy - DOT / 2,
                    backgroundColor: colors.primary,
                    borderColor: colors.surface,
                  },
                ]}
                testID={`discover-dot-${index + 1}`}>
                <Text variant="caption" weight="bold" tone="onPrimary">
                  {String(index + 1)}
                </Text>
              </PressableScale>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  title: { position: 'absolute' },
  circle: { position: 'absolute', borderWidth: 1.5, borderStyle: 'dashed' },
  center: { position: 'absolute', width: 16, height: 16, borderRadius: 8, borderWidth: 3 },
  dot: {
    position: 'absolute',
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
