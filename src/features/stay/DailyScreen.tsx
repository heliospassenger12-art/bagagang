import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { atPlace, knownDestination, townOfZone } from '@/data/destinations';
import { webSearchUrl } from '@/data/transport/build';
import { useTripContext, type TripContext } from '@/data/hooks';
import { hasPet, needsAccess as someoneNeedsAccess } from '@/domain/companions';
import { canPropose } from '@/domain/access';
import { appleMapsDirectionsUrl, formatDistance, googleMapsDirectionsUrl } from '@/domain/itinerary';
import { shortPlaceName } from '@/domain/placeNames';
import { normalizePhone, placePhones } from '@/domain/phone';
import { dailyGroupsFor, type DailyGroup } from '@/domain/places';
import { dailyPlaces, type DailyPlace } from '@/domain/tripCatalog';
import { AccessLine } from '@/features/discover/AccessLine';
import { accessLabel, fromTown, kindLabel, placePath } from '@/features/discover/discoverDisplay';
import { StopSwitcher } from '@/features/roadtrip/StopSwitcher';
import { TripUnavailable } from '@/features/trip';
import { t, tn } from '@/i18n';
import { startPhoneCall } from '@/services/calls';
import { useCompanions } from '@/services/companions';
import { openEventLink } from '@/services/localEvents';
import { openMapLink } from '@/services/places';
import { Button, Card, Chip, Divider, EmptyState, Icon, IconButton, InfoButton, Screen, ScreenHeader, Text, useTheme, useToast } from '@/ui';

import { CatalogStatus } from './CatalogStatus';
import { DAILY_LOOK } from './dailyLook';
import { DailyMap } from './DailyMap';
import { hoursLabel, onCallSearchQuery, placeTitle } from './stayDisplay';
import { StayHomeCard } from './StayHomeCard';
import { useStayCatalog } from './useStayCatalog';

/** Adresses montrées d'abord par famille (les plus proches). */
const FIRST = 4;
/** Au-delà, on y va plutôt en voiture qu'à pied. */
const WALK_MAX_M = 2000;

/** « Sur place » : supermarchés, boulangeries et pharmacies à 15 km au plus de là où l'on dort. */
export function DailyScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  // `key` : le logement vu dépend de l'identité affichée.
  return <DailyContent key={ctx.me.id} ctx={ctx} />;
}

