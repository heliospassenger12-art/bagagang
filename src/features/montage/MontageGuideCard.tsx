import { useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { useSession } from '@/data/session';
import { clockDuration, consentKey, guideSteps, photosAlbumName, titleCardText, type MontageCandidateGroup } from '@/domain/montage';
import { capcutSelection, MAX_CAPCUT_MEDIA } from '@/domain/montageEdit';
import type { ID, Montage, User } from '@/domain/types';
import { Notice } from '@/features/share/Notice';
import { t, tn } from '@/i18n';
import type { SendToPhotosOutcome } from '@/services/montage';
import { sheetLimits } from '@/services/photosSheet';
import { Badge, Button, Card, Icon, Text, useTheme, type IconName, type Tone } from '@/ui';

import { CapCutPath } from './CapCutPath';
import { CapCutPickerSheet } from './CapCutPickerSheet';
import { MontageGuideStep } from './MontageGuideStep';
import { PhoneSend } from './PhoneSend';
import { SiteSend } from './SiteSend';
import type { MontageActions } from './useMontageActions';

const onSite = () => Platform.OS === 'web';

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

/** Phrases qui expliquent le résultat du dernier envoi vers Photos ; `null` : rien à dire. */
function describeOutcome(outcome: SendToPhotosOutcome): OutcomeNotice | null {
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
    // Site : prêts, le bouton suivant ouvre la feuille ; on ne dit que ce qui manque.
    case 'ready': {
      const lines = [
        ...(outcome.failed > 0 ? [tn('montage.count.leftOut', outcome.failed)] : []),
        ...(outcome.skipped > 0 ? [tn('montage.count.skipped', outcome.skipped)] : []),
      ];
      return lines.length > 0 ? { icon: 'alert-circle-outline', tone: 'warning', lines } : null;
    }
    case 'sheet':
      return { icon: 'checkmark-circle-outline', tone: 'success', lines: [t('montage.guide.send.resultSheet')] };
    case 'denied':
      return { icon: 'lock-closed-outline', tone: 'danger', lines: [t('montage.guide.send.denied')] };
    case 'unavailable':
      return {
        icon: 'phone-portrait-outline',
        tone: 'neutral',
        lines: [t(onSite() ? 'montage.guide.send.unavailable' : 'montage.guide.send.unavailableDevice')],
      };
    case 'empty':
      return { icon: 'images-outline', tone: 'warning', lines: [t('montage.guide.send.empty')] };
    default:
      return { icon: 'alert-circle-outline', tone: 'danger', lines: [t(onSite() ? 'montage.guide.send.failedSite' : 'montage.guide.send.failed')] };
  }
}

/**
 * « Exporter vers CapCut » (facultatif : le film se joue déjà dans BagaGang), repliée par défaut.
 * Ouverte : trois étapes visibles avec leur état. CapCut ne reçoit rien directement d'une autre
 * app : les médias choisis LIBREMENT passent par l'app Photos (un album sur le téléphone, la feuille
 * de partage sur le site), puis la vidéo exportée revient ici. Carte réservée à l'auteur du montage.
 */
export function MontageGuideCard({ montage, groups, meId, usersById, actions }: MontageGuideCardProps) {
  const { colors, spacing } = useTheme();
  const site = onSite();
  const Send = site ? SiteSend : PhoneSend;
  const [expanded, setExpanded] = useState(montage.status !== 'draft');
  const [pickerOpen, setPickerOpen] = useState(false);
  // Seuls les médias encore disponibles pour l'auteur restent dans la sélection proposée.
  const candidates = useMemo(() => new Map(groups.flatMap((group) => group.items.map((item) => [item.id, item] as const))), [groups]);
  // Dernière sélection CapCut : gardée sur ce téléphone seulement (jamais dans le montage partagé).
  const saved = useSession((state) => state.capcutSelectionByMontage[montage.id] ?? null);
  const [max] = useState(() => (site ? sheetLimits().files : MAX_CAPCUT_MEDIA));
  const proposed = (ids: readonly ID[]) => ids.filter((id) => candidates.has(id)).slice(0, max);
  const [chosen, setChosen] = useState<ID[]>(() => proposed(capcutSelection(montage, saved)));
  const selection = useMemo(() => chosen.filter((id) => candidates.has(id)), [chosen, candidates]);
  // L'accord vaut pour les médias cochés à ce moment-là : d'autres s'ajoutent, la case se décoche toute seule.
  const needKey = consentKey(selection.flatMap((id) => candidates.get(id) ?? []), meId, montage.mediaIds);
  const [consentFor, setConsentFor] = useState<string | null>(null);
  const consent = needKey !== '' && consentFor === needKey;
  const send = () => {
    setPickerOpen(false);
    actions.sendToPhotos({ mediaIds: selection, authorConsent: consent });
  };
  const steps = guideSteps(montage);
  const { busy, sendOutcome, capcutIssue } = actions;
  const sending = busy === 'send';
  const importing = busy === 'import';

  const plannedAlbum = photosAlbumName(montage.title);
  const sent = !!montage.exportedAt;
  // Sans album dédié (envoi depuis le site, accès limité à Photos), les médias sont dans « Récents ».
  const albumForCapCut = sent ? (montage.exportAlbumName ?? null) : site ? null : plannedAlbum;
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
            <Send
              montage={montage}
              plannedAlbum={plannedAlbum}
              count={selection.length}
              noMedia={candidates.size === 0}
              current={steps.send === 'current'}
              actions={actions}
              onPick={() => setPickerOpen(true)}
            />
            {candidates.size === 0 ? (
              <Text variant="footnote" tone="secondary" testID="montage-send-empty">
                {t('montage.guide.send.empty')}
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
              {t(site ? 'montage.guide.capcut.explainSite' : 'montage.guide.capcut.explain')}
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
            {site ? (
              // Un navigateur n'ouvre pas CapCut lui-même : pas de bouton qui ne mène nulle part.
              <Button
                title={t('montage.guide.capcut.store')}
                icon="download-outline"
                variant="ghost"
                onPress={actions.openStore}
                fullWidth
                testID="montage-capcut-store"
              />
            ) : (
              <Button
                title={t('montage.guide.capcut.button')}
                icon="open-outline"
                variant={steps.capcut === 'current' ? 'primary' : 'secondary'}
                onPress={actions.openCapCutApp}
                fullWidth
                testID="montage-open-capcut"
              />
            )}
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
            {site && montage.visibility !== 'private' && !montage.resultFile ? (
              <Text variant="footnote" tone="secondary" testID="montage-result-stays">
                {t('montage.detail.videoStays')}
              </Text>
            ) : null}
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
        max={max}
        sendLabel={t(site ? 'montage.capcut.prepare' : 'montage.capcut.send')}
        montageIds={montage.mediaIds}
        meId={meId}
        usersById={usersById}
        consent={consent}
        onConsent={(value) => setConsentFor(value ? needKey : null)}
        onUseMontage={() => setChosen(proposed(montage.mediaIds))}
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
