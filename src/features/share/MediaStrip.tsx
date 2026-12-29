import { Image } from 'expo-image';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import type { ID, MediaItem, User } from '@/domain/types';
import { useFilesArrival } from '@/features/common/useLocalFileUri';
import { t } from '@/i18n';
import { uriFor } from '@/services/files';
import { a11yState, Avatar, hairline, Icon, IconButton, useTheme } from '@/ui';

import { mediaLabel } from './shareText';

/** Côté d'une vignette de la bande. */
const TILE = 88;

export interface MediaStripProps {
  items: readonly MediaItem[];
  /** Média affiché en grand dans l'aperçu (entouré dans la bande). */
  previewId: ID | null;
  onPreview: (id: ID) => void;
  onRemove: (id: ID) => void;
  usersById: Record<ID, User>;
  /** Identité affichée : ses propres médias n'ont pas de pastille d'auteur. */
  meId: ID;
  /** Pendant une préparation, on ne retire plus rien. */
  disabled?: boolean;
}

/** Bande horizontale des médias choisis : toucher pour voir en grand, croix pour retirer. */
export function MediaStrip({ items, previewId, onPreview, onRemove, usersById, meId, disabled = false }: MediaStripProps) {
  useFilesArrival();
  const { colors, spacing, radius } = useTheme();

  return (
    <FlatList
      horizontal
      data={items}
      keyExtractor={(item) => item.id}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.sm }}
      testID="share-strip"
      renderItem={({ item, index }) => {
        const author = item.authorId === meId ? undefined : usersById[item.authorId];
        const base = mediaLabel(item, index, items.length);
        const label = author ? t('share.selection.by', { label: base, name: author.name }) : base;
        // Photo : le fichier lui-même. Vidéo : sa miniature, s'il y en a une.
        const uri = uriFor(item.kind === 'photo' ? item.file : item.thumbnailFile);
        const selected = item.id === previewId;

        return (
          <View style={styles.tile}>
            <Pressable
              onPress={() => onPreview(item.id)}
              accessibilityRole="button"
              accessibilityLabel={t('share.selection.previewA11y', { label })}
              {...a11yState({ selected })}
              testID={`share-item-${item.id}`}
              style={[
                styles.thumb,
                {
                  borderRadius: radius.md,
                  backgroundColor: colors.surfaceAlt,
                  borderColor: selected ? colors.primary : colors.border,
                  borderWidth: selected ? 3 : hairline,
                },
              ]}>
              {/* L'icône reste dessous : si l'image ne se charge pas, la vignette n'est pas vide. */}
              <Icon name={item.kind === 'video' ? 'videocam' : 'image-outline'} size={26} tone="tertiary" />
              {uri ? (
                <Image
                  source={{ uri }}
                  contentFit="cover"
                  cachePolicy="memory-disk"
                  recyclingKey={item.id}
                  style={StyleSheet.absoluteFill}
                />
              ) : null}
              {item.kind === 'video' ? (
                <View style={[styles.badge, { backgroundColor: colors.overlay, left: spacing.xs, bottom: spacing.xs }]}>
                  <Icon name="play" size={12} color={colors.onMedia} />
                </View>
              ) : null}
              {author ? (
                <Avatar
                  name={author.name}
                  color={author.color}
                  avatar={author.avatar}
                  size={22}
                  ring
                  ringColor={colors.surface}
                  style={[styles.corner, { right: spacing.xs, bottom: spacing.xs }]}
                />
              ) : null}
            </Pressable>
            {/* La croix est posée À CÔTÉ du bouton d'aperçu (pas dedans) : deux boutons distincts pour VoiceOver. */}
            <IconButton
              icon="close"
              size="sm"
              filled
              tone="inverse"
              disabled={disabled}
              onPress={() => onRemove(item.id)}
              accessibilityLabel={t('share.selection.removeA11y', { label })}
              style={[styles.corner, { top: spacing.xs, left: spacing.xs }]}
              testID={`share-remove-${item.id}`}
            />
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  tile: { width: TILE, height: TILE },
  thumb: { flex: 1, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  corner: { position: 'absolute' },
  badge: {
    position: 'absolute',
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
