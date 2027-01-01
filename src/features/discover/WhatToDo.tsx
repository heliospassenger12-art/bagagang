import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { t } from '@/i18n';
import { Icon, PressableScale, RoundIcon, Text, tonePalette, useTheme } from '@/ui';

import { FAMILY_LOOKS, familyLabel, familyMapPath, familyPath } from './explore';
import { useDiscoverData } from './useDiscoverData';
import { useFamilies } from './useShelves';

/**
 * « Que faire à Annecy ? », tout en haut de la page du voyage : une rangée de raccourcis vers les familles d'Explorer qui ont vraiment
 * des lieux ici (mêmes noms, mêmes icônes). Rien tant qu'il n'y en a pas deux.
 */
export function WhatToDo({ ctx }: { ctx: TripContext }) {
  const theme = useTheme();
  const { spacing, radius } = theme;
  const data = useDiscoverData(ctx);
  const families = useFamilies(ctx, data);
  if (families.length < 2) return null;
  const title = data.at && data.at.length <= 26 ? t('discover.shelves.question', { at: data.at }) : t('discover.shelves.questionHere');
  return (
    <View style={{ gap: spacing.sm, paddingTop: spacing.lg }} testID="trip-what-to-do">
      <View style={[styles.head, { paddingHorizontal: spacing.lg, gap: spacing.sm }]}>
        <Text variant="title2" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit style={styles.title}>
          {title}
        </Text>
        <RoundIcon icon="map-outline" onPress={() => router.push(familyMapPath(ctx.tripId, 'all'))} accessibilityLabel={t('discover.explore.toMap')} testID="what-to-do-map" />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityLabel={title} contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.sm }}>
        {families.map((key) => {
          const look = FAMILY_LOOKS[key];
          const palette = tonePalette(theme, look.tone);
          return (
            <PressableScale
              key={key}
              onPress={() => router.push(familyPath(ctx.tripId, key))}
              haptic="selection"
              accessibilityRole="button"
              accessibilityLabel={familyLabel(key)}
              style={[styles.tile, { backgroundColor: palette.soft, borderRadius: radius.lg, padding: spacing.xs }]}
              testID={`what-to-do-${key}`}>
              <Icon name={look.icon} size={24} color={palette.fg} />
              <Text variant="caption" weight="semibold" align="center" numberOfLines={2} maxFontSizeMultiplier={1.2}>
                {familyLabel(key)}
              </Text>
            </PressableScale>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center' },
  title: { flex: 1, minWidth: 0 },
  // Texte agrandi dans Safari : la tuile grandit avec lui, elle ne coupe pas « Bien manger ».
  tile: { minWidth: 88, minHeight: 80, padding: 4, alignItems: 'center', justifyContent: 'center', gap: 6 },
});
