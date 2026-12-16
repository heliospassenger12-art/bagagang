import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Text, useTheme } from '@/ui';

/** Pastille rouge « ! » : il manque un papier demandé (décorative, dite dans l'étiquette VoiceOver du parent). */
export function AlertDot({ size = 20, style, testID }: { size?: number; style?: StyleProp<ViewStyle>; testID?: string }) {
  const { colors } = useTheme();
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[
        styles.dot,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: colors.danger, borderColor: colors.surface },
        style,
      ]}
      testID={testID}>
      <Text variant="caption" weight="bold" style={{ color: colors.onDanger, fontSize: size * 0.65, lineHeight: size * 0.8 }}>
        !
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  dot: { alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
});
