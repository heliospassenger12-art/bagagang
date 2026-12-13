import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { haptics } from '@/services/haptics';

import { a11yState } from './a11y';
import { Icon } from './Icon';
import { Text } from './Text';
import { useTheme } from './ThemeProvider';

export interface SelectRowProps {
  title: string;
  subtitle?: string;
  /** Élément à gauche : icône, avatar… */
  left?: ReactNode;
  selected: boolean;
  onPress: () => void;
  /** `radio` : un seul choix possible (rond). `checkbox` : plusieurs choix (case). */
  kind?: 'radio' | 'checkbox';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** Ligne à choisir dans une liste : option unique (rond) ou choix multiple (case). */
export function SelectRow({
  title,
  subtitle,
  left,
  selected,
  onPress,
  kind = 'radio',
  disabled = false,
  style,
  testID,
}: SelectRowProps) {
  const theme = useTheme();
  const { colors, spacing } = theme;

  const press = () => {
    haptics.selection();
    onPress();
  };
  const markOn = kind === 'radio' ? 'radio-button-on' : 'checkbox';
  const markOff = kind === 'radio' ? 'radio-button-off' : 'square-outline';

  return (
    <Pressable
      onPress={press}
      disabled={disabled}
      accessibilityRole={kind}
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      {...a11yState({ checked: selected, disabled })}
      testID={testID}
      style={({ pressed }) => [
        styles.row,
        { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.md },
        pressed ? { backgroundColor: colors.pressed } : null,
        disabled ? styles.disabled : null,
        style,
      ]}>
      {left}
      <View style={styles.texts}>
        <Text variant="body" weight={selected ? 'semibold' : 'regular'}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="footnote" tone="secondary">
            {subtitle}
          </Text>
        ) : null}
      </View>
      <Icon name={selected ? markOn : markOff} size={24} color={selected ? colors.primary : colors.textTertiary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 56 },
  texts: { flex: 1, gap: 2 },
  disabled: { opacity: 0.45 },
});
