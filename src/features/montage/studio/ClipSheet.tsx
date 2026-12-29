import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { CAPTION_MAX, clipFor, PHOTO_DURATIONS } from '@/domain/montageEdit';
import type { ID, MediaItem, MontageClipEdit, MontageEdit } from '@/domain/types';
import { previewFile } from '@/features/albums/albumModel';
import { useFilesArrival } from '@/features/common/useLocalFileUri';
import { t } from '@/i18n';
import { uriFor } from '@/services/files';
import { Button, Chip, Sheet, Text, TextField, useTheme } from '@/ui';

import { secondsLabel } from './studioText';
import { TransitionPicker } from './TransitionPicker';

export interface ClipSheetProps {
  visible: boolean;
  onClose: () => void;
  media: MediaItem | undefined;
  /** Place du média dans le film (0 = le premier). */
  index: number;
  count: number;
  edit: MontageEdit;
  onChange: (mediaId: ID, patch: Partial<MontageClipEdit>) => void;
  onMove: (from: number, to: number) => void;
}

/** Réglages d'un média du film : légende, durée à l'écran, transition, place dans le film. */
export function ClipSheet({ visible, onClose, media, index, count, edit, onChange, onMove }: ClipSheetProps) {
  useFilesArrival();
  const { colors, spacing, radius } = useTheme();
  const clip = media ? clipFor(edit, media.id) : null;
  const uri = media ? uriFor(previewFile(media)) : null;

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t('montage.studio.clip.title', { index: index + 1 })}
      scroll
      footer={<Button title={t('montage.studio.clip.done')} onPress={onClose} fullWidth testID="montage-clip-done" />}
      testID="montage-clip-sheet">
      {media && clip ? (
        <View style={{ gap: spacing.lg, paddingBottom: spacing.md }}>
          <View style={[styles.head, { gap: spacing.md }]}>
            <View style={[styles.thumb, { borderRadius: radius.md, backgroundColor: colors.surfaceAlt }]}>
              {uri ? <Image source={{ uri }} contentFit="cover" style={StyleSheet.absoluteFill} /> : null}
            </View>
            <View style={[styles.flex, { gap: spacing.sm }]}>
              <Button
                title={t('montage.studio.clip.moveLeft')}
                icon="arrow-back"
                variant="tonal"
                size="sm"
                onPress={() => onMove(index, index - 1)}
                disabled={index === 0}
                testID="montage-clip-left"
              />
              <Button
                title={t('montage.studio.clip.moveRight')}
                icon="arrow-forward"
                variant="tonal"
                size="sm"
                onPress={() => onMove(index, index + 1)}
                disabled={index >= count - 1}
                testID="montage-clip-right"
              />
            </View>
          </View>

          <TextField
            label={t('montage.studio.clip.caption')}
            placeholder={t('montage.studio.clip.captionPlaceholder')}
            value={clip.caption}
            onChangeText={(caption) => onChange(media.id, { caption })}
            maxLength={CAPTION_MAX}
            returnKeyType="done"
            testID="montage-clip-caption"
          />

          <View style={{ gap: spacing.sm }}>
            <Text variant="subhead" weight="semibold">
              {t('montage.studio.clip.duration')}
            </Text>
            {media.kind === 'video' ? (
              <Text variant="footnote" tone="secondary">
                {t('montage.studio.clip.videoDuration')}
              </Text>
            ) : (
              <View style={[styles.wrap, { gap: spacing.sm }]}>
                <Chip
                  label={t('montage.studio.clip.durationDefault', { value: secondsLabel(edit.photoDurationMs).replace(/\s*s$/, '') })}
                  selected={clip.durationMs === null}
                  onPress={() => onChange(media.id, { durationMs: null })}
                  testID="montage-clip-duration-default"
                />
                {PHOTO_DURATIONS.map((ms) => (
                  <Chip
                    key={ms}
                    label={secondsLabel(ms)}
                    selected={clip.durationMs === ms}
                    onPress={() => onChange(media.id, { durationMs: ms })}
                    testID={`montage-clip-duration-${ms}`}
                  />
                ))}
              </View>
            )}
          </View>

          <View style={{ gap: spacing.sm }}>
            <Text variant="subhead" weight="semibold">
              {t('montage.studio.clip.transition')}
            </Text>
            <TransitionPicker
              value={clip.transition}
              onChange={(transition) => onChange(media.id, { transition })}
              defaultLabel={t('montage.studio.clip.transitionDefault')}
              testIDPrefix="montage-clip-transition"
            />
          </View>
        </View>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center' },
  thumb: { width: 84, height: 112, overflow: 'hidden' },
  flex: { flex: 1 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
});
