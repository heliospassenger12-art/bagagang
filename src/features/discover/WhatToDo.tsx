import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { t } from '@/i18n';
import { Icon, PressableScale, Text, tonePalette, useTheme } from '@/ui';

import { SHELF_LOOKS, shelfLabel, shelfPath } from './discoverDisplay';
import { useDiscoverData } from './useDiscoverData';
import { useShelves } from './useShelves';

/**
 * « Que faire à Annecy ? », tout en haut de la page du voyage : une rangée de raccourcis vers les rayons d'Explorer qui ont vraiment
 * des lieux ici. Rien tant qu'il n'y en a pas deux.
 */
export function WhatToDo({ ctx }: { ctx: TripContext }) {
  const theme = useTheme();
  const { spacing, radius } = theme;
  const data = useDiscoverData(ctx);
  const shelves = useShelves(ctx, data);
  if (shelves.length < 2) return null;
  const title = data.placeName && data.placeName.length <= 24 ? t('discover.shelves.question', { city: data.placeName }) : t('discover.shelves.questionHere');
  return (
    <View style={{ gap: spacing.sm, paddingTop: spacing.lg }} testID="trip-what-to-do">
      <Text variant="title2" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit style={{ paddingHorizontal: spacing.lg }}>
        {title}
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityLabel={title} contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.sm }}>
        {shelves.map(({ key }) => {
          const look = SHELF_LOOKS[key];
          const palette = tonePalette(theme, look.tone);
          return (
            <PressableScale
              key={key}
              onPress={() => router.navigate(shelfPath(ctx.tripId, key))}
              haptic="selection"
              accessibilityRole="button"
              accessibilityLabel={shelfLabel(key)}
              style={[styles.tile, { backgroundColor: palette.soft, borderRadius: radius.lg, padding: spacing.xs }]}
              testID={`what-to-do-${key}`}>
              <Icon name={look.icon} size={24} color={palette.fg} />
              <Text variant="caption" weight="semibold" align="center" numberOfLines={2} maxFontSizeMultiplier={1.2}>
                {shelfLabel(key)}
              </Text>
            </PressableScale>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { width: 88, height: 80, alignItems: 'center', justifyContent: 'center', gap: 6 },
});
