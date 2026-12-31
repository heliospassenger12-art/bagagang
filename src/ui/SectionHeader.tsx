import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { BrandTitle } from './BrandText';
import { HitZone } from './HitZone';
import { Text } from './Text';
import { useTheme } from './ThemeProvider';

export interface SectionHeaderProps {
  title: string;
  /** Lien à droite, ex. « Tout voir ». Affiché seulement avec `onAction`. */
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}

/** Titre de section, avec un lien d'action facultatif à droite. */
export function SectionHeader({ title, actionLabel, onAction, style }: SectionHeaderProps) {
  const theme = useTheme();
  const { spacing } = theme;

  return (
    <View style={[styles.row, { gap: spacing.md, marginTop: spacing.xl, marginBottom: spacing.sm }, style]}>
      <BrandTitle size={21} color={theme.colors.text} numberOfLines={2} style={styles.title}>
        {title}
      </BrandTitle>
      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          // Le lien est petit : la zone tactile est étendue à 44 pt.
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          style={({ pressed }) => (pressed ? styles.pressed : null)}>
          <HitZone slop={12} />
          <Text variant="subhead" weight="semibold" tone="primary">
            {actionLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  title: { flex: 1 },
  pressed: { opacity: 0.5 },
});
