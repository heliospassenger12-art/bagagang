import { Image } from 'expo-image';
import { useEffect, useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Defs, FeColorMatrix, Filter, Image as SvgImage } from 'react-native-svg';

import type { KenBurnsMotion } from '@/domain/montageEdit';
import { matrixValues, montageFilter } from '@/domain/montageLook';
import type { MediaItem, MontageFilterId } from '@/domain/types';
import { useFilesArrival } from '@/features/common/useLocalFileUri';
import { uriFor } from '@/services/files';
import { darkColors, Icon } from '@/ui';

export interface PreviewPhotoSlideProps {
  media: MediaItem;
  /** `cover` : la photo remplit le cadre ; `contain` : entière, sur un fond flou d'elle-même. */
  fit: 'cover' | 'contain';
  /** Temps de passage de la photo (transition comprise), en millisecondes. */
  durationMs: number;
  /** La photo est à l'écran ET la lecture n'est pas en pause : le mouvement avance. */
  moving: boolean;
  /** Zoom et glissement lents (`null` : photo immobile). */
  motion: KenBurnsMotion | null;
  filter: MontageFilterId;
  width: number;
  height: number;
}

/**
 * Une photo du film : filtre de couleur (même matrice que les cartes postales, dessinée en SVG)
 * et mouvement lent « Ken Burns ». Si le filtre ne pouvait pas s'afficher, on verrait la photo
 * normale sous un voile de couleur proche.
 */
export function PreviewPhotoSlide({ media, fit, durationMs, moving, motion, filter, width, height }: PreviewPhotoSlideProps) {
  useFilesArrival();
  const uri = uriFor(media.file);
  const filterId = `mtf${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  // 0 → 1 pendant le passage de la photo ; se fige en pause.
  const travel = useSharedValue(0);

  useEffect(() => {
    if (!moving || !motion) {
      cancelAnimation(travel);
      return;
    }
    const remaining = Math.max(0, (1 - travel.get()) * durationMs);
    travel.set(withTiming(1, { duration: remaining, easing: Easing.linear }));
    return () => cancelAnimation(travel);
  }, [moving, motion, durationMs, travel]);

  const move = useAnimatedStyle(() => {
    if (!motion) return { transform: [{ scale: 1 }] };
    const t = travel.get();
    const scale = motion.fromScale + (motion.toScale - motion.fromScale) * t;
    const x = (motion.fromX + (motion.toX - motion.fromX) * t) * width;
    const y = (motion.fromY + (motion.toY - motion.fromY) * t) * height;
    return { transform: [{ translateX: x }, { translateY: y }, { scale }] };
  }, [motion, width, height, travel]);

  if (!uri) {
    return (
      <View style={[StyleSheet.absoluteFill, styles.center]}>
        <Icon name="image-outline" size={40} color={darkColors.textTertiary} />
      </View>
    );
  }

  const spec = montageFilter(filter);
  const filtered = filter !== 'none' && width > 0 && height > 0;

  return (
    <View style={StyleSheet.absoluteFill} testID={`montage-preview-photo-${media.id}`}>
      {fit === 'contain' ? (
        <>
          <Image source={{ uri }} contentFit="cover" blurRadius={30} style={StyleSheet.absoluteFill} />
          <View style={[StyleSheet.absoluteFill, { backgroundColor: darkColors.scrim }]} />
        </>
      ) : null}
      <Animated.View style={[StyleSheet.absoluteFill, move]}>
        <Image source={{ uri }} contentFit={fit} cachePolicy="memory-disk" style={StyleSheet.absoluteFill} />
        {spec.veil ? (
          <View style={[StyleSheet.absoluteFill, { backgroundColor: spec.veil.color, opacity: spec.veil.opacity }]} />
        ) : null}
        {filtered ? (
          <Svg width={width} height={height} style={StyleSheet.absoluteFill} testID={`montage-preview-filter-${filter}`}>
            <Defs>
              <Filter id={filterId}>
                <FeColorMatrix type="matrix" values={matrixValues(spec.matrix)} />
              </Filter>
            </Defs>
            <SvgImage
              href={{ uri }}
              x={0}
              y={0}
              width={width}
              height={height}
              preserveAspectRatio={fit === 'cover' ? 'xMidYMid slice' : 'xMidYMid meet'}
              filter={`url(#${filterId})`}
            />
          </Svg>
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
});
