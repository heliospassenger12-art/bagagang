import { Image } from 'expo-image';
import { ScrollView, StyleSheet, View } from 'react-native';

import { clockDuration } from '@/domain/montage';
import { clipFor } from '@/domain/montageEdit';
import type { ID, MediaItem, MontageEdit } from '@/domain/types';
import { previewFile } from '@/features/albums/albumModel';
import { useFilesArrival } from '@/features/common/useLocalFileUri';
import { t } from '@/i18n';
import { uriFor } from '@/services/files';
import { Icon, PressableScale, Text, useTheme } from '@/ui';

import { mediaKindLabel } from '../montageText';
import { secondsLabel, TRANSITION_ICONS } from './studioText';

export interface TimelineStripProps {
  items: readonly MediaItem[];
  edit: MontageEdit;
  onOpen: (mediaId: ID) => void;
}

const WIDTH = 78;
const HEIGHT = 104;

/** La « pellicule » du film : chaque média dans l'ordre, avec sa durée, sa transition et sa légende. */
export function TimelineStrip({ items, edit, onOpen }: TimelineStripProps) {
  useFilesArrival();
  const { colors, spacing, radius } = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: spacing.sm, paddingVertical: 2 }}
      testID="montage-timeline">
      {items.map((media, index) => {
        const clip = clipFor(edit, media.id);
        const uri = uriFor(previewFile(media));
        const video = media.kind === 'video';
        const duration = video ? clockDuration(media.durationMs) : secondsLabel(clip.durationMs ?? edit.photoDurationMs);
        const transition = clip.transition ?? edit.transition;
        const custom = clip.durationMs !== null || clip.transition !== null;
        return (
          <PressableScale
            key={media.id}
            onPress={() => onOpen(media.id)}
            haptic="light"
            accessibilityRole="button"
            accessibilityLabel={t('montage.studio.clip.tileA11y', {
              index: index + 1,
              kind: mediaKindLabel(media),
              caption: clip.caption ? t('montage.studio.clip.captionA11y', { caption: clip.caption }) : '',
            })}
            testID={`montage-clip-${index + 1}`}
            style={{ width: WIDTH, gap: spacing.xs }}>
            <View
              style={[
                styles.thumb,
                { borderRadius: radius.md, backgroundColor: colors.surfaceAlt, borderColor: custom ? colors.primary : colors.border },
              ]}>
              {uri ? <Image source={{ uri }} contentFit="cover" recyclingKey={media.id} style={StyleSheet.absoluteFill} /> : null}
              <View style={[styles.index, { backgroundColor: colors.overlay }]}>
                <Text variant="caption" weight="bold" maxFontSizeMultiplier={1.2} style={{ color: colors.onMedia }}>
                  {index + 1}
                </Text>
              </View>
              <View style={[styles.transition, { backgroundColor: colors.overlay }]}>
                <Icon name={TRANSITION_ICONS[transition]} size={12} color={colors.onMedia} />
              </View>
              {clip.caption ? (
                <View style={[styles.caption, { backgroundColor: colors.overlay }]}>
                  <Icon name="text" size={11} color={colors.onMedia} />
                </View>
              ) : null}
              {video ? (
                <View style={[styles.play, { backgroundColor: colors.overlay }]}>
                  <Icon name="play" size={14} color={colors.onMedia} />
                </View>
              ) : null}
            </View>
            <Text variant="caption" tone={custom ? 'primary' : 'secondary'} align="center" numberOfLines={1}>
              {duration}
            </Text>
          </PressableScale>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  thumb: { width: WIDTH, height: HEIGHT, overflow: 'hidden', borderWidth: 2 },
  index: { position: 'absolute', top: 4, left: 4, minWidth: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  transition: { position: 'absolute', top: 4, right: 4, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  caption: { position: 'absolute', bottom: 4, right: 4, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  play: { position: 'absolute', bottom: 4, left: 4, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
});
