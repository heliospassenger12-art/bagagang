import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { Album, MediaItem, Trip, User } from '@/domain/types';
import { useLocalFileUri } from '@/features/common/useLocalFileUri';
import { TripCoverImage } from '@/features/trip/TripCoverImage';
import { t } from '@/i18n';
import { Avatar, BrandTitle, Card, roundColor, Text, useTheme, VisibilityBadge, visibilityMeta } from '@/ui';

import { countMedia, coverMediaOf, previewFile } from './albumModel';
import { countsText } from './albumText';

export interface AlbumCardProps {
  album: Album;
  /** Sans photo, l'album montre la ville de son voyage. */
  trip: Pick<Trip, 'destination' | 'type'>;
  /** Médias VISIBLES de cet album (compteurs et couverture). */
  media: readonly MediaItem[];
  /** Propriétaire ; son avatar n'est affiché que si l'album n'est pas à moi. */
  owner: User | undefined;
  mine: boolean;
  /** Rang dans la grille : la couleur du ruban et le sens où le polaroïd penche. */
  index?: number;
  /** Largeur de la carte (la grille a deux colonnes). */
  width: number;
  onPress: () => void;
}

/**
 * Carte d'un album dans la grille : couverture, nom, « 12 photos · 2 vidéos »
 * et badge privé / partagé toujours visible.
 */
export function AlbumCard({ album, trip, media, owner, mine, index = 0, width, onPress }: AlbumCardProps) {
  const theme = useTheme();
  const { colors, spacing, radius } = theme;
  const counts = countsText(countMedia(media));
  const cover = coverMediaOf(album, media);
  const coverUri = useLocalFileUri(cover ? previewFile(cover) : null);
  // Fichier illisible (supprimé du téléphone, page web rechargée) : on retombe sur l'illustration.
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const showPhoto = !!coverUri && coverUri !== failedUri;

  const tape = roundColor(index).fill;

  return (
    // Un polaroïd collé dans l'album : un peu penché, un bout de ruban de couleur en haut.
    <View style={{ width, transform: [{ rotate: index % 2 ? '1.4deg' : '-1.4deg' }] }}>
      <Card
        onPress={onPress}
        padding="none"
        style={{ borderRadius: radius.md, padding: spacing.sm }}
        accessibilityLabel={t('albums.cardA11y', {
          name: album.name,
          visibility: visibilityMeta(theme, album.visibility).label,
          counts,
        })}
        testID={`album-card-${album.id}`}>
        <View style={[styles.cover, { height: Math.round(width * 0.86), backgroundColor: colors.surfaceAlt, borderRadius: radius.sm }]}>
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
            // Pas de photo à montrer : l'illustration choisie à la création de l'album ; « ville », c'est celle du voyage.
            <TripCoverImage
              trip={{ destination: trip.destination, type: trip.type, coverKey: album.coverKey }}
              accessibilityIgnoresInvertColors
              style={styles.illustration}
            />
          )}
          {!mine && owner ? (
            <Avatar
              name={owner.name}
              color={owner.color}
              avatar={owner.avatar}
              size={28}
              ring
              ringColor={colors.surface}
              style={[styles.owner, { right: spacing.sm, bottom: spacing.sm }]}
            />
          ) : null}
        </View>
        <View style={{ paddingHorizontal: spacing.xs, paddingTop: spacing.sm, paddingBottom: spacing.xs, gap: 2 }}>
          <BrandTitle size={18} color={colors.text} numberOfLines={1}>
            {album.name}
          </BrandTitle>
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
      <View style={[styles.tape, { backgroundColor: tape, left: width / 2 - 32, transform: [{ rotate: index % 2 ? '-4deg' : '3deg' }] }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { overflow: 'hidden' },
  illustration: { width: '100%', height: '100%' },
  owner: { position: 'absolute' },
  tape: { position: 'absolute', top: -9, width: 64, height: 20, borderRadius: 2, opacity: 0.88, pointerEvents: 'none' },
  badge: { alignSelf: 'flex-start' },
});
