import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import type { ID, MediaItem, User } from '@/domain/types';
import { previewFile } from '@/features/albums/albumModel';
import { useFilesArrival } from '@/features/common/useLocalFileUri';
import { t } from '@/i18n';
import { uriFor } from '@/services/files';
import { Icon, IconButton, Text, useTheme, hairline } from '@/ui';

import { dePrefix, mediaKindLabel } from './montageText';

export interface MontageMediaListProps {
  /** Médias du montage, dans l'ordre du film. */
  items: readonly MediaItem[];
  usersById: Record<ID, User>;
  /** Identité affichée : le prénom de l'auteur n'est rappelé que pour les médias des AUTRES. */
  meId: ID;
  /** Déplace le média de la position `from` à la position `to`. */
  onMove: (from: number, to: number) => void;
  onRemove: (mediaId: ID) => void;
  disabled?: boolean;
}

const THUMB = 52;

/**
 * La sélection d'un montage, une ligne par média : numéro, vignette, nature, puis les boutons
 * monter / descendre / retirer. L'ordre de la liste est l'ordre du film.
 */
export function MontageMediaList({ items, usersById, meId, onMove, onRemove, disabled }: MontageMediaListProps) {
  useFilesArrival();
  const { colors, spacing, radius } = useTheme();
  const total = items.length;

  return (
    <View
      style={[styles.list, { borderRadius: radius.lg, borderColor: colors.border, backgroundColor: colors.surface }]}
      testID="montage-media-list">
      {items.map((media, index) => {
        const uri = uriFor(previewFile(media));
        const kind = mediaKindLabel(media);
        const author = media.authorId === meId ? undefined : usersById[media.authorId];
        const position = t('montage.item.position', { index: index + 1, total });
        const label = t('montage.item.a11y', { position, kind });
        return (
          <View
            key={media.id}
            testID={`montage-item-${index}`}
            style={[
              styles.row,
              { paddingLeft: spacing.md, paddingRight: spacing.xs, paddingVertical: spacing.sm, gap: spacing.sm },
              index > 0 ? { borderTopWidth: hairline, borderTopColor: colors.border } : null,
            ]}>
            <Text variant="subhead" weight="semibold" tone="secondary" style={styles.number}>
              {index + 1}
            </Text>
            <View style={[styles.thumb, { borderRadius: radius.sm, backgroundColor: colors.surfaceAlt }]}>
              {uri ? (
                <Image
                  source={{ uri }}
                  contentFit="cover"
                  cachePolicy="memory-disk"
                  recyclingKey={media.id}
                  style={StyleSheet.absoluteFill}
                />
              ) : (
                <Icon name="videocam" size={22} tone="tertiary" />
              )}
              {media.kind === 'video' && uri ? (
                <View style={[styles.play, { backgroundColor: colors.overlay }]}>
                  <Icon name="play" size={10} color={colors.onMedia} />
                </View>
              ) : null}
            </View>
            <View style={styles.texts} accessible accessibilityRole="text" accessibilityLabel={label}>
              <Text variant="subhead" weight="medium" numberOfLines={1}>
                {kind}
              </Text>
              {author ? (
                <Text variant="footnote" tone="secondary" numberOfLines={1}>
                  {`${dePrefix(author.name)}${author.name}`}
                </Text>
              ) : null}
            </View>
            <View style={styles.actions}>
              <IconButton
                icon="arrow-up"
                size="md"
                onPress={() => onMove(index, index - 1)}
                disabled={disabled || index === 0}
                tone={index === 0 ? 'tertiary' : 'default'}
                haptic="selection"
                accessibilityLabel={`${t('montage.item.moveUp')}, ${position}`}
                testID={`montage-item-up-${index}`}
              />
              <IconButton
                icon="arrow-down"
                size="md"
                onPress={() => onMove(index, index + 1)}
                disabled={disabled || index === total - 1}
                tone={index === total - 1 ? 'tertiary' : 'default'}
                haptic="selection"
                accessibilityLabel={`${t('montage.item.moveDown')}, ${position}`}
                testID={`montage-item-down-${index}`}
              />
              <IconButton
                icon="close"
                size="md"
                tone="danger"
                onPress={() => onRemove(media.id)}
                disabled={disabled}
                accessibilityLabel={`${t('montage.item.remove')}, ${position}`}
                testID={`montage-item-remove-${index}`}
              />
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { borderWidth: hairline, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center' },
  number: { width: 22, textAlign: 'center' },
  thumb: { width: THUMB, height: THUMB, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  play: {
    position: 'absolute',
    left: 4,
    bottom: 4,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 1,
  },
  texts: { flex: 1, minWidth: 0 },
  actions: { flexDirection: 'row', alignItems: 'center' },
});
