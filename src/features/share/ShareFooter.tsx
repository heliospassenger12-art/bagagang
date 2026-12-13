import { StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import { Button, Icon, ProgressBar, Text, useTheme } from '@/ui';

import type { ShareProgress } from './useShareFlow';

export interface ShareFooterProps {
  /** `false` tant que l'accord des auteurs n'est pas confirmé : tout est désactivé. */
  ready: boolean;
  /** Prénoms dont l'accord manque (« Léa et Malik »), pour expliquer pourquoi c'est grisé. */
  consentNames: string;
  busy: 'share' | 'save' | null;
  progress: ShareProgress | null;
  /** Nombre de médias à partager. */
  total: number;
  /** Position du prochain média du « un par un » (0 = le premier). */
  step: number;
  onShare: () => void;
  onSave: () => void;
}

/** Zone d'action collée en bas : avancement ou phrase de réassurance, puis les deux boutons. */
export function ShareFooter({ ready, consentNames, busy, progress, total, step, onShare, onSave }: ShareFooterProps) {
  const { spacing } = useTheme();
  const multi = total > 1;

  const shareTitle = multi ? t('share.actions.shareStep', { position: step + 1, total }) : t('share.actions.share');
  const shareA11y = multi ? t('share.actions.shareStepA11y', { position: step + 1, total }) : t('share.actions.share');

  return (
    <View style={{ gap: spacing.sm }} testID="share-footer">
      {progress ? (
        <View style={{ gap: spacing.xs }} accessibilityLiveRegion="polite">
          <Text variant="footnote" weight="semibold" align="center" testID="share-progress">
            {t(progress.kind === 'saving' ? 'share.actions.saving' : 'share.actions.preparing', {
              done: progress.done,
              total: progress.total,
            })}
          </Text>
          <ProgressBar value={progress.total > 0 ? progress.done / progress.total : 0} height={4} />
        </View>
      ) : ready ? (
        <View style={[styles.line, { gap: spacing.xs }]}>
          <Icon name="shield-checkmark-outline" size={16} tone="secondary" />
          <Text variant="caption" tone="secondary" style={styles.lineText} testID="share-reassurance">
            {t('share.reassurance')}
          </Text>
        </View>
      ) : (
        <View style={[styles.line, { gap: spacing.xs }]}>
          <Icon name="hand-left-outline" size={16} tone="warning" />
          <Text variant="caption" tone="warning" weight="semibold" style={styles.lineText} testID="share-consent-needed">
            {t('share.consent.needed', { names: consentNames })}
          </Text>
        </View>
      )}

      <Button
        title={shareTitle}
        accessibilityLabel={shareA11y}
        onPress={onShare}
        icon="share-outline"
        loading={busy === 'share'}
        disabled={!ready || busy !== null}
        haptic="light"
        fullWidth
        testID="share-submit"
      />
      <Button
        title={multi ? t('share.actions.saveCarousel') : t('share.actions.save')}
        accessibilityLabel={multi ? t('share.actions.saveCarouselA11y') : t('share.actions.save')}
        onPress={onSave}
        variant="secondary"
        icon="download-outline"
        loading={busy === 'save'}
        disabled={!ready || busy !== null}
        haptic="light"
        fullWidth
        testID="share-save"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  lineText: { flexShrink: 1 },
});
