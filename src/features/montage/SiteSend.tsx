import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { deviceTimeZone, formatDateTime } from '@/domain/dates';
import { Notice } from '@/features/share/Notice';
import { t, tn } from '@/i18n';
import { canUseSheet } from '@/services/photosSheet';
import { siteOnAndroid } from '@/services/webApp';
import { Button, Icon, ProgressBar, Text, useTheme } from '@/ui';

import type { SendStepProps } from './PhoneSend';

/**
 * Étape 1 sur le SITE : on prépare les médias, puis la feuille de partage du téléphone les range dans Photos. Deux boutons l'un
 * après l'autre, car Safari n'ouvre la feuille que juste après un toucher. Sans feuille (ordinateur), on le dit, sans bouton.
 */
export function SiteSend({ montage, count, noMedia, current, actions, onPick }: SendStepProps) {
  const { spacing } = useTheme();
  const [works] = useState(canUseSheet);
  const { busy, progress, sendOutcome } = actions;
  const ready = sendOutcome?.status === 'ready' ? sendOutcome : null;
  const preparing = busy === 'send';
  const sent = montage.exportedAt;

  if (!works) {
    return <Notice icon="phone-portrait-outline" lines={[t('montage.guide.send.unavailable')]} testID="montage-send-unavailable" />;
  }
  return (
    <>
      <Text variant="footnote" tone="secondary">
        {t(siteOnAndroid() ? 'montage.guide.send.explainAndroid' : 'montage.guide.send.explainSite')}
      </Text>
      {sent ? (
        <View style={[styles.line, { gap: spacing.xs + 2 }]} testID="montage-send-status">
          <Icon name="checkmark-circle" size={16} tone="success" />
          <Text variant="footnote" style={styles.flex}>
            {`${t('montage.guide.send.doneSite')} · ${t('montage.guide.send.sentOn', { date: formatDateTime(sent, deviceTimeZone()) })}`}
          </Text>
        </View>
      ) : null}
      {preparing ? (
        <View style={{ gap: spacing.xs }} testID="montage-send-progress">
          <Text variant="footnote" tone="secondary" accessibilityLiveRegion="polite">
            {progress
              ? t('montage.guide.send.preparingSite', { done: progress.done, total: progress.total })
              : t('montage.guide.send.preparing')}
          </Text>
          <ProgressBar value={progress && progress.total > 0 ? progress.done / progress.total : 0} height={6} />
        </View>
      ) : null}
      <Text variant="footnote" weight="semibold" testID="montage-capcut-chosen">
        {ready ? tn('montage.guide.send.ready', ready.files.length) : tn('montage.capcut.chosen', count)}
      </Text>
      {ready ? (
        <Button
          title={t('montage.guide.send.openSheet')}
          icon="share-outline"
          onPress={actions.openSheet}
          disabled={busy !== null}
          fullWidth
          testID="montage-open-sheet"
        />
      ) : null}
      <Button
        title={ready ? t('montage.guide.send.change') : t('montage.capcut.choose')}
        icon="images-outline"
        variant={ready ? 'ghost' : current ? 'primary' : 'tonal'}
        onPress={onPick}
        loading={preparing}
        disabled={noMedia || (busy !== null && !preparing)}
        fullWidth
        testID="montage-send-photos"
      />
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  line: { flexDirection: 'row', alignItems: 'flex-start' },
});
