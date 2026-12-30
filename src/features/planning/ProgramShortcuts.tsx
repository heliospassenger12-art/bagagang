import { router } from 'expo-router';

import type { ID } from '@/domain/types';
import { t } from '@/i18n';
import { Card, Divider, Icon, ListRow, useTheme } from '@/ui';

import { excursionsPath } from './excursionDisplay';

/**
 * Raccourcis de « Programme » (avant le départ en tête, pendant le voyage après les jours) : la « Proposition de séjour »
 * (son seul accès avec l'étape du fil), l'invitation à importer les billets qui ne sont pas des transports (concert, musée,
 * événement), puis les excursions guidées (en trouver une, ou ranger celle qu'on a réservée).
 */
export function ProgramShortcuts({ tripId, propose }: { tripId: ID; propose: boolean }) {
  const { spacing } = useTheme();
  return (
    <Card padding="none" style={{ marginTop: spacing.sm }} testID="planning-shortcuts">
      {propose ? (
        <>
          <ListRow
            title={t('planning.list.propose')}
            subtitle={t('planning.list.proposeHint')}
            left={<Icon name="sparkles-outline" tone="primary" />}
            onPress={() => router.push(`/trip/${tripId}/wishes/organize`)}
            chevron
            testID="planning-propose"
          />
          <Divider inset={spacing.lg} />
        </>
      ) : null}
      <ListRow
        title={t('planning.list.importTickets')}
        subtitle={t('planning.list.importTicketsHint')}
        left={<Icon name="musical-notes-outline" tone="accent" />}
        onPress={() => router.push(`/trip/${tripId}/tickets/new?for=program`)}
        chevron
        testID="planning-import-tickets"
      />
      <Divider inset={spacing.lg} />
      <ListRow
        title={t('planning.excursion.shortcut')}
        subtitle={t('planning.excursion.shortcutHint')}
        left={<Icon name="compass-outline" tone="warning" />}
        onPress={() => router.push(excursionsPath(tripId))}
        chevron
        testID="planning-excursions"
      />
    </Card>
  );
}
