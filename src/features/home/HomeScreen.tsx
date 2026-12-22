import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { useRows, useTable } from '@/data/db';
import { useCurrentUser, useIsImpersonating } from '@/data/hooks';
import { useSession } from '@/data/session';
import type { Trip, User } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { GlobeEntryCard } from '@/features/globe/GlobeEntryCard';
import { InspirationEntryCard } from '@/features/inspiration/InspirationEntryCard';
import { OfflineBanner } from '@/features/offline';
import { CurrentUserChip } from '@/features/trip/CurrentUserChip';
import { SimulationBanner } from '@/features/trip/SimulationBanner';
import { t } from '@/i18n';
import { createDemoTrip } from '@/services/demo';
import { Button, EmptyState, Fab, IconButton, Screen, ScreenHeader, SectionHeader, useTheme, useToast } from '@/ui';

import { sortTrips } from './sortTrips';
import { TripCard } from './TripCard';

type Row = { kind: 'trip'; trip: Trip } | { kind: 'header'; title: string };

/** « Mes voyages » : les voyages auxquels participe l'identité affichée. */
export function HomeScreen() {
  const theme = useTheme();
  const toast = useToast();
  const me = useCurrentUser();
  const impersonating = useIsImpersonating();
  const deviceUserId = useSession((state) => state.deviceUserId);
  const usersById = useTable('users');
  const [loadingDemo, setLoadingDemo] = useState(false);
  const { spacing } = theme;
  const myId = me?.id ?? null;

  const trips = useRows('trips', (trip) => !!myId && trip.memberIds.includes(myId), [myId]);

  const rows = useMemo<Row[]>(() => {
    const { current, past } = sortTrips(trips);
    const list: Row[] = current.map((trip) => ({ kind: 'trip', trip }));
    if (past.length > 0) {
      list.push({ kind: 'header', title: t('home.pastTrips') });
      past.forEach((trip) => list.push({ kind: 'trip', trip }));
    }
    return list;
  }, [trips]);

  const membersOf = (trip: Trip): User[] =>
    trip.memberIds.map((id) => usersById[id]).filter((user): user is User => !!user);

  const loadDemo = async () => {
    // Le voyage de démonstration appartient au propriétaire du téléphone, même en mode simulation.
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

  const newTrip = () => router.push('/trip/new');

  const header = (
    <ScreenHeader
      title={t('home.title')}
      subtitle={impersonating && me ? t('home.subtitleAs', { name: me.name }) : t('home.pitch')}
      large
      right={
        <>
          <IconButton
            icon="heart-outline"
            onPress={() => router.push('/memories')}
            accessibilityLabel={t('home.memories')}
            testID="open-memories"
          />
          <IconButton
            icon="settings-outline"
            onPress={() => router.push('/settings')}
            accessibilityLabel={t('home.settings')}
            testID="open-settings"
          />
          <CurrentUserChip />
        </>
      }
    />
  );
  // Bandeau discret « Hors ligne » sous l'en-tête (n'affiche rien tant qu'il y a du réseau).
  const headerWithBanner = (
    <>
      {header}
      <OfflineBanner style={{ marginBottom: spacing.sm }} />
    </>
  );

  if (rows.length === 0) {
    return (
      <Screen header={headerWithBanner} scroll testID="home">
        <SimulationBanner />
        <InspirationEntryCard />
        <View style={{ height: spacing.md }} />
        <GlobeEntryCard />
        <View style={styles.empty}>
          <EmptyState
            icon="airplane-outline"
            title={t('home.empty.title')}
            message={impersonating && me ? t('home.empty.messageAs', { name: me.name }) : t('home.empty.message')}
            actionLabel={t('home.empty.create')}
            onAction={newTrip}
            testID="home-empty"
          />
          <Button
            title={t('home.empty.loadDemo')}
            onPress={() => void loadDemo()}
            variant="ghost"
            icon="sparkles-outline"
            loading={loadingDemo}
            testID="load-demo"
          />
          <Button
            title={t('account.join.entry')}
            onPress={() => router.push('/join')}
            variant="ghost"
            icon="enter-outline"
            accessibilityLabel={t('account.join.entryA11y')}
            testID="open-join"
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen
      header={headerWithBanner}
      padded={false}
      // Le bas de la liste passe sous la barre de l'iPhone : c'est la marge de fin de liste qui la dégage.
      edges={['top']}
      floating={
        <Fab icon="add" label={t('home.newTrip')} onPress={newTrip} accessibilityLabel={t('home.newTrip')} testID="new-trip" />
      }
      testID="home">
      <FlatList
        data={rows}
        keyExtractor={(row) => (row.kind === 'trip' ? row.trip.id : `header:${row.title}`)}
        showsVerticalScrollIndicator={false}
        // Marge du bas : la dernière carte ne doit pas rester cachée sous le bouton flottant.
        contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingTop: spacing.xs, paddingBottom: 120, gap: spacing.lg }}
        ListHeaderComponent={impersonating ? <SimulationBanner /> : undefined}
        ListFooterComponent={
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.sm }}>
            <InspirationEntryCard />
            <GlobeEntryCard />
            <Button
              title={t('account.join.entry')}
              onPress={() => router.push('/join')}
              variant="ghost"
              icon="enter-outline"
              accessibilityLabel={t('account.join.entryA11y')}
              testID="open-join"
            />
            <Button
              title={t('feedback.entry')}
              onPress={() => router.push('/feedback')}
              variant="ghost"
              icon="chatbubble-ellipses-outline"
              accessibilityLabel={t('feedback.entryA11y')}
              testID="open-feedback"
            />
          </View>
        }
        renderItem={({ item }) =>
          item.kind === 'header' ? (
            <SectionHeader title={item.title} style={styles.sectionHeader} />
          ) : (
            <TripCard
              trip={item.trip}
              members={membersOf(item.trip)}
              onPress={() => router.push(`/trip/${item.trip.id}`)}
              testID={`trip-card-${item.trip.name}`}
            />
          )
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  // Le titre de section a déjà ses marges ; on annule l'espacement de la liste autour de lui.
  sectionHeader: { marginTop: 8, marginBottom: -8 },
});
