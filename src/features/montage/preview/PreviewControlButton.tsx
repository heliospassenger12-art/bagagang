import { StyleSheet } from 'react-native';

import { a11yState, darkColors, Icon, PressableScale, type IconName } from '@/ui';

export interface PreviewControlButtonProps {
  icon: IconName;
  accessibilityLabel: string;
  onPress: () => void;
  /** Bouton principal (lecture / pause) : plus grand, en couleur. */
  primary?: boolean;
  disabled?: boolean;
  testID?: string;
}

/**
 * Bouton rond des commandes de l'aperçu. La scène de l'aperçu est toujours sombre, en thème clair
 * comme en sombre : ces boutons prennent donc leurs couleurs dans la palette sombre.
 */
export function PreviewControlButton({
  icon,
  accessibilityLabel,
  onPress,
  primary = false,
  disabled = false,
  testID,
}: PreviewControlButtonProps) {
  const size = primary ? 60 : 48;
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      haptic="light"
      scaleTo={0.92}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      {...a11yState({ disabled })}
      testID={testID}
      style={[
        styles.button,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: primary ? darkColors.primary : darkColors.surfaceAlt,
        },
      ]}>
      <Icon name={icon} size={primary ? 28 : 22} color={primary ? darkColors.onPrimary : darkColors.text} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: { alignItems: 'center', justifyContent: 'center' },
});
