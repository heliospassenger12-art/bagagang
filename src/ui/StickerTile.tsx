import type { ReactNode } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import type { PictureStickerId } from '@/domain/postcardPictures';

import { BrandTitle } from './BrandText';
import { PressableScale } from './PressableScale';
import { Rays } from './Rays';
import { STICKER_PICTURES } from './stickers';
import { Text } from './Text';
import { elevation } from './theme';
import { useTheme } from './ThemeProvider';

export interface StickerTileProps {
  label: string;
  /** Une courte précision, montrée seulement sur une tuile large. */
  hint?: string;
  /** La couleur de la tuile, et celle de ce qui est écrit dessus (`homeColors`, `memoryColors`). */
  colors: { fill: string; ink: string };
  sticker?: PictureStickerId;
  /** À la place de l'autocollant. */
  children?: ReactNode;
  /** Toute la largeur, moins haute : l'autocollant passe à droite du nom. */
  wide?: boolean;
  /** Plus haute : quand il y a de la place sur l'écran. */
  tall?: boolean;
  disabled?: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
  testID?: string;
}

const RAYS = 300;

/** Une grande tuile à toucher : une couleur franche, des rayons et un autocollant de la maison. Deux par ligne dans `StickerTiles`. */
export function StickerTile({ label, hint, colors, sticker, children, wide = false, tall = false, disabled, onPress, accessibilityLabel, testID }: StickerTileProps) {
  const theme = useTheme();
  const { radius } = theme;
  return (
    <PressableScale
      haptic="light"
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={[styles.tile, tall && styles.tall, wide && styles.wide, elevation(theme, 'sm'), { borderRadius: radius.xl, backgroundColor: colors.fill }]}
      testID={testID}>
      {/* Les rayons partent de derrière l'autocollant. */}
      <View style={[StyleSheet.absoluteFill, styles.clip, { borderRadius: radius.xl }]} pointerEvents="none">
        <View style={wide ? styles.wideRays : styles.rays}>
          <Rays size={RAYS} color="#FFFFFF" strength={0.45} />
        </View>
      </View>
      <View style={wide ? styles.wideArt : styles.art} pointerEvents="none">
        {children ?? (sticker ? <Image source={STICKER_PICTURES[sticker]} resizeMode="contain" accessible={false} accessibilityIgnoresInvertColors style={styles.sticker} /> : null)}
      </View>
      <View style={wide ? styles.wideName : styles.name}>
        <BrandTitle size={wide ? 22 : 18} color={colors.ink}>
          {label}
        </BrandTitle>
        {wide && hint ? (
          <Text variant="footnote" weight="medium" style={{ color: colors.ink }}>
            {hint}
          </Text>
        ) : null}
      </View>
    </PressableScale>
  );
}

/** Les tuiles côte à côte ; d'un nombre impair, la première doit être `wide`. */
export function StickerTiles({ children }: { children: ReactNode }) {
  return <View style={styles.grid}>{children}</View>;
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: { height: 156, flexBasis: '45%', flexGrow: 1 },
  tall: { height: 180 },
  wide: { height: 124, flexBasis: '100%', justifyContent: 'center' },
  clip: { overflow: 'hidden' },
  rays: { position: 'absolute', left: '50%', top: -90, marginLeft: -RAYS / 2 },
  // Le milieu de `wideArt` (à droite, 42 % de large).
  wideRays: { position: 'absolute', right: '21%', top: '50%', marginRight: 14 - RAYS / 2, marginTop: -RAYS / 2 },
  art: { flex: 1, minHeight: 0, marginTop: 10, marginHorizontal: 10 },
  wideArt: { position: 'absolute', right: 14, top: 9, bottom: 9, width: '42%' },
  sticker: { width: '100%', height: '100%', transform: [{ rotate: '-3deg' }] },
  name: { paddingHorizontal: 14, paddingTop: 4, paddingBottom: 10 },
  wideName: { paddingLeft: 16, width: '56%', gap: 2 },
});
