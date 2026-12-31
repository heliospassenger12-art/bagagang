import { Pressable, StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import { HitZone, Icon, Text, useTheme, type IconName } from '@/ui';

export interface MemorySubHeaderProps {
  icon: IconName;
  title: string;
  /** Nombre total de souvenirs de cette rubrique dans le voyage. */
  count: number;
  /** Présent quand la rubrique est abrégée : « Tout voir » applique le filtre correspondant. */
  onSeeAll?: () => void;
  testID?: string;
}

/** Petit titre d'une rubrique à l'intérieur d'un voyage : « Cartes postales · 3 … Tout voir ». */
export function MemorySubHeader({ icon, title, count, onSeeAll, testID }: MemorySubHeaderProps) {
  const { spacing } = useTheme();
  return (
    <View style={[styles.row, { gap: spacing.sm }]} testID={testID}>
      <Icon name={icon} size={18} tone="secondary" />
      <Text variant="headline" accessibilityRole="header" numberOfLines={1} style={styles.shrink}>
        {title}
      </Text>
      <Text variant="subhead" tone="tertiary">
        {count}
      </Text>
      <View style={styles.flex} />
      {onSeeAll ? (
        <Pressable
          onPress={onSeeAll}
          // Le lien est petit : la zone tactile est étendue à 44 pt.
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={t('memories.sections.seeAllA11y', { label: title })}
          testID={testID ? `${testID}-all` : undefined}
          style={({ pressed }) => (pressed ? styles.pressed : null)}>
          <HitZone slop={12} />
          <Text variant="subhead" weight="semibold" tone="primary">
            {t('memories.sections.seeAll')}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 28 },
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  pressed: { opacity: 0.5 },
});
