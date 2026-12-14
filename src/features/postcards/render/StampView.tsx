import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { CARD_WHITE, shadeOf, tintOf } from '@/domain/postcardPalette';
import { perforatedPath, roundRectPath } from '@/domain/postcardShapes';
import type { PostcardPhotoSlot, PostcardStamp } from '@/domain/postcards';

import { ArtShapes } from './ArtSvg';
import { STAMP_ART, STAMP_BOX } from './artShapes';
import { FilteredPhoto } from './FilteredPhoto';
import { fitSingleLine, postcardFontStyle } from './fonts';

export interface StampViewProps {
  stamp: PostcardStamp;
  /** Largeur du timbre en points ; sa hauteur vaut 1,25 fois sa largeur. */
  width: number;
  /** Photo du recto utilisée quand le timbre est en mode « photo ». */
  photoSlot: PostcardPhotoSlot | null;
  /** Couleur des traits imprimés du verso (cadre vide quand il n'y a pas de timbre). */
  lineColor: string;
  fontsReady: boolean;
  fast?: boolean;
}

/**
 * Le timbre du verso : un petit rectangle dentelé avec, au choix, un dessin, un émoji ou un bout
 * de photo de la carte, sa mention en bas et sa valeur dans un coin.
 */
export const StampView = memo(function StampView({ stamp, width, photoSlot, lineColor, fontsReady, fast = false }: StampViewProps) {
  const height = (width * STAMP_BOX.height) / STAMP_BOX.width;
  const scale = width / STAMP_BOX.width;

  if (stamp.mode === 'none') {
    // Pas de timbre : l'emplacement à affranchir, en pointillés, comme sur une vraie carte.
    return (
      <View
        style={{ width, height, borderWidth: Math.max(0.5, scale * 1.2), borderColor: lineColor, borderStyle: 'dashed', borderRadius: scale * 3 }}
      />
    );
  }

  const picture = STAMP_BOX.picture;
  const tint = tintOf(stamp.color, 0.78);
  const dark = shadeOf(stamp.color, 0.3);
  const usePhoto = stamp.mode === 'photo' && !!photoSlot?.photo;
  const label = stamp.label.trim().toUpperCase();
  const value = stamp.value.trim();
  const labelSize = label ? fitSingleLine(label, 'bebas', 78 * scale, 17 * scale, 0.08) : 0;
  const valueSize = value ? fitSingleLine(value, 'bebas', 44 * scale, 12 * scale) : 0;

  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height} viewBox={`0 0 ${STAMP_BOX.width} ${STAMP_BOX.height}`} style={[StyleSheet.absoluteFill, styles.inert]}>
        <Path d={perforatedPath(STAMP_BOX.width, STAMP_BOX.height, 3)} fill={CARD_WHITE} stroke={tintOf(dark, 0.6)} strokeWidth={0.5} />
        <Path d={roundRectPath(picture.x, picture.y, picture.w, picture.h, 2)} fill={tint} />
        {stamp.mode === 'art' || (stamp.mode === 'photo' && !usePhoto) ? <ArtShapes shapes={STAMP_ART[stamp.art] ?? STAMP_ART.lighthouse} color={stamp.color} /> : null}
      </Svg>
      {usePhoto && photoSlot?.photo ? (
        <View style={{ position: 'absolute', left: picture.x * scale, top: picture.y * scale, borderRadius: 2 * scale, overflow: 'hidden' }}>
          <FilteredPhoto
            photo={photoSlot.photo}
            width={picture.w * scale}
            height={picture.h * scale}
            crop={photoSlot}
            filter={photoSlot.filter}
            fast={fast}
          />
        </View>
      ) : null}
      {stamp.mode === 'emoji' ? (
        <View style={[styles.center, { position: 'absolute', left: picture.x * scale, top: picture.y * scale, width: picture.w * scale, height: picture.h * scale }]}>
          <Text allowFontScaling={false} style={{ fontSize: 46 * scale, lineHeight: 58 * scale, textAlign: 'center' }}>
            {stamp.emoji}
          </Text>
        </View>
      ) : null}
      {/* Trait fin autour de l'image, par-dessus la photo ou le dessin. */}
      <View
        style={[
          styles.inert,
          {
            position: 'absolute',
            left: picture.x * scale,
            top: picture.y * scale,
            width: picture.w * scale,
            height: picture.h * scale,
            borderWidth: Math.max(0.5, scale * 0.9),
            borderColor: stamp.color,
            borderRadius: 2 * scale,
          },
        ]}
      />
      {value !== '' ? (
        <View
          style={[
            styles.center,
            {
              position: 'absolute',
              right: (STAMP_BOX.width - picture.x - picture.w + 3) * scale,
              top: (picture.y + 3) * scale,
              paddingHorizontal: 3 * scale,
              height: 13 * scale,
              borderRadius: 2 * scale,
              backgroundColor: CARD_WHITE,
            },
          ]}>
          <Text allowFontScaling={false} numberOfLines={1} style={[postcardFontStyle('bebas', valueSize, fontsReady), { color: dark }]}>
            {value}
          </Text>
        </View>
      ) : null}
      {label !== '' ? (
        <View style={[styles.center, { position: 'absolute', left: 11 * scale, top: 97 * scale, width: 78 * scale, height: 19 * scale }]}>
          <Text
            allowFontScaling={false}
            numberOfLines={1}
            style={[postcardFontStyle('bebas', labelSize, fontsReady), { color: dark, letterSpacing: labelSize * 0.08, textAlign: 'center' }]}>
            {label}
          </Text>
        </View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  inert: { pointerEvents: 'none' },
  center: { alignItems: 'center', justifyContent: 'center' },
});
