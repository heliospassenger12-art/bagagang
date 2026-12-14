import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { CARD_MATERIALS } from '@/domain/postcardPalette';
import { cardSize, type PostcardDesign, type PostcardSide } from '@/domain/postcards';
import { motion } from '@/ui';

import type { PostcardRenderMode } from './PhotoSlotView';
import { PostcardBack } from './PostcardBack';
import { PostcardFront } from './PostcardFront';

export interface PostcardViewProps {
  design: PostcardDesign;
  /** Largeur de la carte en points. */
  width: number;
  /** Face montrée ; la carte se retourne avec une animation quand cette valeur change. */
  side: PostcardSide;
  mode?: PostcardRenderMode;
  /** Filtres approchés (voir `PostcardFront`). */
  fast?: boolean;
  /** Ombre portée sous la carte (défaut : oui). */
  shadow?: boolean;
  testID?: string;
}

const FLIP_MS = 520;

/**
 * La carte entière, recto et verso, qui se retourne comme une vraie carte.
 * Les deux faces sont superposées ; on fait tourner l'ensemble et on montre la bonne face à mi-course.
 */
export function PostcardView({ design, width, side, mode = 'preview', fast = false, shadow = true, testID }: PostcardViewProps) {
  const card = cardSize(design.orientation, width);
  const progress = useSharedValue(side === 'back' ? 1 : 0);

  useEffect(() => {
    progress.set(withTiming(side === 'back' ? 1 : 0, { duration: FLIP_MS, easing: motion.easeOut }));
  }, [side, progress]);

  const frontStyle = useAnimatedStyle(() => ({
    opacity: progress.get() < 0.5 ? 1 : 0,
    transform: [{ perspective: 1200 }, { rotateY: `${interpolate(progress.get(), [0, 1], [0, 180])}deg` }],
  }));
  const backStyle = useAnimatedStyle(() => ({
    opacity: progress.get() < 0.5 ? 0 : 1,
    transform: [{ perspective: 1200 }, { rotateY: `${interpolate(progress.get(), [0, 1], [180, 360])}deg` }],
  }));

  return (
    <View testID={testID} style={{ width: card.width, height: card.height }}>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          shadow ? styles.shadow : null,
          { borderRadius: card.unit * 0.028, pointerEvents: side === 'front' ? 'auto' : 'none' },
          frontStyle,
        ]}
        accessibilityElementsHidden={side !== 'front'}
        importantForAccessibility={side === 'front' ? 'auto' : 'no-hide-descendants'}>
        <PostcardFront design={design} width={width} mode={mode} fast={fast} testID={testID ? `${testID}-front` : undefined} />
      </Animated.View>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          shadow ? styles.shadow : null,
          { borderRadius: card.unit * 0.028, pointerEvents: side === 'back' ? 'auto' : 'none' },
          backStyle,
        ]}
        accessibilityElementsHidden={side !== 'back'}
        importantForAccessibility={side === 'back' ? 'auto' : 'no-hide-descendants'}>
        <PostcardBack design={design} width={width} mode={mode} fast={fast} testID={testID ? `${testID}-back` : undefined} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: { boxShadow: `0px 6px 18px ${CARD_MATERIALS.shadow}` },
});
