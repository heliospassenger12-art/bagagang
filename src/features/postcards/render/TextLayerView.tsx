import { memo } from 'react';
import { StyleSheet, Text, View, type TextStyle, type ViewStyle } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';

import { CARD_MATERIALS, shadeOf } from '@/domain/postcardPalette';
import type { CardSize, PostcardTextLayer } from '@/domain/postcards';

import { postcardFontStyle } from './fonts';

export interface TextLayerViewProps {
  layer: PostcardTextLayer;
  card: CardSize;
  fontsReady: boolean;
}

/** Huit directions pour dessiner le contour d'un texte. */
export const TEXT_OUTLINE: readonly (readonly [number, number])[] = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
  [-0.7, -0.7],
  [0.7, -0.7],
  [-0.7, 0.7],
  [0.7, 0.7],
];

const ALIGN_SELF = { left: 'flex-start', center: 'center', right: 'flex-end' } as const;

/**
 * Bloc de texte d'un calque (sans sa position : c'est `LayerFrame` qui le place et le tourne).
 * Tout est proportionnel à la taille de la carte : même rendu en vignette, à l'écran et à l'impression.
 */
export const TextLayerView = memo(function TextLayerView({ layer, card, fontsReady }: TextLayerViewProps) {
  const size = layer.size * card.unit;
  const content = layer.uppercase ? layer.text.toUpperCase() : layer.text;
  const font = postcardFontStyle(layer.font, size, fontsReady);
  const base: TextStyle = {
    ...font,
    color: layer.color,
    textAlign: layer.align,
    letterSpacing: layer.spacing * size,
  };
  const shadow: TextStyle =
    layer.effect === 'shadow'
      ? { textShadowColor: layer.effectColor, textShadowOffset: { width: 0, height: size * 0.045 }, textShadowRadius: size * 0.09 }
      : {};
  const thickness = Math.max(0.6, size * 0.055);

  let plate: ViewStyle = {};
  if (layer.plate === 'pill') {
    plate = { backgroundColor: layer.plateColor, borderRadius: size * 2, paddingHorizontal: size * 0.55, paddingVertical: size * 0.16 };
  } else if (layer.plate === 'label') {
    plate = {
      backgroundColor: layer.plateColor,
      borderRadius: size * 0.12,
      paddingHorizontal: size * 0.42,
      paddingVertical: size * 0.14,
      borderWidth: Math.max(0.5, size * 0.02),
      borderColor: shadeOf(layer.plateColor, 0.14),
      boxShadow: `0px ${size * 0.05}px ${size * 0.12}px ${CARD_MATERIALS.shadow}`,
    };
  } else if (layer.plate === 'ribbon') {
    plate = { paddingHorizontal: size * 0.85, paddingVertical: size * 0.16 };
  }

  return (
    <View style={[{ alignSelf: ALIGN_SELF[layer.align], maxWidth: '100%' }, plate]}>
      {layer.plate === 'ribbon' ? (
        // Ruban aux bouts fendus : un polygone étiré à la taille du bloc, sans avoir à le mesurer.
        <Svg style={[StyleSheet.absoluteFill, styles.inert]} width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
          <Polygon points="0,0 100,0 95,50 100,100 0,100 5,50" fill={layer.plateColor} />
        </Svg>
      ) : null}
      <View>
        {layer.effect === 'outline'
          ? TEXT_OUTLINE.map(([dx, dy], index) => (
              <Text
                key={index}
                allowFontScaling={false}
                accessible={false}
                aria-hidden
                style={[base, styles.copy, { color: layer.effectColor, left: dx * thickness, top: dy * thickness }]}>
                {content}
              </Text>
            ))
          : null}
        <Text allowFontScaling={false} style={[base, shadow]}>
          {content}
        </Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  inert: { pointerEvents: 'none' },
  // Copie décalée du texte (contour) : même largeur que l'original pour couper les lignes au même endroit.
  copy: { position: 'absolute', width: '100%' },
});
