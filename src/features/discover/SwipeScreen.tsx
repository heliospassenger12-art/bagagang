import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Animated, Image, PanResponder, StyleSheet, useWindowDimensions, View } from 'react-native';

import { useSession } from '@/data/session';
import { useTripContext, type TripContext } from '@/data/hooks';
import { photoCredit } from '@/domain/placePhotos';
import { rankPlaces, type RankedPlace } from '@/domain/places';
import { swipeDeck, swipeKey } from '@/domain/swipe';
import { TripUnavailable } from '@/features/trip';
import { t, tn } from '@/i18n';
import { addWish, removeWish, skipPlace, unskipPlace } from '@/services/discover';
import { haptics } from '@/services/haptics';
import { knownPlacePhoto } from '@/services/placePhotos';
import { Button, Card, EmptyState, Icon, InfoButton, PressableScale, Screen, ScreenHeader, Text, useTheme, useToast } from '@/ui';

import { durationLabel, joinNames, kindLabel, placePath, priceLabel } from './discoverDisplay';
import { EscaleStars } from './EscaleStars';
import { useDiscoverData } from './useDiscoverData';

type Action = 'like' | 'skip';

/** Distance (en points) au-delà de laquelle un glissement vaut « J'aime » ou « Passer ». */
const SWIPE_THRESHOLD = 90;

/**
 * « Ça vous tente ? » : les idées une par une, en grand. Glisser à droite (ou le cœur) ajoute le lieu
 * à SES envies ; glisser à gauche (ou la croix) le passe. Un « Passer » reste sur le téléphone :
 * personne ne voit ce qu'un autre a refusé. À la fin : ce qui tente aussi les autres.
 */
export function SwipeScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  return <SwipeContent key={ctx.me.id} ctx={ctx} />;
}

