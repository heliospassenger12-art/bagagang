import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { formatDayShort } from '@/domain/dates';
import { t, tn } from '@/i18n';
import { Button, Card, Icon, IconButton, InfoButton, ProgressBar, Text, useTheme } from '@/ui';

import { lastOverpassIssue } from '@/services/discoverOsm';

import type { StayCatalog } from './useStayCatalog';

export interface CatalogStatusProps {
  stay: StayCatalog;
  /**
   * `pending` : la carte n'apparaît que tant qu'il manque quelque chose (avancement, « Revenez plus
   * tard… ») ; `ready` : seulement quand tout est sur le téléphone (ligne discrète, « Mettre à jour »).
   */
  when: 'pending' | 'ready';
  /** Version courte (page Voyage, Idées) : le détail et l'explication sont dans Explorer › Pratique. */
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}

const INFO = ['stay.catalog.info1', 'stay.catalog.info2', 'stay.catalog.info3', 'stay.catalog.info4'] as const;

/** Où en est le catalogue du séjour : téléchargement en cours, en attente du réseau, ou prêt. */
export function CatalogStatus({ stay, when, compact = false, style }: CatalogStatusProps) {
  const { colors, radius, spacing } = useTheme();
  // Voyage terminé ou lieu introuvable : rien à télécharger, donc rien à dire.
  if (stay.past || stay.targets.length === 0) return null;
  if (stay.ready !== (when === 'ready')) return null;

  const info = <InfoButton title={t('stay.catalog.infoTitle')} lines={INFO.map((key) => t(key))} testID="stay-catalog-info" />;
  const running = stay.status === 'running';

  if (when === 'ready') {
    const updated = stay.date ? t('stay.catalog.updated', { date: formatDayShort(stay.date.slice(0, 10)) }) : '';
    return (
      <Card elevated={false} padding="sm" style={style} testID="stay-catalog-ready">
        <View style={[styles.row, { gap: spacing.md }]}>
          <View style={[styles.icon, { backgroundColor: colors.surfaceAlt, borderRadius: radius.md }]}>
            <Icon name="cloud-done-outline" size={22} tone="secondary" />
          </View>
          <View style={[styles.flex, { gap: 2 }]}>
            <Text variant="subhead" weight="semibold">
              {t('stay.catalog.title')}
            </Text>
            <Text variant="footnote" tone="secondary" testID="stay-catalog-count">
              {running ? t('stay.catalog.refreshing') : [tn('stay.catalog.ready', stay.count), updated].filter(Boolean).join(' · ')}
            </Text>
          </View>
          <IconButton
            icon="refresh"
            size="sm"
            tone="secondary"
            disabled={running}
            onPress={() => stay.start(true)}
            accessibilityLabel={t('stay.catalog.refreshA11y')}
            testID="stay-catalog-refresh"
          />
          {info}
        </View>
      </Card>
    );
  }

  // Coupé dans les Réglages : rien ne part tout seul, mais un bouton reste.
  const off = stay.autoOff && !running;
  const failed = !running && (stay.status === 'offline' || stay.status === 'error');
  const line = off
    ? t('stay.catalog.off')
    : (stay.status === 'offline' || stay.offline) && !running
      ? t('stay.catalog.offline')
      : stay.status === 'error' && !running
        ? t('stay.catalog.error')
        : t('stay.catalog.loading', { done: stay.progress.done, total: stay.progress.total });
  if (compact) {
    return (
      <Card elevated={false} padding="sm" style={style} testID="stay-catalog-compact">
        <View style={[styles.row, { gap: spacing.md }]}>
          <Icon name="cloud-download-outline" size={22} tone="primary" />
          <View style={[styles.flex, { gap: spacing.xs }]}>
            <Text variant="footnote" tone="secondary">
              {off || failed ? line : t('stay.catalog.later')}
            </Text>
            <ProgressBar
              value={stay.progress.total > 0 ? stay.progress.done / stay.progress.total : 0}
              accessibilityLabel={t('stay.catalog.progressA11y', { done: stay.progress.done, total: stay.progress.total })}
            />
          </View>
          {off || failed ? (
            <IconButton
              icon={off ? 'cloud-download-outline' : 'refresh'}
              size="sm"
              onPress={() => stay.start(false)}
              accessibilityLabel={off ? t('stay.catalog.start') : t('stay.catalog.retry')}
              testID="stay-catalog-compact-retry"
            />
          ) : null}
        </View>
      </Card>
    );
  }
  return (
    <Card style={style} testID="stay-catalog-pending">
      <View style={{ gap: spacing.sm }}>
        <View style={[styles.row, { gap: spacing.md }]}>
          <View style={[styles.icon, { backgroundColor: colors.primarySoft, borderRadius: radius.md }]}>
            <Icon name="cloud-download-outline" size={22} tone="primary" />
          </View>
          <View style={[styles.flex, { gap: 2 }]}>
            <Text variant="headline">{t('stay.catalog.title')}</Text>
            <Text variant="footnote" tone="secondary" testID="stay-catalog-line">
              {line}
            </Text>
          </View>
          {info}
        </View>
        <ProgressBar
          value={stay.progress.total > 0 ? stay.progress.done / stay.progress.total : 0}
          accessibilityLabel={t('stay.catalog.progressA11y', { done: stay.progress.done, total: stay.progress.total })}
          testID="stay-catalog-progress"
        />
        {off ? null : (
          <Text variant="footnote" tone="secondary" testID="stay-catalog-later">
            {t('stay.catalog.later')}
          </Text>
        )}
        {failed && lastOverpassIssue() ? (
          <Text variant="caption" tone="tertiary" testID="stay-catalog-detail">
            {t('stay.catalog.detail', { detail: lastOverpassIssue() ?? '' })}
          </Text>
        ) : null}
        {off || failed ? (
          <Button
            title={off ? t('stay.catalog.start') : t('stay.catalog.retry')}
            icon={off ? 'cloud-download-outline' : 'refresh'}
            variant="secondary"
            size="sm"
            onPress={() => stay.start(false)}
            testID="stay-catalog-retry"
          />
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  icon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
