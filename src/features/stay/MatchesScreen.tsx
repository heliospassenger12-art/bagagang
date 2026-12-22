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
import { placePath } from '@/features/discover/discoverDisplay';
import { stayMonthLabel } from '@/features/discover/seasonalDisplay';
import { useDiscoverData } from '@/features/discover/useDiscoverData';
import { StopSwitcher } from '@/features/roadtrip/StopSwitcher';
import { TripUnavailable } from '@/features/trip';
import { t, tn } from '@/i18n';
import { canFindEvents, findLocalEvents, LocalEventsError, openEventLink } from '@/services/localEvents';
import { openOfficialLink } from '@/services/officialLinks';
import { Button, Card, Chip, Divider, Icon, IconButton, InfoButton, ListRow, Screen, ScreenHeader, Text, useTheme, useToast } from '@/ui';

import { CatalogStatus } from './CatalogStatus';
import { capacityLabel, matchSearchQuery, sportLabel, sportsLabel } from './stayDisplay';
import { useStayCatalog } from './useStayCatalog';

/** Stades montrés d'abord (les plus grands). */
const FIRST = 6;

/**
 * « Matchs à voir » : aucune source libre ne donne le calendrier de tous les sports, donc l'app n'en
 * invente pas. Elle propose une recherche web par sport (sport, lieu, mois), les matchs vendus par
 * Ticketmaster avec leur page officielle (compte connecté), et les stades et salles d'OpenStreetMap.
 */
export function MatchesScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  return <MatchesContent key={ctx.me.id} ctx={ctx} />;
}

function MatchesContent({ ctx }: { ctx: TripContext }) {
  const { tripId, me } = ctx;
  const { colors, radius, spacing } = useTheme();
  const toast = useToast();
  const stay = useStayCatalog(ctx);
  const { placeName, stay: dates, center } = useDiscoverData(ctx);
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
  const info = (
    <InfoButton title={t('stay.matches.infoTitle')} lines={[t('stay.matches.info1'), t('stay.matches.info2'), t('stay.matches.info3')]} testID="matches-info" />
  );

  return (
    <Screen scroll header={<ScreenHeader title={t('stay.matches.title')} subtitle={placeName || undefined} back right={info} />} testID="matches-screen">
      <View style={{ gap: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xl }}>
        <StopSwitcher trip={ctx.trip} />

        {/* --- Un sport = une recherche web neutre (sport, lieu, mois) ------------------- */}
        <Card testID="matches-sports">
          <View style={[styles.row, { gap: spacing.md }]}>
            <View style={[styles.icon, { backgroundColor: colors.primarySoft, borderRadius: radius.md }]}>
              <Icon name="trophy-outline" size={22} tone="primary" />
            </View>
            <Text variant="footnote" tone="secondary" style={styles.flex}>
              {t('stay.matches.hint')}
            </Text>
          </View>
          <View style={[styles.row, styles.wrap, { gap: spacing.sm, marginTop: spacing.md }]}>
            {sports.map((sport) => (
              <Chip
                key={sport}
                label={sportLabel(sport)}
                onPress={() => void search(sport)}
                accessibilityLabel={t('stay.matches.searchA11y', { sport: sportLabel(sport), place: placeName, when })}
                testID={`matches-sport-${sport}`}
              />
            ))}
            <Chip
              label={allSports ? t('stay.matches.less') : t('stay.matches.more')}
              icon={allSports ? 'chevron-up' : 'chevron-down'}
              selected={allSports}
              onPress={() => setAllSports(!allSports)}
              testID="matches-more-sports"
            />
          </View>
        </Card>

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

        {/* --- Stades et salles d'OpenStreetMap (catalogue du séjour) -------------------- */}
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
          {venues.length === 0 ? (
            stay.ready ? (
              <Text variant="footnote" tone="secondary" testID="matches-no-venues">
                {t('stay.matches.noVenues')}
              </Text>
            ) : null
          ) : (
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
                      onPress={() => router.push(placePath(tripId, venue.place.id))}
                      accessibilityLabel={`${t('stay.matches.openVenueA11y', { name: venue.place.name })}. ${facts}`}
                      chevron={!venue.place.website}
                      right={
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
          )}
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
          {t('discover.osm.credit')}
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexWrap: 'wrap' },
  icon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
