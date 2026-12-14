import { Platform, StyleSheet, View } from 'react-native';

import { deviceTimeZone, formatDateTime } from '@/domain/dates';
import { clockDuration, guideSteps, photosAlbumName, titleCardText } from '@/domain/montage';
import type { Montage } from '@/domain/types';
import { Notice } from '@/features/share/Notice';
import { t, tn } from '@/i18n';
import type { SendToPhotosOutcome } from '@/services/montage';
import { Button, Card, Icon, ProgressBar, Text, useTheme, type IconName, type Tone } from '@/ui';

import { CapCutPath } from './CapCutPath';
import { MontageGuideStep } from './MontageGuideStep';
import type { MontageActions } from './useMontageActions';

export interface MontageGuideCardProps {
  montage: Montage;
  /** Nombre de médias de la sélection que l'auteur peut envoyer hors de l'app. */
  sendable: number;
  actions: MontageActions;
}

interface OutcomeNotice {
  icon: IconName;
  tone: Tone;
  lines: string[];
}

/** Phrases qui expliquent le résultat du dernier envoi vers Photos. */
function describeOutcome(outcome: SendToPhotosOutcome): OutcomeNotice {
  const extras = (failed: number, skipped: number) => [
    ...(failed > 0 ? [tn('montage.count.failed', failed)] : []),
    ...(skipped > 0 ? [tn('montage.count.skipped', skipped)] : []),
  ];
  switch (outcome.status) {
    case 'album':
      return {
        icon: 'checkmark-circle-outline',
        tone: 'success',
        lines: [
          tn('montage.guide.send.resultAlbum', outcome.saved, { album: outcome.albumName }),
          ...extras(outcome.failed, outcome.skipped),
        ],
      };
    case 'library':
      return {
        icon: 'information-circle-outline',
        tone: 'warning',
        lines: [tn('montage.guide.send.resultLibrary', outcome.saved), ...extras(outcome.failed, outcome.skipped)],
      };
    case 'denied':
      return { icon: 'lock-closed-outline', tone: 'danger', lines: [t('montage.guide.send.denied')] };
    case 'unavailable':
      return {
        icon: 'phone-portrait-outline',
        tone: 'neutral',
        lines: [
          Platform.OS === 'web' ? t('montage.guide.send.unavailable') : t('montage.guide.send.unavailableDevice'),
        ],
      };
    case 'empty':
      return { icon: 'images-outline', tone: 'warning', lines: [t('montage.guide.send.empty')] };
    default:
      return { icon: 'alert-circle-outline', tone: 'danger', lines: [t('montage.guide.send.failed')] };
  }
}

/**
 * « Monter dans CapCut », en trois étapes visibles avec leur état. CapCut ne reçoit rien
 * directement d'une autre app : la sélection passe par un album de l'app Photos, puis la vidéo
 * exportée revient ici. Carte réservée à l'auteur du montage.
 */
