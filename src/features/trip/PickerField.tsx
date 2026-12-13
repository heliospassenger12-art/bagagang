import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { t } from '@/i18n';
import { Icon, PressableScale, Text, useTheme, type IconName } from '@/ui';

export interface PickerFieldProps {
  label: string;
  /** Valeur affichée dans le champ. */
  value: string;
  helper?: string;
  icon?: IconName;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Champ « à choix » : il ressemble à un champ de saisie, mais le toucher ouvre
 * une liste (devise, fuseau horaire) au lieu du clavier.
 */
export function PickerField({ label, value, helper, icon, onPress, style, testID }: PickerFieldProps) {
  const theme = useTheme();
  const { colors, spacing, radius } = theme;

  return (
    <View style={[{ gap: spacing.xs + 2 }, style]}>
      <Text variant="subhead" weight="medium" tone="secondary">
        {label}
      </Text>
      <PressableScale
        onPress={onPress}
        scaleTo={0.99}
        accessibilityRole="button"
        accessibilityLabel={`${label}. ${t('trip.form.choose', { label: value })}`}
        testID={testID}
        style={[
          styles.field,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderRadius: radius.md,
            paddingHorizontal: spacing.md,
            gap: spacing.sm,
          },
        ]}>
        {icon ? <Icon name={icon} size={20} tone="secondary" /> : null}
        <Text variant="body" numberOfLines={1} style={styles.value}>
          {value}
        </Text>
        <Icon name="chevron-down" size={18} tone="tertiary" />
      </PressableScale>
      {helper ? (
        <Text variant="footnote" tone="secondary">
          {helper}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // Mêmes dimensions que `TextField` pour que les champs s'alignent dans le formulaire.
  field: { flexDirection: 'row', alignItems: 'center', minHeight: 48, borderWidth: 1.5 },
  value: { flex: 1 },
});
