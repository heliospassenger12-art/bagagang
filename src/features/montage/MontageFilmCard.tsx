import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import { clockDuration } from '@/domain/montage';
import type { MontageEdit, MediaItem } from '@/domain/types';
import { previewFile } from '@/features/albums/albumModel';
import { useFilesArrival } from '@/features/common/useLocalFileUri';
import { SoonRow } from '@/features/share/SoonRow';
import { t } from '@/i18n';
import { uriFor } from '@/services/files';
import { Button, Card, Chip, Divider, Icon, PressableScale, Text, useTheme } from '@/ui';

import { musicName, STYLE_ICONS, styleName, transitionName, TRANSITION_ICONS } from './studio/studioText';

export interface MontageFilmCardProps {
  /** Premier média que l'identité affichée a le droit de voir (jamais un autre). */
  cover: MediaItem | undefined;
  edit: MontageEdit;
  durationMs: number;
  /** Rien à jouer (aucun média visible). */
  empty: boolean;
  isOwner: boolean;
  onPlay: () => void;
  onStudio: () => void;
}

const COVER_HEIGHT = 196;

/**
 * « Votre film » : le montage se joue DANS BagaGang. Grande image avec bouton lecture, rappel du
 * style, de la musique et de la transition ; l'auteur peut tout régler. L'enregistrer en vidéo n'est
 * pas possible aujourd'hui (Safari ne sait pas le faire sans défaut, voir la fiche `cartes-films`) :
 * « Bientôt », sans date, et le chemin qui marche déjà.
 */
export function MontageFilmCard({ cover, edit, durationMs, empty, isOwner, onPlay, onStudio }: MontageFilmCardProps) {
  useFilesArrival();
  const { colors, spacing, radius } = useTheme();
  const uri = cover ? uriFor(previewFile(cover)) : null;
  const duration = clockDuration(durationMs);

  return (
    <Card padding="none" testID="montage-film">
      <PressableScale
        onPress={onPlay}
        disabled={empty}
        haptic="light"
        scaleTo={0.98}
        accessibilityRole="button"
        accessibilityLabel={duration ? `${t('montage.detail.preview')}, ${duration}` : t('montage.detail.preview')}
        testID="montage-play"
        style={[styles.cover, { height: COVER_HEIGHT, backgroundColor: colors.inverseSurface, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg }]}>
        {uri ? <Image source={{ uri }} contentFit="cover" style={StyleSheet.absoluteFill} /> : null}
        <LinearGradient colors={[colors.scrim, colors.overlay]} style={StyleSheet.absoluteFill} />
        <View style={[styles.center, { gap: spacing.sm }]}>
          <View style={[styles.play, { backgroundColor: colors.primary }]}>
            <Icon name="play" size={34} color={colors.onPrimary} />
          </View>
          <Text variant="headline" style={{ color: colors.onMedia }}>
            {t('montage.detail.preview')}
          </Text>
        </View>
        {duration ? (
          <View style={[styles.duration, { backgroundColor: colors.overlay, borderRadius: radius.pill }]}>
            <Icon name="time-outline" size={13} color={colors.onMedia} />
            <Text variant="caption" weight="semibold" style={{ color: colors.onMedia }} testID="montage-film-duration">
              {duration}
            </Text>
          </View>
        ) : null}
      </PressableScale>
      <View style={{ padding: spacing.md, gap: spacing.md }}>
        <View style={[styles.wrap, { gap: spacing.sm }]}>
          <Chip label={styleName(edit.styleId)} icon={edit.styleId ? STYLE_ICONS[edit.styleId] : 'options-outline'} testID="montage-film-style" />
          <Chip label={musicName(edit.musicId)} icon={edit.musicId ? 'musical-notes-outline' : 'volume-mute-outline'} testID="montage-film-music" />
          <Chip label={transitionName(edit.transition)} icon={TRANSITION_ICONS[edit.transition]} testID="montage-film-transition" />
        </View>
        <Text variant="footnote" tone="secondary">
          {t('montage.detail.previewNote')}
        </Text>
        {isOwner ? (
          <Button
            title={t('montage.studio.title')}
            icon="color-wand-outline"
            variant="tonal"
            onPress={onStudio}
            fullWidth
            testID="montage-studio-open"
          />
        ) : null}
      </View>
      {isOwner && !empty ? (
        <>
          <Divider />
          <SoonRow
            icon="download-outline"
            title={t('montage.detail.saveSoon')}
            description={t('montage.detail.saveSoonWhy')}
            testID="montage-save-soon"
          />
        </>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  cover: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  center: { alignItems: 'center' },
  play: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', paddingLeft: 4 },
  duration: { position: 'absolute', right: 12, bottom: 12, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
});
