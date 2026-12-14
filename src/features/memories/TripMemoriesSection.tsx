import { router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import type { MemoryCounts, MemoryFilter, TripMemories } from '@/domain/memories';
import type { Album, ID, MediaItem, Postcard, User } from '@/domain/types';
import { AlbumCard } from '@/features/albums/AlbumCard';
import { MontageMemoryCard } from '@/features/montage';
import { PostcardTile, postcardPath } from '@/features/postcards';
import { t } from '@/i18n';
import { Text, useTheme } from '@/ui';

import { albumPath, mediaPath, tripOfflinePath, tripPath } from './memoriesPaths';
import { MemoryMediaTile } from './MemoryMediaTile';
import { MemorySubHeader } from './MemorySubHeader';
import { TripMemoriesHeader } from './TripMemoriesHeader';

export interface TripMemoriesSectionProps {
  /** Souvenirs du voyage, DÉJÀ filtrés (rubriques hors filtre vidées). */
  group: TripMemories;
  /** Compteurs complets du voyage (avant filtre), pour l'en-tête et les liens « Tout voir ». */
  counts: MemoryCounts;
  filter: MemoryFilter;
  /** Identité affichée. */
  me: User;
  usersById: Record<ID, User>;
  /**
   * Albums VISIBLES, par identifiant (tous voyages) : une vidéo ou un favori reprend le badge de son
   * album, même quand le filtre choisi n'affiche pas la rubrique « Albums ».
   */
  albumsById: ReadonlyMap<ID, Album>;
  /** Largeur utile (écran moins les marges). */
  contentWidth: number;
  /** « Tout voir » d'une rubrique : applique le filtre correspondant. */
  onSeeAll: (filter: MemoryFilter) => void;
}

/** Dans « Tout », chaque rubrique est abrégée : le reste se voit avec « Tout voir ». */
const PREVIEW = { postcards: 4, montages: 2, videos: 6, albums: 4 } as const;
const MEDIA_COLUMNS = 3;

/** Les souvenirs d'un voyage : son en-tête, puis cartes postales, vidéos, albums ou favoris. */
export function TripMemoriesSection({
  group,
  counts,
  filter,
  me,
  usersById,
  albumsById,
  contentWidth,
  onSeeAll,
}: TripMemoriesSectionProps) {
  const { spacing } = useTheme();
  const { trip } = group;
  const abridged = filter === 'all';

  const members = useMemo(
    () => trip.memberIds.map((id) => usersById[id]).filter((user): user is User => !!user),
    [trip.memberIds, usersById],
  );

  const cut = <T,>(items: readonly T[], max: number): readonly T[] => (abridged ? items.slice(0, max) : items);
  const postcards = cut(group.postcards, PREVIEW.postcards);
  const montages = cut(group.montages, PREVIEW.montages);
  const videos = cut(group.videos, PREVIEW.videos);
  const albums = cut(group.albums, PREVIEW.albums);
  const hiddenVideos = group.montages.length + group.videos.length > montages.length + videos.length;

  const half = Math.max(0, Math.floor((contentWidth - spacing.md) / 2));
  const third = Math.max(0, Math.floor((contentWidth - spacing.sm * (MEDIA_COLUMNS - 1)) / MEDIA_COLUMNS));

  const openPostcard = (postcard: Postcard) => router.push(postcardPath(trip.id, postcard.id));
  const openVideo = (media: MediaItem) => router.push(mediaPath(trip.id, media.id));
  const openFavorite = (media: MediaItem) => router.push(mediaPath(trip.id, media.id, true));

  // Un média n'est affiché que si son album est visible : le badge de l'album l'accompagne toujours.
  const mediaTiles = (items: readonly MediaItem[], onPress: (media: MediaItem) => void) =>
    items.map((media) => {
      const album = albumsById.get(media.albumId);
      if (!album) return null;
      return (
        <MemoryMediaTile
          key={media.id}
          media={media}
          album={album}
          size={third}
          favorite={media.favoriteBy.includes(me.id)}
          onPress={onPress}
        />
      );
    });

  return (
    <View style={{ gap: spacing.md }} testID={`memories-trip-${trip.id}`}>
      <TripMemoriesHeader
        trip={trip}
        finished={group.finished}
        counts={counts}
        onOpenTrip={() => router.push(tripPath(trip.id))}
        onOpenOffline={() => router.push(tripOfflinePath(trip.id))}
      />

      {postcards.length > 0 ? (
        <View style={{ gap: spacing.sm }}>
          <MemorySubHeader
            icon="mail-outline"
            title={t('memories.sections.postcards')}
            count={counts.postcards}
            onSeeAll={group.postcards.length > postcards.length ? () => onSeeAll('postcards') : undefined}
            testID={`memories-postcards-${trip.id}`}
          />
          <View style={[styles.grid, { gap: spacing.md }]}>
            {postcards.map((postcard) => (
              <PostcardTile
                key={postcard.id}
                postcard={postcard}
                me={me}
                members={members}
                owner={usersById[postcard.ownerId]}
                width={half}
                onOpen={openPostcard}
              />
            ))}
          </View>
        </View>
      ) : null}

      {montages.length + videos.length > 0 ? (
        <View style={{ gap: spacing.sm }}>
          <MemorySubHeader
            icon="videocam-outline"
            title={t('memories.sections.videos')}
            count={counts.videos}
            onSeeAll={hiddenVideos ? () => onSeeAll('videos') : undefined}
            testID={`memories-videos-${trip.id}`}
          />
          {montages.length > 0 ? (
            <>
              {videos.length > 0 ? (
                <Text variant="footnote" tone="secondary">
                  {t('memories.sections.montagesNote')}
                </Text>
              ) : null}
              <View style={[styles.grid, { gap: spacing.md }]}>
                {montages.map((montage) => (
                  // Un seul montage : il prend toute la largeur, comme une affiche. Plusieurs : deux colonnes.
                  <MontageMemoryCard
                    key={montage.id}
                    montage={montage}
                    trip={trip}
                    style={{ width: montages.length === 1 ? contentWidth : half }}
                  />
                ))}
              </View>
            </>
          ) : null}
          {videos.length > 0 ? (
            <>
              {montages.length > 0 ? (
                <Text variant="footnote" tone="secondary">
                  {t('memories.sections.albumVideosNote')}
                </Text>
              ) : null}
              <View style={[styles.grid, { gap: spacing.sm }]}>{mediaTiles(videos, openVideo)}</View>
            </>
          ) : null}
        </View>
      ) : null}

      {albums.length > 0 ? (
        <View style={{ gap: spacing.sm }}>
          <MemorySubHeader
            icon="images-outline"
            title={t('memories.sections.albums')}
            count={counts.albums}
            onSeeAll={group.albums.length > albums.length ? () => onSeeAll('albums') : undefined}
            testID={`memories-albums-${trip.id}`}
          />
          <View style={[styles.grid, { gap: spacing.md }]}>
            {albums.map(({ album, media }) => (
              <AlbumCard
                key={album.id}
                album={album}
                media={media}
                owner={usersById[album.ownerId]}
                mine={album.ownerId === me.id}
                width={half}
                onPress={() => router.push(albumPath(trip.id, album.id))}
              />
            ))}
          </View>
        </View>
      ) : null}

      {group.favorites.length > 0 ? (
        <View style={{ gap: spacing.sm }}>
          <MemorySubHeader
            icon="heart-outline"
            title={t('memories.sections.favorites')}
            count={counts.favorites}
            testID={`memories-favorites-${trip.id}`}
          />
          <View style={[styles.grid, { gap: spacing.sm }]}>{mediaTiles(group.favorites, openFavorite)}</View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
});
