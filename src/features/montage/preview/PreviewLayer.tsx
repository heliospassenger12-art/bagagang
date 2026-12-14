import { BlurView } from 'expo-blur';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

import { slideFit } from '@/domain/montage';
import type { PlaybackSlide } from '@/domain/montageEdit';
import { montageFilter } from '@/domain/montageLook';
import type { MontageEdit, MontageFormat } from '@/domain/types';

import { PreviewCreditsSlide } from './PreviewCreditsSlide';
import { PreviewPhotoSlide } from './PreviewPhotoSlide';
import { PreviewTitleSlide } from './PreviewTitleSlide';
import { PreviewVideoSlide } from './PreviewVideoSlide';
import { clipFor, lookFor, type FrameSize, type PlayedTransition } from './transitionStyles';

export interface PreviewLayerProps {
  slide: PlaybackSlide;
  format: MontageFormat;
  frame: FrameSize;
  /** Diapositive affichée ; `false` : elle s'en va pendant que la suivante arrive. */
  active: boolean;
  /** Transition de la diapositive qui la remplace (utilisée quand elle s'en va). */
  exitTransition: PlayedTransition;
  exitMs: number;
  /** Joue la transition d'arrivée (faux pour la toute première image : elle est déjà là). */
  animateIn: boolean;
  /** La lecture n'est pas en pause. */
  playing: boolean;
  progress: SharedValue<number>;
  edit: MontageEdit;
  /** Appelé par une vidéo quand elle est finie. */
  onEnd: () => void;
}

const EASE = Easing.inOut(Easing.cubic);

/**
 * Une « couche » du film : une diapositive qui arrive avec sa transition, puis s'en va avec la
 * transition de la suivante. Deux couches superposées font la transition.
 * La légende n'est pas ici : elle est posée au-dessus du vignettage (voir `PreviewCaption`).
 */
export function PreviewLayer({
  slide,
  format,
  frame,
  active,
  exitTransition,
  exitMs,
  animateIn,
  playing,
  progress,
  edit,
  onEnd,
}: PreviewLayerProps) {
  const phase = useSharedValue(animateIn ? 0 : 1);

  useEffect(() => {
    if (active) {
      phase.set(withTiming(1, { duration: animateIn ? slide.transitionMs : 0, easing: EASE }));
    } else {
      phase.set(withTiming(2, { duration: exitMs, easing: EASE }));
    }
  }, [active, animateIn, slide.transitionMs, exitMs, phase]);

  // Pendant qu'elle arrive : sa propre transition ; pendant qu'elle s'en va : celle de la suivante.
  const kind: PlayedTransition = active ? slide.transition : exitTransition;
  const { width, height } = frame;

  const clipStyle = useAnimatedStyle(() => {
    const clip = clipFor(kind, phase.get(), { width, height });
    return { left: clip.left, width: clip.width };
  }, [kind, width, height]);

  const innerStyle = useAnimatedStyle(() => {
    const value = phase.get();
    const clip = clipFor(kind, value, { width, height });
    const look = lookFor(kind, value, { width, height });
    return {
      left: -clip.left,
      opacity: look.opacity,
      transform: [
        { perspective: 900 },
        { translateX: look.translateX },
        { translateY: look.translateY },
        { rotateY: `${look.rotateY}deg` },
        { rotate: `${look.rotate}deg` },
        { scale: look.scale },
      ],
    };
  }, [kind, width, height]);

  // Transition « flou » : un voile flou qui s'efface à l'arrivée et apparaît au départ.
  const blurStyle = useAnimatedStyle(() => {
    const value = phase.get();
    return { opacity: value <= 1 ? 1 - Math.min(1, Math.max(0, value)) : Math.min(1, value - 1) };
  });

  const cube = kind === 'cube';
  const origin = cube ? (active ? 'left' : 'right') : 'center';
  const filter = montageFilter(edit.filter);

  return (
    <Animated.View style={[styles.clip, { height }, clipStyle]} pointerEvents="none">
      <Animated.View style={[styles.inner, { width, height, transformOrigin: origin }, innerStyle]}>
        {slide.kind === 'title' ? (
          <PreviewTitleSlide text={slide.text} subtitle={slide.subtitle || undefined} width={width} />
        ) : slide.kind === 'credits' ? (
          <PreviewCreditsSlide
            title={slide.title}
            names={slide.names}
            startDate={slide.startDate}
            endDate={slide.endDate}
            text={slide.text}
            width={width}
          />
        ) : slide.kind === 'photo' ? (
          <PreviewPhotoSlide
            media={slide.media}
            fit={slideFit(slide.media, format)}
            durationMs={slide.durationMs + slide.transitionMs + exitMs}
            moving={playing}
            motion={slide.motion}
            filter={edit.filter}
            width={width}
            height={height}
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
            sound={edit.videoSound}
            veil={filter.veil}
          />
        )}
        {kind === 'blur' ? (
          <Animated.View style={[StyleSheet.absoluteFill, blurStyle]}>
            <BlurView intensity={60} tint="dark" style={StyleSheet.absoluteFill} />
          </Animated.View>
        ) : null}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  clip: { position: 'absolute', top: 0, overflow: 'hidden' },
  inner: { position: 'absolute', top: 0 },
});
