import { Image } from 'expo-image';
import { useState } from 'react';
import { Image as NativeImage, StyleSheet, View } from 'react-native';

import type { Album, MediaItem, User } from '@/domain/types';
import { t } from '@/i18n';
import { useLocalFileUri } from '@/features/common/useLocalFileUri';
import { Avatar, Card, COVERS, Text, useTheme, VisibilityBadge, visibilityMeta } from '@/ui';

import { countMedia, coverMediaOf, previewFile } from './albumModel';
import { countsText } from './albumText';

export interface AlbumCardProps {
  album: Album;
  /** Médias VISIBLES de cet album (compteurs et couverture). */
  media: readonly MediaItem[];
  /** Propriétaire ; son avatar n'est affiché que si l'album n'est pas à moi. */
  owner: User | undefined;
  mine: boolean;
  /** Largeur de la carte (la grille a deux colonnes). */
  width: number;
  onPress: () => void;
}

/**
 * Carte d'un album dans la grille : couverture, nom, « 12 photos · 2 vidéos »
 * et badge privé / partagé toujours visible.
 */
export function AlbumCard({ album, media, owner, mine, width, onPress }: AlbumCardProps) {
  const theme = useTheme();
  const { colors, spacing, radius } = theme;
  const counts = countsText(countMedia(media));
  const cover = coverMediaOf(album, media);
  const coverUri = useLocalFileUri(cover ? previewFile(cover) : null);
  // Fichier illisible (supprimé du téléphone, page web rechargée) : on retombe sur l'illustration.
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const showPhoto = !!coverUri && coverUri !== failedUri;

  return (
    <Card
      onPress={onPress}
      padding="none"
      style={{ width }}
      accessibilityLabel={t('albums.cardA11y', {
        name: album.name,
        visibility: visibilityMeta(theme, album.visibility).label,
        counts,
      })}
      testID={`album-card-${album.id}`}>
      <View
        style={[
          styles.cover,
          {
            height: Math.round(width * 0.82),
            backgroundColor: colors.surfaceAlt,
            borderTopLeftRadius: radius.lg,
            borderTopRightRadius: radius.lg,
          },
        ]}>
        {showPhoto ? (
          <Image
            source={{ uri: coverUri }}
            onError={() => setFailedUri(coverUri)}
            contentFit="cover"
            cachePolicy="memory-disk"
            recyclingKey={cover?.id}
            transition={150}
            style={StyleSheet.absoluteFill}
          />
        ) : (
          // Pas de photo à montrer : l'illustration choisie à la création de l'album (image embarquée dans l'app).
          <NativeImage source={COVERS[album.coverKey]} resizeMode="cover" style={styles.illustration} />
        )}
        {!mine && owner ? (
          <Avatar
            name={owner.name}
            color={owner.color}
            size={28}
            ring
            ringColor={colors.surface}
            style={[styles.owner, { right: spacing.sm, bottom: spacing.sm }]}
          />
        ) : null}
      </View>
      <View style={{ padding: spacing.md, gap: spacing.xs }}>
        <Text variant="headline" numberOfLines={1}>
          {album.name}
        </Text>
        <Text variant="footnote" tone="secondary" numberOfLines={1}>
          {counts}
        </Text>
        <VisibilityBadge
          visibility={album.visibility}
          sharedWithCount={album.sharedWith.length}
          style={[styles.badge, { marginTop: spacing.xs }]}
          testID={`album-card-badge-${album.visibility}`}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  cover: { overflow: 'hidden' },
  illustration: { width: '100%', height: '100%' },
  owner: { position: 'absolute' },
  badge: { alignSelf: 'flex-start' },
});
