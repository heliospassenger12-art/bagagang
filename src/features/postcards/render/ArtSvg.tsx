import { memo } from 'react';
import { Image, StyleSheet } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';

import { CARD_INK, CARD_WHITE, shadeOf, tintOf } from '@/domain/postcardPalette';
import { isPictureSticker, PICTURE_STICKERS } from '@/domain/postcardPictures';
import type { PostcardStickerId } from '@/domain/postcards';
import { STICKER_PICTURES } from '@/ui';

import { STICKER_ART, type ArtShade, type ArtShape } from './artShapes';

const SHADES: readonly string[] = ['main', 'dark', 'light', 'white', 'ink'];

/** Couleur réelle d'une nuance, pour la couleur choisie par l'utilisateur. */
export function artColor(shade: ArtShade | string, color: string): string {
  if (!SHADES.includes(shade)) return shade;
  switch (shade as ArtShade) {
    case 'main':
      return color;
    case 'dark':
      return shadeOf(color, 0.3);
    case 'light':
      return tintOf(color, 0.55);
    case 'white':
      return CARD_WHITE;
    default:
      return CARD_INK;
  }
}

/** Dessine une liste de formes dans la couleur donnée (à placer dans un `<Svg>`). */
export function ArtShapes({ shapes, color }: { shapes: readonly ArtShape[]; color: string }) {
  return (
    <>
      {shapes.map((shape, index) => (
        <Path
          key={index}
          d={shape.d}
          fill={shape.fill ? artColor(shape.fill, color) : 'none'}
          stroke={shape.stroke ? artColor(shape.stroke, color) : undefined}
          strokeWidth={shape.stroke ? (shape.width ?? 1) : undefined}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={shape.dash}
          opacity={shape.opacity ?? 1}
        />
      ))}
    </>
  );
}

export interface StickerArtProps {
  art: PostcardStickerId;
  color: string;
  /** Largeur en points ; la hauteur suit les proportions du dessin. */
  width: number;
}

/** Un autocollant : scène illustrée telle quelle, ou dessin recoloré avec son liseré blanc. */
export const StickerArt = memo(function StickerArt({ art, color, width }: StickerArtProps) {
  if (isPictureSticker(art)) {
    return (
      <Image
        source={STICKER_PICTURES[art]}
        resizeMode="contain"
        accessible={false}
        accessibilityIgnoresInvertColors
        style={{ width, height: width / PICTURE_STICKERS[art] }}
      />
    );
  }
  const spec = STICKER_ART[art] ?? STICKER_ART.heart;
  const [boxWidth, boxHeight] = spec.box;
  const height = (width * boxHeight) / boxWidth;
  return (
    <Svg width={width} height={height} viewBox={`0 0 ${boxWidth} ${boxHeight}`} style={styles.inert}>
      {spec.halo ? (
        // Premier passage : les mêmes formes en blanc, épaissies, pour faire le liseré.
        <G>
          {spec.shapes.map((shape, index) => (
            <Path
              key={index}
              d={shape.d}
              fill={shape.fill ? CARD_WHITE : 'none'}
              stroke={CARD_WHITE}
              strokeWidth={(shape.stroke ? (shape.width ?? 1) : 0) + 7}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
        </G>
      ) : null}
      <ArtShapes shapes={spec.shapes} color={color} />
    </Svg>
  );
});

const styles = StyleSheet.create({
  inert: { pointerEvents: 'none' },
});
