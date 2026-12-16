import { Image } from 'expo-image';
import { memo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { Album, MediaItem } from '@/domain/types';
import { formatDuration, previewFile } from '@/features/albums/albumModel';
import { t } from '@/i18n';
import { useLocalFileUri } from '@/features/common/useLocalFileUri';
import { Icon, Text, useTheme, VisibilityBadge, visibilityMeta } from '@/ui';

export interface MemoryMediaTileProps {
  media: MediaItem;
  /** Album du média : c'est lui qui décide qui le voit (rappelé par le badge). */
  album: Pick<Album, 'name' | 'visibility' | 'sharedWith'>;
  /** Côté de la vignette carrée. */
  size: number;
  /** Dans MES favoris (petit cœur). */
  favorite: boolean;
  onPress: (media: MediaItem) => void;
}

/**
 * Vignette d'une photo ou d'une vidéo d'album dans « Souvenirs ». Sortie de son album, elle garde
 * le badge privé / partagé de celui-ci : on sait toujours qui voit ce média.
 */
export const MemoryMediaTile = memo(function MemoryMediaTile({ media, album, size, favorite, onPress }: MemoryMediaTileProps) {
  const theme = useTheme();
  const { colors, spacing, radius } = theme;
  const uri = useLocalFileUri(previewFile(media));
  // Fichier illisible (supprimé du téléphone, page web rechargée) : on retombe sur la tuile neutre.
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const showImage = !!uri && uri !== failedUri;
  const video = media.kind === 'video';
  const duration = video ? formatDuration(media.durationMs) : '';
  const kind = video ? t('memories.media.video') : t('memories.media.photo');

  return (
    <Pressable
      onPress={() => onPress(media)}
      accessibilityRole="button"
      accessibilityLabel={t(favorite ? 'memories.media.a11yFavorite' : 'memories.media.a11y', {
        kind,
        album: album.name,
        visibility: visibilityMeta(theme, album.visibility).label,
      })}
      testID={`memory-media-${media.id}`}
      style={({ pressed }) => [
        styles.tile,
        { width: size, height: size, borderRadius: radius.md, backgroundColor: colors.surfaceAlt },
        pressed ? styles.pressed : null,
      ]}>
      {showImage ? (
        <Image
          source={{ uri }}
          onError={() => setFailedUri(uri)}
          contentFit="cover"
          cachePolicy="memory-disk"
          recyclingKey={media.id}
          transition={120}
          style={StyleSheet.absoluteFill}
        />
      ) : (
        // Pas d'image à montrer (vidéo sans miniature, fichier illisible) : tuile neutre.
        <View style={[StyleSheet.absoluteFill, styles.center]}>
          <Icon name={video ? 'videocam' : 'image-outline'} size={28} tone="tertiary" />
        </View>
      )}

      <VisibilityBadge
        visibility={album.visibility}
        sharedWithCount={album.sharedWith.length}
        compact
        style={[styles.corner, { top: spacing.xs, right: spacing.xs }]}
        testID={`memory-media-visibility-${media.id}`}
      />

      {video ? (
        <View style={[styles.corner, styles.pill, { left: spacing.xs, bottom: spacing.xs, backgroundColor: colors.overlay }]}>
          <Icon name="play" size={11} color={colors.onMedia} />
          {duration ? (
            <Text variant="caption" weight="semibold" style={{ color: colors.onMedia }}>
              {duration}
            </Text>
          ) : null}
        </View>
      ) : null}

      {favorite ? (
        <View style={[styles.corner, styles.dot, { right: spacing.xs, bottom: spacing.xs, backgroundColor: colors.overlay }]}>
          <Icon name="heart" size={13} color={colors.onMedia} />
        </View>
      ) : null}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  tile: { overflow: 'hidden' },
  pressed: { opacity: 0.8 },
  center: { alignItems: 'center', justifyContent: 'center' },
  corner: { position: 'absolute' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 6, height: 20, borderRadius: 10 },
  dot: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
});
