import { View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from './ThemeProvider';

/** Pastille rouge « il y a quelque chose à faire ici ». Décorative : le texte lu à voix haute le dit à côté. */
export function AlertDot({ size = 12, borderColor, style, testID }: { size?: number; borderColor?: string; style?: StyleProp<ViewStyle>; testID?: string }) {
  const { colors } = useTheme();
  return (
    <View
      pointerEvents="none"
      testID={testID}
      style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.danger }, borderColor ? { borderWidth: 2, borderColor } : null, style]}
    />
  );
}
