import { router } from 'expo-router';
import { useMemo } from 'react';
import { FlatList, StyleSheet, useWindowDimensions, View } from 'react-native';

import { useRows } from '@/data/db';
import { useTripContext, type TripContext } from '@/data/hooks';
import { canViewMedia } from '@/domain/permissions';
import type { Album, MediaItem } from '@/domain/types';
import { memoriesPath } from '@/features/memories/memoriesPaths';
import { goBackOr } from '@/features/planning/planDisplay';
import { CurrentUserChip, MemoriesSwitch, TripUnavailable } from '@/features/trip';
import { t } from '@/i18n';
import { EmptyState, Fab, FAB_CLEARANCE, IconButton, Screen, ScreenHeader, useTheme } from '@/ui';

import { AlbumCard } from './AlbumCard';
import { groupByAlbum } from './albumModel';
import { useVisibleAlbums } from './useAlbumData';

const NO_MEDIA: readonly MediaItem[] = [];
/** Sur un très grand écran (web), on évite des cartes géantes. */
const MAX_GRID_WIDTH = 720;

/** Onglet « Albums » : grille des albums que l'identité affichée a le droit de voir. */
export default function AlbumsScreen() {
  const ctx = useTripContext();
  // Voyage supprimé ou identité qui n'y participe pas : état vide commun.
  if (!ctx) return <TripUnavailable edges={['top']} />;
  return <AlbumsContent ctx={ctx} />;
}

function AlbumsContent({ ctx }: { ctx: TripContext }) {
  const { tripId, trip, me, usersById } = ctx;
  const { spacing } = useTheme();
  const { width: windowWidth } = useWindowDimensions();

  const albums = useVisibleAlbums(ctx);
  // Les médias suivent la visibilité de leur album : on ne compte que ceux des albums visibles.
  const allMedia = useRows('media', (media) => media.tripId === tripId, [tripId]);
  const mediaByAlbum = useMemo(() => {
    const albumsById = new Map(albums.map((album) => [album.id, album]));
    return groupByAlbum(allMedia.filter((media) => canViewMedia(media, albumsById.get(media.albumId), me.id, trip)));
  }, [allMedia, albums, me.id, trip]);

  const gridWidth = Math.min(windowWidth, MAX_GRID_WIDTH);
  const cardWidth = Math.floor((gridWidth - spacing.lg * 2 - spacing.md) / 2);

  const openAlbum = (album: Album) => router.push(`/trip/${tripId}/album/${album.id}`);
  const newAlbum = () => router.push(`/trip/${tripId}/album/new`);

  return (
    <Screen
      // Sans marge latérale ici : c'est la grille qui la porte, pour ne pas couper l'ombre des cartes.
      padded={false}
      header={
        <ScreenHeader
          title={t('trip.sections.memoriesTitle')}
          subtitle={trip.name}
          back={() => goBackOr(`/trip/${tripId}`)}
          right={
            <>
              <IconButton
                icon="heart-outline"
                onPress={() => router.push(memoriesPath({ tripId }))}
                accessibilityLabel={t('trip.sections.memoriesLabel')}
                testID="albums-memories"
              />
              <CurrentUserChip />
            </>
          }
        />
      }
      // Page vide : son bouton au centre suffit.
      floating={albums.length > 0 ? (
        <Fab
          icon="add"
          label={t('albums.newAlbum')}
          accessibilityLabel={t('albums.newAlbum')}
          onPress={newAlbum}
          testID="albums-new"
        />
      ) : null}
      testID="albums-screen">
      <MemoriesSwitch tripId={tripId} value="memories" />
      <FlatList
        data={albums}
        keyExtractor={(album) => album.id}
        numColumns={2}
        renderItem={({ item }) => (
          <AlbumCard
            album={item}
            media={mediaByAlbum[item.id] ?? NO_MEDIA}
            owner={usersById[item.ownerId]}
            mine={item.ownerId === me.id}
            width={cardWidth}
            onPress={() => openAlbum(item)}
          />
        )}
        columnWrapperStyle={{ gap: spacing.md }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <EmptyState
              icon="images-outline"
              title={t('albums.empty.title')}
              message={t('albums.empty.message')}
              actionLabel={t('albums.empty.action')}
              onAction={newAlbum}
              testID="albums-empty"
            />
          </View>
        }
        showsVerticalScrollIndicator={false}
        // Place pour le bouton « Nouvel album » : la dernière rangée ne reste pas cachée dessous.
        contentContainerStyle={[
          styles.content,
          {
            width: '100%',
            maxWidth: MAX_GRID_WIDTH,
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.sm,
            paddingBottom: FAB_CLEARANCE,
            gap: spacing.md,
          },
        ]}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, alignSelf: 'center' },
  empty: { flex: 1, justifyContent: 'center' },
});
