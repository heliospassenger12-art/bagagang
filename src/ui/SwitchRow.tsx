import { Platform, Pressable, StyleSheet, Switch, View, type StyleProp, type ViewStyle } from 'react-native';

import { haptics } from '@/services/haptics';

import { a11yState } from './a11y';
import type { IconName } from './Icon';
import { IconTile } from './IconTile';
import { Text } from './Text';
import { useTheme } from './ThemeProvider';

export interface SwitchRowProps {
  label: string;
  /** Explication sous le libellé. */
  description?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  icon?: IconName;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** Ligne de réglage avec interrupteur. Toute la ligne est tactile. */
export function SwitchRow({
  label,
  description,
  value,
  onValueChange,
  icon,
  disabled = false,
  style,
  testID,
}: SwitchRowProps) {
  const theme = useTheme();
  const { colors, spacing } = theme;

  const toggle = () => {
    haptics.selection();
    onValueChange(!value);
  };

  return (
    <Pressable
      onPress={toggle}
      disabled={disabled}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityHint={description}
      {...a11yState({ checked: value, disabled })}
      testID={testID}
      style={({ pressed }) => [
        styles.row,
        { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.md },
        pressed ? { backgroundColor: colors.pressed } : null,
        disabled ? styles.disabled : null,
        style,
      ]}>
      {icon ? <IconTile icon={icon} /> : null}
      <View style={styles.texts}>
        <Text variant="body">{label}</Text>
        {description ? (
          <Text variant="footnote" tone="secondary">
            {description}
          </Text>
        ) : null}
      </View>
      {/* L'interrupteur ne capte pas le toucher : c'est la ligne entière qui bascule (une seule cible pour VoiceOver). */}
      <View ref={inert} style={styles.switch} aria-hidden>
        <Switch
          value={value}
          onValueChange={onValueChange}
          disabled={disabled}
          trackColor={{ false: colors.border, true: colors.primary }}
          ios_backgroundColor={colors.border}
          tabIndex={-1}
        />
      </View>
    </Pressable>
  );
}

/** Dans un navigateur, l'interrupteur resterait atteignable au clavier : une deuxième cible, sans nom. */
const inert = (node: unknown) => {
  if (Platform.OS === 'web') (node as HTMLElement | null)?.setAttribute('inert', '');
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 56 },
  texts: { flex: 1, gap: 2 },
  switch: { pointerEvents: 'none' },
  disabled: { opacity: 0.45 },
});
