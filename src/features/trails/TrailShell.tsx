import type { ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';

import type { TrailKind } from '@/domain/trails';
import { t } from '@/i18n';
import type { TrailPage } from '@/services/trails';
import { EmptyState, InfoButton, Screen, ScreenHeader, useTheme } from '@/ui';

import { TRAIL_LOOK } from './trailLook';

/** La page d'un itinéraire : son bandeau, l'attente, l'absence de réseau. */
export function TrailShell({ kind, title, subtitle, page, children, testID }: { kind: TrailKind; title: string; subtitle?: string; page: Pick<TrailPage<unknown>, 'data' | 'failed' | 'retry'>; children: ReactNode; testID: string }) {
  const { colors, spacing } = useTheme();
  const look = TRAIL_LOOK[kind];
  return (
    <Screen
      scroll
      header={
        <ScreenHeader colors={look.colors} sticker={look.sticker} title={title} subtitle={subtitle} back right={<InfoButton title={t('trails.safety')} lines={[t(`trails.info.${kind}`), t('trails.info.data'), t('trails.info.help')]} testID="trail-info" />} />
      }
      testID={testID}>
      {page.data ? (
        <View style={{ gap: spacing.lg, paddingBottom: spacing.xxl }}>{children}</View>
      ) : page.failed ? (
        <EmptyState sticker="beacon" title={t('trails.offline')} actionLabel={t('trails.retry')} onAction={page.retry} testID="trail-offline" />
      ) : (
        <ActivityIndicator style={{ marginTop: spacing.xl }} color={colors.primary} accessibilityLabel={t('trails.loading')} />
      )}
    </Screen>
  );
}
