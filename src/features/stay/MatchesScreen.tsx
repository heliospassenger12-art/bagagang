import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { webSearchUrl } from '@/data/transport/build';
import { useTripContext, type TripContext } from '@/data/hooks';
import { formatDayShort } from '@/domain/dates';
import { formatDistance } from '@/domain/itinerary';
import type { LocalEvent } from '@/domain/localEvents';
import { tripDayList } from '@/domain/places';
import { MAIN_SPORTS_COUNT, SPECTATOR_SPORTS, type SpectatorSport } from '@/domain/sports';
import { areaVenues, type Venue } from '@/domain/tripCatalog';
import { errorMessage } from '@/features/common/errorMessage';
import { StayHappenings } from '@/features/agenda/StayHappenings';
import { placePath } from '@/features/discover/discoverDisplay';
import { drawing, familyMapPath } from '@/features/discover/explore';
import { PictureGrid, PicturePage } from '@/features/discover/PicturePage';
import { PictureTile } from '@/features/discover/PictureTile';
import { stayMonthLabel } from '@/features/discover/seasonalDisplay';
import { useDiscoverData } from '@/features/discover/useDiscoverData';
import { StopSwitcher } from '@/features/roadtrip/StopSwitcher';
import { TripUnavailable } from '@/features/trip';
import { t, tn } from '@/i18n';
import { canFindEvents, findLocalEvents, LocalEventsError, openEventLink } from '@/services/localEvents';
import { openOfficialLink } from '@/services/officialLinks';
import { Button, Card, Divider, Icon, IconButton, ListRow, RoundIcon, Text, useTheme, useToast } from '@/ui';
import { outingColors, roundColor } from '@/ui/familyColors';

import { CatalogStatus } from './CatalogStatus';
import { capacityLabel, matchSearchQuery, sportLabel, sportsLabel, sportTileLabel } from './stayDisplay';
import { useStayCatalog } from './useStayCatalog';

/** Stades montrés d'abord (les plus grands). */
const FIRST = 6;

/** Le dessin d'un sport ; le football a déjà son stade. */
const sportArt = (sport: SpectatorSport) => (sport === 'football' ? drawing('stadium') : drawing(`sport${sport[0]!.toUpperCase()}${sport.slice(1)}`));

/**
 * « Matchs à voir » : d'abord les matchs relevés aux dates du voyage (`StayHappenings`). Aucune source libre ne donne tous les
 * sports, et l'app n'invente rien. Elle propose aussi une recherche web par sport (sport, lieu, mois), les matchs vendus par
 * Ticketmaster avec leur page officielle (compte connecté), et les stades et salles d'OpenStreetMap.
 */
export function MatchesScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  return <MatchesContent key={ctx.me.id} ctx={ctx} />;
}

