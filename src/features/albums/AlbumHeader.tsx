import { ActivityIndicator, StyleSheet, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import type { ShareSettings } from '@/domain/permissions';
import type { Album } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { Chip, ProgressBar, Text, useTheme, VisibilityControl } from '@/ui';

import type { MediaCounts, MediaSort } from './albumModel';
import { countsText, ownerText } from './albumText';

export interface AlbumHeaderProps {
  ctx: TripContext;
  album: Album;
  counts: MediaCounts;
  /** Ce que les autres voient, ou pas encore (`useAlbumNote`). */
  note: string | null;
  sort: MediaSort;
  onToggleSort: () => void;
  favoritesOnly: boolean;
  onToggleFavorites: () => void;
  /** Change le partage ; absent si l'identité affichée n'est pas propriétaire (badge en lecture seule). */
  onChangeShare?: (next: ShareSettings) => Promise<void>;
  /** Un import de photos / vidéos est en cours. */
  importing: boolean;
  /** Avancement de « Télécharger l'album », sinon `null`. */
  download: { done: number; total: number } | null;
}

/**
 * Haut de l'écran d'un album : partage (toujours visible), propriétaire,
 * description, compteurs, puis tri et filtre « Favoris ».
 */
export function AlbumHeader({
  ctx,
  album,
  counts,
  note,
  sort,
  onToggleSort,
  favoritesOnly,
  onToggleFavorites,
  onChangeShare,
  importing,
  download,
}: AlbumHeaderProps) {
  const { colors, spacing, radius } = useTheme();
  const { me, members, usersById } = ctx;
  const owner = usersById[album.ownerId];
  const sortLabel = sort === 'newest' ? t('albums.detail.sortNewest') : t('albums.detail.sortOldest');

  return (
    <View style={{ gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.md }}>
      {/* Privé / partagé toujours visible ; seul le propriétaire peut le modifier en touchant le badge. */}
      <View style={[styles.meta, { gap: spacing.sm }]}>
        <VisibilityControl
          value={{ visibility: album.visibility, sharedWith: album.sharedWith }}
          onChange={onChangeShare}
          members={members}
          ownerId={album.ownerId}
          currentUserId={me.id}
          ownerName={owner?.name}
          long
          describeError={(error) =>
            errorMessage(error, {
              forbidden: t('albums.share.forbidden'),
              'needs-author': t('albums.share.needsAuthor'),
              invalid: t('albums.share.keepsAuthors'),
            })
          }
          testID="album-visibility"
        />
        <Text variant="footnote" tone="secondary" testID="album-owner">
          {ownerText(album, owner, me.id)}
        </Text>
      </View>

      {album.description ? (
        <Text variant="callout" tone="secondary">
          {album.description}
        </Text>
      ) : null}

      <View style={{ gap: 2 }}>
        <Text variant="subhead" weight="semibold" testID="album-counts">
          {countsText(counts)}
        </Text>
        {note ? (
          <Text variant="footnote" tone="secondary" testID="album-note">
            {note}
          </Text>
        ) : null}
      </View>

      {counts.total > 0 ? (
        <View style={[styles.meta, { gap: spacing.sm }]}>
          <Chip
            label={sortLabel}
            icon="swap-vertical"
            onPress={onToggleSort}
            accessibilityLabel={t('albums.detail.sortA11y', { current: sortLabel })}
            testID="album-sort"
          />
          <Chip
            label={t('albums.detail.favorites')}
            icon={favoritesOnly ? 'heart' : 'heart-outline'}
            selected={favoritesOnly}
            onPress={onToggleFavorites}
            testID="album-filter-favorites"
          />
        </View>
      ) : null}

      {importing ? (
        <View
          accessibilityRole="progressbar"
          accessibilityLabel={t('albums.detail.importing')}
          style={[
            styles.banner,
            { backgroundColor: colors.primarySoft, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
          ]}
          testID="album-importing">
          <ActivityIndicator size="small" color={colors.primary} />
          <Text variant="footnote" tone="primary" weight="medium">
            {t('albums.detail.importing')}
          </Text>
        </View>
      ) : null}

      {download ? (
        <View style={{ gap: spacing.xs + 2 }} testID="album-download-progress">
          <Text variant="footnote" tone="secondary">
            {t('albums.save.progress', { done: download.done, total: download.total })}
          </Text>
          <ProgressBar
            value={download.total > 0 ? download.done / download.total : 0}
            accessibilityLabel={t('albums.menu.download')}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  meta: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  banner: { flexDirection: 'row', alignItems: 'center' },
});
