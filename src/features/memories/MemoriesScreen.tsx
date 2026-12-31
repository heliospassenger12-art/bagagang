import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { FlatList, ScrollView, StyleSheet, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';

import { useCurrentUser, useUsersById } from '@/data/hooks';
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
import type { PictureStickerId } from '@/domain/postcardPictures';
import type { Album, ID, User } from '@/domain/types';
import { firstParam } from '@/features/albums/albumModel';
import { BookBanner } from '@/features/book/BookBanner';
import { CurrentUserChip } from '@/features/trip';
import { t, tn, type TKey } from '@/i18n';
import { Button, EmptyState, memoryColors, Screen, ScreenHeader, StickerTop, useTheme } from '@/ui';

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
      <Screen header={<ScreenHeader look="recap" title={t('memories.title')} back />} testID="memories">
        <View style={styles.center}>
          <EmptyState sticker="snapshots" title={t('memories.title')} message={t('memories.noIdentity')} />
        </View>
      </Screen>
    );
  }
  // `key` : en changeant d'identité, le filtre choisi repart de zéro.
  if (tripId) {
    return <TripFolderContent key={me.id} me={me} tripId={tripId} initialFilter={isMemoryFilter(filter) ? filter : 'all'} />;
  }
  return <FoldersContent key={me.id} me={me} />;
}

function useHeader(me: User, title: string, subtitle?: string) {
  return (
    <ScreenHeader
      look="recap"
      title={title}
      subtitle={subtitle}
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
  const groups = useMemories(me.id);
  const counts = useMemo(() => countMemories(groups), [groups]);
  const contentWidth = useContentWidth();
  const top = (
    <StickerTop
      title={t('memories.summary.intro')}
      subtitle={groups.length > 0 ? `${tn('memories.counts.trips', groups.length)} · ${counts.all > 0 ? countsLine(counts) : t('memories.counts.none')}` : undefined}
      colors={memoryColors.all}
      sticker="scrapbook"
      right={<CurrentUserChip onPhoto ringColor="#FFFFFF" />}
    />
  );

  // --- Aucun voyage : rien à garder pour l'instant -------------------------------------------
  if (groups.length === 0) {
    return (
      <Screen padded={false} edges={['bottom']} scroll testID="memories">
        {top}
        <View style={styles.center}>
          <EmptyState
            sticker="trunk"
            title={t('memories.empty.noTripTitle')}
            message={t('memories.empty.noTripMessage')}
            actionLabel={t('memories.empty.createTrip')}
            onAction={() => router.push('/trip/new')}
            testID="memories-empty-no-trip"
          />
        </View>
      </Screen>
    );
  }

  const folderWidth = Math.max(0, Math.floor((contentWidth - spacing.md * (COLUMNS - 1)) / COLUMNS));
  const target = suggestedTrip(groups.map((group) => group.trip));

  return (
    <Screen
      padded={false}
      // Le bas de la liste passe sous la barre de l'iPhone : c'est la marge de fin de liste qui la dégage.
      edges={[]}
      testID="memories">
      <FlatList
        data={groups}
        keyExtractor={(group) => group.trip.id}
        numColumns={COLUMNS}
        showsVerticalScrollIndicator={false}
        columnWrapperStyle={[styles.content, { maxWidth: MAX_WIDTH, gap: spacing.md, paddingHorizontal: spacing.lg }]}
        ItemSeparatorComponent={() => <View style={{ height: spacing.xl }} />}
        ListHeaderComponent={top}
        ListHeaderComponentStyle={{ marginBottom: spacing.lg }}
        ListFooterComponent={
          <View style={{ paddingTop: spacing.xxl, paddingHorizontal: spacing.lg, gap: spacing.lg }}>
            {/* Aucun souvenir nulle part : on montre de quoi en créer, dans le voyage le plus utile. */}
            {counts.all === 0 && target ? <MemoryShortcuts trip={target} filter="all" /> : null}
            <MemoriesNote />
          </View>
        }
        contentContainerStyle={{ paddingBottom: spacing.xxl * 2 }}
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
const EMPTY: Record<Exclude<MemoryFilter, 'all'>, { sticker: PictureStickerId; title: TKey; message: TKey }> = {
  postcards: { sticker: 'mailer', title: 'memories.empty.postcardsTitle', message: 'memories.empty.postcardsMessage' },
  videos: { sticker: 'clapper', title: 'memories.empty.videosTitle', message: 'memories.empty.videosMessage' },
  albums: { sticker: 'instant', title: 'memories.empty.albumsTitle', message: 'memories.empty.albumsMessage' },
  favorites: { sticker: 'selfie', title: 'memories.empty.favoritesTitle', message: 'memories.empty.favoritesMessage' },
};

interface TripFolderContentProps {
  me: User;
  tripId: ID;
  initialFilter: MemoryFilter;
}

function TripFolderContent({ me, tripId, initialFilter }: TripFolderContentProps) {
  const { spacing } = useTheme();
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
    group?.trip.name,
  );

  if (!group || !counts || !shown) {
    return (
      <Screen header={header} scroll testID="memories">
        <View style={styles.center}>
          <EmptyState
            sticker="snapshots"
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
    const message = t('memories.empty.messageInTrip', { trip: trip.name });
    empty = (
      <View style={{ gap: spacing.lg }}>
        {!hasMemories || filter === 'all' ? (
          <EmptyState sticker="scrapbook" title={t('memories.empty.titleInTrip')} message={message} testID="memories-empty" />
        ) : (
          <EmptyState sticker={EMPTY[filter].sticker} title={t(EMPTY[filter].title)} message={t(EMPTY[filter].message)} testID={`memories-empty-${filter}`} />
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
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { maxWidth: MAX_WIDTH, paddingTop: spacing.xs, paddingBottom: spacing.xxl * 2, gap: spacing.lg }]}
        testID="memories-folder">
        <View style={{ paddingHorizontal: spacing.lg, gap: spacing.md }}>
          <TripFolderHero
            trip={trip}
            finished={group.finished}
            counts={counts}
            cover={tripCover(group)}
            onOpenTrip={() => router.push(tripPath(trip.id))}
            onOpenOffline={() => router.push(tripOfflinePath(trip.id))}
          />
          {group.albums.some((entry) => entry.photos > 0) ? <BookBanner tripId={trip.id} /> : null}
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