function SwipeContent({ ctx }: { ctx: TripContext }) {
  const { tripId, me, usersById } = ctx;
  const { colors, spacing, radius } = useTheme();
  const toast = useToast();
  const { width } = useWindowDimensions();
  const data = useDiscoverData(ctx);
  const skipped = useSession((state) => state.skippedPlacesByKey?.[swipeKey(tripId, me.id)]);

  // Le paquet est tiré UNE fois à l'ouverture (et quand on demande à revoir les idées passées) :
  // aimer une carte ne doit pas rebattre les suivantes.
  const [round, setRound] = useState(0);
  const deck = useMemo(
    () =>
      swipeDeck(rankPlaces(data.places, { profiles: data.profiles }), {
        wishedIds: (data.myRow?.wishes ?? []).map((wish) => wish.placeId),
        skippedIds: skipped ?? [],
        hasPhoto: (entry) => !!knownPlacePhoto(entry.place),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [round],
  );
  const [index, setIndex] = useState(0);
  const [history, setHistory] = useState<{ placeId: string; action: Action }[]>([]);
  const current: RankedPlace | undefined = deck[index];
  const next = deck[index + 1];

  // La photo suivante se charge pendant qu'on regarde celle-ci.
  useEffect(() => {
    const url = next ? knownPlacePhoto(next.place)?.url : undefined;
    if (url) void Image.prefetch(url).catch(() => undefined);
  }, [next]);

  const [pan] = useState(() => new Animated.ValueXY());
  // Verrou pendant qu'une carte s'envole.
  const [busy, setBusy] = useState(false);

  const commit = async (action: Action) => {
    if (!current) return;
    try {
      if (action === 'like') await addWish(tripId, current.place, me.id);
      else await skipPlace(tripId, current.place.id, me.id);
    } catch {
      toast.show(t('discover.swipe.full'), { icon: 'heart-dislike-outline' });
      return;
    }
    setHistory((list) => [...list, { placeId: current.place.id, action }]);
    setIndex((value) => value + 1);
  };

  const decide = (action: Action) => {
    if (!current || busy) return;
    setBusy(true);
    if (action === 'like') haptics.light();
    else haptics.selection();
    Animated.timing(pan, { toValue: { x: (action === 'like' ? 1 : -1) * width * 1.3, y: 0 }, duration: 180, useNativeDriver: false }).start(() => {
      void commit(action).finally(() => {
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
      onPanResponderMove: (_event, gesture) => pan.setValue({ x: gesture.dx, y: gesture.dy * 0.2 }),
      onPanResponderRelease: (_event, gesture) => {
        if (gesture.dx > SWIPE_THRESHOLD) decide('like');
        else if (gesture.dx < -SWIPE_THRESHOLD) decide('skip');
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
    if (last.action === 'like') await removeWish(tripId, last.placeId, me.id);
    else await unskipPlace(tripId, me.id, last.placeId);
    setHistory((list) => list.slice(0, -1));
    setIndex((value) => Math.max(0, value - 1));
  };

  const restart = async () => {
    await unskipPlace(tripId, me.id);
    setHistory([]);
    setIndex(0);
    setRound((value) => value + 1);
  };

  const likedIds = history.filter((item) => item.action === 'like').map((item) => item.placeId);
  const header = (
    <ScreenHeader
      title={t('discover.swipe.title')}
      subtitle={current ? t('discover.swipe.progress', { current: index + 1, total: deck.length }) : undefined}
      back
      right={<InfoButton title={t('discover.swipe.title')} lines={[t('discover.swipe.privacy')]} testID="swipe-info" />}
    />
  );

  // --- Fin du paquet (ou rien à proposer) -------------------------------------------------------
  if (!current) {
    const others = data.profiles.filter((profile) => profile.userId !== me.id);
    const shared = deck
      .filter((entry) => likedIds.includes(entry.place.id))
      .map((entry) => ({
        entry,
        names: others.filter((profile) => profile.wishes.some((wish) => wish.placeId === entry.place.id)).map((profile) => usersById[profile.userId]?.name ?? '?'),
      }))
      .filter((item) => item.names.length > 0);
    return (
      <Screen scroll header={header} testID="swipe-screen">
        <View style={{ gap: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xl }}>
          <EmptyState
            icon={likedIds.length > 0 ? 'heart' : 'checkmark-circle-outline'}
            title={deck.length === 0 ? t('discover.swipe.emptyTitle') : t('discover.swipe.doneTitle')}
            message={deck.length === 0 ? t('discover.swipe.emptyHint') : likedIds.length === 0 ? t('discover.swipe.doneNone') : tn('discover.swipe.doneLiked', likedIds.length)}
            testID="swipe-done"
          />
          {shared.length > 0 ? (
            <Card testID="swipe-shared">
              <Text variant="headline" accessibilityRole="header">
                {t('discover.swipe.sharedTitle')}
              </Text>
              <View style={{ gap: spacing.sm, marginTop: spacing.sm }}>
                {shared.map(({ entry, names }) => (
                  <View key={entry.place.id} style={[styles.row, { gap: spacing.sm }]}>
                    <Icon name="heart" size={16} tone="accent" />
                    <Text variant="callout" style={styles.flex}>
                      {entry.place.name}
                      <Text variant="footnote" tone="secondary">{`  ${t('discover.swipe.sharedWith', { names: joinNames(names) })}`}</Text>
                    </Text>
                  </View>
                ))}
              </View>
            </Card>
          ) : null}
          <Text variant="footnote" tone="secondary" align="center">
            {t('discover.swipe.privacy')}
          </Text>
          <Button title={t('discover.swipe.seeWishes')} icon="heart-outline" onPress={() => router.replace(`/trip/${tripId}/wishes?show=mine`)} testID="swipe-see-wishes" />
          {history.length > 0 ? (
            <Button title={t('discover.swipe.undo')} variant="ghost" icon="arrow-undo-outline" onPress={() => void undo()} testID="swipe-undo-end" />
          ) : null}
          {(skipped?.length ?? 0) > 0 ? (
            <Button title={t('discover.swipe.restart')} variant="ghost" icon="refresh-outline" onPress={() => void restart()} testID="swipe-restart" />
          ) : null}
        </View>
      </Screen>
    );
  }

  // --- Carte en cours ------------------------------------------------------------------------
  const { place, likedBy, wishedBy } = current;
  const photo = knownPlacePhoto(place);
  const facts = [kindLabel(place.kind), durationLabel(place.durationMin) || null, place.price !== null ? priceLabel(place.price) : null].filter(
    (part): part is string => !!part,
  );
  const nameOf = (id: string) => (id === me.id ? t('discover.group.you') : (usersById[id]?.name ?? '?'));
  const peopleWithThemes = data.profiles.filter((profile) => profile.themes.length > 0).length;
  const reason =
    wishedBy.length > 0
      ? t('discover.screen.wishOf', { names: joinNames(wishedBy.map(nameOf)) })
      : likedBy.length > 0
        ? likedBy.length === peopleWithThemes && peopleWithThemes > 1
          ? t('discover.screen.matchEveryone')
          : t('discover.screen.matchFor', { names: joinNames(likedBy.map(nameOf)) })
        : null;
  const rotate = pan.x.interpolate({ inputRange: [-width, 0, width], outputRange: ['-10deg', '0deg', '10deg'] });
  const likeOpacity = pan.x.interpolate({ inputRange: [0, SWIPE_THRESHOLD], outputRange: [0, 1], extrapolate: 'clamp' });
  const skipOpacity = pan.x.interpolate({ inputRange: [-SWIPE_THRESHOLD, 0], outputRange: [1, 0], extrapolate: 'clamp' });

  const footer = (
    <View style={{ gap: spacing.sm, paddingBottom: spacing.sm }}>
      <View style={[styles.actions, { gap: spacing.xl }]}>
        <RoundButton icon="close" label={t('discover.swipe.skip')} background={colors.surface} color={colors.textSecondary} border={colors.border} onPress={() => decide('skip')} testID="swipe-skip" />
        <RoundButton
          icon="arrow-undo"
          label={t('discover.swipe.undo')}
          size={44}
          background={colors.surfaceAlt}
          color={history.length > 0 ? colors.textSecondary : colors.border}
          disabled={history.length === 0}
          onPress={() => void undo()}
          testID="swipe-undo"
        />
        <RoundButton icon="heart" label={t('discover.swipe.like')} background={colors.accent} color={colors.onAccent} onPress={() => decide('like')} testID="swipe-like" />
      </View>
    </View>
  );

  return (
    <Screen header={header} footer={footer} padded={false} testID="swipe-screen">
      {/* La photo prend tout l'écran ; le nom et les infos sont posés dessus, en bas. */}
      <Animated.View
        {...responder.panHandlers}
        style={[
          styles.card,
          { transform: [{ translateX: pan.x }, { translateY: pan.y }, { rotate }], margin: spacing.sm, borderRadius: radius.lg, backgroundColor: colors.surfaceAlt },
        ]}
        testID={`swipe-card-${place.id}`}>
        {photo ? (
          <Image
            source={{ uri: photo.url }}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
            accessibilityLabel={photo.illustration ? t('discover.place.illustrationA11y', { dish: photo.illustration }) : t('discover.place.photoA11y', { name: place.name })}
            accessibilityIgnoresInvertColors
          />
        ) : null}
        {photo?.illustration ? (
          <View style={[styles.badge, { backgroundColor: colors.inverseSurface, borderRadius: radius.pill, paddingHorizontal: spacing.sm }]}>
            <Text variant="caption" weight="semibold" tone="inverse">
              {t('discover.place.illustration')}
            </Text>
          </View>
        ) : null}
        <Animated.View style={[styles.stamp, styles.stampLike, { opacity: likeOpacity, borderColor: colors.accent, backgroundColor: colors.surface, borderRadius: radius.md }]}>
          <Text variant="headline" tone="accent">
            {t('discover.swipe.likeStamp')}
          </Text>
        </Animated.View>
        <Animated.View style={[styles.stamp, styles.stampSkip, { opacity: skipOpacity, borderColor: colors.textSecondary, backgroundColor: colors.surface, borderRadius: radius.md }]}>
          <Text variant="headline" tone="secondary">
            {t('discover.swipe.skipStamp')}
          </Text>
        </Animated.View>
        <View style={[styles.caption, { backgroundColor: colors.overlay, padding: spacing.lg, gap: 2 }]}>
          {reason ? (
            <Text variant="caption" weight="semibold" numberOfLines={1} style={{ color: colors.onMedia }}>
              {reason}
            </Text>
          ) : null}
          <Text variant="title" numberOfLines={2} style={{ color: colors.onMedia }}>
            {place.name}
          </Text>
          <Text variant="subhead" numberOfLines={1} style={{ color: colors.onMedia }}>
            {facts.join(' · ')}
          </Text>
          <View style={[styles.row, styles.between, { marginTop: spacing.xs }]}>
            <EscaleStars place={place} />
            <PressableScale
              onPress={() => router.push(placePath(tripId, place.id))}
              accessibilityRole="button"
              accessibilityLabel={t('discover.swipe.details')}
              style={[styles.row, styles.details, { gap: spacing.xs }]}
              testID="swipe-details">
              <Text variant="callout" weight="semibold" style={{ color: colors.onMedia }}>
                {t('discover.swipe.details')}
              </Text>
              <Icon name="chevron-forward" size={16} color={colors.onMedia} />
            </PressableScale>
          </View>
          {photo ? (
            <Text variant="caption" numberOfLines={1} style={{ color: colors.onMedia }}>
              {t('discover.place.photoCredit', { credit: photoCredit(photo) })}
            </Text>
          ) : null}
        </View>
      </Animated.View>
    </Screen>
  );
}

function RoundButton({
  icon,
  label,
  background,
  color,
  border,
  size = 64,
  disabled = false,
  onPress,
  testID,
}: {
  icon: 'close' | 'heart' | 'arrow-undo';
  label: string;
  background: string;
  color: string;
  border?: string;
  size?: number;
  disabled?: boolean;
  onPress: () => void;
  testID: string;
}) {
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[styles.round, { width: size, height: size, borderRadius: size / 2, backgroundColor: background, borderColor: border ?? 'transparent', borderWidth: border ? 1 : 0 }]}
      testID={testID}>
      <Icon name={icon} size={Math.round(size * 0.45)} color={color} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  between: { justifyContent: 'space-between' },
  card: { flex: 1, overflow: 'hidden' },
  caption: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  details: { minHeight: 44 },
  badge: { position: 'absolute', top: 8, left: 8, paddingVertical: 3, opacity: 0.9 },
  stamp: { position: 'absolute', top: 16, borderWidth: 2, paddingHorizontal: 12, paddingVertical: 6 },
  stampLike: { left: 16, transform: [{ rotate: '-8deg' }] },
  stampSkip: { right: 16, transform: [{ rotate: '8deg' }] },
  actions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  round: { alignItems: 'center', justifyContent: 'center' },
});
