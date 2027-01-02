import { router } from 'expo-router';

import type { TripContext } from '@/data/hooks';
import { webSearchUrl } from '@/data/transport/build';
import { StayHappenings } from '@/features/agenda/StayHappenings';
import { excursionsPath } from '@/features/planning/excursionDisplay';
import { matchesPath } from '@/features/stay/stayDisplay';
import { t } from '@/i18n';
import { openEventLink } from '@/services/localEvents';
import { Text, useToast } from '@/ui';
import { outingColors } from '@/ui/familyColors';

import { drawing } from './explore';
import { PictureGrid } from './PicturePage';
import { PictureTile } from './PictureTile';
import { LIVE_SEARCHES, liveSearchQuery, stayMonthLabel, type LiveSearch } from './seasonalDisplay';
import { SeasonalEventsBlock } from './SeasonalEventsBlock';
import type { Explorer } from './useExplorer';
import { useWishShare } from './useWishShare';

const ART: Record<LiveSearch, string> = { concerts: 'concert', matches: 'stadium', popup: 'popupShop', races: 'cityRun' };

/**
 * « En ce moment » : les rendez-vous du séjour, l'agenda des offices de tourisme (France), puis de grandes images. Cet agenda ne dit pas tout, et
 * rien ailleurs : l'app n'invente rien, chaque image ouvre une recherche web neutre (sujet, lieu, mois du séjour ; rien sur la personne).
 */
export function EventsList({ ctx, explorer }: { ctx: TripContext; explorer: Explorer }) {
  const { tripId, me } = ctx;
  const { city, seasonal, stay, placeName, center } = explorer.data;
  // Partout, pas seulement dans les villes du catalogue : Mexico, Rio, Calgary…
  const where = city?.name ?? placeName;
  const toast = useToast();
  const keep = useWishShare(ctx);
  const when = stay ? stayMonthLabel(stay.start) : '';
  // Les matchs ont leur écran ; les autres demandent un lieu et des dates à chercher.
  const searchable = stay !== null && !!placeName;
  const kinds = LIVE_SEARCHES.filter((kind) => searchable || (kind === 'matches' && explorer.stayCatalog.focus));

  const open = async (kind: LiveSearch) => {
    if (kind === 'matches') return router.push(matchesPath(tripId));
    if (!stay || !placeName) return;
    if (!(await openEventLink(webSearchUrl(liveSearchQuery(kind, placeName, stay.start))))) toast.show(t('wishes.events.cannotOpen'), { tone: 'danger' });
  };

  return (
    <>
      {where ? <SeasonalEventsBlock mode="during" items={seasonal.during} cityName={where} tripId={tripId} meId={me.id} onWished={keep.wished} /> : null}
      {stay && center ? <StayHappenings matches={false} tripId={tripId} center={center} start={stay.start} end={stay.end} timezone={ctx.trip.timezone} /> : null}
      <PictureGrid testID="discover-live">
        {kinds.map((kind) => {
          const what = t(`discover.seasonal.live.${kind}`);
          return (
            <PictureTile
              key={kind}
              art={drawing(ART[kind])}
              label={what}
              colors={outingColors[kind]}
              external={kind !== 'matches'}
              onPress={() => void open(kind)}
              accessibilityLabel={kind === 'matches' ? what : t('discover.seasonal.live.a11y', { what, place: placeName ?? '', when })}
              testID={`discover-live-${kind}`}
            />
          );
        })}
        <PictureTile art={drawing('guidedHike')} label={t('planning.excursion.find.title')} colors={outingColors.excursions} wide={kinds.length % 2 === 0} onPress={() => router.push(excursionsPath(tripId))} testID="discover-excursions" />
      </PictureGrid>
      {searchable ? (
        <Text variant="caption" tone="tertiary" align="center">
          {t('discover.seasonal.live.hint')}
        </Text>
      ) : null}
      {where ? <SeasonalEventsBlock mode="later" items={seasonal.later} cityName={where} tripId={tripId} meId={me.id} onWished={keep.wished} /> : null}
      {keep.sheet}
    </>
  );
}
