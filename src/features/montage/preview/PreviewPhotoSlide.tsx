import { Image } from 'expo-image';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { CROSSFADE_MS, PHOTO_ZOOM } from '@/domain/montage';
import type { MediaItem } from '@/domain/types';
import { uriFor } from '@/services/files';
import { darkColors, Icon } from '@/ui';

export interface PreviewPhotoSlideProps {
  media: MediaItem;
  /** `cover` : la photo remplit le cadre ; `contain` : entière, sur un fond flou d'elle-même. */
  fit: 'cover' | 'contain';
  /** Temps de passage de la photo, en millisecondes. */
  durationMs: number;
  /** La photo est à l'écran ET la lecture n'est pas en pause : le zoom avance. */
  moving: boolean;
  /** Une photo sur deux « recule » au lieu d'avancer, pour varier. */
  reverse: boolean;
}

/** Une photo de l'aperçu, avec un zoom très lent pendant son passage. */
export function PreviewPhotoSlide({ media, fit, durationMs, moving, reverse }: PreviewPhotoSlideProps) {
  const uri = uriFor(media.file);
  // 0 → 1 pendant le passage de la photo ; se fige en pause et quand la photo s'efface.
  const travel = useSharedValue(0);

  useEffect(() => {
    if (!moving) {
      cancelAnimation(travel);
      return;
    }
    const total = durationMs + CROSSFADE_MS;
    const remaining = Math.max(0, (1 - travel.get()) * total);
    travel.set(withTiming(1, { duration: remaining, easing: Easing.linear }));
    return () => cancelAnimation(travel);
  }, [moving, durationMs, travel]);

  const zoom = useAnimatedStyle(() => {
    const amount = reverse ? 1 - travel.get() : travel.get();
    return { transform: [{ scale: 1 + PHOTO_ZOOM * amount }] };
  }, [reverse, travel]);

  if (!uri) {
    return (
      <View style={[StyleSheet.absoluteFill, styles.center]}>
        <Icon name="image-outline" size={40} color={darkColors.textTertiary} />
      </View>
    );
  }

  return (
    <View style={StyleSheet.absoluteFill} testID={`montage-preview-photo-${media.id}`}>
      {fit === 'contain' ? (
        <>
          <Image source={{ uri }} contentFit="cover" blurRadius={30} style={StyleSheet.absoluteFill} />
          <View style={[StyleSheet.absoluteFill, { backgroundColor: darkColors.scrim }]} />
        </>
      ) : null}
      <Animated.View style={[StyleSheet.absoluteFill, zoom]}>
        <Image source={{ uri }} contentFit={fit} cachePolicy="memory-disk" style={StyleSheet.absoluteFill} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
});
