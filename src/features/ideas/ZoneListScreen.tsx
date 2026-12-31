import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator } from 'react-native';

import { CONTINENTS } from '@/domain/tops';
import { t } from '@/i18n';
import { useZoneIdeas } from '@/services/ideas';
import { EmptyState, InfoButton, Screen, ScreenHeader, useTheme } from '@/ui';

import { ideaInfo, zoneLabel } from './ideaDisplay';
import { IdeaList } from './IdeaList';
import { useIdeaSheet } from './useIdeaSheet';

/** « Tout voir » : les cent lieux les plus connus, ou les plus insolites, du monde ou d'un continent. */
export function ZoneListScreen() {
  const params = useLocalSearchParams<{ what?: string; zone?: string }>();
  const { colors, spacing } = useTheme();
  const what = params.what === 'odd' ? 'odd' : 'sights';
  const zone = CONTINENTS.find((one) => one === params.zone) ?? null;
  const { data: page, failed, retry } = useZoneIdeas(zone);
  const { open, sheet } = useIdeaSheet();
  return (
    <Screen
      padded={false}
      edges={['top']}
      header={<ScreenHeader look="ideas" sticker="beacon" title={t(`ideas.${what}`)} subtitle={zoneLabel(zone)} back right={<InfoButton title={t(`ideas.${what}`)} lines={ideaInfo()} testID="ideas-info" />} />}
      testID="ideas-list">
      {page ? (
        <IdeaList ideas={page[what]} onOpen={open} ranked={what === 'sights'} />
      ) : failed ? (
        <EmptyState sticker="beacon" title={t('ideas.offline')} actionLabel={t('ideas.retry')} onAction={retry} testID="ideas-offline" />
      ) : (
        <ActivityIndicator style={{ marginTop: spacing.xl }} color={colors.primary} accessibilityLabel={t('ideas.loading')} />
      )}
      {sheet}
    </Screen>
  );
}
