import { StyleSheet, View } from 'react-native';

import { Badge } from './Badge';
import { IconButton, type IconButtonProps } from './IconButton';
import { elevation } from './theme';
import { useTheme } from './ThemeProvider';

/** Bouton rond posé sur une page en couleur ou sur la carte, avec un nombre si besoin. */
export function RoundIcon({ count = 0, ...button }: Omit<IconButtonProps, 'size' | 'filled' | 'style'> & { count?: number }) {
  const theme = useTheme();
  return (
    <View>
      <IconButton {...button} style={[elevation(theme, 'sm'), styles.button, { backgroundColor: theme.colors.surface }]} />
      {count > 0 ? (
        <View style={styles.badge} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Badge count={count} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  button: { width: 44, height: 44, borderRadius: 22 },
  badge: { position: 'absolute', top: -6, right: -6 },
});
