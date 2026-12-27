import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import type { InspirationDestination } from '@/domain/inspiration';
import { photoCredit } from '@/domain/placePhotos';
import { t } from '@/i18n';
import { BrandTitle, Icon, RemoteImage, Text, type IconName } from '@/ui';
import { brand } from '@/ui/brand';

import type { EnvieLook } from './envieLook';

const SWIPE = 90;
const GONE_MS = 260;
const SETTLE = { damping: 17, stiffness: 190, mass: 0.8 } as const;
/** Les cartes de dessous, un peu de travers comme un paquet posé à la main. */
const TILT = [0, 2.6, -3.2] as const;

export interface DeckCardProps {
  destination: InspirationDestination;
  look: EnvieLook;
  icon: IconName;
  /** 0 = devant, 1 et 2 = dessous. */
  depth: number;
  width: number;
  /** Le choix fait : la carte s'en va de ce côté. */
  leaving: 'like' | 'skip' | null;
  /** Elle revient (« Revenir ») : du côté où elle était partie. */
  cameFrom: 'like' | 'skip' | null;
  onDecide: (like: boolean) => void;
  onGone: () => void;
}

/** Une destination : une carte postale que l'on garde (à droite) ou que l'on passe (à gauche). */
export function DeckCard({ destination, look, icon, depth, width, leaving, cameFrom, onDecide, onGone }: DeckCardProps) {
  const reduced = useReducedMotion();
  const away = width * 1.35;
  const x = useSharedValue(cameFrom === null ? 0 : cameFrom === 'like' ? away : -away);
  const y = useSharedValue(0);
  const level = useSharedValue(cameFrom === null ? depth + 1 : depth);

  useEffect(() => {
    level.set(reduced ? depth : withSpring(depth, SETTLE));
  }, [depth, level, reduced]);
  useEffect(() => {
    if (cameFrom !== null) x.set(withSpring(0, SETTLE));
    // Une seule fois, à l'arrivée.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!leaving) return;
    const time = reduced ? 1 : GONE_MS;
    x.set(withTiming(leaving === 'like' ? away : -away, { duration: time, easing: Easing.in(Easing.quad) }));
    y.set(withTiming(leaving === 'like' ? -40 : 30, { duration: time }));
    const timer = setTimeout(onGone, time);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaving]);

  const pan = usePanGesture({
    enabled: depth === 0 && !leaving,
    disableReanimated: true,
    activeOffsetX: [-8, 8],
    failOffsetY: [-24, 24],
    onUpdate: (event) => {
      x.set(event.translationX);
      y.set(event.translationY * 0.25);
    },
    onDeactivate: (event) => {
      const far = event.translationX + event.velocityX * 0.12;
      if (Math.abs(far) > SWIPE && Math.sign(far) === Math.sign(event.translationX)) onDecide(far > 0);
      else {
        x.set(withSpring(0, SETTLE));
        y.set(withSpring(0, SETTLE));
      }
    },
  });

  const card = useAnimatedStyle(() => {
    const down = Math.max(0, level.get());
    const under = Math.min(2, down);
    const tilt = under < 1 ? TILT[0] + (TILT[1] - TILT[0]) * under : TILT[1] + (TILT[2] - TILT[1]) * (under - 1);
    return {
      opacity: down > 2 ? Math.max(0, 3 - down) : 1,
      transform: [{ translateX: x.get() }, { translateY: y.get() + down * 13 }, { rotate: `${tilt + (x.get() / width) * 12}deg` }, { scale: 1 - down * 0.045 }],
    };
  });
  const yes = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, x.get() / SWIPE)), transform: [{ rotate: '-10deg' }, { scale: 0.7 + 0.3 * Math.min(1, Math.max(0, x.get() / SWIPE)) }] }));
  const no = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, -x.get() / SWIPE)), transform: [{ rotate: '10deg' }, { scale: 0.7 + 0.3 * Math.min(1, Math.max(0, -x.get() / SWIPE)) }] }));

  const { photo } = destination;
  return (
    <Animated.View style={[styles.card, { zIndex: 3 - depth }, card]} testID={depth === 0 ? `inspiration-card-${destination.id}` : undefined} accessibilityElementsHidden={depth > 0} importantForAccessibility={depth > 0 ? 'no-hide-descendants' : 'auto'} pointerEvents={depth > 0 ? 'none' : 'auto'}>
      <GestureDetector gesture={pan}>
        <View style={styles.fill} collapsable={false}>
          <View style={[styles.photo, { backgroundColor: look.deep }]}>
            {/* En attendant la photo, ou sans réseau : l'icône de l'envie. */}
            <Icon name={icon} size={72} color={look.pop} />
            {photo ? (
              <RemoteImage source={{ uri: photo.url }} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityLabel={t('inspiration.photoA11y', { name: destination.name })} accessibilityIgnoresInvertColors />
            ) : null}
            <Animated.View style={[styles.stamp, styles.left, { backgroundColor: brand.colors.corail }, yes]}>
              <Icon name="heart" size={22} color={brand.colors.sable} />
              <Text variant="headline" weight="bold" style={{ color: brand.colors.sable }}>
                {t('inspiration.likeStamp')}
              </Text>
            </Animated.View>
            <Animated.View style={[styles.stamp, styles.rightSide, { backgroundColor: brand.colors.sable }, no]}>
              <Text variant="headline" weight="bold" style={{ color: brand.colors.nuit }}>
                {t('inspiration.skipStamp')}
              </Text>
            </Animated.View>
          </View>
          <View style={[styles.words, { backgroundColor: look.deep }]}>
            <Text variant="footnote" weight="bold" numberOfLines={1} style={{ color: look.pop }}>
              {destination.country}
            </Text>
            <BrandTitle size={27} color={brand.colors.sable}>
              {destination.name}
            </BrandTitle>
            <Text variant="callout" numberOfLines={3} style={{ color: brand.colors.sable }}>
              {destination.pitch}
            </Text>
            {photo ? (
              <Text variant="caption" numberOfLines={2} style={[styles.credit, { color: brand.colors.sable }]}>
                {t('discover.place.photoCredit', { credit: photoCredit(photo) })}
              </Text>
            ) : null}
          </View>
        </View>
      </GestureDetector>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // Le bord sable d'une carte postale.
  card: { ...StyleSheet.absoluteFill, padding: 8, borderRadius: 30, backgroundColor: brand.colors.sable, boxShadow: `0px 14px 30px ${brand.colors.nuit}55` },
  fill: { flex: 1, borderRadius: 23, overflow: 'hidden' },
  photo: { flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  words: { paddingHorizontal: 18, paddingTop: 13, paddingBottom: 12, gap: 2 },
  credit: { opacity: 0.72, marginTop: 5 },
  stamp: { position: 'absolute', top: 22, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 99 },
  left: { left: 16 },
  rightSide: { right: 16 },
});
