import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Animated, PanResponder, StyleSheet, useWindowDimensions, View } from 'react-native';

import { INSPIRATION } from '@/data/inspirationThemes';
import { useCurrentUser } from '@/data/hooks';
import { useSession } from '@/data/session';
import { findInspirationTheme, inspirationDeck, type InspirationDestination, type InspirationTheme } from '@/domain/inspiration';
import { photoCredit } from '@/domain/placePhotos';
import type { User } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { t, tn } from '@/i18n';
import { haptics } from '@/services/haptics';
import { setInspirationLiked } from '@/services/inspiration';
import { Button, EmptyState, Icon, PressableScale, RemoteImage, Screen, ScreenHeader, Text, useTheme, useToast, type IconName } from '@/ui';

const SWIPE_THRESHOLD = 90;
const NONE: readonly string[] = [];

type Choice = { id: string; liked: boolean };

/** Les destinations d'une envie, une par une, en grand : droite (cœur) = « Ça me tente », gauche = passer. */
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
  const toast = useToast();
  const { width } = useWindowDimensions();
  const liked = useSession((state) => state.inspirationLikedByUser?.[me.id]) ?? NONE;
  // Paquet tiré une fois : une destination aimée ne disparaît pas sous le doigt.
  const [round, setRound] = useState(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const deck = useMemo(() => (round === 0 ? inspirationDeck(theme, liked) : [...theme.destinations]), [theme, round]);
  const [index, setIndex] = useState(0);
  const [history, setHistory] = useState<Choice[]>([]);
  const [busy, setBusy] = useState(false);
  const [pan] = useState(() => new Animated.ValueXY());
  const current: InspirationDestination | undefined = deck[index];

  const commit = async (like: boolean) => {
    if (!current) return;
    try {
      if (like) await setInspirationLiked(me.id, current.id, true);
      setHistory((list) => [...list, { id: current.id, liked: like }]);
      setIndex((value) => value + 1);
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    }
  };
  const decide = (like: boolean) => {
    if (!current || busy) return;
    setBusy(true);
    if (like) haptics.light();
    else haptics.selection();
    Animated.timing(pan, { toValue: { x: like ? width * 1.3 : -width * 1.3, y: 0 }, duration: 180, useNativeDriver: false }).start(() => {
      void commit(like).finally(() => {
        pan.setValue({ x: 0, y: 0 });
        setBusy(false);
      });
    });
  };
  // Le geste est refait à chaque carte : il agit toujours sur la carte affichée.
  const responder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_event, gesture) => Math.abs(gesture.dx) > 8 && Math.abs(gesture.dx) > Math.abs(gesture.dy),
        onPanResponderMove: (_event, gesture) => pan.setValue({ x: gesture.dx, y: 0 }),
        onPanResponderRelease: (_event, gesture) => {
          if (gesture.dx > SWIPE_THRESHOLD) decide(true);
          else if (gesture.dx < -SWIPE_THRESHOLD) decide(false);
          else Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start();
        },
        onPanResponderTerminate: () => Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start(),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [current, busy],
  );

  const undo = async () => {
    const last = history[history.length - 1];
    if (!last || busy) return;
    if (last.liked) await setInspirationLiked(me.id, last.id, false);
    setHistory((list) => list.slice(0, -1));
    setIndex((value) => Math.max(0, value - 1));
  };
  const restart = () => {
    setHistory([]);
    setIndex(0);
    setRound((value) => value + 1);
  };

  const header = (
    <ScreenHeader
      title={theme.title}
      subtitle={current ? t('inspiration.progress', { current: index + 1, total: deck.length }) : undefined}
      back
    />
  );

  if (!current) {
    const likedNow = history.filter((choice) => choice.liked).length;
    return (
      <Screen scroll header={header} testID="inspiration-deck">
        <View style={{ gap: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.xl }}>
          <EmptyState
            icon={likedNow > 0 ? 'heart' : 'checkmark-circle-outline'}
            title={t('inspiration.doneTitle')}
            message={likedNow > 0 ? tn('inspiration.doneLiked', likedNow) : t('inspiration.doneNone')}
            testID="inspiration-done"
          />
          <Button title={t('inspiration.seeIdeas')} icon="heart-outline" onPress={() => router.replace('/inspiration/ideas')} testID="inspiration-see-ideas" />
          <Button title={t('inspiration.otherThemes')} variant="secondary" icon="compass-outline" onPress={() => router.back()} testID="inspiration-other" />
          <Button title={t('inspiration.restart')} variant="ghost" icon="refresh-outline" onPress={restart} testID="inspiration-restart" />
        </View>
      </Screen>
    );
  }

  const rotate = pan.x.interpolate({ inputRange: [-width, 0, width], outputRange: ['-10deg', '0deg', '10deg'] });
  const likeOpacity = pan.x.interpolate({ inputRange: [0, SWIPE_THRESHOLD], outputRange: [0, 1], extrapolate: 'clamp' });
  const skipOpacity = pan.x.interpolate({ inputRange: [-SWIPE_THRESHOLD, 0], outputRange: [1, 0], extrapolate: 'clamp' });

  const footer = (
    <View style={[styles.actions, { gap: spacing.xl, paddingBottom: spacing.sm }]}>
      <RoundButton icon="close" caption={t('inspiration.skip')} size={56} background={colors.surface} color={colors.textSecondary} border={colors.border} onPress={() => decide(false)} testID="inspiration-skip" />
      <RoundButton
        icon="arrow-undo"
        caption={t('inspiration.undo')}
        size={40}
        background={colors.surfaceAlt}
        color={history.length > 0 ? colors.textSecondary : colors.border}
        disabled={history.length === 0}
        onPress={() => void undo()}
        testID="inspiration-undo"
      />
      <RoundButton icon="heart" caption={t('inspiration.like')} size={56} background={colors.accent} color={colors.onAccent} onPress={() => decide(true)} testID="inspiration-like" />
    </View>
  );

  return (
    <Screen header={header} footer={footer} padded={false} testID="inspiration-deck">
      {/* La photo prend tout l'écran ; le nom et la phrase sont posés dessus, en bas. */}
      <Animated.View
        {...responder.panHandlers}
        style={[styles.card, { transform: [{ translateX: pan.x }, { rotate }], margin: spacing.sm, borderRadius: radius.lg, backgroundColor: colors.primary }]}
        testID={`inspiration-card-${current.id}`}>
        {current.photo ? (
          <RemoteImage
            source={{ uri: current.photo.url }}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
            accessibilityLabel={t('inspiration.photoA11y', { name: current.name })}
            accessibilityIgnoresInvertColors
          />
        ) : (
          <View style={styles.noPhoto}>
            <Icon name={theme.icon as IconName} size={72} color={colors.onPrimary} />
          </View>
        )}
        <Animated.View style={[styles.stamp, styles.stampLike, { opacity: likeOpacity, borderColor: colors.accent, backgroundColor: colors.surface, borderRadius: radius.md }]}>
          <Text variant="headline" tone="accent">
            {t('inspiration.likeStamp')}
          </Text>
        </Animated.View>
        <Animated.View style={[styles.stamp, styles.stampSkip, { opacity: skipOpacity, borderColor: colors.textSecondary, backgroundColor: colors.surface, borderRadius: radius.md }]}>
          <Text variant="headline" tone="secondary">
            {t('inspiration.skipStamp')}
          </Text>
        </Animated.View>
        <View style={[styles.caption, { backgroundColor: colors.overlay, padding: spacing.lg, gap: 2 }]}>
          <Text variant="caption" weight="semibold" numberOfLines={1} style={{ color: colors.onMedia }}>
            {current.country.toUpperCase()}
          </Text>
          <Text variant="title" numberOfLines={2} style={{ color: colors.onMedia }}>
            {current.name}
          </Text>
          <Text variant="callout" numberOfLines={3} style={{ color: colors.onMedia }}>
            {current.pitch}
          </Text>
          {current.photo ? (
            <Text variant="caption" numberOfLines={1} style={{ color: colors.onMedia, marginTop: spacing.xs }}>
              {t('discover.place.photoCredit', { credit: photoCredit(current.photo) })}
            </Text>
          ) : null}
        </View>
      </Animated.View>
    </Screen>
  );
}

