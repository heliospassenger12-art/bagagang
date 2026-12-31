import { Image } from 'expo-image';
import { memo, useMemo } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import type { MontageCandidateGroup } from '@/domain/montage';
import { allIdsOf, toggleGroup } from '@/domain/montageEdit';
import type { ID, MediaItem, User } from '@/domain/types';
import { previewFile } from '@/features/albums/albumModel';
import { useFilesArrival } from '@/features/common/useLocalFileUri';
import { t, tn } from '@/i18n';
import { haptics } from '@/services/haptics';
import { uriFor } from '@/services/files';
import { a11yState, Button, Chip, Icon, Sheet, SwitchRow, Text, useTheme, VisibilityBadge } from '@/ui';

import { dePrefix, mediaKindLabel } from './montageText';

export interface CapCutPickerSheetProps {
  visible: boolean;
  onClose: () => void;
  /** Tous les albums du voyage que l'auteur voit, avec les médias qu'il peut diffuser. */
  groups: readonly MontageCandidateGroup[];
  selected: readonly ID[];
  onChange: (ids: ID[]) => void;
  /** Ce que cet appareil envoie d'un coup. */
  max: number;
  sendLabel: string;
  /** Médias déjà dans le film (leur accord a déjà été donné). */
  montageIds: readonly ID[];
  meId: ID;
  usersById: Record<ID, User>;
  consent: boolean;
  onConsent: (value: boolean) => void;
  onUseMontage: () => void;
  onSend: () => void;
}

const COLUMNS = 4;
const GAP = 3;

interface TileProps {
  media: MediaItem;
  size: number;
  order: number;
  onToggle: (id: ID) => void;
}

