import { router, useFocusEffect, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Image, ScrollView, type ScrollViewInstance, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, scrollTo, useAnimatedReaction, useAnimatedRef, useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { useCurrentUser } from '@/data/hooks';
import { INSPIRATION } from '@/data/inspirationThemes';
import { useSession } from '@/data/session';
import { likedCount } from '@/domain/inspiration';
import { t, tn } from '@/i18n';
import { haptics } from '@/services/haptics';
import { a11yState, Icon, PressableScale, Sheet, Text, useBarColor, useSafeInsets } from '@/ui';
import { brand } from '@/ui/brand';

import { lookOf } from './envieLook';
import { EnviePage } from './EnviePage';
import { GlassButton } from './GlassButton';

const NONE: readonly string[] = [];
const COUNT = INSPIRATION.length;
const THUMB = 50;
const GAP = 10;
const ENTER_MS = 420;

/** « Où partir ? » : dix envies, dix affiches plein écran que l'on fait défiler ; toucher l'affiche y fait entrer. */
export function InspirationScreen() {
  const insets = useSafeInsets();
  const { width: window, height } = useWindowDimensions();
  // Sur un ordinateur, l'affiche garde la largeur d'une tablette tenue droite.
  const width = Math.min(window, Math.max(480, height * 0.72));
  const reduced = useReducedMotion();
  const me = useCurrentUser();
  const liked = useSession((state) => (me ? state.inspirationLikedByUser?.[me.id] : undefined)) ?? NONE;
  const [front, setFront] = useState(0);
  const [help, setHelp] = useState(false);

  const scroller = useAnimatedRef<Animated.ScrollView>();
  const position = useSharedValue(0);
  const enter = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    position.set(event.contentOffset.x / width);
  });
  const seen = (index: number) => {
    setFront(index);
    haptics.selection();
  };
  useAnimatedReaction(
    () => Math.max(0, Math.min(COUNT - 1, Math.round(position.get()))),
    (now, before) => {
      if (before !== null && now !== before) scheduleOnRN(seen, now);
    },
  );

  // Au retour, l'affiche se referme derrière nous.
  const opening = useRef(false);
  useFocusEffect(
    useCallback(() => {
      opening.current = false;
      enter.set(withTiming(0, { duration: reduced ? 0 : 380, easing: Easing.out(Easing.cubic) }));
    }, [enter, reduced]),
  );

  const theme = INSPIRATION[front]!;
  const look = lookOf(theme.key);
  useBarColor(useIsFocused() ? look.deep : null);
  const go = (index: number) => {
    scheduleOnUI(() => {
      scrollTo(scroller, index * width, 0, !reduced);
    });
  };
  const open = () => {
    if (opening.current) return;
    opening.current = true;
    haptics.light();
    if (reduced) {
      router.push(`/inspiration/${theme.key}`);
      return;
    }
    enter.set(withTiming(1, { duration: ENTER_MS, easing: Easing.in(Easing.quad) }));
    setTimeout(() => router.push(`/inspiration/${theme.key}`), ENTER_MS - 60);
  };

  const panel = insets.bottom + 142;
  const stage = height - panel;
  const veil = useAnimatedStyle(() => ({ opacity: enter.get() * enter.get() }));
  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: enter.get() * panel }] }));

  return (
    <View style={styles.screen} testID="inspiration-screen">
      <StatusBar style={look.ink === brand.colors.sable ? 'light' : 'dark'} />
      {INSPIRATION.map((one, index) => (
        <Tint key={one.key} color={lookOf(one.key).deep} index={index} position={position} />
      ))}
      <View style={{ width, height: stage }}>
        <Animated.ScrollView
          ref={scroller}
          horizontal
          pagingEnabled
          onScroll={onScroll}
          scrollEventThrottle={16}
          showsHorizontalScrollIndicator={false}
          decelerationRate="fast"
          testID="inspiration-pages">
          {INSPIRATION.map((one, index) => (
            <EnviePage
              key={one.key}
              theme={one}
              index={index}
              width={width}
              height={stage}
              top={insets.top + 66}
              position={position}
              enter={enter}
              near={Math.abs(index - front) < 2}
              front={index === front}
              liked={likedCount(one, liked)}
              onOpen={() => (index === front ? open() : go(index))}
            />
          ))}
        </Animated.ScrollView>
      </View>

      <Animated.View style={[styles.panel, { width, height: panel, paddingBottom: insets.bottom + 12 }, slide]}>
        <Strip front={front} width={width} onPick={go} />
        <PressableScale onPress={open} accessibilityRole="button" style={[styles.open, { backgroundColor: look.pop }]} testID="inspiration-open">
          <Text variant="headline" weight="bold" maxFontSizeMultiplier={1.3} style={{ color: brand.colors.nuit }}>
            {tn('inspiration.openTheme', theme.destinations.length)}
          </Text>
          <Icon name="arrow-forward" size={20} color={brand.colors.nuit} />
        </PressableScale>
      </Animated.View>

      <View style={[styles.bar, { top: insets.top + 10, width }]} pointerEvents="box-none">
        <GlassButton icon="chevron-back" label={t('common.back')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} testID="inspiration-back" />
        <View style={styles.right}>
          <GlassButton icon="information" label={t('common.moreInfo', { title: t('inspiration.title') })} onPress={() => setHelp(true)} testID="inspiration-info" />
          <GlassButton icon={liked.length > 0 ? 'heart' : 'heart-outline'} count={liked.length} label={liked.length > 0 ? `${t('inspiration.ideas')} (${liked.length})` : t('inspiration.ideas')} onPress={() => router.push('/inspiration/ideas')} testID="inspiration-ideas" />
        </View>
      </View>
      {/* On entre dans l'affiche : sa couleur couvre tout, la page suivante part de là. */}
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: look.deep }, veil]} />
      <Sheet visible={help} onClose={() => setHelp(false)} title={t('inspiration.title')}>
        <Text variant="callout" style={styles.help}>
          {t('inspiration.help')}
        </Text>
      </Sheet>
    </View>
  );
}

