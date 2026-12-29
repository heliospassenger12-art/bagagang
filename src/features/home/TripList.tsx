import { useEffect, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';

import { useIsTripOnline } from '@/data/syncState';
import type { ID, Trip, User } from '@/domain/types';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { Icon, PressableScale, Text, useTheme } from '@/ui';
import { motion } from '@/ui/motion';
import { useHoldScroll, useLongPressDrag } from '@/ui/useHoldScroll';

import { useTripNews } from '@/features/trip/useTripNews';

import { TRIP_CARD_HEIGHT, TripCard } from './TripCard';
import { moveItem, shiftedIndex } from './tripOrder';

/** Le défilement de l'accueil, vu par une carte qu'on déplace jusqu'au bord de l'écran. */
export interface HomeScroller {
  offset: () => number;
  /** Fait défiler jusqu'à `y` (borné au contenu). */
  scrollTo: (y: number) => void;
  /** Une carte est tenue : le doigt ne fait plus défiler la page. */
  hold: (held: boolean) => void;
}

export interface TripListProps {
  trips: readonly Trip[];
  meId: ID;
  membersOf: (trip: Trip) => User[];
  /** La couleur du bandeau de chaque voyage. */
  colorsOf: (trip: Trip) => { fill: string; ink: string };
  /** Les cartes tremblent, se déplacent et se suppriment. */
  editing: boolean;
  onEdit: () => void;
  onOpen: (trip: Trip) => void;
  onOrder: (ids: ID[]) => void;
  onDelete: (trip: Trip) => void;
  pinnedIds: readonly ID[];
  onPin: (trip: Trip, pinned: boolean) => void;
  scroller: HomeScroller;
}

const GAP = 16;
const STEP = TRIP_CARD_HEIGHT + GAP;
/** Près du haut ou du bas de l'écran, la page défile toute seule. */
const EDGE = 110;
const EDGE_SPEED = 9;

/**
 * Mes voyages, comme les icônes de l'iPhone : un appui long et les cartes tremblent ; on les glisse pour les ranger, on
 * les épingle, et le « − » supprime (créateur du voyage seulement, après confirmation). Chaque carte est posée à sa place dans une
 * hauteur fixe : pendant le geste, rien n'est remonté ni remis en page.
 */
export function TripList({ trips, onOrder, pinnedIds, ...rest }: TripListProps) {
  const [drag, setDrag] = useState<{ id: ID; from: number; to: number } | null>(null);
  const [lifted, setLifted] = useState<ID | null>(null);

  // Les épinglés d'abord : une carte se range parmi les épinglés, ou parmi les autres.
  const pinnedCount = trips.filter((trip) => pinnedIds.includes(trip.id)).length;

  const place = (from: number, to: number) => {
    setDrag(null);
    if (from !== to) onOrder(moveItem(trips.map((trip) => trip.id), from, to));
  };

  return (
    <View style={{ height: trips.length * STEP }}>
      {trips.map((trip, index) => (
        <SortableTrip
          key={trip.id}
          {...rest}
          trip={trip}
          pinned={index < pinnedCount}
          first={index < pinnedCount ? 0 : pinnedCount}
          last={(index < pinnedCount ? pinnedCount : trips.length) - 1}
          index={drag ? shiftedIndex(index, drag.from, drag.to) : index}
          dragged={drag?.id === trip.id}
          onTop={lifted === trip.id}
          onLift={() => {
            setLifted(trip.id);
            setDrag({ id: trip.id, from: index, to: index });
          }}
          onHover={(to) => setDrag((current) => (current && current.to !== to ? { ...current, to } : current))}
          onDrop={(to) => place(index, to)}
          onCancel={() => setDrag(null)}
        />
      ))}
    </View>
  );
}

interface SortableTripProps extends Omit<TripListProps, 'trips' | 'onOrder' | 'pinnedIds'> {
  trip: Trip;
  /** Place affichée (celle qu'elle laisse ou prend pendant qu'une carte se déplace). */
  index: number;
  /** Première et dernière places permises (épinglés et autres ne se mélangent pas). */
  first: number;
  last: number;
  pinned: boolean;
  dragged: boolean;
  onTop: boolean;
  onLift: () => void;
  onHover: (to: number) => void;
  onDrop: (to: number) => void;
  onCancel: () => void;
}

function SortableTrip({ trip, index, first, last, pinned, dragged, onTop, meId, membersOf, colorsOf, editing, onEdit, onOpen, onDelete, onPin, scroller, onLift, onHover, onDrop, onCancel }: SortableTripProps) {
  const news = useTripNews(trip, meId);
  const { colors, spacing, shadow } = useTheme();
  const { height: windowHeight } = useWindowDimensions();
  const reduced = useReducedMotion();
  const holdScroll = useHoldScroll();
  const top = useSharedValue(index * STEP);
  const tilt = useSharedValue(0);
  const lift = useSharedValue(1);
  /** Le geste en cours : place et défilement au départ, position du doigt, dernière place survolée. */
  const move = useRef({ active: false, start: 0, scroll: 0, dy: 0, y: 0, to: 0, droppedAt: 0 });
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!dragged) top.set(reduced ? index * STEP : withTiming(index * STEP, { duration: motion.slow, easing: motion.easeOut }));
  }, [dragged, index, reduced, top]);

  useEffect(() => {
    lift.set(withTiming(dragged ? 1.03 : 1, { duration: motion.base, easing: motion.easeOut }));
  }, [dragged, lift]);

  // Le tremblement de l'iPhone, léger car la carte est grande ; aucun avec « Réduire les animations ».
  useEffect(() => {
    tilt.set(
      editing && !dragged && !reduced
        ? withRepeat(withSequence(withTiming(-0.45, { duration: 115 }), withTiming(0.45, { duration: 115 })), -1, true)
        : withTiming(0, { duration: motion.fast }),
    );
  }, [editing, dragged, reduced, tilt]);

  const animated = useAnimatedStyle(() => ({
    transform: [{ translateY: top.get() }, { rotate: `${tilt.get()}deg` }, { scale: lift.get() }],
  }));

  const stop = () => {
    move.current.active = false;
    holdScroll(false);
    scroller.hold(false);
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  };
  useEffect(
    () => () => {
      if (timer.current) clearInterval(timer.current);
    },
    [],
  );

  const follow = () => {
    const now = move.current;
    const at = Math.max(first * STEP - GAP, Math.min(last * STEP + GAP, now.start + now.dy + scroller.offset() - now.scroll));
    top.set(at);
    const to = Math.max(first, Math.min(last, Math.round(at / STEP)));
    if (to === now.to) return;
    now.to = to;
    haptics.selection();
    onHover(to);
  };

  const pan = useLongPressDrag({
    disableReanimated: true,
    activateAfterLongPress: editing ? 160 : 420,
    onActivate: (event) => {
      haptics.medium();
      move.current = { ...move.current, active: true, start: index * STEP, scroll: scroller.offset(), dy: 0, y: event.absoluteY, to: index };
      holdScroll(true);
      scroller.hold(true);
      if (!editing) onEdit();
      onLift();
      timer.current = setInterval(() => {
        const { y } = move.current;
        if (y < EDGE) scroller.scrollTo(scroller.offset() - EDGE_SPEED);
        else if (y > windowHeight - EDGE) scroller.scrollTo(scroller.offset() + EDGE_SPEED);
        else return;
        follow();
      }, 16);
    },
    onUpdate: (event) => {
      if (!move.current.active) return;
      move.current.dy = event.translationY;
      move.current.y = event.absoluteY;
      follow();
    },
    onDeactivate: () => {
      if (!move.current.active) return;
      stop();
      move.current.droppedAt = Date.now();
      onDrop(move.current.to);
    },
    onFinalize: () => {
      if (!move.current.active) return;
      stop();
      onCancel();
    },
  });

  // Le toucher qui termine un appui long n'ouvre pas le voyage.
  const open = () => {
    if (!editing && Date.now() - move.current.droppedAt > 400) onOpen(trip);
  };
  const mine = trip.createdBy === meId;
  // « − » : supprimer mon voyage, ou quitter celui d'un autre.
  const online = useIsTripOnline(trip.id);
  const removable = mine || online;
  const actions = [
    ...(index > first ? [{ name: 'up', label: t('home.moveUp') }] : []),
    ...(index < last ? [{ name: 'down', label: t('home.moveDown') }] : []),
    { name: 'pin', label: t(pinned ? 'home.unpinA11y' : 'home.pinA11y', { name: trip.name }) },
    ...(removable ? [{ name: 'delete', label: t(mine ? 'trip.overview.delete' : 'trip.overview.leave') }] : []),
  ];

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.slot, { left: spacing.lg, right: spacing.lg, zIndex: dragged ? 3 : onTop ? 2 : 1 }, animated]}>
        <TripCard
          trip={trip}
          colors={colorsOf(trip)}
          members={membersOf(trip)}
          onPress={open}
          accessibilityActions={actions}
          onAccessibilityAction={(name) => {
            if (name === 'up') onDrop(index - 1);
            if (name === 'down') onDrop(index + 1);
            if (name === 'pin') onPin(trip, !pinned);
            if (name === 'delete') onDelete(trip);
          }}
          pinned={pinned && !editing}
          news={editing ? 0 : news.total}
          editing={editing && removable}
          testID={`trip-card-${trip.name}`}
        />
        {editing && !dragged ? (
          <PressableScale
            onPress={() => {
              haptics.light();
              onPin(trip, !pinned);
            }}
            hitSlop={6}
            scaleTo={0.94}
            accessibilityRole="button"
            accessibilityLabel={t(pinned ? 'home.unpinA11y' : 'home.pinA11y', { name: trip.name })}
            style={[styles.pin, shadow.md, { backgroundColor: colors.surface }]}
            testID={`trip-pin-${trip.name}`}>
            <Icon name={pinned ? 'pin' : 'pin-outline'} size={18} tone={pinned ? 'accent' : 'default'} />
            <Text variant="subhead" weight="semibold">
              {t(pinned ? 'home.pinned' : 'home.pin')}
            </Text>
          </PressableScale>
        ) : null}
        {editing && removable && !dragged ? (
          <PressableScale
            onPress={() => onDelete(trip)}
            hitSlop={8}
            scaleTo={0.9}
            accessibilityRole="button"
            accessibilityLabel={t(mine ? 'home.deleteTrip' : 'home.leaveTrip', { name: trip.name })}
            style={[styles.remove, shadow.md, { backgroundColor: colors.surface }]}
            testID={`trip-remove-${trip.name}`}>
            <Icon name="remove" size={22} color={colors.text} />
          </PressableScale>
        ) : null}
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  slot: { position: 'absolute', top: 0, height: TRIP_CARD_HEIGHT },
  pin: { position: 'absolute', right: 10, top: 10, height: 36, borderRadius: 18, paddingHorizontal: 12, gap: 6, flexDirection: 'row', alignItems: 'center' },
  remove: { position: 'absolute', left: -8, top: -8, width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
});
