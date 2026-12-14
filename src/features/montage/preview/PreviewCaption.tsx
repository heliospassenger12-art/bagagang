import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { Easing, FadeInDown, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import type { PlaybackSlide } from '@/domain/montageEdit';
import { darkColors, Text } from '@/ui';

export interface PreviewCaptionProps {
  text: string;
  /** Largeur du cadre : la taille du texte s'y adapte. */
  width: number;
  /** Place laissée en bas (bandes cinéma). */
  bottomInset: number;
  /** Légende de la diapositive affichée ; `false` : elle s'efface avec sa diapositive. */
  active: boolean;
  /** Apparition en fondu avec la transition d'arrivée (faux pour la toute première image). */
  animateIn: boolean;
  /** Durée de la transition d'arrivée de sa diapositive. */
  transitionMs: number;
  /** Durée de la transition de départ (celle de la diapositive suivante). */
  exitMs: number;
}

const EASE = Easing.inOut(Easing.cubic);

/**
 * Légende d'un média, en bas de l'image, sur un dégradé sombre pour rester lisible.
 * Elle est posée PAR-DESSUS le vignettage, le grain et les bandes cinéma (sinon le voile
 * l'assombrit), et suit l'opacité de sa diapositive : elle arrive et s'en va avec elle.
 */
export function PreviewCaption({ text, width, bottomInset, active, animateIn, transitionMs, exitMs }: PreviewCaptionProps) {
  const size = Math.max(14, Math.min(20, Math.round(width * 0.05)));
  // 0 → 1 à l'arrivée, 1 → 2 au départ (comme la couche de la diapositive).
  const phase = useSharedValue(animateIn ? 0 : 1);

  useEffect(() => {
    if (active) phase.set(withTiming(1, { duration: animateIn ? transitionMs : 0, easing: EASE }));
    else phase.set(withTiming(2, { duration: exitMs, easing: EASE }));
  }, [active, animateIn, transitionMs, exitMs, phase]);

  const fade = useAnimatedStyle(() => {
    const value = phase.get();
    return { opacity: value <= 1 ? Math.max(0, value) : Math.max(0, 2 - value) };
  });

  return (
    <Animated.View
      style={[styles.root, { bottom: bottomInset }, fade]}
      pointerEvents="none"
      testID={active ? 'montage-preview-caption' : undefined}>
      <LinearGradient
        colors={['transparent', darkColors.scrim, darkColors.overlay]}
        locations={[0, 0.45, 1]}
        style={StyleSheet.absoluteFill}
      />
      <Animated.View entering={FadeInDown.duration(500).delay(250)} style={styles.inner}>
        <Text
          weight="semibold"
          align="center"
          numberOfLines={3}
          maxFontSizeMultiplier={1.2}
          style={[
            styles.shadow,
            {
              color: darkColors.onMedia,
              textShadowColor: darkColors.overlay,
              fontSize: size,
              lineHeight: Math.round(size * 1.3),
            },
          ]}>
          {text}
        </Text>
      </Animated.View>
    </Animated.View>
  );
}

/** Légende d'une diapositive : seules les photos et les vidéos en ont une. */
export function captionOf(slide: PlaybackSlide): string {
  return slide.kind === 'photo' || slide.kind === 'video' ? slide.caption : '';
}

const styles = StyleSheet.create({
  root: { position: 'absolute', left: 0, right: 0, paddingTop: 56 },
  inner: { paddingHorizontal: 20, paddingBottom: 18 },
  shadow: { textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4 },
});