/** Vignette à cocher ; le numéro est la place du média dans l'album envoyé à Photos. */
const Tile = memo(function Tile({ media, size, order, onToggle }: TileProps) {
  useFilesArrival();
  const { colors, spacing } = useTheme();
  const selected = order > 0;
  const uri = uriFor(previewFile(media));
  return (
    <Pressable
      onPress={() => onToggle(media.id)}
      accessibilityRole="checkbox"
      accessibilityLabel={
        selected
          ? t('montage.picker.tileSelected', { kind: mediaKindLabel(media), index: order })
          : t('montage.picker.tileIdle', { kind: mediaKindLabel(media) })
      }
      {...a11yState({ checked: selected })}
      testID={`montage-capcut-pick-${media.id}`}
      style={[styles.tile, { width: size, height: size, backgroundColor: colors.surfaceAlt }]}>
      {uri ? (
        <Image source={{ uri }} contentFit="cover" recyclingKey={media.id} style={StyleSheet.absoluteFill} />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.center]}>
          <Icon name="videocam" size={24} tone="tertiary" />
        </View>
      )}
      {selected ? <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]} /> : null}
      {media.kind === 'video' ? (
        <View style={[styles.corner, styles.pill, { left: spacing.xs, bottom: spacing.xs, backgroundColor: colors.overlay }]}>
          <Icon name="play" size={11} color={colors.onMedia} />
        </View>
      ) : null}
      <View
        style={[
          styles.corner,
          styles.check,
          { top: spacing.xs, right: spacing.xs, backgroundColor: selected ? colors.primary : colors.scrim, borderColor: colors.onMedia },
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
 * Export vers CapCut : sélection LIBRE de tous les médias voulus, dans tous les albums du voyage
 * (tout sélectionner, tout désélectionner, album par album). Les médias d'autres participants
 * demandent la case d'accord, comme pour le film.
 */
export function CapCutPickerSheet({
  visible,
  onClose,
  groups,
  selected,
  onChange,
  max,
  sendLabel,
  montageIds,
  meId,
  usersById,
  consent,
  onConsent,
  onUseMontage,
  onSend,
}: CapCutPickerSheetProps) {
  const { spacing } = useTheme();
  const { width } = useWindowDimensions();
  const size = Math.floor((Math.min(width, 640) - spacing.lg * 2 - GAP * (COLUMNS - 1)) / COLUMNS);
  const orderOf = useMemo(() => new Map(selected.map((id, index) => [id, index + 1])), [selected]);
  const all = useMemo(() => allIdsOf(groups, max), [groups, max]);
  const authorOf = useMemo(() => {
    const map = new Map<ID, ID>();
    for (const group of groups) for (const item of group.items) map.set(item.id, item.authorId);
    return map;
  }, [groups]);
  const known = useMemo(() => new Set(montageIds), [montageIds]);
  const needsConsent = selected.some((id) => authorOf.get(id) !== meId && !known.has(id));

  const toggle = (id: ID) => {
    haptics.selection();
    onChange(orderOf.has(id) ? selected.filter((other) => other !== id) : toggleGroup(selected, [id], true, max));
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t('montage.capcut.sheetTitle')}
      scroll
      footer={
        <View style={{ gap: spacing.sm }}>
          {needsConsent ? (
            <SwitchRow
              icon="hand-left-outline"
              label={t('montage.capcut.consent')}
              value={consent}
              onValueChange={onConsent}
              testID="montage-capcut-consent"
            />
          ) : null}
          <Button
            title={`${sendLabel} (${selected.length})`}
            icon="images-outline"
            onPress={onSend}
            disabled={selected.length === 0 || (needsConsent && !consent)}
            fullWidth
            size="lg"
            testID="montage-capcut-send"
          />
        </View>
      }
      testID="montage-capcut-sheet">
      <View style={{ gap: spacing.lg, paddingBottom: spacing.md }}>
        <Text variant="footnote" tone="secondary">
          {t('montage.capcut.sheetHint')}
        </Text>
        <View style={[styles.wrap, { gap: spacing.sm }]}>
          <Chip
            label={t('montage.capcut.selectAll')}
            selected={selected.length === all.length && all.length > 0}
            onPress={() => onChange(all)}
            testID="montage-capcut-all"
          />
          <Chip
            label={t('montage.capcut.selectNone')}
            onPress={() => onChange([])}
            disabled={selected.length === 0}
            testID="montage-capcut-none"
          />
          <Chip label={t('montage.capcut.useMontage')} icon="film-outline" onPress={onUseMontage} testID="montage-capcut-film" />
        </View>
        <Text variant="subhead" weight="semibold" testID="montage-capcut-count">
          {tn('montage.capcut.chosen', selected.length)} · {t('montage.capcut.count', { count: selected.length, total: all.length })}
        </Text>
        {selected.length >= max ? (
          <Text variant="footnote" tone="warning">
            {t('montage.capcut.limit', { max })}
          </Text>
        ) : null}
        {groups.map((group) => {
          const ids = group.items.map((item) => item.id);
          const full = ids.every((id) => orderOf.has(id));
          const owner = usersById[group.album.ownerId];
          return (
            <View key={group.album.id} style={{ gap: spacing.sm }} testID={`montage-capcut-album-${group.album.id}`}>
              <View style={[styles.albumHead, { gap: spacing.sm }]}>
                <View style={[styles.flex, { gap: 2 }]}>
                  <Text variant="headline" numberOfLines={2}>
                    {group.album.name}
                  </Text>
                  <View style={[styles.wrap, { gap: spacing.xs + 2 }]}>
                    <VisibilityBadge visibility={group.album.visibility} sharedWithCount={group.album.sharedWith.length} />
                    <Text variant="footnote" tone="secondary">
                      {group.album.ownerId === meId
                        ? t('montage.picker.yourAlbum')
                        : t('montage.picker.albumOf', { de: dePrefix(owner?.name ?? '?'), name: owner?.name ?? '?' })}
                    </Text>
                  </View>
                </View>
                <Button
                  title={full ? t('montage.capcut.albumNone') : t('montage.capcut.albumAll')}
                  variant={full ? 'ghost' : 'tonal'}
                  size="sm"
                  onPress={() => onChange(toggleGroup(selected, ids, !full, max))}
                  testID={`montage-capcut-album-toggle-${group.album.id}`}
                />
              </View>
              <View style={[styles.grid, { gap: GAP }]}>
                {group.items.map((media) => (
                  <Tile key={media.id} media={media} size={size} order={orderOf.get(media.id) ?? 0} onToggle={toggle} />
                ))}
              </View>
            </View>
          );
        })}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  flex: { flex: 1 },
  albumHead: { flexDirection: 'row', alignItems: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  tile: { overflow: 'hidden' },
  center: { alignItems: 'center', justifyContent: 'center' },
  corner: { position: 'absolute' },
  pill: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  check: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
});
