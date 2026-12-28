import { router } from 'expo-router';
import { Fragment } from 'react';
import { StyleSheet, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import type { TripStatus } from '@/domain/dates';
import { wantsTransportIdeas } from '@/domain/transport';
import { tripMenu, type TripMenuRow } from '@/domain/tripMenu';
import { useListsRemaining } from '@/features/checklists/useListsRemaining';
import { AlertDot, usePapersAlert } from '@/features/entry';
import { t, tn } from '@/i18n';
import { Badge, Card, Divider, Icon, ListRow, PressableScale, Text, useTheme, type IconName } from '@/ui';

const ROWS: Record<TripMenuRow, { icon: IconName; title: () => string; hint: () => string; path: string; testID: string }> = {
  tickets: { icon: 'ticket-outline', title: () => t('trip.overview.menu.tickets'), hint: () => t('trip.overview.menu.ticketsHint'), path: 'tickets', testID: 'open-tickets' },
  lists: { icon: 'checkbox-outline', title: () => t('trip.overview.menu.lists'), hint: () => t('trip.overview.menu.listsHint'), path: 'lists', testID: 'open-lists' },
  transport: { icon: 'navigate-outline', title: () => t('trip.overview.menu.transport'), hint: () => t('transport.entryA11y'), path: 'transport', testID: 'open-transport' },
  daily: { icon: 'basket-outline', title: () => t('stay.daily.title'), hint: () => t('stay.shortcuts.dailyHint'), path: 'discover/daily', testID: 'stay-open-daily' },
  offline: { icon: 'cloud-done-outline', title: () => t('trip.overview.menu.offline'), hint: () => t('trip.overview.menu.offlineHint'), path: 'offline', testID: 'open-offline' },
  // L'écran « Souvenirs » réunit déjà Photos, Films et Cartes (bascule en haut).
  memories: { icon: 'images-outline', title: () => t('trip.overview.menu.memories'), hint: () => t('trip.overview.menu.memoriesHint'), path: 'albums', testID: 'open-photos' },
};

const MEMORIES: { key: string; icon: IconName; title: () => string; hint: () => string; path: string }[] = [
  { key: 'photos', icon: 'images-outline', title: () => t('trip.sections.photos'), hint: () => t('trip.overview.photosHint'), path: 'albums' },
  { key: 'films', icon: 'film-outline', title: () => t('trip.sections.films'), hint: () => t('trip.overview.montageHint'), path: 'montage' },
  { key: 'postcards', icon: 'mail-outline', title: () => t('trip.sections.postcards'), hint: () => t('trip.overview.postcardsHint'), path: 'postcards' },
];

/** Menu du voyage, en lignes (règle : `tripMenu`). L'explication de chaque ligne reste dans l'annonce VoiceOver. */
export function TripMenu({ ctx, status }: { ctx: TripContext; status: TripStatus }) {
  const { trip, tripId, me } = ctx;
  const { colors, radius, spacing } = useTheme();
  const remaining = useListsRemaining(tripId);
  const papersMissing = usePapersAlert(trip.destination, me.id);
  const menu = tripMenu(status, wantsTransportIdeas(trip));

  return (
    <View style={{ gap: spacing.lg }} testID="trip-shortcuts">
      {menu.memoriesFirst ? (
        <Card style={{ gap: spacing.md }} testID="trip-memories">
          <Text variant="headline" accessibilityRole="header">
            {t('trip.overview.menu.memories')}
          </Text>
          <View style={[styles.row, { gap: spacing.sm }]}>
            {MEMORIES.map((entry) => (
              <PressableScale
                key={entry.key}
                haptic="light"
                onPress={() => router.push(`/trip/${tripId}/${entry.path}`)}
                accessibilityRole="button"
                accessibilityLabel={`${entry.title()}. ${entry.hint()}`}
                style={[styles.memory, { backgroundColor: colors.primarySoft, borderRadius: radius.md, paddingVertical: spacing.md, gap: spacing.xs }]}
                testID={`open-${entry.key}`}>
                <Icon name={entry.icon} size={24} tone="primary" />
                <Text variant="footnote" weight="semibold" numberOfLines={1}>
                  {entry.title()}
                </Text>
              </PressableScale>
            ))}
          </View>
        </Card>
      ) : null}
      <Card padding="none" style={{ paddingVertical: 2 }}>
        {menu.rows.map((key, index) => {
          const row = ROWS[key];
          const badge = key === 'lists' ? remaining : 0;
          const alert = key === 'tickets' && papersMissing;
          const more = alert ? t('entry.missing') : badge > 0 ? tn('checklists.tabA11y', badge) : row.hint();
          return (
            <Fragment key={key}>
              {index > 0 ? <Divider /> : null}
              <ListRow
                title={row.title()}
                left={<Icon name={row.icon} size={22} tone="primary" />}
                right={alert ? <AlertDot size={24} testID="papers-alert" /> : badge > 0 ? <Badge count={badge} /> : null}
                chevron
                onPress={() => router.push(`/trip/${tripId}/${row.path}`)}
                accessibilityLabel={`${row.title()}. ${more}`}
                testID={row.testID}
              />
            </Fragment>
          );
        })}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  memory: { flex: 1, alignItems: 'center' },
});
