import { StyleSheet, View } from 'react-native';

import { deviceTimeZone, formatDateTime } from '@/domain/dates';
import type { Montage } from '@/domain/types';
import { t, tn } from '@/i18n';
import { Button, Icon, ProgressBar, Text, useTheme } from '@/ui';

import type { MontageActions } from './useMontageActions';

export interface SendStepProps {
  montage: Montage;
  /** Album « BagaGang – titre » que l'app crée dans Photos (téléphone). */
  plannedAlbum: string;
  /** Médias choisis pour CapCut. */
  count: number;
  noMedia: boolean;
  /** C'est l'étape à faire maintenant : son bouton ressort. */
  current: boolean;
  actions: MontageActions;
  /** Ouvre le choix des médias. */
  onPick: () => void;
}

/** Étape 1 sur le téléphone : l'app crée un album dans Photos et y range la sélection. (Sur le site : `SiteSend`.) */
export function PhoneSend({ montage, plannedAlbum, count, noMedia, current, actions, onPick }: SendStepProps) {
  const { spacing } = useTheme();
  const { busy, progress } = actions;
  const sending = busy === 'send';
  const sent = montage.exportedAt;

  return (
    <>
      <Text variant="footnote" tone="secondary">
        {t('montage.guide.send.explain', { album: plannedAlbum })}
      </Text>
      {sent ? (
        <View style={[styles.line, { gap: spacing.xs + 2 }]} testID="montage-send-status">
          <Icon name="checkmark-circle" size={16} tone="success" />
          <Text variant="footnote" style={styles.flex}>
            {montage.exportAlbumName
              ? t('montage.guide.send.doneAlbum', { album: montage.exportAlbumName })
              : t('montage.guide.send.doneLibrary')}
            {` · ${t('montage.guide.send.sentOn', { date: formatDateTime(sent, deviceTimeZone()) })}`}
          </Text>
        </View>
      ) : (
        <Text variant="footnote" tone="secondary">
          {t('montage.guide.send.permissionHint')}
        </Text>
      )}
      {sending ? (
        <View style={{ gap: spacing.xs }} testID="montage-send-progress">
          <Text variant="footnote" tone="secondary" accessibilityLiveRegion="polite">
            {progress
              ? t('montage.guide.send.sending', { done: progress.done, total: progress.total })
              : t('montage.guide.send.preparing')}
          </Text>
          <ProgressBar value={progress && progress.total > 0 ? progress.done / progress.total : 0} height={6} />
        </View>
      ) : null}
      <Text variant="footnote" weight="semibold" testID="montage-capcut-chosen">
        {tn('montage.capcut.chosen', count)}
      </Text>
      <Button
        title={sent ? t('montage.guide.send.again') : t('montage.guide.send.button')}
        icon="images-outline"
        variant={current ? 'primary' : 'tonal'}
        onPress={onPick}
        loading={sending}
        disabled={noMedia || (busy !== null && !sending)}
        fullWidth
        testID="montage-send-photos"
      />
      {sent && !sending && !noMedia ? (
        <Text variant="footnote" tone="secondary">
          {t('montage.guide.send.again2')}
        </Text>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  line: { flexDirection: 'row', alignItems: 'flex-start' },
});
