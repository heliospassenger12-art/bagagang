import { LinearGradient } from 'expo-linear-gradient';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import type { InspirationTheme } from '@/domain/inspiration';
import { t, tn } from '@/i18n';
import { BrandTitle, Text } from '@/ui';
import { brand } from '@/ui/brand';

import { Drift } from './Drift';
import { lookOf } from './envieLook';

/** Hauteur d'une affiche pour une largeur de 1. */
const RATIO = 4 / 3;

export interface EnviePageProps {
  theme: InspirationTheme;
  index: number;
  width: number;
  height: number;
  /** Où commence le titre, sous les boutons du haut. */
  top: number;
  /** Où en est le défilement, en pages. */
  position: SharedValue<number>;
  /** 0 → 1 : on entre dans l'affiche. */
  enter: SharedValue<number>;
  /** Devant nous, ou juste à côté : les autres attendent, sans image. */
  near: boolean;
  front: boolean;
  liked: number;
  onOpen: () => void;
}

/** Une envie en plein écran : son affiche, prolongée par son ciel, et son nom dans le ciel. */
export function EnviePage({ theme, index, width, height, top, position, enter, near, front, liked, onOpen }: EnviePageProps) {
  const look = lookOf(theme.key);
  // Assez large pour glisser un peu derrière la page ; jamais assez pour perdre le dessin sur les côtés.
  const tall = Math.max(width * 1.04 * RATIO, Math.min(height, width * 1.22 * RATIO));
  const wide = tall / RATIO;
  // Écran court (Safari) : l'affiche descend un peu, le nom reste dans le ciel.
  const drop = Math.max(0, Math.min(56, top + 84 - (height - tall) - tall * 0.2));

  const page = useAnimatedStyle(() => {
    const away = Math.min(1, Math.abs(position.get() - index));
    return { transform: [{ scale: 1 - 0.1 * away }] };
  });
  const art = useAnimatedStyle(() => {
    const p = Math.max(-1, Math.min(1, position.get() - index));
    const go = enter.get();
    return { transform: [{ translateX: p * width * 0.34 }, { scale: 1 + 0.06 * Math.abs(p) + 0.75 * go * go }] };
  });
  const words = useAnimatedStyle(() => {
    const p = position.get() - index;
    return { opacity: Math.max(0, 1 - Math.abs(p) * 1.8) * (1 - enter.get()), transform: [{ translateX: -p * width * 0.45 }, { translateY: -30 * enter.get() }] };
  });

  return (
    <Animated.View style={[styles.page, { width, height, backgroundColor: look.sky }, page]}>
      {near ? (
        <Animated.View style={[{ position: 'absolute', left: (width - wide) / 2, bottom: -drop, width: wide, height: tall }, art]}>
          <Image source={look.poster} style={styles.fill} resizeMode="cover" fadeDuration={0} accessible={false} />
          <LinearGradient colors={[look.sky, `${look.sky}00`]} style={[styles.fade, { height: tall * 0.16 }]} />
        </Animated.View>
      ) : null}
      {front ? <Drift kind={look.drift} color={look.pop} width={width} height={height} /> : null}
      {/* Le bas de l'affiche se fond dans le panneau. */}
      <LinearGradient colors={[`${look.deep}00`, look.deep]} style={styles.ground} pointerEvents="none" />
      <Pressable
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityLabel={t('inspiration.themeA11y', { title: theme.title, count: theme.destinations.length })}
        accessibilityElementsHidden={!front}
        importantForAccessibility={front ? 'yes' : 'no-hide-descendants'}
        style={StyleSheet.absoluteFill}
        testID={`inspiration-theme-${theme.key}`}
      />
      <Animated.View style={[styles.words, { top }, words]} pointerEvents="none">
        <BrandTitle size={height < 560 ? 29 : 33} color={look.ink} style={styles.center}>
          {theme.title}
        </BrandTitle>
        {liked > 0 ? (
          <View style={[styles.liked, { backgroundColor: look.pop }]}>
            <Text variant="footnote" weight="bold" style={{ color: brand.colors.nuit }}>
              {`♥ ${tn('inspiration.likedBadge', liked)}`}
            </Text>
          </View>
        ) : null}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  page: { overflow: 'hidden', borderRadius: 32 },
  fill: { width: '100%', height: '100%' },
  fade: { position: 'absolute', left: 0, right: 0, top: 0 },
  ground: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 78 },
  words: { position: 'absolute', left: 24, right: 24, alignItems: 'center', gap: 8 },
  center: { textAlign: 'center' },
  liked: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 99 },
});
