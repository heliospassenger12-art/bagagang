import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CARD_WHITE, inkOn } from '@/domain/postcardPalette';
import { STICKER_META, stickerTextFont } from '@/domain/postcardStickers';
import type { CardSize, PostcardStickerLayer } from '@/domain/postcards';

import { StickerArt } from './ArtSvg';
import { fitSingleLine, postcardFontStyle } from './fonts';

export interface StickerLayerViewProps {
  layer: PostcardStickerLayer;
  card: CardSize;
  fontsReady: boolean;
}

/** Taille (largeur, hauteur en points) d'un autocollant sur une carte donnée. */
export function stickerSize(layer: PostcardStickerLayer, card: CardSize): { width: number; height: number } {
  const width = layer.size * card.unit;
  const aspect = layer.mode === 'art' ? (STICKER_META[layer.art]?.aspect ?? 1) : 1;
  return { width, height: width / aspect };
}

/**
 * Contenu d'un autocollant (sans sa position) : un émoji, ou un dessin recoloré avec, pour la
 * bannière, le tampon, le ruban et la bulle, un texte écrit par-dessus.
 */
export const StickerLayerView = memo(function StickerLayerView({ layer, card, fontsReady }: StickerLayerViewProps) {
  const { width, height } = stickerSize(layer, card);

  if (layer.mode === 'emoji') {
    const size = width * 0.82;
    return (
      <View style={[styles.center, { width, height }]}>
        <Text allowFontScaling={false} style={{ fontSize: size, lineHeight: size * 1.18, textAlign: 'center', color: CARD_WHITE }}>
          {layer.emoji}
        </Text>
      </View>
    );
  }

  const meta = STICKER_META[layer.art] ?? STICKER_META.heart;
  const box = meta.textBox;
  const text = layer.text.trim();
  const subtext = meta.hasSubtext ? layer.subtext.trim() : '';
  // Le tampon est un trait d'encre sur la photo : son texte prend sa couleur. Ailleurs, le texte
  // doit se lire SUR la couleur de l'autocollant.
  const ink = layer.art === 'seal' ? layer.color : inkOn(layer.color);
  // Même règle que `postcardRenderFonts` (les polices à attendre avant d'enregistrer les images).
  const font = stickerTextFont(layer.art);

  let labels = null;
  if (box && (text !== '' || subtext !== '')) {
    const boxWidth = box.w * width;
    const boxHeight = box.h * height;
    const mainHeight = subtext !== '' ? boxHeight * 0.6 : boxHeight;
    const display = layer.art === 'seal' ? text.toUpperCase() : text;
    const mainSize = fitSingleLine(display, font, boxWidth, mainHeight, layer.art === 'seal' ? 0.06 : 0);
    const subSize = subtext !== '' ? fitSingleLine(subtext, 'elite', boxWidth * 0.86, boxHeight * 0.3) : 0;
    labels = (
      <View style={[styles.center, styles.labels, { left: box.x * width, top: box.y * height, width: boxWidth, height: boxHeight }]}>
        {display !== '' ? (
          <Text
            allowFontScaling={false}
            numberOfLines={1}
            style={[
              postcardFontStyle(font, mainSize, fontsReady),
              { color: ink, textAlign: 'center', letterSpacing: layer.art === 'seal' ? mainSize * 0.06 : 0 },
            ]}>
            {display}
          </Text>
        ) : null}
        {subtext !== '' ? (
          <Text
            allowFontScaling={false}
            numberOfLines={1}
            style={[postcardFontStyle('elite', subSize, fontsReady), { color: ink, textAlign: 'center' }]}>
            {subtext}
          </Text>
        ) : null}
      </View>
    );
  }

  return (
    <View style={{ width, height, opacity: layer.art === 'seal' ? 0.92 : 1 }}>
      <StickerArt art={layer.art} color={layer.color} width={width} />
      {labels}
    </View>
  );
});

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  labels: { position: 'absolute', overflow: 'hidden' },
});
