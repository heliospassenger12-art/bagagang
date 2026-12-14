import { StyleSheet, View } from 'react-native';

import { formatBytes } from '@/domain/offline';
import { t, tn } from '@/i18n';
import type { OfflineCheck } from '@/services/offline';
import { Button, Card, Text, useTheme } from '@/ui';

import { CheckStatusIcon } from './CheckStatusIcon';
import { checkedWhen } from './offlineText';
import { OfflineStat } from './OfflineStat';

export interface OfflineHeroCardProps {
  check: OfflineCheck | null;
  busy: boolean;
  failed: boolean;
  /** Phrase « Contrôle fait pour … » (dépend de l'identité affichée). */
  viewerNote: string;
  onCheck: () => void;
}

/**
 * Grande carte rassurante : tout le voyage est sur le téléphone. Résumé chiffré, bouton
 * « Vérifier maintenant » et date du dernier contrôle.
 */
export function OfflineHeroCard({ check, busy, failed, viewerNote, onCheck }: OfflineHeroCardProps) {
  const { colors, spacing, radius } = useTheme();
  const complete = check ? check.complete : true;
  const missingCount = check ? check.missing.length : 0;

  const title = t(complete ? 'offline.hero.title' : 'offline.hero.titleMissing');
  const body = t(complete ? 'offline.hero.body' : 'offline.hero.bodyMissing');

  let lastCheck = t('offline.check.never');
  if (busy) lastCheck = t('offline.hero.checking');
  else if (failed) lastCheck = t('offline.check.failed');
  else if (check) lastCheck = t('offline.check.last', { when: checkedWhen(check.checkedAt) });

  return (
    <Card testID="offline-hero">
      <View style={[styles.head, { gap: spacing.md }]}>
        <CheckStatusIcon busy={busy} complete={complete} />
        <View style={styles.flex}>
          <Text variant="title2" accessibilityRole="header">
            {title}
          </Text>
        </View>
      </View>
      <Text variant="callout" tone="secondary" style={{ marginTop: spacing.md }}>
        {body}
      </Text>

      {check ? (
        <View
          accessible
          accessibilityRole="text"
          accessibilityLabel={[
            tn('offline.total.items', check.total.count),
            tn('offline.total.files', check.total.fileCount),
            `${t('offline.total.size')} : ${formatBytes(check.total.bytes)}`,
            complete ? t('offline.hero.statusOk') : tn('offline.hero.statusMissing', missingCount),
          ].join(', ')}
          testID="offline-total"
          style={[
            styles.stats,
            {
              marginTop: spacing.lg,
              paddingVertical: spacing.md,
              paddingHorizontal: spacing.sm,
              gap: spacing.sm,
              borderRadius: radius.md,
              backgroundColor: colors.surfaceAlt,
            },
          ]}>
          <OfflineStat
            value={String(check.total.count)}
            label={t(check.total.count < 2 ? 'offline.total.itemsLabel.one' : 'offline.total.itemsLabel.other')}
          />
          <View style={[styles.separator, { backgroundColor: colors.border }]} />
          <OfflineStat
            value={String(check.total.fileCount)}
            label={t(check.total.fileCount < 2 ? 'offline.total.filesLabel.one' : 'offline.total.filesLabel.other')}
          />
          <View style={[styles.separator, { backgroundColor: colors.border }]} />
          <OfflineStat
            value={formatBytes(check.total.bytes)}
            label={t(check.sizesKnown ? 'offline.total.sizeLabel' : 'offline.total.sizeLabelPartial')}
          />
        </View>
      ) : null}

      {check && !check.sizesKnown ? (
        <Text variant="footnote" tone="secondary" style={{ marginTop: spacing.sm }} testID="offline-size-unknown">
          {t('offline.total.sizeUnknownHint')}
        </Text>
      ) : null}

      <Text variant="footnote" tone="secondary" style={{ marginTop: spacing.md }}>
        {viewerNote}
      </Text>

      <Button
        title={busy ? t('offline.check.busy') : t('offline.check.button')}
        icon="refresh"
        variant="tonal"
        onPress={onCheck}
        loading={busy}
        fullWidth
        style={{ marginTop: spacing.lg }}
        testID="offline-check"
      />
      <Text
        variant="footnote"
        tone={failed && !busy ? 'danger' : 'tertiary'}
        align="center"
        accessibilityLiveRegion="polite"
        style={{ marginTop: spacing.sm }}
        testID="offline-last-check">
        {lastCheck}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center' },
  stats: { flexDirection: 'row', alignItems: 'center' },
  separator: { width: StyleSheet.hairlineWidth, alignSelf: 'stretch' },
});
