import { router } from 'expo-router';
import { View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { sharedEmergencyNumbers } from '@/domain/arrival';
import { normalizeSearch, type RankedPlace } from '@/domain/places';
import type { SearchAnswer } from '@/domain/explorerSearch';
import { t } from '@/i18n';
import { callEmergency } from '@/services/calls';
import { useTripCountries } from '@/services/tripCountries';
import { Card, Icon, ListRow, Text, useTheme, useToast } from '@/ui';

import { placePath } from './discoverDisplay';
import { familyPath } from './explore';
import { MapSearchButton } from './MapSearchButton';
import { PlaceTiles, type PlaceTileItem } from './PlaceTiles';
import type { Explorer } from './useExplorer';
import { searchLine } from './usePlaceSearch';

const MOST_FOUND = 30;
const MOST_NEAR = 8;

/**
 * Ce que la recherche d'Explorer a trouvé : une phrase au plus, les lieux, puis « Dans le même esprit » quand il y en a peu. Ce que
 * BagaGang n'a pas (un médecin) se cherche dans l'appli de cartes, avec ces mots et le nom de la ville.
 */
export function SearchResults({ ctx, explorer, query, answer }: { ctx: TripContext; explorer: Explorer; query: string; answer: SearchAnswer }) {
  const { tripId, trip, me, usersById } = ctx;
  const { spacing } = useTheme();
  const toast = useToast();
  const countries = useTripCountries(trip.destination);
  const { data, from, noDog, needsAccess, gangSize, tiles } = explorer;
  const { found, near, outside } = answer;
  const words = query.trim();
  const city = data.placeName ?? '';
  const line = searchLine(answer, noDog);
  const dated = answer.dated && tiles.includes('events');
  // Un rendez-vous que l'app connaît et qui porte ces mots (« Marché de Noël de Strasbourg »).
  const typed = normalizeSearch(words).split(' ').filter((word) => word.length > 2);
  const meetings = [...data.seasonal.during, ...data.seasonal.later].map(({ event }) => event.name).filter((name) => typed.some((word) => normalizeSearch(name).includes(word)));
  const nothing = found.length + near.length === 0;
  const [urgent] = answer.emergency ? sharedEmergencyNumbers(countries) : [];
  const call = async () => {
    if (urgent && (await callEmergency(urgent)) === 'unavailable') toast.show(t('arrival.emergencyFailed', { number: urgent.number }), { tone: 'danger' });
  };
  const tile = (entry: RankedPlace): PlaceTileItem => ({
    key: entry.place.id,
    ranked: entry,
    usersById,
    meId: me.id,
    gangSize,
    access: needsAccess,
    from,
    onPress: () => router.push(placePath(tripId, entry.place.id, 'city')),
    testID: `discover-place-${entry.place.id}`,
  });

  return (
    <>
      {urgent ? (
        <Card padding="none">
          <ListRow title={t('discover.search.emergency', { number: urgent.number })} left={<Icon name="call-outline" tone="danger" />} onPress={() => void call()} testID="search-emergency" />
        </Card>
      ) : null}
      {dated ? (
        <Card padding="none">
          <ListRow
            title={data.at ? t('discover.explore.eventsAt', { at: data.at }) : t('discover.families.events')}
            subtitle={meetings.slice(0, 2).join(' · ') || undefined}
            left={<Icon name="musical-notes" tone="warning" />}
            onPress={() => router.push(familyPath(tripId, 'events'))}
            chevron
            testID="search-events"
          />
        </Card>
      ) : null}
      {outside || (nothing && !dated) ? (
        <View style={{ gap: spacing.md, alignItems: 'center', paddingVertical: spacing.lg }} testID="explore-nothing">
          <Text tone="secondary" align="center">
            {t(outside ? 'discover.search.outside' : answer.note === 'diet' ? 'discover.diets.none' : 'discover.explore.nothing')}
          </Text>
          <MapSearchButton words={words} city={city} testID="search-on-map" />
        </View>
      ) : null}
      {line && !nothing ? (
        <Text variant="footnote" tone="secondary" testID="search-line">
          {line}
        </Text>
      ) : null}
      <PlaceTiles items={found.slice(0, MOST_FOUND).map(tile)} />
      {near.length > 0 ? (
        <View style={{ gap: spacing.md, paddingTop: found.length > 0 ? spacing.md : 0 }} testID="search-near">
          <Text variant="title2" accessibilityRole="header">
            {t('discover.search.near')}
          </Text>
          <PlaceTiles items={near.slice(0, MOST_NEAR).map(tile)} />
        </View>
      ) : null}
    </>
  );
}
