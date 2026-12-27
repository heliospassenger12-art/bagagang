import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useMemo, useState } from 'react';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { useCurrentUser } from '@/data/hooks';
import { INSPIRATION } from '@/data/inspirationThemes';
import { useSession } from '@/data/session';
import { findInspirationTheme, inspirationDeck, type InspirationTheme } from '@/domain/inspiration';
import type { User } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { t, tn } from '@/i18n';
import { haptics } from '@/services/haptics';
import { setInspirationLiked } from '@/services/inspiration';
import { BrandTitle, Button, EmptyState, Icon, KineticTitle, PressableScale, Screen, ScreenHeader, Text, useBarColor, useSafeInsets, useTheme, useToast, type IconName } from '@/ui';
import { brand } from '@/ui/brand';

import { DeckCard } from './DeckCard';
import { lookOf } from './envieLook';
import { GlassButton } from './GlassButton';
import { HeartBurst } from './HeartBurst';

const NONE: readonly string[] = [];

type Choice = { id: string; liked: boolean };

/** Les destinations d'une envie, une carte postale après l'autre : à droite (cœur) = « Ça me tente », à gauche = passer. */
export function InspirationDeckScreen() {
  const { themeKey } = useLocalSearchParams<{ themeKey?: string }>();
  const me = useCurrentUser();
  const theme = findInspirationTheme(INSPIRATION, themeKey);
  if (!theme || !me) {
    return (
      <Screen header={<ScreenHeader title={t('inspiration.title')} back />} testID="inspiration-deck">
        <EmptyState icon="compass-outline" title={t('inspiration.unknownTheme')} actionLabel={t('inspiration.explore')} onAction={() => router.replace('/inspiration')} />
      </Screen>
    );
  }
  return <Deck key={`${theme.key}:${me.id}`} theme={theme} me={me} />;
}