function RoundButton({
  icon,
  caption,
  background,
  color,
  border,
  size,
  disabled = false,
  onPress,
  testID,
}: {
  icon: 'close' | 'heart' | 'arrow-undo';
  /** Un mot sous le bouton : on n'a pas à deviner les gestes. */
  caption: string;
  background: string;
  color: string;
  border?: string;
  size: number;
  disabled?: boolean;
  onPress: () => void;
  testID: string;
}) {
  return (
    <PressableScale onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={caption} style={styles.roundWrap} testID={testID}>
      <View style={[styles.round, { width: size, height: size, borderRadius: size / 2, backgroundColor: background, borderColor: border ?? 'transparent', borderWidth: border ? 1 : 0 }]}>
        <Icon name={icon} size={Math.round(size * 0.45)} color={color} />
      </View>
      <Text variant="caption" tone="secondary" numberOfLines={1}>
        {caption}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, overflow: 'hidden' },
  noPhoto: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  caption: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  stamp: { position: 'absolute', top: 16, borderWidth: 2, paddingHorizontal: 12, paddingVertical: 6 },
  stampLike: { left: 16, transform: [{ rotate: '-8deg' }] },
  stampSkip: { right: 16, transform: [{ rotate: '8deg' }] },
  actions: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center' },
  roundWrap: { alignItems: 'center', gap: 2, minWidth: 64, minHeight: 44 },
  round: { alignItems: 'center', justifyContent: 'center' },
});