export function MontageGuideCard({ montage, sendable, actions }: MontageGuideCardProps) {
  const { spacing } = useTheme();
  const steps = guideSteps(montage);
  const { busy, progress, sendOutcome, capcutIssue } = actions;
  const sending = busy === 'send';
  const importing = busy === 'import';

  const plannedAlbum = photosAlbumName(montage.title);
  const sent = !!montage.exportedAt;
  // Après un envoi sans album dédié, les médias sont dans « Récents ».
  const albumForCapCut = sent ? (montage.exportAlbumName ?? null) : plannedAlbum;
  const outcome = sendOutcome ? describeOutcome(sendOutcome) : null;
  const titleText = titleCardText(montage);
  const duration = clockDuration(montage.resultDurationMs);

  return (
    <Card padding="md" testID="montage-guide">
      <View style={{ gap: spacing.lg }}>
        <View style={{ gap: spacing.xs }}>
          <View style={[styles.titleRow, { gap: spacing.sm }]}>
            <Icon name="cut-outline" size={20} tone="primary" />
            <Text variant="headline" accessibilityRole="header" style={styles.flex}>
              {t('montage.guide.title')}
            </Text>
          </View>
          <Text variant="footnote" tone="secondary">
            {t('montage.guide.intro')}
          </Text>
        </View>

        <View>
          {/* --- a. Envoyer la sélection dans Photos ---------------------------------------- */}
          <MontageGuideStep index={1} title={t('montage.guide.send.title')} state={steps.send} testID="montage-step-send">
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
                  {montage.exportedAt
                    ? ` · ${t('montage.guide.send.sentOn', { date: formatDateTime(montage.exportedAt, deviceTimeZone()) })}`
                    : ''}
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
            <Button
              title={sent ? t('montage.guide.send.again') : t('montage.guide.send.button')}
              icon="images-outline"
              variant={steps.send === 'current' ? 'primary' : 'tonal'}
              onPress={actions.sendToPhotos}
              loading={sending}
              disabled={sendable === 0 || (busy !== null && !sending)}
              fullWidth
              testID="montage-send-photos"
            />
            {sendable === 0 ? (
              <Text variant="footnote" tone="secondary" testID="montage-send-empty">
                {t('montage.guide.send.empty')}
              </Text>
            ) : sent && !sending ? (
              <Text variant="footnote" tone="secondary">
                {t('montage.guide.send.again2')}
              </Text>
            ) : null}
            {outcome && !sending ? (
              <Notice icon={outcome.icon} tone={outcome.tone} lines={outcome.lines} testID="montage-send-outcome" />
            ) : null}
          </MontageGuideStep>

          {/* --- b. Ouvrir CapCut -------------------------------------------------------------- */}
          <MontageGuideStep
            index={2}
            title={t('montage.guide.capcut.title')}
            state={steps.capcut}
            testID="montage-step-capcut">
            <Text variant="footnote" tone="secondary">
              {t('montage.guide.capcut.explain')}
            </Text>
            <CapCutPath albumName={albumForCapCut} />
            {albumForCapCut ? null : (
              <Text variant="footnote" tone="secondary">
                {t('montage.guide.capcut.recentsHint')}
              </Text>
            )}
            {steps.capcut === 'todo' ? (
              <Text variant="footnote" tone="secondary" testID="montage-capcut-send-first">
                {t('montage.guide.capcut.sendFirst')}
              </Text>
            ) : null}
            <Button
              title={t('montage.guide.capcut.button')}
              icon="open-outline"
              variant={steps.capcut === 'current' ? 'primary' : 'secondary'}
              onPress={actions.openCapCutApp}
              fullWidth
              testID="montage-open-capcut"
            />
            {capcutIssue === 'not-opened' ? (
              <View style={{ gap: spacing.sm }} testID="montage-capcut-missing">
                <Notice icon="alert-circle-outline" tone="warning" lines={[t('montage.guide.capcut.notOpened')]} />
                <Button
                  title={t('montage.guide.capcut.store')}
                  icon="download-outline"
                  variant="tonal"
                  onPress={actions.openStore}
                  fullWidth
                  testID="montage-capcut-store"
                />
              </View>
            ) : capcutIssue === 'browser' ? (
              <Notice
                icon="phone-portrait-outline"
                lines={[t('montage.guide.capcut.notOpenedWeb')]}
                testID="montage-capcut-browser"
              />
            ) : null}
            {titleText ? (
              <View style={{ gap: spacing.xs }}>
                <Button
                  title={t('montage.guide.capcut.copy')}
                  icon="copy-outline"
                  variant="ghost"
                  onPress={actions.copyTitleText}
                  fullWidth
                  testID="montage-copy-title"
                />
                <Text variant="footnote" tone="secondary" align="center" numberOfLines={2}>
                  {t('montage.guide.capcut.copyValue', { text: titleText })}
                </Text>
              </View>
            ) : null}
          </MontageGuideStep>

          {/* --- c. Rapporter la vidéo ---------------------------------------------------------- */}
          <MontageGuideStep
            index={3}
            title={t('montage.guide.result.title')}
            state={steps.result}
            last
            testID="montage-step-result">
            <Text variant="footnote" tone="secondary">
              {t('montage.guide.result.explain')}
            </Text>
            {montage.resultFile ? (
              <View style={[styles.line, { gap: spacing.xs + 2 }]} testID="montage-result-status">
                <Icon name="checkmark-circle" size={16} tone="success" />
                <Text variant="footnote" style={styles.flex}>
                  {duration
                    ? `${t('montage.guide.result.attached')} · ${duration}`
                    : t('montage.guide.result.attached')}
                </Text>
              </View>
            ) : null}
            {importing ? (
              <Text variant="footnote" tone="secondary" accessibilityLiveRegion="polite">
                {t('montage.guide.result.importing')}
              </Text>
            ) : null}
            <Button
              title={montage.resultFile ? t('montage.guide.result.replace') : t('montage.guide.result.button')}
              icon={montage.resultFile ? 'swap-horizontal-outline' : 'videocam-outline'}
              variant={montage.resultFile ? 'ghost' : 'tonal'}
              onPress={actions.importVideo}
              loading={importing}
              disabled={busy !== null && !importing}
              fullWidth
              testID="montage-import-video"
            />
          </MontageGuideStep>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center' },
  line: { flexDirection: 'row', alignItems: 'flex-start' },
});
