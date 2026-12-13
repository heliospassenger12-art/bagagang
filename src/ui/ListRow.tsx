import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { a11yState } from './a11y';
import { Icon } from './Icon';
import { Text } from './Text';
import { useTheme } from './ThemeProvider';

export interface ListRowProps {
  title: string;
  subtitle?: string;
  /** Élément à gauche : icône, avatar, case à cocher… */
  left?: ReactNode;
  /** Élément à droite : valeur, badge, bouton… */
  right?: ReactNode;
  onPress?: () => void;
  onLongPress?: () => void;
  /** Petit chevron à droite, pour une ligne qui ouvre un autre écran. */
  chevron?: boolean;
  /** Action dangereuse (suppression) : titre en rouge. */
  destructive?: boolean;
  disabled?: boolean;
  /** Par défaut : titre + sous-titre. */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Ligne de liste. Sans fond propre : à poser dans une `Card padding="none"`
 * ou directement sur l'écran. À l'appui, la ligne se teinte (elle ne rétrécit
 * pas, contrairement aux boutons).
 */
export function ListRow({
  title,
  subtitle,
  left,
  right,
  onPress,
  onLongPress,
  chevron = false,
  destructive = false,
  disabled = false,
  accessibilityLabel,
  style,
  testID,
}: ListRowProps) {
  const theme = useTheme();
  const { colors, spacing } = theme;
  const interactive = !!onPress || !!onLongPress;

  const content = (
    <>
      {left}
      <View style={styles.texts}>
        <Text variant="body" tone={destructive ? 'danger' : 'default'} numberOfLines={2}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="footnote" tone="secondary" numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
      {chevron ? <Icon name="chevron-forward" size={18} tone="tertiary" /> : null}
    </>
  );

  const rowStyle: StyleProp<ViewStyle> = [
    styles.row,
    { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.md },
    disabled ? styles.disabled : null,
  ];

  if (!interactive) {
    return (
      <View style={[rowStyle, style]} testID={testID}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? (subtitle ? `${title}, ${subtitle}` : title)}
      {...a11yState({ disabled })}
      testID={testID}
      style={({ pressed }) => [rowStyle, pressed ? { backgroundColor: colors.pressed } : null, style]}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 52 },
  texts: { flex: 1, gap: 2 },
  disabled: { opacity: 0.45 },
});
