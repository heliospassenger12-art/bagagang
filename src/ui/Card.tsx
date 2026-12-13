import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { PressableScale } from './PressableScale';
import { elevation, hairline } from './theme';
import { useTheme } from './ThemeProvider';

export type CardPadding = 'none' | 'sm' | 'md' | 'lg';

export interface CardProps {
  children?: ReactNode;
  /** Rend toute la carte tactile. Renseigner alors `accessibilityLabel`. */
  onPress?: () => void;
  /** Marge intérieure : `none` 0, `sm` 12, `md` 16 (défaut), `lg` 24. */
  padding?: CardPadding;
  /** Relief (ombre en clair, filet en sombre). Par défaut `true` ; `false` = simple filet. */
  elevated?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  testID?: string;
}

/** Bloc arrondi posé sur le fond de l'écran. */
export function Card({
  children,
  onPress,
  padding = 'md',
  elevated = true,
  style,
  accessibilityLabel,
  testID,
}: CardProps) {
  const theme = useTheme();
  const { colors, spacing, radius } = theme;
  const paddings: Record<CardPadding, number> = { none: 0, sm: spacing.md, md: spacing.lg, lg: spacing.xl };

  const cardStyle: StyleProp<ViewStyle> = [
    { backgroundColor: colors.surface, borderRadius: radius.lg, padding: paddings[padding] },
    elevated ? elevation(theme, 'md') : { borderWidth: hairline, borderColor: colors.border },
    style,
  ];

  if (onPress) {
    return (
      <PressableScale
        onPress={onPress}
        scaleTo={0.98}
        style={cardStyle}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        testID={testID}>
        {children}
      </PressableScale>
    );
  }
  return (
    <View style={cardStyle} accessibilityLabel={accessibilityLabel} testID={testID}>
      {children}
    </View>
  );
}
