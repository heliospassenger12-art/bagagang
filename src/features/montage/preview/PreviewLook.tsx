import { Image } from 'expo-image';
import { useEffect, useId, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { FILM_BLACK, GRAIN_OPACITY, GRAIN_TILE, grainDataUri, LETTERBOX_RATIO, VIGNETTE_OPACITY } from '@/domain/montageLook';

export interface PreviewLookProps {
  width: number;
  height: number;
  vignette: boolean;
  grain: boolean;
  letterbox: boolean;
  /** Le grain ne bouge que pendant la lecture. */
  playing: boolean;
}

/** Hauteur d'une bande cinéma pour un cadre donné. */
export function letterboxHeight(height: number, letterbox: boolean): number {
  return letterbox ? Math.round(height * LETTERBOX_RATIO) : 0;
}

/** Ce qui se pose PAR-DESSUS les images : vignettage, grain de pellicule, bandes cinéma. */
export function PreviewLook({ width, height, vignette, grain, letterbox, playing }: PreviewLookProps) {
  const gradientId = `mtv${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const grainUri = useMemo(() => (grain ? grainDataUri() : null), [grain]);
  const jitter = useSharedValue(0);

  useEffect(() => {
    if (!grain || !playing) {
      cancelAnimation(jitter);
      return;
    }
    // Le grain « frémit » : l'image de bruit saute de place plusieurs fois par seconde.
    jitter.set(withRepeat(withTiming(1, { duration: 900, easing: Easing.linear }), -1, false));
    return () => cancelAnimation(jitter);
  }, [grain, playing, jitter]);

  const shake = useAnimatedStyle(() => {
    const step = Math.floor(jitter.get() * 12);
    const x = ((step * 37) % 23) - 11;
    const y = ((step * 53) % 19) - 9;
    return { transform: [{ translateX: x }, { translateY: y }] };
  });

  const bar = letterboxHeight(height, letterbox);
  // Tuiles répétées (jamais agrandies) : le grain reste fin, comme sur une pellicule.
  const tiles = useMemo(() => {
    const columns = Math.ceil((width + 24) / GRAIN_TILE);
    const rows = Math.ceil((height + 24) / GRAIN_TILE);
    return Array.from({ length: columns * rows }, (_, index) => ({
      key: index,
      left: (index % columns) * GRAIN_TILE,
      top: Math.floor(index / columns) * GRAIN_TILE,
    }));
  }, [width, height]);
  if (!vignette && !grain && !letterbox) return null;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" testID="montage-preview-look">
      {vignette ? (
        <Svg width={width} height={height} style={StyleSheet.absoluteFill} testID="montage-preview-vignette">
          <Defs>
            <RadialGradient id={gradientId} cx="50%" cy="50%" rx="75%" ry="75%">
              <Stop offset="0.45" stopColor={FILM_BLACK} stopOpacity={0} />
              <Stop offset="1" stopColor={FILM_BLACK} stopOpacity={VIGNETTE_OPACITY} />
            </RadialGradient>
          </Defs>
          <Rect x={0} y={0} width={width} height={height} fill={`url(#${gradientId})`} />
        </Svg>
      ) : null}
      {grainUri ? (
        <Animated.View style={[styles.grain, { opacity: GRAIN_OPACITY }, shake]} testID="montage-preview-grain">
          {tiles.map((tile) => (
            <Image
              key={tile.key}
              source={{ uri: grainUri }}
              contentFit="fill"
              style={[styles.tile, { left: tile.left, top: tile.top }]}
            />
          ))}
        </Animated.View>
      ) : null}
      {bar > 0 ? (
        <>
          <View style={[styles.barTop, { height: bar, backgroundColor: FILM_BLACK }]} testID="montage-preview-letterbox" />
          <View style={[styles.barBottom, { height: bar, backgroundColor: FILM_BLACK }]} />
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  grain: { position: 'absolute', top: -12, left: -12, right: -12, bottom: -12, overflow: 'hidden' },
  tile: { position: 'absolute', width: GRAIN_TILE, height: GRAIN_TILE },
  barTop: { position: 'absolute', top: 0, left: 0, right: 0 },
  barBottom: { position: 'absolute', bottom: 0, left: 0, right: 0 },
});
