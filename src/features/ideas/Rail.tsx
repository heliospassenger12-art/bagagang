import { Children, isValidElement, type ReactNode } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import { Icon, PressableScale, Text, useTheme } from '@/ui';

export interface RailProps {
  title: string;
  /** « Tout voir » ; absent quand tout est déjà là. */
  onAll?: () => void;
  /** Petite ligne sous les cartes. */
  note?: string;
  children: ReactNode;
  testID: string;
}

/** Une rangée : son nom, « Tout voir », et des cartes à faire défiler sur toute la largeur de l'écran. */
export function Rail({ title, onAll, note, children, testID }: RailProps) {
  const { spacing } = useTheme();
  return (
    <View testID={testID}>
      <PressableScale
        disabled={!onAll}
        disabledOpacity={1}
        onPress={onAll}
        accessibilityRole={onAll ? 'button' : 'header'}
        accessibilityLabel={onAll ? t('ideas.allA11y', { title }) : title}
        style={[styles.head, { paddingHorizontal: spacing.lg }]}
        testID={`${testID}-all`}>
        <Text variant="title2" numberOfLines={1} style={styles.flex}>
          {title}
        </Text>
        {onAll ? (
          <>
            <Text variant="subhead" weight="semibold" tone="primary">
              {t('ideas.all')}
            </Text>
            <Icon name="chevron-forward" size={16} tone="primary" />
          </>
        ) : null}
      </PressableScale>
      {/* Seules les cartes proches de l'écran sont montées : une page d'idées a une centaine de photos. */}
      <FlatList
        horizontal
        data={Children.toArray(children)}
        keyExtractor={(card, index) => (isValidElement(card) && card.key) || String(index)}
        renderItem={({ item }) => <>{item}</>}
        initialNumToRender={4}
        maxToRenderPerBatch={4}
        windowSize={3}
        showsHorizontalScrollIndicator={false}
        accessibilityLabel={title}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.md }}
      />
      {note ? (
        <Text variant="caption" tone="tertiary" style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.xs }}>
          {note}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 48 },
});