function MatchesContent({ ctx }: { ctx: TripContext }) {
  const { tripId, me } = ctx;
  const { spacing } = useTheme();
  const toast = useToast();
  const stay = useStayCatalog(ctx);
  const { placeName, at, stay: dates, center } = useDiscoverData(ctx);
  const venues = useMemo(() => areaVenues(stay.area), [stay.area]);
  const [allSports, setAllSports] = useState(false);
  const [allVenues, setAllVenues] = useState(false);
  const [events, setEvents] = useState<LocalEvent[] | null>(null);
  const [busy, setBusy] = useState(false);

  const sports = allSports ? SPECTATOR_SPORTS : SPECTATOR_SPORTS.slice(0, MAIN_SPORTS_COUNT);
  const when = dates ? stayMonthLabel(dates.start) : '';
  const fail = () => toast.show(t('stay.matches.cannotOpen'), { tone: 'danger' });
  const search = async (sport: SpectatorSport) => {
    if (!(await openEventLink(webSearchUrl(matchSearchQuery(sport, placeName, dates?.start ?? null))))) fail();
  };
  const openSite = async (venue: Venue) => {
    if (!venue.place.website || !(await openOfficialLink(venue.place.website))) fail();
  };

  // Billetteries officielles : mêmes conditions que la recherche d'événements d'« Organiser ».
  const withTickets = canFindEvents(tripId, me.id) && dates !== null && center !== null;
  const findMatches = async () => {
    if (!dates) return;
    setBusy(true);
    try {
      const found = await findLocalEvents(tripId, center, tripDayList(dates.start, dates.end), me.id);
      setEvents(found.filter((event) => event.category === 'sports'));
    } catch (error) {
      toast.show(error instanceof LocalEventsError ? t(`wishes.events.problem.${error.problem}`) : errorMessage(error), { tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };
  const openTickets = async (event: LocalEvent) => {
    if (!(await openEventLink(event.url))) fail();
  };

  const shownVenues = allVenues ? venues : venues.slice(0, FIRST);
  const title = at && at.length <= 24 ? t('stay.matches.question', { at }) : t('stay.matches.questionHere');

  return (
    <PicturePage
      title={title}
      colors={outingColors.matches}
      info={{ title: t('stay.matches.infoTitle'), lines: [t('stay.matches.info1'), t('stay.matches.info2'), t('stay.matches.info3')], testID: 'matches-info' }}
      right={venues.length > 0 ? <RoundIcon icon="map-outline" onPress={() => router.push(familyMapPath(tripId, 'events', 'sport'))} accessibilityLabel={t('discover.explore.toMap')} testID="matches-map-open" /> : null}
      testID="matches-screen">
      <StopSwitcher trip={ctx.trip} />

      {/* --- Les vrais matchs, aux dates du voyage ------------------------------------ */}
      {dates && center ? <StayHappenings matches tripId={tripId} center={center} start={dates.start} end={dates.end} timezone={ctx.trip.timezone} /> : null}

      {/* --- Un sport = une recherche web neutre (sport, lieu, mois) ------------------- */}
      <View style={{ gap: spacing.sm }}>
        <PictureGrid testID="matches-sports">
          {sports.map((sport, index) => (
            <PictureTile
              key={sport}
              art={sportArt(sport)}
              label={sportTileLabel(sport)}
              colors={roundColor(index)}
              external
              tall
              wide={sports.length % 2 === 1 && index === sports.length - 1}
              onPress={() => void search(sport)}
              accessibilityLabel={t('stay.matches.searchA11y', { sport: sportLabel(sport), place: placeName, when })}
              testID={`matches-sport-${sport}`}
            />
          ))}
        </PictureGrid>
        <Button
          title={allSports ? t('stay.matches.less') : t('stay.matches.more')}
          variant="ghost"
          icon={allSports ? 'chevron-up' : 'chevron-down'}
          onPress={() => setAllSports(!allSports)}
          testID="matches-more-sports"
        />
        <Text variant="caption" tone="tertiary" align="center">
          {t('stay.matches.hint')}
        </Text>
      </View>

      {/* --- Matchs en vente, avec leur page officielle (compte connecté) -------------- */}
      {withTickets ? (
        <View style={{ gap: spacing.sm }} testID="matches-tickets">
          <Text variant="title2" accessibilityRole="header">
            {t('stay.matches.tickets.title')}
          </Text>
          {events === null ? (
            <Button
              title={busy ? t('stay.matches.tickets.searching') : t('stay.matches.tickets.search')}
              icon="search-outline"
              variant="secondary"
              loading={busy}
              onPress={() => void findMatches()}
              testID="matches-find"
            />
          ) : events.length === 0 ? (
            <Text variant="footnote" tone="secondary" testID="matches-none">
              {t('stay.matches.tickets.none')}
            </Text>
          ) : (
            <Card padding="none">
              {events.map((event, index) => (
                <View key={event.id}>
                  {index > 0 ? <Divider inset={spacing.md} /> : null}
                  <View style={[styles.row, { gap: spacing.sm, padding: spacing.md }]} testID={`matches-event-${event.id}`}>
                    <View style={[styles.flex, { gap: 2 }]}>
                      <Text variant="body" weight="semibold" numberOfLines={2}>
                        {event.title}
                      </Text>
                      <Text variant="footnote" tone="secondary">
                        {[formatDayShort(event.day), event.time, event.venue].filter(Boolean).join(' · ')}
                      </Text>
                    </View>
                    <Button
                      title={t('stay.matches.tickets.open')}
                      icon="ticket-outline"
                      size="sm"
                      variant="tonal"
                      onPress={() => void openTickets(event)}
                      accessibilityLabel={t('stay.matches.tickets.openA11y', { title: event.title })}
                      testID={`matches-open-${event.id}`}
                    />
                  </View>
                </View>
              ))}
            </Card>
          )}
          <Text variant="caption" tone="tertiary">
            {t('stay.matches.tickets.source')}
          </Text>
        </View>
      ) : null}

      {/* --- Stades et salles d'OpenStreetMap ; rien du tout quand la carte n'en connaît pas ---- */}
      {venues.length > 0 || !stay.ready ? (
        <>
          <View style={{ gap: spacing.sm }} testID="matches-venues">
            <View style={[styles.row, { gap: spacing.sm }]}>
              <Text variant="title2" accessibilityRole="header" style={styles.flex}>
                {t('stay.matches.venues')}
              </Text>
              {venues.length > 0 ? (
                <Text variant="footnote" tone="secondary" testID="matches-venues-count">
                  {tn('stay.matches.venuesCount', venues.length)}
                </Text>
              ) : null}
            </View>
            <CatalogStatus stay={stay} when="pending" />
            {venues.length > 0 ? (
              <Card padding="none">
                {shownVenues.map((venue, index) => {
                  const facts = [
                    sportsLabel(venue.place),
                    capacityLabel(venue.place),
                    formatDistance(venue.distanceMeters),
                  ]
                    .filter(Boolean)
                    .join(' · ');
                  return (
                    <View key={venue.place.id}>
                      {index > 0 ? <Divider inset={spacing.md} /> : null}
                      <ListRow
                        title={venue.place.name}
                        subtitle={facts}
                        left={
                          <View style={[styles.icon, { backgroundColor: outingColors.matches.fill }]}>
                            <Icon name="trophy" size={22} color={outingColors.matches.ink} />
                          </View>
                        }
                        onPress={() => router.push(placePath(tripId, venue.place.id))}
                        accessibilityLabel={`${t('stay.matches.openVenueA11y', { name: venue.place.name })}. ${facts}`}
                        chevron={!venue.place.website}
                        action={
                          venue.place.website ? (
                            <IconButton
                              icon="globe-outline"
                              tone="primary"
                              onPress={() => void openSite(venue)}
                              accessibilityLabel={t('stay.matches.siteA11y', { name: venue.place.name })}
                              testID={`matches-site-${venue.place.id}`}
                            />
                          ) : undefined
                        }
                        testID={`matches-venue-${venue.place.id}`}
                      />
                    </View>
                  );
                })}
              </Card>
            ) : null}
            {venues.length > FIRST && !allVenues ? (
              <Button
                title={tn('stay.matches.allVenues', venues.length - FIRST)}
                variant="ghost"
                icon="chevron-down"
                onPress={() => setAllVenues(true)}
                testID="matches-more-venues"
              />
            ) : null}
          </View>
          <Text variant="caption" tone="tertiary" align="center">
            {t('stay.matches.credit')}
          </Text>
        </>
      ) : null}
    </PicturePage>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  icon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
