import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { atPlace, isThatCity } from '@/data/destinations';
import { useTownBook } from '@/data/townBook';
import { stopTransportCity, TRANSPORT_CITIES } from '@/data/transport';
import { cityNetworkFor, isLive } from '@/data/transport/planNetworks';
import { useRows } from '@/data/db';
import { useTripContext } from '@/data/hooks';
import { formatTime } from '@/domain/dates';
import { formatDistance } from '@/domain/itinerary';
import { canView } from '@/domain/permissions';
import {
  arrivalOptions,
  cityOptions,
  eventCity,
  groupByCategory,
  legBand,
  legOptions,
  tripArrivals,
  tripTransportCities,
  walkingMinutes,
  worksDuring,
  wantsTransportIdeas,
  type TransportCategory,
  type TransportOption,
} from '@/domain/transport';
import { LiveCard } from '@/features/live/LiveCard';
import { PlanCard } from '@/features/live/PlanCard';
import { useTransportCenters } from '@/features/roadtrip/routePoints';
import { TripUnavailable } from '@/features/trip';
import { t } from '@/i18n';
import { useNeedsAccess } from '@/services/companions';
import { haptics } from '@/services/haptics';
import { useIsOffline } from '@/services/network';
import { openTransportOption } from '@/services/transport';
import { Button, Card, CategoryTiles, Chip, Icon, IconTile, PressableScale, Screen, ScreenHeader, SubTabs, Text, tonePalette, useTheme, useToast, type SubTabOption } from '@/ui';

import { CityBanner } from './CityBanner';
import { OwnVehicleNotice } from './OwnVehicleNotice';
import { CATEGORY_ICONS, CATEGORY_TONES, KIND_ICONS } from './transportDisplay';
import { WheelchairCard } from './WheelchairCard';
import { TransitLinesCard } from './TransitLinesCard';
import { TransportOptionList } from './TransportOptionRow';
import { TransportSectionTitle as SectionTitle } from './TransportSectionTitle';

/** Premier paramètre d'adresse lisible. */
function param(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? '';
}

type Filter = TransportCategory | 'all';
type Tab = 'place' | 'arrival' | 'lines' | 'leg';

/**
 * « Comment se déplacer ici ? », un onglet à la fois : « Sur place » (toutes les façons de se déplacer
 * dans la ville, filtrées par famille), « Arrivée » quand le planning contient un vol, un train ou un
 * bateau, « Lignes » (métro et tram à télécharger) et « Trajet » quand on vient de l'itinéraire.
 *
 * Confidentialité : tout part des seuls événements que l'identité affichée voit (`canView`) ; un
 * identifiant d'événement privé d'un autre, glissé dans l'adresse, est simplement ignoré.
 */
