import { router } from 'expo-router';

import type { TripContext } from '@/data/hooks';
import { excursionsPath } from '@/features/planning/excursionDisplay';
import { matchesPath } from '@/features/stay/stayDisplay';
import { t } from '@/i18n';
import { Card, Icon, ListRow } from '@/ui';

import { LiveSearchCard } from './LiveSearchCard';
import { SeasonalEventsBlock } from './SeasonalEventsBlock';
import type { Explorer } from './useExplorer';

/** « Ça se passe » : ce qui a une date (fêtes, festivals, matchs, concerts) et les excursions à réserver. */
export function EventsList({ ctx, explorer }: { ctx: TripContext; explorer: Explorer }) {
  const { tripId, me } = ctx;
  const { city, seasonal, stay, placeName } = explorer.data;
  return (
    <>
      {city ? <SeasonalEventsBlock mode="during" items={seasonal.during} cityName={city.name} tripId={tripId} meId={me.id} /> : null}
      <Card padding="none">
        {explorer.stayCatalog.focus ? (
          <ListRow title={t('stay.matches.title')} subtitle={t('stay.shortcuts.matchesHint')} left={<Icon name="trophy-outline" tone="primary" />} onPress={() => router.push(matchesPath(tripId))} chevron testID="stay-open-matches" />
        ) : null}
        <ListRow title={t('planning.excursion.find.open')} subtitle={t('planning.excursion.find.openHint')} left={<Icon name="compass-outline" tone="warning" />} onPress={() => router.push(excursionsPath(tripId))} chevron testID="discover-excursions" />
      </Card>
      {/* Ce qui change chaque semaine : une recherche web, rien d'inventé. */}
      {stay && placeName ? <LiveSearchCard placeName={placeName} stayStart={stay.start} onMatches={() => router.push(matchesPath(tripId))} /> : null}
      {city ? <SeasonalEventsBlock mode="later" items={seasonal.later} cityName={city.name} tripId={tripId} meId={me.id} /> : null}
    </>
  );
}
