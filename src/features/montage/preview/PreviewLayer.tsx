import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

import { CROSSFADE_MS, slideFit, type MontageSlide } from '@/domain/montage';
import type { MontageFormat } from '@/domain/types';

import { PreviewPhotoSlide } from './PreviewPhotoSlide';
import { PreviewTitleSlide } from './PreviewTitleSlide';
import { PreviewVideoSlide } from './PreviewVideoSlide';

export interface PreviewLayerProps {
  slide: MontageSlide;
  format: MontageFormat;
  /** Titre du montage, écrit en petit sous le carton de titre s'il en diffère. */
  montageTitle: string;
  /** Largeur du cadre. */
  width: number;
  /** Diapositive affichée ; `false` : elle s'efface pendant que la suivante apparaît. */
  active: boolean;
  /** La lecture n'est pas en pause. */
  playing: boolean;
  /** Sens du zoom des photos (alterné d'une photo à l'autre). */
  reverse: boolean;
  progress: SharedValue<number>;
  /** Appelé par une vidéo quand elle est finie. */
  onEnd: () => void;
}

/**
 * Une « couche » de l'aperçu : une diapositive qui apparaît en fondu, puis s'efface quand la
 * suivante arrive. Deux couches superposées donnent le fondu enchaîné.
 */
export function PreviewLayer({
  slide,
  format,
  montageTitle,
  width,
  active,
  playing,
  reverse,
  progress,
  onEnd,
}: PreviewLayerProps) {
  const opacity = useSharedValue(0);
  useEffect(() => {
    opacity.set(withTiming(active ? 1 : 0, { duration: CROSSFADE_MS, easing: Easing.inOut(Easing.quad) }));
  }, [active, opacity]);
  const fade = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, fade]} pointerEvents="none">
      {slide.kind === 'title' ? (
        <PreviewTitleSlide
          text={slide.text}
          subtitle={montageTitle.trim() !== slide.text.trim() ? montageTitle : undefined}
          width={width}
        />
      ) : slide.kind === 'photo' ? (
        <PreviewPhotoSlide
          media={slide.media}
          fit={slideFit(slide.media, format)}
          durationMs={slide.durationMs}
          moving={active && playing}
          reverse={reverse}
        />
      ) : (
        <PreviewVideoSlide
          media={slide.media}
          fit={slideFit(slide.media, format)}
          durationMs={slide.durationMs}
          active={active}
          playing={playing}
          progress={progress}
          onEnd={onEnd}
        />
      )}
    </Animated.View>
  );
}