function Deck({ theme, me }: { theme: InspirationTheme; me: User }) {
  const { colors, spacing, radius } = useTheme();
  const insets = useSafeInsets();
  const toast = useToast();
  const { width: window } = useWindowDimensions();
  const width = Math.min(window, 520);
  const look = lookOf(theme.key);
  useBarColor(look.deep);
  const liked = useSession((state) => state.inspirationLikedByUser?.[me.id]) ?? NONE;
  // Paquet tiré une fois : une destination aimée ne disparaît pas sous le doigt.
  const [round, setRound] = useState(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const deck = useMemo(() => (round === 0 ? inspirationDeck(theme, liked) : [...theme.destinations]), [theme, round]);
  const [index, setIndex] = useState(0);
  const [history, setHistory] = useState<Choice[]>([]);
  const [leaving, setLeaving] = useState<Choice | null>(null);
  const [back, setBack] = useState<Choice | null>(null);
  const [hearts, setHearts] = useState(0);
  const current = deck[index];

  const decide = (like: boolean) => {
    if (!current || leaving) return;
    if (like) {
      haptics.success();
      setHearts((count) => count + 1);
    } else haptics.selection();
    setLeaving({ id: current.id, liked: like });
  };
  const commit = async () => {
    if (!leaving) return;
    try {
      if (leaving.liked) await setInspirationLiked(me.id, leaving.id, true);
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    }
    setHistory((list) => [...list, leaving]);
    setBack(null);
    setIndex((value) => value + 1);
    setLeaving(null);
  };
  const undo = async () => {
    const last = history[history.length - 1];
    if (!last || leaving) return;
    haptics.selection();
    if (last.liked) await setInspirationLiked(me.id, last.id, false);
    setBack(last);
    setHistory((list) => list.slice(0, -1));
    setIndex((value) => Math.max(0, value - 1));
  };
  const restart = () => {
    setHistory([]);
    setBack(null);
    setIndex(0);
    setRound((value) => value + 1);
  };

  const likedNow = history.filter((choice) => choice.liked).length;
  return (
    <View style={[styles.screen, { backgroundColor: look.deep }]} testID="inspiration-deck">
      <StatusBar style="light" />
      {/* On est entré dans l'affiche : elle reste là, derrière, dans sa couleur. */}
      <Image source={look.poster} style={styles.backdrop} resizeMode="cover" fadeDuration={0} accessible={false} />
      <LinearGradient colors={[`${look.deep}F2`, `${look.deep}8C`, `${look.deep}F2`]} locations={[0, 0.45, 0.92]} style={StyleSheet.absoluteFill} />

      <View style={[styles.column, { width, paddingTop: insets.top + 10, paddingBottom: insets.bottom + 10 }]}>
        <View style={styles.bar}>
          <GlassButton icon="chevron-back" label={t('common.back')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/inspiration'))} testID="inspiration-deck-back" />
          <View style={styles.flex}>
            <BrandTitle size={21} color={brand.colors.sable} style={styles.center}>
              {theme.title}
            </BrandTitle>
          </View>
          <GlassButton icon={liked.length > 0 ? 'heart' : 'heart-outline'} count={liked.length} label={t('inspiration.ideas')} onPress={() => router.push('/inspiration/ideas')} testID="inspiration-deck-ideas" />
        </View>

        {current ? (
          <>
            <View style={styles.ticks} accessible accessibilityLabel={t('inspiration.progress', { current: index + 1, total: deck.length })}>
              {deck.map((one, at) => (
                <View key={one.id} style={[styles.tick, { backgroundColor: at <= index ? look.pop : `${brand.colors.sable}40` }]} />
              ))}
            </View>
            <View style={styles.deck}>
              {deck.slice(index, index + 3).map((destination, depth) => (
                <DeckCard
                  // Une carte qui revient repart de son côté : c'est une nouvelle carte.
                  key={`${destination.id}${back?.id === destination.id ? ':back' : ''}`}
                  destination={destination}
                  look={look}
                  icon={theme.icon as IconName}
                  depth={leaving && depth > 0 ? depth - 1 : depth}
                  width={width}
                  leaving={leaving?.id === destination.id ? (leaving.liked ? 'like' : 'skip') : null}
                  cameFrom={back?.id === destination.id ? (back.liked ? 'like' : 'skip') : null}
                  onDecide={decide}
                  onGone={() => void commit()}
                />
              ))}
            </View>
            <View style={styles.actions}>
              <RoundButton icon="close" caption={t('inspiration.skip')} size={62} background={brand.colors.sable} color={brand.colors.nuit} onPress={() => decide(false)} testID="inspiration-skip" />
              <RoundButton icon="arrow-undo" caption={t('inspiration.undo')} size={46} background={`${brand.colors.sable}38`} color={brand.colors.sable} disabled={history.length === 0} onPress={() => void undo()} testID="inspiration-undo" />
              <View>
                {hearts > 0 ? <HeartBurst key={hearts} color={look.pop} /> : null}
                <RoundButton icon="heart" caption={t('inspiration.like')} size={74} background={brand.colors.corail} color={brand.colors.sable} onPress={() => decide(true)} testID="inspiration-like" />
              </View>
            </View>
          </>
        ) : (
          <View style={styles.end}>
            <Animated.View entering={FadeInDown.springify().damping(15)} style={[styles.done, { backgroundColor: colors.surface, borderRadius: radius.xl + 6, padding: spacing.xl, gap: spacing.md }]} testID="inspiration-done">
              <Image source={look.mini} style={[styles.medal, { borderColor: look.pop }]} accessible={false} />
              <KineticTitle size={28} color={colors.text} align="center">
                {t('inspiration.doneTitle')}
              </KineticTitle>
              <Text variant="callout" tone="secondary" align="center">
                {likedNow > 0 ? tn('inspiration.doneLiked', likedNow) : t('inspiration.doneNone')}
              </Text>
              <Button title={t('inspiration.seeIdeas')} variant="accent" size="lg" icon="heart" fullWidth onPress={() => router.replace('/inspiration/ideas')} testID="inspiration-see-ideas" />
              <Button title={t('inspiration.otherThemes')} variant="secondary" icon="compass-outline" fullWidth onPress={() => (router.canGoBack() ? router.back() : router.replace('/inspiration'))} testID="inspiration-other" />
              <Button title={t('inspiration.restart')} variant="ghost" icon="refresh-outline" fullWidth onPress={restart} testID="inspiration-restart" />
            </Animated.View>
          </View>
        )}
      </View>
    </View>
  );
}

function RoundButton({ icon, caption, background, color, size, disabled = false, onPress, testID }: {
  icon: 'close' | 'heart' | 'arrow-undo';
  /** Un mot sous le bouton : on n'a pas à deviner les gestes. */
  caption: string;
  background: string;
  color: string;
  size: number;
  disabled?: boolean;
  onPress: () => void;
  testID: string;
}) {
  return (
    <PressableScale onPress={onPress} disabled={disabled} scaleTo={0.88} accessibilityRole="button" accessibilityLabel={caption} style={styles.roundWrap} testID={testID}>
      <View style={[styles.round, { width: size, height: size, borderRadius: size / 2, backgroundColor: background }]}>
        <Icon name={icon} size={Math.round(size * 0.48)} color={color} />
      </View>
      <Text variant="footnote" weight="semibold" numberOfLines={1} style={{ color: brand.colors.sable }}>
        {caption}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', overflow: 'hidden' },
  backdrop: { position: 'absolute', left: '-20%', top: '-12%', width: '140%', height: '124%' },
  column: { flex: 1, paddingHorizontal: 16 },
  flex: { flex: 1, minWidth: 0 },
  center: { textAlign: 'center' },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  ticks: { flexDirection: 'row', gap: 4, marginTop: 12, marginBottom: 14 },
  tick: { flex: 1, height: 5, borderRadius: 3 },
  deck: { flex: 1, marginHorizontal: 6, marginBottom: 30 },
  actions: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 26 },
  roundWrap: { alignItems: 'center', gap: 5, minWidth: 72 },
  round: { alignItems: 'center', justifyContent: 'center' },
  end: { flex: 1, justifyContent: 'center' },
  done: { alignItems: 'center' },
  medal: { width: 112, height: 112, borderRadius: 34, borderWidth: 5, marginTop: -74 },
});
