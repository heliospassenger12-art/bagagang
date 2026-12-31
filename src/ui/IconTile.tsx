import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Icon, type IconName } from './Icon';
import { iconColors } from './iconColors';

export interface IconTileProps {
  icon: IconName;
  /** Côté du carré (par défaut 36). */
  size?: number;
  /** Une autre couleur que celle de l'icône. */
  colors?: { fill: string; ink: string };
  style?: StyleProp<ViewStyle>;
}

/** Une icône pleine dans un carré arrondi en couleur franche : le repère de chaque ligne et de chaque carte. */
export function IconTile({ icon, size = 36, colors, style }: IconTileProps) {
  const { fill, ink } = colors ?? iconColors(icon);
  return (
    <View style={[styles.tile, { width: size, height: size, borderRadius: Math.round(size * 0.3), backgroundColor: fill }, style]}>
      <Icon name={solid(icon)} size={Math.round(size * 0.54)} color={ink} />
    </View>
  );
}

/** La version pleine d'une icône au trait. */
export function solid(icon: IconName): IconName {
  return icon.replace(/-outline$/, '') as IconName;
}

const styles = StyleSheet.create({
  tile: { alignItems: 'center', justifyContent: 'center' },
});
