import { ScrollView, StyleSheet, View } from 'react-native';

import type { FeaturedMemory } from '@/domain/memories';
import type { Album, ID, User } from '@/domain/types';
import { t } from '@/i18n';
import { Text, useTheme } from '@/ui';

import { FeaturedCard } from './FeaturedCard';

export interface FeaturedRowProps {
  items: readonly FeaturedMemory[];
  albumsById: ReadonlyMap<ID, Album>;
  usersById: Record<ID, User>;
  meId: ID;
  /** Largeur de l'écran : la carte suivante dépasse un peu, pour donner envie de faire défiler. */
  screenWidth: number;
  onOpen: (item: FeaturedMemory) => void;
}

/** Rangée « À la une » : les dernières cartes postales et vidéos, à faire défiler du doigt. */
export function FeaturedRow({ items, albumsById, usersById, meId, screenWidth, onOpen }: FeaturedRowProps) {
  const { spacing } = useTheme();
  if (items.length === 0) return null;
  // Une seule carte : elle prend toute la largeur. Plusieurs : on laisse voir le bord de la suivante.
  const single = items.length === 1;
  const cardWidth = Math.round(
    single ? screenWidth - spacing.lg * 2 : Math.min(260, Math.max(200, screenWidth * 0.62)),
  );
  const step = cardWidth + spacing.md;

  return (
    <View style={{ gap: spacing.sm }} testID="memories-featured">
      <View style={{ paddingHorizontal: spacing.lg, gap: 2 }}>
        <Text variant="title2" accessibilityRole="header">
          {t('memories.featured.title')}
        </Text>
        <Text variant="footnote" tone="secondary">
          {t('memories.featured.hint')}
        </Text>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        // Le défilement s'arrête proprement sur chaque carte.
        snapToInterval={step}
        decelerationRate="fast"
        scrollEnabled={!single}
        contentContainerStyle={[styles.content, { paddingHorizontal: spacing.lg, gap: spacing.md, paddingVertical: spacing.sm }]}
        testID="memories-featured-list">
        {items.map((item) => (
          <FeaturedCard
            key={item.key}
            item={item}
            albumsById={albumsById}
            usersById={usersById}
            meId={meId}
            width={cardWidth}
            onPress={onOpen}
          />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { alignItems: 'stretch' },
});
