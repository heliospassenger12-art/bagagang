import { Image } from 'expo-image';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { MediaItem, User } from '@/domain/types';
import { useLocalFileUri } from '@/features/common/useLocalFileUri';
import { a11yState, Avatar, Icon, Text, useTheme } from '@/ui';

import { formatDuration, previewFile } from './albumModel';

export interface MediaTileProps {
  media: MediaItem;
  /** Côté de la vignette carrée. */
  size: number;
  /** Auteur, à passer seulement quand ce n'est PAS l'identité affichée (petit badge d'initiales). */
  author: User | undefined;
  /** Dans MES favoris. */
  favorite: boolean;
  /** Mode sélection actif (un rond à cocher apparaît sur chaque vignette). */
  selecting: boolean;
  selected: boolean;
  /** Texte lu par VoiceOver : « Photo de Léa, du samedi 9 janvier 2027 ». */
  label: string;
  onPress: (media: MediaItem) => void;
  onLongPress: (media: MediaItem) => void;
}

/** Vignette d'une photo ou d'une vidéo dans la grille d'un album. */
export const MediaTile = memo(function MediaTile({
  media,
  size,
  author,
  favorite,
  selecting,
  selected,
  label,
  onPress,
  onLongPress,
}: MediaTileProps) {
  const { colors, spacing } = useTheme();
  const uri = useLocalFileUri(previewFile(media));
  const duration = media.kind === 'video' ? formatDuration(media.durationMs) : '';

  return (
    <Pressable
      onPress={() => onPress(media)}
      onLongPress={() => onLongPress(media)}
      delayLongPress={350}
      accessibilityRole="button"
      accessibilityLabel={label}
      {...a11yState(selecting ? { selected, checked: selected } : {})}
      testID={`media-tile-${media.id}`}
      style={[styles.tile, { width: size, height: size, backgroundColor: colors.surfaceAlt }]}>
      {uri ? (
        <Image
          source={{ uri }}
          contentFit="cover"
          cachePolicy="memory-disk"
          // Indispensable dans une liste : évite d'afficher un instant la photo d'une autre vignette recyclée.
          recyclingKey={media.id}
          transition={120}
          style={StyleSheet.absoluteFill}
        />
      ) : (
        // Vidéo sans miniature (import depuis un navigateur), ou photo pas encore arrivée : tuile neutre.
        <View style={[StyleSheet.absoluteFill, styles.center]}>
          <Icon name={media.kind === 'video' ? 'videocam' : 'image-outline'} size={28} tone="tertiary" />
        </View>
      )}

      {author ? (
        <Avatar
          name={author.name}
          color={author.color}
          avatar={author.avatar}
          size={22}
          ring
          ringColor={colors.surface}
          style={[styles.corner, { top: spacing.xs, left: spacing.xs }]}
        />
      ) : null}

      {media.kind === 'video' ? (
        <View
          style={[
            styles.corner,
            styles.pill,
            { left: spacing.xs, bottom: spacing.xs, backgroundColor: colors.overlay, gap: 3 },
          ]}>
          <Icon name="play" size={11} color={colors.onMedia} />
          {duration ? (
            <Text variant="caption" weight="semibold" style={{ color: colors.onMedia }}>
              {duration}
            </Text>
          ) : null}
        </View>
      ) : null}

      {favorite ? (
        <View
          style={[styles.corner, styles.dot, { right: spacing.xs, bottom: spacing.xs, backgroundColor: colors.overlay }]}
          testID={`media-tile-favorite-${media.id}`}>
          <Icon name="heart" size={13} color={colors.onMedia} />
        </View>
      ) : null}

      {selecting ? (
        <>
          {selected ? <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]} /> : null}
          <View
            style={[
              styles.corner,
              styles.check,
              {
                top: spacing.xs,
                right: spacing.xs,
                backgroundColor: selected ? colors.primary : colors.scrim,
                borderColor: colors.onMedia,
              },
            ]}>
            {selected ? <Icon name="checkmark" size={15} color={colors.onPrimary} /> : null}
          </View>
        </>
      ) : null}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  tile: { overflow: 'hidden' },
  center: { alignItems: 'center', justifyContent: 'center' },
  corner: { position: 'absolute' },
  pill: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, height: 20, borderRadius: 10 },
  dot: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  check: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
