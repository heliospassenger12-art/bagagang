import { router, useFocusEffect, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Platform, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';

import { useRows, useTable } from '@/data/db';
import { useCurrentUser } from '@/data/hooks';
import { session, useSession } from '@/data/session';
import type { ID, Trip, User } from '@/domain/types';
import { isUnnamed } from '@/domain/users';
import { ArrivalsCard } from '@/features/account/ArrivalsCard';
import { NewDeviceCard } from '@/features/account/Devices';
import { LoginCodeRow } from '@/features/account/LoginCodeRow';
import { RecoveryRow } from '@/features/account/RecoveryRow';
import { errorMessage } from '@/features/common/errorMessage';
import { OfflineBanner } from '@/features/offline';
import { confirmTripDelete, confirmTripLeave, tripLeaveError } from '@/features/trip/confirmTripDelete';
import { t } from '@/i18n';
import { createDemoTrip } from '@/services/demo';
import { haptics } from '@/services/haptics';
import { leaveTrip } from '@/services/onlineTrips';
import { deleteTrip } from '@/services/trips';
import { Button, Card, Divider, Icon, ListRow, Screen, SectionHeader, useBarColor, useTheme, useToast } from '@/ui';
import { brand } from '@/ui/brand';
import { useSafeInsets } from '@/ui/useSafeInsets';

import { HomeHero } from './HomeHero';
import { InstallRow } from './InstallRow';
import { sortTrips } from './sortTrips';
import { StartTiles } from './StartTiles';
import { TopsThumb } from './TopsThumb';
import { TripList, type HomeScroller } from './TripList';

/**
 * Accueil, dans l'ordre où l'on en a besoin : « Nouveau voyage », mes voyages, les deux autres
 * départs (importer, chercher des idées : `StartTiles`), puis le reste en lignes (rejoindre un ami, un exemple avant
 * le premier voyage, le globe, souvenirs, avis). Réglages et profil : dans son avatar.
 */
export function HomeScreen() {
  const { spacing } = useTheme();
  const insets = useSafeInsets();
  const toast = useToast();
  const focused = useIsFocused();
  useBarColor(focused ? brand.colors.lagon : null);
  const me = useCurrentUser();
  const deviceUserId = useSession((state) => state.deviceUserId);
  const usersById = useTable('users');
  const [loadingDemo, setLoadingDemo] = useState(false);
  const myId = me?.id ?? null;

  const trips = useRows('trips', (trip) => !!myId && trip.memberIds.includes(myId), [myId]);

  const order = useSession((state) => state.tripOrder);
  const pinned = useSession((state) => state.pinnedTripIds);
  const { current, past } = useMemo(() => sortTrips(trips, undefined, order, pinned), [trips, order, pinned]);
  const empty = trips.length === 0;

  // Appui long sur un voyage : on range et on supprime, jusqu'à « OK » (ou en quittant l'accueil).
  const [wantsEdit, setEditing] = useState(false);
  const editing = wantsEdit && !empty;
  useFocusEffect(useCallback(() => () => setEditing(false), []));
  useEffect(() => {
    if (!editing || Platform.OS === 'web') return undefined;
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      setEditing(false);
      return true;
    });
    return () => listener.remove();
  }, [editing]);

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
    if (!(await (mine ? confirmTripDelete(trip, myId) : confirmTripLeave(trip)))) return;
    try {
      await (mine ? deleteTrip(trip.id, myId) : leaveTrip(trip.id, myId));
      haptics.success();
      toast.show(t(mine ? 'trip.overview.deleted' : 'trip.overview.left'), { tone: 'success' });
    } catch (error) {
      toast.show(mine ? errorMessage(error) : tripLeaveError(error), { tone: 'danger' });
    }
  };

  const membersOf = (trip: Trip): User[] =>
    trip.memberIds.map((id) => usersById[id]).filter((user): user is User => !!user);

  const loadDemo = async () => {
    const ownerId = deviceUserId ?? myId;
    if (!ownerId || loadingDemo) return;
    setLoadingDemo(true);
    try {
      const trip = await createDemoTrip(ownerId);
      toast.show(t('home.demoLoaded'), { tone: 'success' });
      router.push(`/trip/${trip.id}`);
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    } finally {
      setLoadingDemo(false);
    }
  };

  const side = { paddingHorizontal: spacing.lg };

  return (
    <Screen
      padded={false}
      edges={[]}
      testID="home"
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
      {/* Heure et batterie en clair sur le bandeau ; rendu aux autres écrans dès qu'on quitte l'accueil. */}
      {focused ? <StatusBar style="light" /> : null}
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
        <View style={{ paddingBottom: empty ? spacing.lg : 0 }}>
          <HomeHero
            name={me && !isUnnamed(me) ? me.name : null}
            first={empty}
            onNewTrip={() => router.push('/trip/new')}
            onBack={() => router.push('/start')}
          />
          <View style={[side, { gap: spacing.sm, marginTop: spacing.sm }]}>
            <OfflineBanner />
            <LoginCodeRow />
            <NewDeviceCard />
            <ArrivalsCard />
            <RecoveryRow kind="locked" />
          </View>
        </View>
        {[
          { key: 'current', title: t('home.title'), list: current, others: past, first: true },
          { key: 'past', title: t('home.pastTrips'), list: past, others: current, first: false },
        ].map((section) =>
          section.list.length === 0 || !myId ? null : (
            <View key={section.key}>
              <SectionHeader title={section.title} style={[side, { marginTop: spacing.md }]} />
              <TripList
                trips={section.list}
                meId={myId}
                membersOf={membersOf}
                editing={editing}
                onEdit={() => setEditing(true)}
                onOpen={(trip) => router.push(`/trip/${trip.id}`)}
                onOrder={(ids: ID[]) => {
                  const others = section.others.map((trip) => trip.id);
                  session.set({ tripOrder: section.first ? [...ids, ...others] : [...others, ...ids] });
                }}
                onDelete={(trip) => void removeTrip(trip)}
                pinnedIds={pinned}
                onPin={(trip, on) => session.set({ pinnedTripIds: [...pinned.filter((id) => id !== trip.id), ...(on ? [trip.id] : [])] })}
                scroller={scroller}
              />
            </View>
          ),
        )}
        <View style={side}>
          <SectionHeader title={t(empty ? 'home.otherWays' : 'home.again')} style={{ marginTop: empty ? 0 : spacing.md }} />
          <StartTiles />
          <SectionHeader title={t('home.more')} />
          <Card padding="none">
            <InstallRow hasTrips={!empty} />
            <ListRow
              title={t('account.join.entry')}
              subtitle={t('home.joinHint')}
              left={<Icon name="people-outline" tone="primary" />}
              onPress={() => router.push('/join')}
              accessibilityLabel={t('account.join.entryA11y')}
              chevron
              testID="open-join"
            />
            <Divider inset={56} />
            {/* L'exemple ne sert qu'avant le premier voyage (ensuite : Réglages). */}
            {empty ? (
              <>
                <ListRow
                  title={t('home.example')}
                  subtitle={t('home.exampleHint')}
                  left={<Icon name="sparkles-outline" tone="primary" />}
                  onPress={() => void loadDemo()}
                  disabled={loadingDemo}
                  chevron
                  testID="load-demo"
                />
                <Divider inset={56} />
              </>
            ) : null}
            <ListRow
              title={t('tops.entry')}
              subtitle={t('tops.entryHint')}
              left={<TopsThumb />}
              onPress={() => router.push('/tops')}
              chevron
              testID="open-tops"
            />
            <Divider inset={56} />
            <ListRow
              title={t('globe.title')}
              subtitle={t('globe.entryHint')}
              left={<Icon name="earth" tone="primary" />}
              onPress={() => router.push('/globe')}
              accessibilityLabel={t('globe.entryA11y')}
              chevron
              testID="open-globe"
            />
            <Divider inset={56} />
            <ListRow
              title={t('home.memories')}
              subtitle={t('home.memoriesHint')}
              left={<Icon name="heart-outline" tone="primary" />}
              onPress={() => router.push('/memories')}
              chevron
              testID="open-memories"
            />
            <Divider inset={56} />
            <ListRow
              title={t('feedback.entry')}
              left={<Icon name="chatbubble-ellipses-outline" tone="primary" />}
              onPress={() => router.push('/feedback')}
              accessibilityLabel={t('feedback.entryA11y')}
              chevron
              testID="open-feedback"
            />
          </Card>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  done: { position: 'absolute', alignSelf: 'center', flexDirection: 'row', gap: 12 },
});
