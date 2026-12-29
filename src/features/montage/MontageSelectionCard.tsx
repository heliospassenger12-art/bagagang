import { Image } from 'expo-image';
import { ScrollView, StyleSheet, View } from 'react-native';

import type { MontageMedia } from '@/domain/montage';
import type { Montage } from '@/domain/types';
import { previewFile } from '@/features/albums/albumModel';
import { Notice } from '@/features/share/Notice';
import { useFilesArrival } from '@/features/common/useLocalFileUri';
import { t, tn } from '@/i18n';
import { uriFor } from '@/services/files';
import { Button, Card, Icon, Text, useTheme } from '@/ui';

import { kindsSummary, selectionSummary } from './montageText';

export interface MontageSelectionCardProps {
  /** Ce que l'identité affichée a le droit de voir de la sélection (jamais plus). */
  selection: MontageMedia;
  /** Le montage (pour la durée du film, réglages compris). */
  montage?: Pick<Montage, 'title' | 'intro' | 'mediaIds' | 'edit'>;
  /** L'identité affichée est l'auteur du montage. */
  isOwner: boolean;
  /** Bouton « Lancer le film » dans la carte (facultatif : la fiche a sa propre carte du film). */
  onPreview?: () => void;
  /** Ouvre le formulaire (auteur seulement). */
  onEdit: () => void;
}

const THUMB = 64;

/**
 * « La sélection » sur la fiche d'un montage : résumé, bande de vignettes dans l'ordre du film et
 * bouton « Aperçu animé ». Pour un montage partagé, chacun n'y voit que les médias des albums
 * partagés avec lui ; rien n'est dit des autres.
 */
export function MontageSelectionCard({ selection, montage, isOwner, onPreview, onEdit }: MontageSelectionCardProps) {
  useFilesArrival();
  const { colors, spacing, radius } = useTheme();
  const { items, unavailable } = selection;
  const kinds = kindsSummary(items);

  return (
    <Card padding="md" testID="montage-selection">
      <View style={{ gap: spacing.md }}>
        <View style={{ gap: 2 }}>
          <Text variant="headline" accessibilityRole="header">
            {t('montage.detail.selectionTitle')}
          </Text>
          <Text variant="subhead" tone="secondary" testID="montage-selection-summary">
            {items.length > 0 && kinds ? `${selectionSummary(items, montage)} · ${kinds}` : selectionSummary(items, montage)}
          </Text>
        </View>

        {items.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: spacing.sm }}
            testID="montage-selection-strip">
            {items.map((media, index) => {
              const uri = uriFor(previewFile(media));
              return (
                <View
                  key={media.id}
                  style={[styles.thumb, { borderRadius: radius.sm, backgroundColor: colors.surfaceAlt }]}
                  testID={`montage-selection-item-${index}`}>
                  {uri ? (
                    <Image
                      source={{ uri }}
                      contentFit="cover"
                      cachePolicy="memory-disk"
                      recyclingKey={media.id}
                      style={StyleSheet.absoluteFill}
                    />
                  ) : (
                    <Icon name="videocam" size={24} tone="tertiary" />
                  )}
                  <View style={[styles.number, { backgroundColor: colors.overlay }]}>
                    <Text variant="caption" weight="semibold" maxFontSizeMultiplier={1.2} style={{ color: colors.onMedia }}>
                      {index + 1}
                    </Text>
                  </View>
                  {media.kind === 'video' ? (
                    <View style={[styles.play, { backgroundColor: colors.overlay }]}>
                      <Icon name="play" size={10} color={colors.onMedia} />
                    </View>
                  ) : null}
                </View>
              );
            })}
          </ScrollView>
        ) : (
          <Text variant="footnote" tone="secondary" testID="montage-selection-empty">
            {isOwner ? t('montage.detail.selectionEmptyOwner') : t('montage.detail.selectionNoneVisible')}
          </Text>
        )}

        {isOwner && unavailable > 0 ? (
          <Notice
            icon="alert-circle-outline"
            tone="warning"
            lines={[tn('montage.count.unavailable', unavailable)]}
            testID="montage-selection-unavailable"
          />
        ) : null}

        {items.length > 0 && onPreview ? (
          <View style={{ gap: spacing.xs + 2 }}>
            <Button
              title={t('montage.detail.preview')}
              icon="play-circle-outline"
              variant={isOwner ? 'tonal' : 'primary'}
              onPress={onPreview}
              fullWidth
              testID="montage-preview-open"
            />
            <Text variant="footnote" tone="secondary">
              {t('montage.detail.previewNote')}
            </Text>
          </View>
        ) : null}

        {isOwner ? (
          <Button
            title={items.length > 0 ? t('montage.detail.editSelection') : t('montage.detail.chooseMedia')}
            icon="images-outline"
            variant={items.length > 0 ? 'ghost' : 'primary'}
            onPress={onEdit}
            fullWidth
            testID="montage-edit-selection"
          />
        ) : items.length > 0 ? (
          <View style={[styles.note, { gap: spacing.xs + 2 }]}>
            <Icon name="eye-outline" size={16} tone="secondary" />
            <Text variant="footnote" tone="secondary" style={styles.flex} testID="montage-viewer-note">
              {t('montage.detail.viewerNote')}
            </Text>
          </View>
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  thumb: { width: THUMB, height: THUMB, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  number: {
    position: 'absolute',
    top: 4,
    left: 4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  play: {
    position: 'absolute',
    right: 4,
    bottom: 4,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 1,
  },
  note: { flexDirection: 'row', alignItems: 'flex-start' },
});