export default function TransportScreen() {
  const ctx = useTripContext();
  const theme = useTheme();
  const { colors, spacing, radius } = theme;
  const toast = useToast();
  const offline = useIsOffline();
  const params = useLocalSearchParams<{
    city?: string | string[];
    arrival?: string | string[];
    from?: string | string[];
    to?: string | string[];
    meters?: string | string[];
  }>();
  const tripId = ctx?.tripId ?? null;
  const tripEvents = useRows('planEvents', (row) => row.tripId === tripId, [tripId]);
  const [chosenCity, setChosenCity] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [chosenTab, setChosenTab] = useState<Tab | null>(null);

  const meId = ctx?.me.id ?? '';
  const trip = ctx?.trip ?? null;
  const book = useTownBook((state) => state.byName);
  const visible = useMemo(
    () => (trip ? tripEvents.filter((event) => canView(event, meId, trip)) : []),
    [tripEvents, meId, trip],
  );
  const cities = useMemo(
    () => (trip ? tripTransportCities(trip.destination, visible, TRANSPORT_CITIES, stopTransportCity, isThatCity) : []),
    // Une ville lue entre-temps dit laquelle des deux « Valence » c'est.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [trip, visible, book],
  );
  const arrivals = useMemo(() => tripArrivals(visible, cities), [visible, cities]);
  const centers = useTransportCenters(cities);
  const needsAccess = useNeedsAccess(trip?.id ?? '', ctx?.me.id ?? '');

  if (!ctx || !trip) return <TripUnavailable />;

  const header = <ScreenHeader look="transport" sticker="scooter" title={t('transport.title')} subtitle={trip.name} back />;

  // Propre véhicule : on ne propose rien (seulement de quoi changer le réglage).
  if (!wantsTransportIdeas(trip)) {
    return (
      <Screen header={header} scroll testID="transport-screen">
        <OwnVehicleNotice trip={trip} me={ctx.me} creatorName={ctx.usersById[trip.createdBy]?.name ?? '?'} />
        {needsAccess ? <WheelchairCard city={null} /> : null}
      </Screen>
    );
  }

  // --- Paramètres de l'adresse, vérifiés contre les seuls événements visibles -----------------
  const byId = new Map(visible.map((event) => [event.id, event]));
  const askedArrivalEvent = byId.get(param(params.arrival));
  const askedArrival = askedArrivalEvent
    ? (arrivals.find((arrival) => arrival.eventId === askedArrivalEvent.id) ?? tripArrivals([askedArrivalEvent], cities)[0])
    : undefined;
  const legFrom = byId.get(param(params.from));
  const legTo = byId.get(param(params.to));
  const legMeters = Number(param(params.meters));
  const leg = legFrom && legTo && Number.isFinite(legMeters) && legMeters > 0 ? { from: legFrom, to: legTo, meters: legMeters } : null;

  const defaultCityKey =
    param(params.city) ||
    askedArrival?.city.key ||
    (leg ? eventCity(leg.to, cities)?.key : undefined) ||
    cities[0]?.key;
  const city = cities.find((candidate) => candidate.key === (chosenCity ?? defaultCityKey)) ?? cities[0];

  if (!city) {
    return (
      <Screen header={header} scroll testID="transport-screen">
        <Card>
          <Text variant="callout" tone="secondary">
            {t('transport.noCity')}
          </Text>
        </Card>
      </Screen>
    );
  }

  const open = async (option: Pick<TransportOption, 'url' | 'appUrl'>) => {
    haptics.selection();
    const opened = await openTransportOption(option);
    if (!opened) toast.show(t('transport.openFailed'), { tone: 'danger' });
  };

  // Arrivées dans la ville affichée ; celle demandée par l'adresse passe en premier.
  const cityArrivals = arrivals.filter((arrival) => arrival.city.key === city.key);
  if (askedArrival && askedArrival.city.key === city.key) {
    const rest = cityArrivals.filter((arrival) => arrival.eventId !== askedArrival.eventId && arrival.hub?.id !== askedArrival.hub?.id);
    cityArrivals.splice(0, cityArrivals.length, askedArrival, ...rest);
  }

  const arrivalBlocks = cityArrivals
    .map((arrival) => ({ arrival, ...arrivalOptions(city, arrival.hub) }))
    .filter((block) => block.fromHub.length > 0 || block.anywhere.length > 0);

  const sections = groupByCategory(cityOptions(city));
  const legPicks = leg && eventCity(leg.to, cities)?.key === city.key ? legOptions(city, leg.meters).slice(0, 4) : [];

  // --- Onglets : seulement ceux qui ont quelque chose à montrer ---------------------------------
  const tabs: SubTabOption<Tab>[] = [
    { value: 'place', label: t('transport.tabs.place'), icon: 'bus-outline', tone: 'primary' },
    ...(arrivalBlocks.length > 0
      ? [{ value: 'arrival', label: t('transport.tabs.arrival'), icon: 'airplane-outline', tone: 'accent' } as const]
      : []),
    { value: 'lines', label: t('transport.tabs.lines'), icon: 'subway-outline', tone: 'success' },
    ...(legPicks.length > 0
      ? [{ value: 'leg', label: t('transport.tabs.leg'), icon: 'navigate-outline', tone: 'warning' } as const]
      : []),
  ];
  const defaultTab: Tab = legPicks.length > 0 ? 'leg' : askedArrival ? 'arrival' : 'place';
  // Une autre ville peut ne pas avoir l'onglet choisi : on retombe alors sur « Sur place ».
  const wantedTab = chosenTab ?? defaultTab;
  const tab: Tab = tabs.some((option) => option.value === wantedTab) ? wantedTab : 'place';

  const openOption = (option: TransportOption) => void open(option);

  const indicative = (
    <View style={[styles.note, { gap: spacing.sm }]}>
      <Icon name="information-circle-outline" size={18} tone="tertiary" />
      <Text variant="footnote" tone="tertiary" style={styles.flex} testID="transport-indicative">
        {t('transport.indicative')}
      </Text>
    </View>
  );

  // Juste au-dessus des solutions qu'elle concerne : sous la carte de la ville, qui, elle, connaît ses lignes.
  const generic = city.generic ? (
    <Text variant="callout" tone="secondary">
      {t('transport.genericNote')}
    </Text>
  ) : null;

  // La ville sur la carte en 3D, à la place de son illustration : ses bus en direct si son réseau les donne, sinon ses lignes.
  const network = cityNetworkFor(city.place ?? city.name);
  const banner = <CityBanner name={city.name} place={city.place} />;
  // Travaux annoncés : seulement ceux qui tombent pendant ce voyage.
  const works = worksDuring(city, trip.startDate, trip.endDate);
  const seeNetwork = () => network && router.push(`/trip/${tripId}/live?network=${network.id}`);
  const place = (
    <>
      {!network ? banner : isLive(network) ? <LiveCard network={network} onPress={seeNetwork} /> : <PlanCard key={network.id} network={network} fallback={banner} onPress={seeNetwork} />}
      {needsAccess ? <WheelchairCard city={city} /> : null}
      {generic}
      {works.length > 0 ? (
        <Card testID="transport-works" style={{ backgroundColor: colors.warningSoft }} elevated={false}>
          <SectionTitle icon="construct-outline" title={t('transport.works')} tone="warning" />
          {works.map((one) => (
            <View key={one.id} style={{ marginTop: spacing.sm }}>
              <Text variant="subhead" weight="semibold">
                {one.title}
              </Text>
              <Text variant="footnote" tone="secondary">
                {one.text}
              </Text>
            </View>
          ))}
          <Button title={t('transport.worksSite')} variant="ghost" size="sm" onPress={() => void open(works[0])} style={{ marginTop: spacing.sm }} testID="transport-works-site" />
        </Card>
      ) : null}
      {/* Un menu : une ligne par famille, repliée. On touche pour dérouler ses options (une seule à la fois). */}
      <View style={{ gap: spacing.sm }} accessibilityLabel={t('transport.filters')}>
        {sections.map((section) => {
          const opened = filter === section.category;
          const palette = tonePalette(theme, CATEGORY_TONES[section.category]);
          return (
            <View key={section.category} style={{ gap: spacing.sm }} testID={`transport-section-${section.category}`}>
              <PressableScale
                onPress={() => setFilter(opened ? 'all' : section.category)}
                accessibilityRole="button"
                accessibilityState={{ expanded: opened }}
                accessibilityLabel={t(`transport.categories.${section.category}`)}
                testID={`transport-filter-${section.category}`}>
                <View
                  style={[
                    styles.note,
                    {
                      gap: spacing.md,
                      padding: spacing.md,
                      minHeight: 60,
                      borderRadius: radius.lg,
                      backgroundColor: opened ? palette.soft : colors.surface,
                      borderWidth: StyleSheet.hairlineWidth,
                      borderColor: colors.border,
                    },
                  ]}>
                  <IconTile icon={CATEGORY_ICONS[section.category]} />
                  <Text variant="headline" style={styles.flex}>
                    {t(`transport.categories.${section.category}`)}
                  </Text>
                  <Text variant="footnote" tone="secondary">
                    {section.options.length}
                  </Text>
                  <Icon name={opened ? 'chevron-up' : 'chevron-down'} size={18} tone="tertiary" />
                </View>
              </PressableScale>
              {opened ? <TransportOptionList options={section.options} onOpen={openOption} testIDPrefix="transport-option" /> : null}
            </View>
          );
        })}
      </View>
      {indicative}
    </>
  );

  const arrivalPanel = (
    <>
      {arrivalBlocks.map(({ arrival, fromHub, anywhere }) => (
        <View key={`${arrival.eventId}-${arrival.hub?.id ?? 'city'}`} style={{ gap: spacing.md }} testID="transport-arrival">
          <View style={{ gap: spacing.xs }}>
            <View style={[styles.note, { gap: spacing.sm }]}>
              <Icon name={arrival.type === 'flight' ? 'airplane' : arrival.type === 'boat' ? 'boat' : 'train'} size={20} tone="accent" />
              <Text variant="title2" style={styles.flex} accessibilityRole="header">
                {arrival.hub ? arrival.hub.name : t('transport.arrival.fromCity', { at: atPlace(arrival.city.place ?? arrival.city.name) })}
              </Text>
            </View>
            <Text variant="footnote" tone="secondary">
              {t('transport.arrival.hint', { title: arrival.title })}
              {arrival.at ? ` · ${formatTime(arrival.at, trip.timezone)}` : ''}
            </Text>
          </View>
          {fromHub.length > 0 ? (
            <TransportOptionList options={fromHub} onOpen={openOption} testIDPrefix="transport-arrival-option" highlightFirst lineStyle="arrival" />
          ) : null}
          {anywhere.length > 0 ? (
            <View style={{ gap: spacing.sm }}>
              <Text variant="footnote" weight="semibold" tone="secondary">
                {t('transport.arrival.alsoApps')}
              </Text>
              <View style={[styles.wrap, { gap: spacing.sm }]}>
                {anywhere.map((option) => (
                  <Chip
                    key={option.id}
                    label={option.name}
                    icon={KIND_ICONS[option.kind]}
                    onPress={() => openOption(option)}
                    accessibilityLabel={t('transport.option.openA11y', { name: option.name })}
                    testID={`transport-arrival-app-${option.id}`}
                  />
                ))}
              </View>
            </View>
          ) : null}
        </View>
      ))}
      {indicative}
    </>
  );

  const legPanel = leg ? (
    <>
      <View style={{ gap: spacing.md }} testID="transport-leg">
        <Card style={{ backgroundColor: colors.primarySoft }} elevated={false}>
          <Text variant="headline" accessibilityRole="header">
            {t('transport.leg.between', { from: leg.from.title, to: leg.to.title })}
          </Text>
          <Text variant="footnote" tone="secondary" style={{ marginTop: spacing.xs }}>
            {t('transport.leg.distance', { distance: formatDistance(leg.meters), minutes: walkingMinutes(leg.meters) })}
          </Text>
          <Text variant="subhead" weight="medium" style={{ marginTop: spacing.sm }}>
            {t(`transport.leg.advice.${legBand(leg.meters)}`)}
          </Text>
        </Card>
        <SectionTitle icon="sparkles-outline" title={t('transport.leg.recommended')} tone="primary" />
        <TransportOptionList options={legPicks} onOpen={openOption} testIDPrefix="transport-leg-option" highlightFirst />
      </View>
      {indicative}
    </>
  ) : null;

  return (
    <Screen
      header={
        // Villes et onglets restent en haut : on change de sujet sans remonter la page.
        <View style={{ paddingBottom: spacing.sm }}>
          {header}
          <View style={{ gap: spacing.md, paddingTop: spacing.md }}>
            {cities.length > 1 ? (
              <CategoryTiles
                options={cities.map((candidate) => ({
                  value: candidate.key,
                  label: candidate.name,
                  icon: 'location-outline',
                  accessibilityLabel: t('transport.cityChipA11y', { city: candidate.name }),
                  testID: `transport-city-${candidate.key}`,
                }))}
                value={city.key}
                onChange={(key) => {
                  setChosenCity(key);
                  setFilter('all');
                }}
                accessibilityLabel={t('transport.cities')}
                quiet
                testID="transport-cities"
              />
            ) : null}
            <SubTabs
              options={tabs}
              value={tab}
              onChange={setChosenTab}
              accessibilityLabel={t('transport.tabs.label')}
              testID="transport-tabs"
            />
          </View>
        </View>
      }
      scroll
      // Chaque onglet et chaque ville s'ouvrent en haut de page.
      scrollKey={`${city.key}-${tab}`}
      testID="transport-screen">
      <View style={{ gap: spacing.lg, paddingTop: spacing.sm }}>
        {offline ? (
          <View style={[styles.note, { gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.warningSoft }]}>
            <Icon name="cloud-offline-outline" size={18} tone="warning" />
            <Text variant="footnote" style={styles.flex}>
              {t('transport.offline')}
            </Text>
          </View>
        ) : null}
        {tab === 'leg' || tab === 'arrival' ? generic : null}
        {tab === 'leg' ? (
          legPanel
        ) : tab === 'arrival' ? (
          arrivalPanel
        ) : tab === 'lines' ? (
          <TransitLinesCard key={city.key} center={centers[cities.indexOf(city)] ?? null} at={atPlace(city.place ?? city.name)} />
        ) : (
          place
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  note: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
});
