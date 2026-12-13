import { View, type StyleProp, type ViewStyle } from 'react-native';

import { hairline, type SpacingKey } from './theme';
import { useTheme } from './ThemeProvider';

export interface DividerProps {
  /** Retrait à gauche en points, ex. 56 pour s'aligner sur le texte d'une ligne avec icône. */
  inset?: number;
  /** Marge au-dessus et en dessous (aucune par défaut). */
  spacing?: SpacingKey;
  style?: StyleProp<ViewStyle>;
}

/** Filet de séparation horizontal. */
export function Divider({ inset = 0, spacing, style }: DividerProps) {
  const theme = useTheme();
  return (
    <View
      // Purement décoratif : ignoré par le lecteur d'écran.
      aria-hidden
      style={[
        {
          height: hairline,
          backgroundColor: theme.colors.border,
          marginLeft: inset,
          marginVertical: spacing ? theme.spacing[spacing] : 0,
        },
        style,
      ]}
    />
  );
}
