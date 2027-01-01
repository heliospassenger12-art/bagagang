import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { Platform, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';

import { useTable } from '@/data/db';
import { session, useSession } from '@/data/session';
import type { ID, Trip, User } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { undoable } from '@/features/common/undoToast';
import { confirmTripDelete, confirmTripLeave, tripLeaveError } from '@/features/trip/confirmTripDelete';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { withUndo } from '@/services/undo';
import { leaveTrip } from '@/services/onlineTrips';
import { deleteTrip } from '@/services/trips';
import { Button, roundColor, Screen, useBackCloses, useTheme, useToast, type ScreenProps } from '@/ui';
import { useSafeInsets } from '@/ui/useSafeInsets';

import type { useMyTrips } from './useMyTrips';
import { TripList, type HomeScroller } from './TripList';

export interface TripsBoardProps extends Pick<ScreenProps, 'header' | 'edges' | 'testID'> {
  /** Les voyages montrés ici : en cours et à venir (l'accueil), ou terminés. */
  when: 'current' | 'past';
  mine: ReturnType<typeof useMyTrips>;
  /** Au-dessus et au-dessous des voyages ; tout défile ensemble. */
  top?: ReactNode;
  bottom?: ReactNode;
}

/** Un écran de voyages à ranger (appui long, comme sur l'iPhone) : l'accueil et « Mes anciens voyages ». */
export function TripsBoard({ when, mine, top, bottom, header, edges, testID }: TripsBoardProps) {
  const { spacing } = useTheme();
  const insets = useSafeInsets();
  const toast = useToast();
  const usersById = useTable('users');
  const order = useSession((state) => state.tripOrder);
  const { myId, pinned } = mine;
  const list = mine[when];
  const others = mine[when === 'current' ? 'past' : 'current'];
  // Sa couleur suit l'ordre de création : elle reste la même quand on déplace la carte, ou une fois le voyage terminé.
  const { current, past } = mine;
  const bands = useMemo(() => {
    const born = [...current, ...past].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
    return new Map(born.map((trip, index) => [trip.id, roundColor(index)]));
  }, [current, past]);

  // Appui long sur un voyage : on range et on supprime, jusqu'à « OK » (ou en quittant l'accueil).
  const [wantsEdit, setEditing] = useState(false);
  const editing = wantsEdit && list.length > 0;
  useFocusEffect(useCallback(() => () => setEditing(false), []));
  useBackCloses(editing, () => setEditing(false));

  const scroll = useRef<ScrollViewInstance>(null);
  const frame = useRef({ y: 0, height: 0, content: 0 });
  const [held, setHeld] = useState(false);
  const scroller = useMemo<HomeScroller>(
    () => ({
      offset: () => frame.current.y,
      scrollTo: (y) => {
        const next = Math.max(0, Math.min(Math.max(0, frame.current.content - frame.current.height), y));
        frame.current.y = next;
        scroll.current?.scrollTo({ y: next, animated: false });
      },
      hold: setHeld,
    }),
    [],
  );

  const removeTrip = async (trip: Trip) => {
    if (!myId) return;
    // Mon voyage : je le supprime. Celui d'un autre : je le quitte.
    const mine = trip.createdBy === myId;
    if (!(await (mine ? confirmTripDelete(trip, myId) : confirmTripLeave(trip, myId)))) return;
    try {
      // Quitter le voyage d'un autre se dit au serveur : cela ne s'annule pas d'ici.
      const undo = mine ? await withUndo(trip.id, () => deleteTrip(trip.id, myId)) : await leaveTrip(trip.id, myId).then(() => null);
      haptics.success();
      toast.show(t(mine ? 'trip.overview.deleted' : 'trip.overview.left'), undoable(undo, { tone: 'success' }));
    } catch (error) {
      toast.show(mine ? errorMessage(error) : tripLeaveError(error), { tone: 'danger' });
    }
  };

  const membersOf = (trip: Trip): User[] =>
    trip.memberIds.map((id) => usersById[id]).filter((user): user is User => !!user);

  return (
    <Screen
      padded={false}
      edges={edges}
      header={header}
      testID={testID}
      floating={
        editing ? (
          <View style={[styles.done, { bottom: spacing.lg + insets.bottom }]}>
            {order.length > 0 ? (
              <Button title={t('home.byDate')} variant="secondary" onPress={() => session.set({ tripOrder: [] })} testID="trips-by-date" />
            ) : null}
            <Button title={t('common.ok')} icon="checkmark" onPress={() => setEditing(false)} testID="trips-done" />
          </View>
        ) : null
      }>
      <ScrollView
        ref={scroll}
        // Sur le site, `useHoldScroll` retient la page ; ici, le doigt qui tient une carte ne fait plus défiler.
        scrollEnabled={Platform.OS === 'web' || !held}
        scrollEventThrottle={16}
        onScroll={(event) => {
          frame.current.y = event.nativeEvent.contentOffset.y;
        }}
        onLayout={(event) => {
          frame.current.height = event.nativeEvent.layout.height;
        }}
        onContentSizeChange={(_width, height) => {
          frame.current.content = height;
        }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: spacing.xxl * 2 }}>
        {top}
        {list.length === 0 || !myId ? null : (
          <TripList
            trips={list}
            meId={myId}
            membersOf={membersOf}
            colorsOf={(trip) => bands.get(trip.id) ?? roundColor(0)}
            editing={editing}
            onEdit={() => setEditing(true)}
            onOpen={(trip) => router.push(`/trip/${trip.id}`)}
            onOrder={(ids: ID[]) => {
              const rest = others.map((trip) => trip.id);
              session.set({ tripOrder: when === 'current' ? [...ids, ...rest] : [...rest, ...ids] });
            }}
            onDelete={(trip) => void removeTrip(trip)}
            pinnedIds={pinned}
            onPin={(trip, on) => session.set({ pinnedTripIds: [...pinned.filter((id) => id !== trip.id), ...(on ? [trip.id] : [])] })}
            scroller={scroller}
          />
        )}
        {bottom}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  done: { position: 'absolute', alignSelf: 'center', flexDirection: 'row', gap: 12 },
});