/** Le fond de chaque envie, qui laisse place à la suivante en suivant le doigt. */
function Tint({ color, index, position }: { color: string; index: number; position: SharedValue<number> }) {
  // Chaque fond reste entier sous celui qui arrive : jamais de trou entre les deux.
  const style = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, position.get() - index + 1)) }));
  return <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: color }, style]} />;
}

/** Les dix envies en petit : on voit tout d'un coup d'œil, et on y saute. */
function Strip({ front, width, onPick }: { front: number; width: number; onPick: (index: number) => void }) {
  const list = useRef<ScrollViewInstance>(null);
  useEffect(() => {
    list.current?.scrollTo({ x: Math.max(0, 16 + front * (THUMB + GAP) + THUMB / 2 - width / 2), animated: true });
  }, [front, width]);
  return (
    <ScrollView ref={list} horizontal showsHorizontalScrollIndicator={false} style={styles.strip} contentContainerStyle={styles.thumbs}>
      {INSPIRATION.map((theme, index) => {
        const look = lookOf(theme.key);
        const on = index === front;
        return (
          <PressableScale key={theme.key} onPress={() => onPick(index)} accessibilityRole="button" accessibilityLabel={theme.title} {...a11yState({ selected: on })} testID={`inspiration-jump-${theme.key}`}>
            <Image source={look.mini} fadeDuration={0} style={[styles.thumb, { borderColor: on ? look.pop : `${brand.colors.sable}55`, borderWidth: on ? 3 : 1, opacity: on ? 1 : 0.78 }]} />
          </PressableScale>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', overflow: 'hidden' },
  panel: { paddingTop: 10, gap: 12 },
  strip: { flexGrow: 0 },
  thumbs: { gap: GAP, paddingHorizontal: 16, flexGrow: 1, justifyContent: 'center' },
  thumb: { width: THUMB, height: THUMB, borderRadius: 15 },
  open: { marginHorizontal: 16, height: 54, borderRadius: 27, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  bar: { position: 'absolute', paddingHorizontal: 16, flexDirection: 'row', justifyContent: 'space-between' },
  right: { flexDirection: 'row', gap: 8 },
  help: { paddingBottom: 16 },
});