function DailyContent({ ctx }: { ctx: TripContext }) {
  const { spacing } = useTheme();
  const toast = useToast();
  const stay = useStayCatalog(ctx);
  const { focus, daily } = stay;
  // Distances depuis le point EXACT (logement ou centre), qui ne quitte pas le téléphone.
  const origin = focus?.spot?.exact ?? null;
  // Vétérinaires et animaleries : seulement pour qui a dit voyager avec un animal.
  const counts = useCompanions(ctx.tripId, ctx.me.id);
  const withPet = hasPet(counts);
  // Toilettes adaptées, matériel médical et accès de chaque adresse : seulement avec une personne à mobilité réduite.
  const needsAccess = someoneNeedsAccess(counts);
  // `?first=pharmacy` (« Je suis arrivé ») : ce qu'on cherche vient en tête.
  const { first } = useLocalSearchParams<{ first?: string }>();
  const groups = useMemo(
    () => [...dailyGroupsFor(withPet, needsAccess)].sort((a, b) => Number(b === first) - Number(a === first)).map((group) => {
      const items = dailyPlaces(daily, group, origin);
      return { group, items: needsAccess ? [...items.filter(({ place }) => canPropose(place)), ...items.filter(({ place }) => !canPropose(place))] : items };
    }),
    [daily, origin, withPet, needsAccess, first],
  );
  const lodging = !!focus?.spot?.lodging;
  const city = focus?.name ?? '';
  const start = useMemo(() => origin && { point: origin, label: lodging ? t('stay.daily.home') : city, lodging }, [origin, lodging, city]);
  const [open, setOpen] = useState<Partial<Record<DailyGroup, boolean>>>({});

  const fail = () => toast.show(t('stay.daily.cannotOpen'), { tone: 'danger' });
  const go = async (item: DailyPlace) => {
    const mode = item.distanceMeters > WALK_MAX_M ? 'driving' : 'walking';
    const url = Platform.OS === 'ios' ? appleMapsDirectionsUrl(item.place, mode) : googleMapsDirectionsUrl(item.place, mode);
    if (!(await openMapLink(url))) fail();
  };
  const call = async (phone: string) => {
    if ((await startPhoneCall(normalizePhone(phone.split(/[;,/]/)[0]) ?? phone)) !== 'opened') fail();
  };
  const onCall = async () => {
    if (!focus || !(await openEventLink(webSearchUrl(onCallSearchQuery(focus.name))))) fail();
  };

  // « Autour de Brest » : une région n'a pas de centre.
  const town = focus ? townOfZone(knownDestination(focus.name)) : null;
  const subtitle = focus ? (focus.spot?.lodging ? t('stay.daily.aroundLodging') : town ? t('stay.daily.aroundTown', { from: fromTown(town) }) : t('stay.daily.aroundCenter', { place: shortPlaceName(focus.name) })) : undefined;
  const info = (
    <InfoButton title={t('stay.daily.infoTitle')} lines={[t('stay.daily.info1'), t('stay.daily.info2'), t('stay.daily.info3')]} testID="daily-info" />
  );

  return (
    <Screen scroll header={<ScreenHeader look="daily" title={t('stay.daily.title')} subtitle={subtitle} back right={info} />} testID="daily-screen">
      <View style={{ gap: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xl }}>
        <StopSwitcher trip={ctx.trip} />
        <CatalogStatus stay={stay} when="pending" />
        <StayHomeCard ctx={ctx} place={city} located={lodging} />
        {!daily ? (
          <EmptyState sticker="scooter" title={t('stay.daily.empty')} message={t('stay.daily.emptyHint')} testID="daily-empty" />
        ) : (
          <>
            <DailyMap groups={groups} start={start} onGo={(item) => void go(item)} />
            {groups.map(({ group, items }) => {
              const shown = open[group] ? items : items.slice(0, FIRST);
              return (
                <View key={group} style={{ gap: spacing.sm }} testID={`daily-group-${group}`}>
                  <View style={[styles.row, { gap: spacing.sm }]}>
                    <Icon name={DAILY_LOOK[group].icon} size={20} color={DAILY_LOOK[group].color} />
                    <Text variant="title2" accessibilityRole="header" style={styles.flex}>
                      {t(`stay.daily.groups.${group}`)}
                    </Text>
                    {items.length > 0 ? (
                      <Text variant="footnote" tone="secondary" testID={`daily-count-${group}`}>
                        {tn('stay.daily.count', items.length)}
                      </Text>
                    ) : null}
                  </View>
                  {items.length === 0 ? (
                    <Text variant="footnote" tone="secondary" testID={`daily-none-${group}`}>
                      {t('stay.daily.none')}
                    </Text>
                  ) : (
                    <Card padding="none">
                      {shown.map((item, index) => {
                        const name = placeTitle(item.place);
                        const kind = kindLabel(item.place.kind);
                        const hours = hoursLabel(item.place);
                        const facts = [formatDistance(item.distanceMeters), kind !== name && (group === 'groceries' || group === 'pets') ? kind : null].filter(Boolean).join(' · ');
                        return (
                          <View key={item.place.id}>
                            {index > 0 ? <Divider inset={spacing.md} /> : null}
                            <View style={[styles.row, { gap: spacing.sm, padding: spacing.md }]} testID={`daily-place-${item.place.id}`}>
                              <Pressable
                                style={[styles.flex, { gap: 2, minHeight: 44, justifyContent: 'center' }]}
                                onPress={() => router.push(placePath(ctx.tripId, item.place.id) as Href)}
                                accessibilityRole="button"
                                accessibilityLabel={[t('stay.daily.sheetA11y', { name }), facts, needsAccess && group !== 'toilets' ? accessLabel(item.place) : null].filter(Boolean).join('. ')}
                                testID={`daily-open-${item.place.id}`}>
                                <Text variant="body" weight="semibold" numberOfLines={2}>
                                  {name}
                                </Text>
                                <Text variant="footnote" tone="secondary">
                                  {facts}
                                </Text>
                                {needsAccess && group !== 'toilets' ? <AccessLine place={item.place} /> : null}
                                {hours ? (
                                  <Text variant="footnote" tone="secondary">
                                    {hours}
                                  </Text>
                                ) : null}
                                {item.place.address ? (
                                  <Text variant="caption" tone="tertiary" numberOfLines={2}>
                                    {item.place.address}
                                  </Text>
                                ) : item.place.near ? (
                                  <Text variant="caption" tone="tertiary" numberOfLines={2}>
                                    {t('discover.place.near', { address: item.place.near })}
                                  </Text>
                                ) : null}
                                {item.place.phone ? (
                                  <Text variant="caption" tone="tertiary" selectable>
                                    {placePhones(item.place.phone)}
                                  </Text>
                                ) : null}
                              </Pressable>
                              {item.place.phone && Platform.OS !== 'web' ? (
                                <IconButton
                                  icon="call-outline"
                                  tone="secondary"
                                  onPress={() => void call(item.place.phone as string)}
                                  accessibilityLabel={t('stay.daily.callA11y', { name })}
                                  testID={`daily-call-${item.place.id}`}
                                />
                              ) : null}
                              <IconButton
                                icon="navigate-outline"
                                tone="primary"
                                filled
                                onPress={() => void go(item)}
                                accessibilityLabel={t('stay.daily.goA11y', { name })}
                                testID={`daily-go-${item.place.id}`}
                              />
                            </View>
                          </View>
                        );
                      })}
                    </Card>
                  )}
                  {items.length > FIRST && !open[group] ? (
                    <Button
                      title={tn('stay.daily.more', items.length - FIRST)}
                      variant="ghost"
                      icon="chevron-down"
                      onPress={() => setOpen({ ...open, [group]: true })}
                      testID={`daily-more-${group}`}
                    />
                  ) : null}
                  {group === 'pharmacy' && focus ? (
                    <View style={[styles.row, styles.wrap, { gap: spacing.sm }]}>
                      <Chip
                        label={t('stay.daily.onCall')}
                        icon="search-outline"
                        onPress={() => void onCall()}
                        accessibilityLabel={t('stay.daily.onCallA11y', { at: atPlace(focus.name) })}
                        testID="daily-on-call"
                      />
                      <Text variant="caption" tone="tertiary" style={styles.flex}>
                        {t('stay.daily.onCallHint')}
                      </Text>
                    </View>
                  ) : null}
                </View>
              );
            })}
            <Text variant="caption" tone="tertiary" align="center" testID="daily-bird">
              {focus?.spot?.lodging ? t('stay.daily.birdLodging') : t('stay.daily.birdCenter')}
            </Text>
            <Text variant="caption" tone="tertiary" align="center">
              {t('discover.osm.credit')}
            </Text>
          </>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexWrap: 'wrap' },
});
