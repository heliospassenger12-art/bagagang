import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { FlatList, ScrollView, StyleSheet, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';

import { useCurrentUser, useIsImpersonating, useUsersById } from '@/data/hooks';
import {
  applyFilter,
  countForFilter,
  countMemories,
  isMemoryFilter,
  suggestedTrip,
  tripCover,
  tripMemoryCounts,
  type MemoryFilter,
} from '@/domain/memories';
import type { Album, ID, User } from '@/domain/types';
import { firstParam } from '@/features/albums/albumModel';
import { CurrentUserChip, MemoriesSwitch, SimulationBanner } from '@/features/trip';
import { t, tn, type TKey } from '@/i18n';
import { Button, EmptyState, Screen, ScreenHeader, Text, useTheme, type IconName } from '@/ui';

import { memoriesPath, tripOfflinePath, tripPath } from './memoriesPaths';
import { countsLine } from './memoriesText';
import { MemoriesNote } from './MemoriesNote';
import { MemoryFilterBar } from './MemoryFilterBar';
import { MemoryShortcuts } from './MemoryShortcuts';
import { TripFolder } from './TripFolder';
import { TripFolderHero } from './TripFolderHero';
import { TripMemoriesSection } from './TripMemoriesSection';
import { useMemories } from './useMemories';

/** Sur un très grand écran (web), le contenu ne s'étale pas sur toute la largeur. */
const MAX_WIDTH = 720;
const COLUMNS = 2;

/**
 * « Souvenirs » (`/memories`) : chaque voyage est un DOSSIER (couverture, nom, dates, nombre de
 * cartes, vidéos et photos). Toucher un dossier l'ouvre (`/memories?trip=<id>`) : ses cartes
 * postales, vidéos, albums et favoris, rangés en rubriques, avec un bouton pour reprendre le voyage.
 * Paramètre facultatif du dossier : `?filter=postcards|videos|albums|favorites`.
 * Tout ne montre et ne compte que ce que l'identité affichée a le droit de voir (`buildMemories`).
 */
export function MemoriesScreen() {
  const me = useCurrentUser();
  const params = useLocalSearchParams<{ trip?: string | string[]; filter?: string | string[] }>();
  const tripId = firstParam(params.trip);
  const filter = firstParam(params.filter);

  if (!me) {
    return (
      <Screen header={<ScreenHeader title={t('memories.title')} back />} testID="memories">
        <View style={styles.center}>
          <EmptyState icon="heart-outline" title={t('memories.title')} message={t('memories.noIdentity')} />
        </View>
      </Screen>
    );
  }
  // `key` : en changeant d'identité (« Je suis… »), le filtre choisi repart de zéro.
  if (tripId) {
    return <TripFolderContent key={me.id} me={me} tripId={tripId} initialFilter={isMemoryFilter(filter) ? filter : 'all'} />;
  }
  return <FoldersContent key={me.id} me={me} />;
}

function useHeader(me: User, title: string, subtitle?: string) {
  const impersonating = useIsImpersonating();
  return (
    <ScreenHeader
      title={title}
      subtitle={subtitle ?? (impersonating ? t('memories.subtitleAs', { name: me.name }) : undefined)}
      back
      right={<CurrentUserChip />}
    />
  );
}

function useContentWidth() {
  const { spacing } = useTheme();
  const { width } = useWindowDimensions();
  return Math.max(0, Math.min(width, MAX_WIDTH) - spacing.lg * 2);
}

// ---------------------------------------------------------------------------
// Les dossiers (un par voyage)
// ---------------------------------------------------------------------------

function FoldersContent({ me }: { me: User }) {
  const { spacing } = useTheme();
  const impersonating = useIsImpersonating();
  const groups = useMemories(me.id);
  const counts = useMemo(() => countMemories(groups), [groups]);
  const contentWidth = useContentWidth();
  const header = useHeader(me, t('memories.title'));

  // --- Aucun voyage : rien à garder pour l'instant -------------------------------------------
  if (groups.length === 0) {
    return (
      <Screen header={header} scroll testID="memories">
        <SimulationBanner />
        <View style={styles.center}>
          <EmptyState
            icon="heart-outline"
            title={t('memories.empty.noTripTitle')}
            message={impersonating ? t('memories.empty.noTripMessageAs', { name: me.name }) : t('memories.empty.noTripMessage')}
            actionLabel={impersonating ? t('memories.empty.backHome') : t('memories.empty.createTrip')}
            onAction={() => (impersonating ? router.dismissTo('/') : router.push('/trip/new'))}
            testID="memories-empty-no-trip"
          />
        </View>
      </Screen>
    );
  }

  const folderWidth = Math.max(0, Math.floor((contentWidth - spacing.md * (COLUMNS - 1)) / COLUMNS));
  const summary = `${tn('memories.counts.trips', groups.length)} · ${counts.all > 0 ? countsLine(counts) : t('memories.counts.none')}`;
  const target = suggestedTrip(groups.map((group) => group.trip));

  return (
    <Screen
      header={header}
      padded={false}
      // Le bas de la liste passe sous la barre de l'iPhone : c'est la marge de fin de liste qui la dégage.
      edges={['top']}
      testID="memories">
      <FlatList
        data={groups}
        keyExtractor={(group) => group.trip.id}
        numColumns={COLUMNS}
        showsVerticalScrollIndicator={false}
        columnWrapperStyle={{ gap: spacing.md }}
        ItemSeparatorComponent={() => <View style={{ height: spacing.xl }} />}
        ListHeaderComponent={
          <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
            <SimulationBanner />
            <View style={{ gap: spacing.xs }}>
              <Text variant="callout" tone="secondary">
                {impersonating ? t('memories.summary.introAs', { name: me.name }) : t('memories.summary.intro')}
              </Text>
              <Text variant="footnote" weight="semibold" tone="secondary" testID="memories-summary">
                {summary}
              </Text>
            </View>
          </View>
        }
        ListFooterComponent={
          <View style={{ paddingTop: spacing.xxl, gap: spacing.lg }}>
            {/* Aucun souvenir nulle part : on montre de quoi en créer, dans le voyage le plus utile. */}
            {counts.all === 0 && target ? <MemoryShortcuts trip={target} filter="all" /> : null}
            <MemoriesNote />
          </View>
        }
        contentContainerStyle={[
          styles.content,
          { maxWidth: MAX_WIDTH, paddingHorizontal: spacing.lg, paddingTop: spacing.xs, paddingBottom: spacing.xxl * 2 },
        ]}
        renderItem={({ item }) => (
          <TripFolder
            trip={item.trip}
            finished={item.finished}
            counts={tripMemoryCounts(item)}
            cover={tripCover(item)}
            width={folderWidth}
            onOpen={() => router.push(memoriesPath({ tripId: item.trip.id }))}
          />
        )}
        testID="memories-folders"
      />
    </Screen>
  );
}

// ---------------------------------------------------------------------------
// Un dossier ouvert (un voyage)
// ---------------------------------------------------------------------------

/** Titre, message et icône de l'état vide de chaque filtre. */
const EMPTY: Record<Exclude<MemoryFilter, 'all'>, { icon: IconName; title: TKey; message: TKey }> = {
  postcards: { icon: 'mail-outline', title: 'memories.empty.postcardsTitle', message: 'memories.empty.postcardsMessage' },
  videos: { icon: 'videocam-outline', title: 'memories.empty.videosTitle', message: 'memories.empty.videosMessage' },
  albums: { icon: 'images-outline', title: 'memories.empty.albumsTitle', message: 'memories.empty.albumsMessage' },
  favorites: { icon: 'heart-outline', title: 'memories.empty.favoritesTitle', message: 'memories.empty.favoritesMessage' },
};

interface TripFolderContentProps {
  me: User;
  tripId: ID;
  initialFilter: MemoryFilter;
}

function TripFolderContent({ me, tripId, initialFilter }: TripFolderContentProps) {
  const { spacing } = useTheme();
  const impersonating = useIsImpersonating();
  const usersById = useUsersById();
  const contentWidth = useContentWidth();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const groups = useMemories(me.id);
  const [filter, setFilter] = useState<MemoryFilter>(initialFilter);

  // `groups` ne contient que les voyages de `me` : un voyage inconnu, ou dont `me` ne fait pas
  // partie, n'est pas trouvé et l'on n'en dit rien (ni nom, ni compteur).
  const group = groups.find((entry) => entry.trip.id === tripId);
  const counts = useMemo(() => (group ? tripMemoryCounts(group) : null), [group]);
  const shown = useMemo(() => (group ? applyFilter(group, filter) : null), [group, filter]);
  // Albums visibles : une vidéo ou un favori reprend le badge de son album.
  const albumsById = useMemo(() => {
    const map = new Map<ID, Album>();
    for (const entry of group?.albums ?? []) map.set(entry.album.id, entry.album);
    return map;
  }, [group]);
  const header = useHeader(
    me,
    group ? t('trip.sections.memoriesTitle') : t('memories.title'),
    impersonating ? t('memories.subtitleAs', { name: me.name }) : group?.trip.name,
  );

  if (!group || !counts || !shown) {
    return (
      <Screen header={header} scroll testID="memories">
        <SimulationBanner />
        <View style={styles.center}>
          <EmptyState
            icon="folder-open-outline"
            title={t('memories.folder.notFoundTitle')}
            message={t('memories.folder.notFoundMessage')}
            actionLabel={t('memories.folder.allTrips')}
            onAction={() => router.replace('/memories')}
            testID="memories-folder-not-found"
          />
        </View>
      </Screen>
    );
  }

  const { trip } = group;
  const changeFilter = (next: MemoryFilter) => {
    setFilter(next);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };
  const hasMemories = counts.all > 0;
  const emptyForFilter = countForFilter(counts, filter) === 0;

  let empty: ReactNode = null;
  if (emptyForFilter) {
    const message = impersonating
      ? t('memories.empty.messageInTripAs', { trip: trip.name, name: me.name })
      : t('memories.empty.messageInTrip', { trip: trip.name });
    empty = (
      <View style={{ gap: spacing.lg }}>
        {!hasMemories || filter === 'all' ? (
          <EmptyState icon="heart-outline" title={t('memories.empty.titleInTrip')} message={message} testID="memories-empty" />
        ) : (
          <EmptyState icon={EMPTY[filter].icon} title={t(EMPTY[filter].title)} message={t(EMPTY[filter].message)} testID={`memories-empty-${filter}`} />
        )}
        {/* D'abord de quoi créer ce souvenir ; « tout afficher » n'est qu'une sortie de secours. */}
        <MemoryShortcuts trip={trip} filter={hasMemories ? filter : 'all'} />
        {hasMemories && filter !== 'all' ? (
          <Button
            title={t('memories.empty.showAll')}
            variant="ghost"
            onPress={() => changeFilter('all')}
            style={styles.showAll}
            testID="memories-empty-show-all"
          />
        ) : null}
      </View>
    );
  }

  return (
    <Screen header={header} padded={false} edges={['top']} testID="memories">
      <MemoriesSwitch tripId={trip.id} value="memories" />
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { maxWidth: MAX_WIDTH, paddingTop: spacing.xs, paddingBottom: spacing.xxl * 2, gap: spacing.lg }]}
        testID="memories-folder">
        <View style={{ paddingHorizontal: spacing.lg, gap: spacing.md }}>
          <SimulationBanner />
          <TripFolderHero
            trip={trip}
            finished={group.finished}
            counts={counts}
            cover={tripCover(group)}
            onOpenTrip={() => router.push(tripPath(trip.id))}
            onOpenOffline={() => router.push(tripOfflinePath(trip.id))}
          />
        </View>
        {hasMemories ? <MemoryFilterBar value={filter} onChange={changeFilter} counts={counts} /> : null}
        <View style={{ paddingHorizontal: spacing.lg, gap: spacing.xl }}>
          {emptyForFilter ? (
            empty
          ) : (
            <TripMemoriesSection
              group={shown}
              counts={counts}
              filter={filter}
              me={me}
              usersById={usersById}
              albumsById={albumsById}
              contentWidth={contentWidth}
              onSeeAll={changeFilter}
            />
          )}
          <MemoriesNote />
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center' },
  content: { flexGrow: 1, width: '100%', alignSelf: 'center' },
  showAll: { alignSelf: 'center' },
});
