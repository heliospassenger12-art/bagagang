import { useState } from 'react';
import { Platform, StyleSheet, View, type LayoutChangeEvent } from 'react-native';

import { clockDuration, fitFrame } from '@/domain/montage';
import type { Montage } from '@/domain/types';
import { useFilesArrival } from '@/features/common/useLocalFileUri';
import { missingFileText, useMissingFile } from '@/features/common/useSharedFiles';
import { t } from '@/i18n';
import { uriFor } from '@/services/files';
import { Button, Card, darkColors, Icon, Text, useTheme } from '@/ui';

import { MontageResultPlayer } from './MontageResultPlayer';

export interface MontageResultCardProps {
  montage: Montage;
  /** Prénom de l'auteur ; absent, c'est moi. */
  ownerName?: string;
  /** Une action est en cours : les boutons sont bloqués. */
  busy: boolean;
  /** Le partage est en cours de préparation (copie du fichier) : roue d'attente sur son bouton. */
  sharing?: boolean;
  /** L'enregistrement dans Photos est en cours. */
  saving?: boolean;
  onShare: () => void;
  onSave: () => void;
}

/** Hauteur maximale du lecteur : une vidéo verticale ne doit pas pousser les boutons hors de l'écran. */
const MAX_PLAYER_HEIGHT = 420;

/**
 * La vidéo terminée (rapportée de CapCut) : lecture, partage, enregistrement dans Photos. Tant qu'elle n'est pas sur cet
 * appareil, on dit où elle est, sans bouton. Un navigateur n'écrit pas dans Photos : la feuille de partage s'en charge.
 */
export function MontageResultCard({ montage, ownerName, busy, sharing, saving, onShare, onSave }: MontageResultCardProps) {
  useFilesArrival();
  const { spacing, radius } = useTheme();
  const missing = useMissingFile(montage.tripId, montage.resultFile);
  const site = Platform.OS === 'web';
  const [width, setWidth] = useState(0);
  const uri = uriFor(montage.resultFile);
  const duration = clockDuration(montage.resultDurationMs);
  const frame = fitFrame(montage.format, { width, height: MAX_PLAYER_HEIGHT });

  const onLayout = (event: LayoutChangeEvent) => setWidth(Math.round(event.nativeEvent.layout.width));

  return (
    <Card padding="md" testID="montage-result">
      <View style={{ gap: spacing.md }}>
        <View style={[styles.titleRow, { gap: spacing.sm }]}>
          <Icon name="checkmark-circle" size={20} tone="success" />
          <Text variant="headline" accessibilityRole="header" style={styles.flex}>
            {t('montage.detail.videoTitle')}
          </Text>
          {duration ? (
            <Text variant="subhead" tone="secondary" testID="montage-result-duration">
              {t('montage.detail.videoDuration', { duration })}
            </Text>
          ) : null}
        </View>

        {/* Fond toujours sombre derrière une vidéo, en clair comme en sombre (comme une salle de cinéma). */}
        <View
          onLayout={onLayout}
          style={[styles.stage, { backgroundColor: darkColors.background, borderRadius: radius.md, minHeight: 160 }]}>
          {uri && width > 0 ? (
            <MontageResultPlayer
              key={uri}
              uri={uri}
              width={frame.width}
              height={frame.height}
              testID="montage-result-video"
            />
          ) : !uri ? (
            <View style={[styles.missing, { gap: spacing.sm, padding: spacing.lg }]} testID="montage-result-missing">
              <Icon name="videocam-off-outline" size={32} color={darkColors.textSecondary} />
              <Text variant="footnote" align="center" style={{ color: darkColors.textSecondary }}>
                {missingFileText(missing, ownerName)}
              </Text>
            </View>
          ) : null}
        </View>

        {uri ? (
          <View style={{ gap: spacing.sm }}>
            <Button
              title={t('montage.detail.share')}
              icon="share-outline"
              onPress={onShare}
              loading={sharing}
              disabled={busy && !sharing}
              fullWidth
              testID="montage-share-video"
            />
            {site ? (
              <Text variant="footnote" tone="secondary" testID="montage-keep-hint">
                {t('montage.detail.keepHint')}
              </Text>
            ) : (
              <Button
                title={t('montage.detail.saveToPhotos')}
                icon="download-outline"
                variant="tonal"
                onPress={onSave}
                loading={saving}
                disabled={busy && !saving}
                fullWidth
                testID="montage-save-video"
              />
            )}
            {site && !ownerName && montage.visibility !== 'private' ? (
              <Text variant="footnote" tone="secondary" testID="montage-result-stays">
                {t('montage.detail.videoStays')}
              </Text>
            ) : null}
          </View>
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center' },
  stage: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  missing: { alignItems: 'center', justifyContent: 'center' },
});
