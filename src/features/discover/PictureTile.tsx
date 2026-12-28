import { Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';

import { Badge, BrandTitle, elevation, Icon, PressableScale, useTheme } from '@/ui';

export interface PictureTileProps {
  art: ImageSourcePropType | null;
  label: string;
  /** La couleur du bandeau, et celle du nom écrit dessus (`familyColors`, `outingColors`). */
  colors: { fill: string; ink: string };
  /** Nombre posé sur l'image. */
  count?: number;
  /** Toute la largeur : la dernière image d'un nombre impair. */
  wide?: boolean;
  /** Un peu plus haute : les sports, dont l'image montre quelqu'un en entier. */
  tall?: boolean;
  /** Ouvre une page web : une petite flèche le dit. */
  external?: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
  testID?: string;
}

/** Une grande image à toucher, son nom sur une couleur franche. Deux par ligne dans `PictureGrid`. */
export function PictureTile({ art, label, colors, count = 0, wide = false, tall = false, external = false, onPress, accessibilityLabel, testID }: PictureTileProps) {
  const theme = useTheme();
  const { radius, spacing } = theme;
  return (
    <PressableScale
      haptic="light"
      onPress={onPress}
      accessibilityRole={external ? 'link' : 'button'}
      accessibilityLabel={accessibilityLabel ?? label}
      style={[styles.tile, tall && styles.tall, wide && styles.wide, elevation(theme, 'sm'), { borderRadius: radius.xl, backgroundColor: colors.fill }]}
      testID={testID}>
      <View style={[styles.clip, { borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl }]}>
        {art ? <Image source={art} style={styles.art} resizeMode="cover" accessibilityIgnoresInvertColors /> : null}
      </View>
      {count > 0 ? <Badge count={count} style={styles.badge} /> : null}
      <View style={[styles.name, { paddingHorizontal: spacing.md, gap: spacing.xs }]}>
        <View style={styles.flex}>
          <BrandTitle size={19} color={colors.ink}>
            {label}
          </BrandTitle>
        </View>
        {external ? <Icon name="open-outline" size={16} color={colors.ink} /> : null}
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  tile: { height: 146, flexBasis: '47%', flexGrow: 1 },
  tall: { height: 186 },
  wide: { flexBasis: '100%', height: 176 },
  clip: { flex: 1, overflow: 'hidden' },
  flex: { flex: 1, minWidth: 0 },
  name: { minHeight: 42, flexDirection: 'row', alignItems: 'center' },
  art: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  badge: { position: 'absolute', top: 10, right: 10 },
});
