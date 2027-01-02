import { router } from 'expo-router';
import { View } from 'react-native';

import { webSearchUrl } from '@/data/transport/build';
import { eventSeasonalKinds, type EventTaste } from '@/domain/themeGroups';
import type { ID } from '@/domain/types';
import { matchesPath } from '@/features/stay/stayDisplay';
import { t, tn } from '@/i18n';
import { openEventLink } from '@/services/localEvents';
import { Card, Divider, Icon, ListRow, Text, useTheme, useToast } from '@/ui';

import { EVENT_TASTE_ICONS, eventTasteLabel } from './discoverDisplay';
import { familyPath } from './explore';
import { liveSearchQuery } from './seasonalDisplay';
import type { DiscoverData } from './useDiscoverData';

/**
 * Suite de « Ça vous tente ? » pour les envies d'événements : ce qui a une DATE n'est pas une carte à glisser.
 * Une ligne par envie, vers ce que l'app sait vraiment : « Matchs à voir », « En ce moment » dans Explorer, ou une
 * recherche web neutre pour les concerts. (Théâtres et cinémas sont des lieux : ils sont déjà dans les cartes.)
 */
export function EventTastesCard({ tripId, tastes, data }: { tripId: ID; tastes: readonly EventTaste[]; data: DiscoverData }) {
  const { spacing } = useTheme();
  const toast = useToast();
  const { seasonal, stay, placeName } = data;

  const rows = tastes.flatMap((taste): { taste: EventTaste; hint: string; open: () => void }[] => {
    if (taste === 'matches') return [{ taste, hint: t('discover.eventTastes.matchesHint'), open: () => router.push(matchesPath(tripId)) }];
    if (taste === 'festivals') {
      const count = seasonal.during.filter((item) => eventSeasonalKinds(taste).includes(item.event.kind)).length;
      return [{ taste, hint: count > 0 ? tn('discover.panels.during', count) : t('discover.eventTastes.festivalsHint'), open: () => router.push(familyPath(tripId, 'events')) }];
    }
    if (taste === 'concerts' && stay && placeName) {
      const search = async () => {
        const opened = await openEventLink(webSearchUrl(liveSearchQuery('concerts', placeName, stay.start)));
        if (!opened) toast.show(t('wishes.events.cannotOpen'), { tone: 'danger' });
      };
      return [{ taste, hint: t('discover.eventTastes.concertsHint'), open: () => void search() }];
    }
    return [];
  });
  if (rows.length === 0) return null;
  return (
    <Card padding="none" testID="event-tastes">
      <Text variant="headline" accessibilityRole="header" style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xs }}>
        {t('discover.eventTastes.title')}
      </Text>
      {rows.map((row, index) => (
        <View key={row.taste}>
          {index > 0 ? <Divider inset={spacing.lg} /> : null}
          <ListRow
            title={eventTasteLabel(row.taste)}
            subtitle={row.hint}
            left={<Icon name={EVENT_TASTE_ICONS[row.taste]} tone="primary" />}
            onPress={row.open}
            chevron
            testID={`event-open-${row.taste}`}
          />
        </View>
      ))}
    </Card>
  );
}
