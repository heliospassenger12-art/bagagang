import { useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import {
  StyleSheet,
  TextInput,
  View,
  type BlurEvent,
  type FocusEvent,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import { Text } from './Text';
import { useTheme } from './ThemeProvider';

/** Le champ natif, tel que reçu par `ref` (pour appeler `.focus()` par exemple). */
export type TextFieldRef = ComponentRef<typeof TextInput>;

export interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  /** Libellé affiché au-dessus du champ. */
  label?: string;
  /** Message d'erreur : le champ passe en rouge et le message remplace `helper`. */
  error?: string;
  /** Aide affichée sous le champ. */
  helper?: string;
  /** Élément à gauche dans le champ (icône, devise…). */
  left?: ReactNode;
  /** Élément à droite dans le champ (bouton effacer, unité…). */
  right?: ReactNode;
  /** Style du bloc entier (libellé + champ + aide). */
  containerStyle?: StyleProp<ViewStyle>;
  /** Accès au champ natif, ex. pour lui donner le focus. */
  ref?: Ref<TextFieldRef>;
}

/** Champ de saisie avec libellé, aide et erreur. */
export function TextField({
  label,
  error,
  helper,
  left,
  right,
  containerStyle,
  ref,
  multiline = false,
  editable = true,
  onFocus,
  onBlur,
  accessibilityLabel,
  placeholderTextColor,
  ...rest
}: TextFieldProps) {
  const theme = useTheme();
  const { colors, spacing, radius, typography } = theme;
  const [focused, setFocused] = useState(false);

  const handleFocus = (event: FocusEvent) => {
    setFocused(true);
    onFocus?.(event);
  };
  const handleBlur = (event: BlurEvent) => {
    setFocused(false);
    onBlur?.(event);
  };

  const borderColor = error ? colors.danger : focused ? colors.primary : colors.border;

  return (
    <View style={[{ gap: spacing.xs + 2 }, containerStyle]}>
      {label ? (
        <Text variant="subhead" weight="medium" tone="secondary">
          {label}
        </Text>
      ) : null}
      <View
        style={[
          styles.field,
          {
            backgroundColor: colors.surface,
            borderColor,
            borderRadius: radius.md,
            paddingHorizontal: spacing.md,
            gap: spacing.sm,
          },
          multiline ? styles.fieldMultiline : null,
          editable ? null : styles.readOnly,
        ]}>
        {left}
        <TextInput
          {...rest}
          ref={ref}
          multiline={multiline}
          editable={editable}
          onFocus={handleFocus}
          onBlur={handleBlur}
          accessibilityLabel={accessibilityLabel ?? label}
          placeholderTextColor={placeholderTextColor ?? colors.textTertiary}
          selectionColor={colors.primary}
          textAlignVertical={multiline ? 'top' : 'center'}
          style={[
            styles.input,
            {
              color: colors.text,
              fontSize: typography.body.fontSize,
              paddingVertical: spacing.md,
            },
            multiline ? styles.inputMultiline : null,
          ]}
        />
        {right}
      </View>
      {error ? (
        <Text variant="footnote" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : helper ? (
        <Text variant="footnote" tone="secondary">
          {helper}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { flexDirection: 'row', alignItems: 'center', minHeight: 48, borderWidth: 1.5 },
  fieldMultiline: { alignItems: 'flex-start' },
  readOnly: { opacity: 0.6 },
  // Largeur 0 + style « solid » : retire le cadre que le navigateur ajoute sur le web (le champ a déjà sa bordure).
  input: { flex: 1, minWidth: 0, outlineWidth: 0, outlineStyle: 'solid' },
  inputMultiline: { minHeight: 96 },
});
