import { Image } from 'expo-image';
import { memo, useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { MAX_MONTAGE_MEDIA, type MontageCandidateGroup } from '@/domain/montage';
import type { ID, MediaItem, User } from '@/domain/types';
import { previewFile } from '@/features/albums/albumModel';
import { useFilesArrival } from '@/features/common/useLocalFileUri';
import { t, tn } from '@/i18n';
import { uriFor } from '@/services/files';
import { a11yState, Avatar, Button, Icon, Sheet, Text, useTheme, VisibilityBadge } from '@/ui';

import { dePrefix, mediaKindLabel } from './montageText';

export interface MontageMediaPickerProps {
  visible: boolean;
  onClose: () => void;
  /** Albums du voyage que l'identité affichée voit, avec leurs médias diffusables. */
  groups: readonly MontageCandidateGroup[];
  /** Sélection en cours, dans l'ordre du film. */
  selectedIds: readonly ID[];
  usersById: Record<ID, User>;
  meId: ID;
  onToggle: (mediaId: ID) => void;
  /** Ajoute (ou retire) d'un coup tous les médias d'un album. */
  onToggleAlbum: (mediaIds: ID[], add: boolean) => void;
}

const COLUMNS = 4;
const GAP = 2;

type Row =
  | { key: string; type: 'header'; group: MontageCandidateGroup }
  | { key: string; type: 'tiles'; items: MediaItem[] };

interface PickerTileProps {
  media: MediaItem;
  size: number;
  /** Position dans le film (1, 2, 3…), ou 0 si le média n'est pas choisi. */
  order: number;
  author: User | undefined;
  onToggle: (mediaId: ID) => void;
}

/** Vignette à cocher : le numéro affiché est la place du média dans le film. */
const PickerTile = memo(function PickerTile({ media, size, order, author, onToggle }: PickerTileProps) {
  useFilesArrival();
  const { colors, spacing } = useTheme();
  const uri = uriFor(previewFile(media));
  const selected = order > 0;
  const kind = mediaKindLabel(media);

  return (
    <Pressable
      onPress={() => onToggle(media.id)}
      accessibilityRole="checkbox"
      accessibilityLabel={
        selected ? t('montage.picker.tileSelected', { kind, index: order }) : t('montage.picker.tileIdle', { kind })
      }
      {...a11yState({ checked: selected })}
      testID={`montage-pick-${media.id}`}
      style={[styles.tile, { width: size, height: size, backgroundColor: colors.surfaceAlt }]}>
      {uri ? (
        <Image
          source={{ uri }}
          contentFit="cover"
          cachePolicy="memory-disk"
          recyclingKey={media.id}
          transition={120}
          style={StyleSheet.absoluteFill}
        />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.center]}>
          <Icon name="videocam" size={26} tone="tertiary" />
        </View>
      )}
      {author ? (
        <Avatar
          name={author.name}
          color={author.color}
          avatar={author.avatar}
          size={20}
          ring
          ringColor={colors.surface}
          style={[styles.corner, { top: spacing.xs, left: spacing.xs }]}
        />
      ) : null}
      {media.kind === 'video' ? (
        <View style={[styles.corner, styles.pill, { left: spacing.xs, bottom: spacing.xs, backgroundColor: colors.overlay }]}>
          <Icon name="play" size={11} color={colors.onMedia} />
        </View>
      ) : null}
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
        {selected ? (
          <Text variant="caption" weight="bold" maxFontSizeMultiplier={1.2} style={{ color: colors.onPrimary }}>
            {order}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
});

/**
 * Feuille « Choisir dans les albums » : tous les albums du voyage que l'identité affichée voit,
 * avec leurs médias qu'elle a le droit de diffuser. Un toucher ajoute le média à la fin du film,
 * un second le retire.
 */
export function MontageMediaPicker({
  visible,
  onClose,
  groups,
  selectedIds,
  usersById,
  meId,
  onToggle,
  onToggleAlbum,
}: MontageMediaPickerProps) {
  const { colors, spacing } = useTheme();
  const { width, height } = useWindowDimensions();
  const tile = Math.floor((width - GAP * (COLUMNS - 1)) / COLUMNS);
  const full = selectedIds.length >= MAX_MONTAGE_MEDIA;

  const rows = useMemo(() => {
    const list: Row[] = [];
    for (const group of groups) {
      list.push({ key: `h-${group.album.id}`, type: 'header', group });
      for (let start = 0; start < group.items.length; start += COLUMNS) {
        list.push({
          key: `t-${group.album.id}-${start}`,
          type: 'tiles',
          items: group.items.slice(start, start + COLUMNS),
        });
      }
    }
    return list;
  }, [groups]);

  const orderById = useMemo(() => {
    const map = new Map<ID, number>();
    selectedIds.forEach((id, index) => map.set(id, index + 1));
    return map;
  }, [selectedIds]);

  const renderRow = ({ item }: { item: Row }) => {
    if (item.type === 'tiles') {
      return (
        <View style={[styles.tiles, { gap: GAP, marginBottom: GAP }]}>
          {item.items.map((media) => (
            <PickerTile
              key={media.id}
              media={media}
              size={tile}
              order={orderById.get(media.id) ?? 0}
              author={media.authorId === meId ? undefined : usersById[media.authorId]}
              onToggle={onToggle}
            />
          ))}
        </View>
      );
    }
    const { album, items } = item.group;
    const ids = items.map((media) => media.id);
    const allIn = ids.every((id) => orderById.has(id));
    const owner = usersById[album.ownerId];
    return (
      <View
        style={[styles.header, { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm, gap: spacing.sm }]}>
        <View style={styles.headerTexts}>
          <Text variant="headline" numberOfLines={1} accessibilityRole="header">
            {album.name}
          </Text>
          <View style={[styles.headerMeta, { gap: spacing.sm }]}>
            <VisibilityBadge visibility={album.visibility} sharedWithCount={album.sharedWith.length} />
            <Text variant="footnote" tone="secondary" numberOfLines={1} style={styles.flex}>
              {album.ownerId === meId
                ? t('montage.picker.yourAlbum')
                : t('montage.picker.albumOf', { de: dePrefix(owner?.name ?? '?'), name: owner?.name ?? '?' })}
            </Text>
          </View>
        </View>
        <Button
          title={allIn ? t('montage.picker.removeAll') : t('montage.picker.addAll')}
          variant="ghost"
          size="sm"
          onPress={() => onToggleAlbum(ids, !allIn)}
          disabled={!allIn && full}
          testID={`montage-pick-album-${album.id}`}
        />
      </View>
    );
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t('montage.picker.title')}
      padded={false}
      footer={
        <View style={{ gap: spacing.sm }}>
          <Text
            variant="footnote"
            tone={full ? 'warning' : 'secondary'}
            align="center"
            accessibilityLiveRegion="polite"
            testID="montage-picker-count">
            {full
              ? t('montage.picker.limit', { max: MAX_MONTAGE_MEDIA })
              : `${tn('montage.picker.selected', selectedIds.length)} · ${t('montage.form.counter', {
                  count: selectedIds.length,
                  max: MAX_MONTAGE_MEDIA,
                })}`}
          </Text>
          <Button title={t('montage.picker.done')} onPress={onClose} fullWidth size="lg" testID="montage-picker-done" />
        </View>
      }
      testID="montage-picker">
      {/* Hauteur fixe : dans une feuille, une liste sans hauteur s'écraserait à zéro. */}
      <FlatList
        data={rows}
        keyExtractor={(row) => row.key}
        renderItem={renderRow}
        extraData={orderById}
        showsVerticalScrollIndicator={false}
        style={{ height: Math.round(height * 0.56), backgroundColor: colors.surface }}
        ListFooterComponent={
          <View style={[styles.note, { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.sm }]}>
            <Icon name="information-circle-outline" size={16} tone="secondary" />
            <Text variant="footnote" tone="secondary" style={styles.flex}>
              {t('montage.picker.othersNote')}
            </Text>
          </View>
        }
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  tile: { overflow: 'hidden' },
  tiles: { flexDirection: 'row' },
  center: { alignItems: 'center', justifyContent: 'center' },
  corner: { position: 'absolute' },
  pill: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingLeft: 1 },
  check: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: { flexDirection: 'row', alignItems: 'center' },
  headerTexts: { flex: 1, minWidth: 0, gap: 4 },
  headerMeta: { flexDirection: 'row', alignItems: 'center' },
  note: { flexDirection: 'row', alignItems: 'flex-start' },
});
