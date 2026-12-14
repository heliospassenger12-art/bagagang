import { useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { useSession } from '@/data/session';
import { deviceTimeZone, formatDateTime } from '@/domain/dates';
import { clockDuration, guideSteps, photosAlbumName, titleCardText, type MontageCandidateGroup } from '@/domain/montage';
import { capcutSelection } from '@/domain/montageEdit';
import type { ID, Montage, User } from '@/domain/types';
import { Notice } from '@/features/share/Notice';
import { t, tn } from '@/i18n';
import type { SendToPhotosOutcome } from '@/services/montage';
import { Badge, Button, Card, Icon, ProgressBar, Text, useTheme, type IconName, type Tone } from '@/ui';

import { CapCutPath } from './CapCutPath';
import { CapCutPickerSheet } from './CapCutPickerSheet';
import { MontageGuideStep } from './MontageGuideStep';
import type { MontageActions } from './useMontageActions';

export interface MontageGuideCardProps {
  montage: Montage;
  /** Tous les médias que l'auteur peut envoyer hors de l'app, rangés par album. */
  groups: readonly MontageCandidateGroup[];
  meId: ID;
  usersById: Record<ID, User>;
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
 * « Exporter vers CapCut » (facultatif : le film se joue déjà dans Escale), repliée par défaut.
 * Ouverte : trois étapes visibles avec leur état. CapCut ne reçoit rien directement d'une autre
 * app : les médias choisis LIBREMENT passent par un album de l'app Photos, puis la vidéo exportée
 * revient ici. Carte réservée à l'auteur du montage.
 */
export function MontageGuideCard({ montage, groups, meId, usersById, actions }: MontageGuideCardProps) {
  const { colors, spacing } = useTheme();
  const [expanded, setExpanded] = useState(montage.status !== 'draft');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [consent, setConsent] = useState(false);
  // Seuls les médias encore disponibles pour l'auteur restent dans la sélection proposée.
  const candidates = useMemo(() => new Set(groups.flatMap((group) => group.items.map((item) => item.id))), [groups]);
  // Dernière sélection CapCut : gardée sur ce téléphone seulement (jamais dans le montage partagé).
  const saved = useSession((state) => state.capcutSelectionByMontage[montage.id] ?? null);
  const [chosen, setChosen] = useState<ID[]>(() => capcutSelection(montage, saved).filter((id) => candidates.has(id)));
  const selection = useMemo(() => chosen.filter((id) => candidates.has(id)), [chosen, candidates]);
  const sendable = selection.length;
  const send = () => {
    setPickerOpen(false);
    actions.sendToPhotos({ mediaIds: selection, authorConsent: consent });
  };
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
        <Pressable
          onPress={() => setExpanded((value) => !value)}
          accessibilityRole="button"
          accessibilityLabel={`${t('montage.guide.title')}, ${t('montage.guide.optional')}. ${expanded ? t('montage.guide.close') : t('montage.guide.open')}`}
          accessibilityState={{ expanded }}
          aria-expanded={expanded}
          testID="montage-guide-toggle"
          style={{ gap: spacing.xs }}>
          <View style={[styles.titleRow, { gap: spacing.sm }]}>
            <Icon name="cut-outline" size={20} tone="primary" />
            <Text variant="headline" accessibilityRole="header" style={styles.flex}>
              {t('montage.guide.title')}
            </Text>
            <Badge text={t('montage.guide.optional')} />
            <Icon name={expanded ? 'chevron-up' : 'chevron-down'} size={20} color={colors.textSecondary} />
          </View>
          <Text variant="footnote" tone="secondary">
            {expanded ? t('montage.guide.intro') : t('montage.guide.teaser')}
          </Text>
        </Pressable>

        {expanded ? (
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
            <Text variant="footnote" weight="semibold" testID="montage-capcut-chosen">
              {tn('montage.capcut.chosen', sendable)}
            </Text>
            <Button
              title={sent ? t('montage.guide.send.again') : t('montage.guide.send.button')}
              icon="images-outline"
              variant={steps.send === 'current' ? 'primary' : 'tonal'}
              onPress={() => setPickerOpen(true)}
              loading={sending}
              disabled={candidates.size === 0 || (busy !== null && !sending)}
              fullWidth
              testID="montage-send-photos"
            />
            {candidates.size === 0 ? (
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
        ) : null}
      </View>
      <CapCutPickerSheet
        visible={pickerOpen}
        onClose={() => setPickerOpen(false)}
        groups={groups}
        selected={selection}
        onChange={setChosen}
        montageIds={montage.mediaIds}
        meId={meId}
        usersById={usersById}
        consent={consent}
        onConsent={setConsent}
        onUseMontage={() => setChosen(montage.mediaIds.filter((id) => candidates.has(id)))}
        onSend={send}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center' },
  line: { flexDirection: 'row', alignItems: 'flex-start' },
});
