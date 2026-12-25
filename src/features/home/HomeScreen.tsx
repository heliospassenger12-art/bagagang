import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useMemo, useState } from 'react';
import { FlatList, View } from 'react-native';

import { useRows, useTable } from '@/data/db';
import { useCurrentUser, useIsImpersonating } from '@/data/hooks';
import { useSession } from '@/data/session';
import type { Trip, User } from '@/domain/types';
import { isUnnamed } from '@/domain/users';
import { RecoveryRow } from '@/features/account/RecoveryRow';
import { errorMessage } from '@/features/common/errorMessage';
import { OfflineBanner } from '@/features/offline';
import { SimulationBanner } from '@/features/trip/SimulationBanner';
import { t } from '@/i18n';
import { createDemoTrip } from '@/services/demo';
import { Card, Divider, Icon, ListRow, Screen, SectionHeader, Text, useTheme, useToast } from '@/ui';

import { HomeHero } from './HomeHero';
import { sortTrips } from './sortTrips';
import { StartTiles } from './StartTiles';
import { TripCard } from './TripCard';

type Row = { kind: 'trip'; trip: Trip } | { kind: 'header'; title: string };

/**
 * Accueil, dans l'ordre où l'on en a besoin : « Nouveau voyage », mes voyages, les deux autres
 * départs (importer, chercher des idées : `StartTiles`), puis le reste en lignes (rejoindre un ami, un exemple avant
 * le premier voyage, le globe, souvenirs, avis). Réglages et profil : dans son avatar.
 */
export function HomeScreen() {
  const { spacing } = useTheme();
  const toast = useToast();
  const focused = useIsFocused();
  const me = useCurrentUser();
  const impersonating = useIsImpersonating();
  const deviceUserId = useSession((state) => state.deviceUserId);
  const usersById = useTable('users');
  const [loadingDemo, setLoadingDemo] = useState(false);
  const myId = me?.id ?? null;

  const trips = useRows('trips', (trip) => !!myId && trip.memberIds.includes(myId), [myId]);

  const rows = useMemo<Row[]>(() => {
    const { current, past } = sortTrips(trips);
    const list: Row[] = [];
    if (current.length > 0) list.push({ kind: 'header', title: t('home.title') });
    current.forEach((trip) => list.push({ kind: 'trip', trip }));
    if (past.length > 0) list.push({ kind: 'header', title: t('home.pastTrips') });
    past.forEach((trip) => list.push({ kind: 'trip', trip }));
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

  const side = { paddingHorizontal: spacing.lg };

  return (
    <Screen padded={false} edges={[]} testID="home">
      {/* Heure et batterie en clair sur le bandeau ; rendu aux autres écrans dès qu'on quitte l'accueil. */}
      {focused ? <StatusBar style="light" /> : null}
      <FlatList
        data={rows}
        keyExtractor={(row) => (row.kind === 'trip' ? row.trip.id : `header:${row.title}`)}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: spacing.xxl * 2 }}
        ListHeaderComponent={
          <View style={{ paddingBottom: rows.length > 0 ? 0 : spacing.lg }}>
            <HomeHero
              name={me && !isUnnamed(me) ? me.name : null}
              first={rows.length === 0}
              caption={impersonating && me ? t('home.subtitleAs', { name: me.name }) : undefined}
              onNewTrip={() => router.push('/trip/new')}
            />
            <View style={[side, { gap: spacing.sm, marginTop: spacing.sm }]}>
              <OfflineBanner />
              <SimulationBanner />
              <RecoveryRow kind="locked" />
              <RecoveryRow kind="reminder" />
            </View>
          </View>
        }
        ListEmptyComponent={
          impersonating && me ? (
            <Text variant="callout" tone="secondary" align="center" style={[side, { paddingBottom: spacing.sm }]} testID="home-empty">
              {t('home.empty.messageAs', { name: me.name })}
            </Text>
          ) : undefined
        }
        ListFooterComponent={
          <View style={side}>
            <SectionHeader title={t(rows.length > 0 ? 'home.again' : 'home.otherWays')} style={{ marginTop: rows.length > 0 ? spacing.md : 0 }} />
            <StartTiles />
            <SectionHeader title={t('home.more')} />
            <Card padding="none">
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
              {rows.length === 0 ? (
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
        }
        renderItem={({ item }) =>
          item.kind === 'header' ? (
            <SectionHeader title={item.title} style={[side, { marginTop: spacing.md }]} />
          ) : (
            <View style={[side, { paddingBottom: spacing.lg }]}>
              <TripCard
                trip={item.trip}
                members={membersOf(item.trip)}
                onPress={() => router.push(`/trip/${item.trip.id}`)}
                testID={`trip-card-${item.trip.name}`}
              />
            </View>
          )
        }
      />
    </Screen>
  );
}
