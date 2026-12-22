import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { genericTransportCity, TRANSPORT_CITIES } from '@/data/transport';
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
  wantsTransportIdeas,
  type TransportCategory,
  type TransportOption,
} from '@/domain/transport';
import { TripUnavailable } from '@/features/trip';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { useIsOffline } from '@/services/network';
import { openTransportOption } from '@/services/transport';
import { Card, Chip, Icon, Screen, ScreenHeader, Text, useTheme, useToast } from '@/ui';

import { OwnVehicleNotice } from './OwnVehicleNotice';
import { CATEGORY_ICONS, CATEGORY_TONES, KIND_ICONS } from './transportDisplay';
import { TransitLinesCard } from './TransitLinesCard';
import { TransportOptionCard } from './TransportOptionCard';
import { TransportSectionTitle as SectionTitle } from './TransportSectionTitle';

/** Premier paramètre d'adresse lisible. */
function param(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? '';
}

type Filter = TransportCategory | 'all';

/**
 * « Comment se déplacer ici ? » : pour chaque ville du voyage, toutes les façons de se déplacer
 * (transports en commun, taxis et VTC, trottinettes et vélos, marche, voiture, excursions, bateau),
 * avec en tête « Depuis votre arrivée » quand le planning contient un vol ou un train, et les
 * conseils pour un trajet entre deux étapes quand on vient de l'itinéraire.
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

  const meId = ctx?.me.id ?? '';
  const trip = ctx?.trip ?? null;
  const visible = useMemo(
    () => (trip ? tripEvents.filter((event) => canView(event, meId, trip)) : []),
    [tripEvents, meId, trip],
  );
  const cities = useMemo(
    () => (trip ? tripTransportCities(trip.destination, visible, TRANSPORT_CITIES, genericTransportCity) : []),
    [trip, visible],
  );
  const arrivals = useMemo(() => tripArrivals(visible, cities), [visible, cities]);

  if (!ctx || !trip) return <TripUnavailable />;

  const header = <ScreenHeader title={t('transport.title')} subtitle={trip.name} back />;

  // Propre véhicule : on ne propose rien (seulement de quoi changer le réglage).
  if (!wantsTransportIdeas(trip)) {
    return (
      <Screen header={header} scroll testID="transport-screen">
        <OwnVehicleNotice trip={trip} me={ctx.me} creatorName={ctx.usersById[trip.createdBy]?.name ?? '?'} />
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

  const open = async (option: TransportOption) => {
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

  const sections = groupByCategory(cityOptions(city));
  const shownSections = filter === 'all' ? sections : sections.filter((section) => section.category === filter);
  const legPicks = leg && eventCity(leg.to, cities)?.key === city.key ? legOptions(city, leg.meters).slice(0, 4) : [];

  return (
    <Screen header={header} padded={false} testID="transport-screen">
      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xxl, gap: spacing.lg }} showsVerticalScrollIndicator={false}>
        {/* --- Villes du voyage ------------------------------------------------ */}
        {cities.length > 1 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            accessibilityLabel={t('transport.cities')}
            contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.sm }}>
            {cities.map((candidate) => (
              <Chip
                key={candidate.key}
                label={candidate.name}
                icon="location-outline"
                selected={candidate.key === city.key}
                onPress={() => {
                  setChosenCity(candidate.key);
                  setFilter('all');
                }}
                accessibilityLabel={t('transport.cityChipA11y', { city: candidate.name })}
                testID={`transport-city-${candidate.key}`}
              />
            ))}
          </ScrollView>
        ) : null}

        <View style={{ paddingHorizontal: spacing.lg, gap: spacing.md }}>
          <Text variant="title2" accessibilityRole="header" testID="transport-city-title">
            {city.name}
          </Text>
          {city.generic ? (
            <Text variant="callout" tone="secondary">
              {t('transport.genericNote', { city: city.name })}
            </Text>
          ) : null}
          {offline ? (
            <View style={[styles.note, { gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.warningSoft }]}>
              <Icon name="cloud-offline-outline" size={18} tone="warning" />
              <Text variant="footnote" style={styles.flex}>
                {t('transport.offline')}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={{ paddingHorizontal: spacing.lg }}>
          <TransitLinesCard key={city.key} center={city.center} city={city.name} />
        </View>

        {/* --- Trajet entre deux étapes (depuis l'itinéraire) ----------------- */}
        {leg && legPicks.length > 0 ? (
          <View style={{ paddingHorizontal: spacing.lg, gap: spacing.md }} testID="transport-leg">
            <Card style={{ backgroundColor: colors.primarySoft }} elevated={false}>
              <View style={[styles.note, { gap: spacing.sm }]}>
                <Icon name="swap-horizontal" size={20} tone="primary" />
                <Text variant="headline" style={styles.flex} accessibilityRole="header">
                  {t('transport.leg.title')}
                </Text>
              </View>
              <Text variant="subhead" style={{ marginTop: spacing.sm }}>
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
            {legPicks.map((option, index) => (
              <TransportOptionCard
                key={option.id}
                option={option}
                highlighted={index === 0}
                onOpen={(picked) => void open(picked)}
                testID={`transport-leg-option-${option.id}`}
              />
            ))}
          </View>
        ) : null}

        {/* --- Depuis l'aéroport / la gare d'arrivée -------------------------- */}
        {cityArrivals.map((arrival) => {
          const { fromHub, anywhere } = arrivalOptions(city, arrival.hub);
          if (fromHub.length === 0 && anywhere.length === 0) return null;
          return (
            <View key={`${arrival.eventId}-${arrival.hub?.id ?? 'city'}`} style={{ paddingHorizontal: spacing.lg, gap: spacing.md }} testID="transport-arrival">
              <View style={{ gap: spacing.xs }}>
                <Text variant="caption" tone="secondary" style={styles.upper}>
                  {t('transport.arrival.title')}
                </Text>
                <View style={[styles.note, { gap: spacing.sm }]}>
                  <Icon name={arrival.type === 'flight' ? 'airplane' : arrival.type === 'boat' ? 'boat' : 'train'} size={20} tone="accent" />
                  <Text variant="title2" style={styles.flex} accessibilityRole="header">
                    {arrival.hub ? arrival.hub.name : t('transport.arrival.fromCity', { city: arrival.city.name })}
                  </Text>
                </View>
                <Text variant="footnote" tone="secondary">
                  {t('transport.arrival.hint', { title: arrival.title })}
                  {` · ${formatTime(arrival.at, trip.timezone)}`}
                </Text>
              </View>
              {fromHub.map((option, index) => (
                <TransportOptionCard
                  key={option.id}
                  option={option}
                  highlighted={index === 0}
                  onOpen={(picked) => void open(picked)}
                  testID={`transport-arrival-option-${option.id}`}
                />
              ))}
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
                        onPress={() => void open(option)}
                        accessibilityLabel={t('transport.option.openA11y', { name: option.name })}
                        testID={`transport-arrival-app-${option.id}`}
                      />
                    ))}
                  </View>
                </View>
              ) : null}
            </View>
          );
        })}

        {/* --- Filtres par famille --------------------------------------------- */}
        <View style={{ gap: spacing.sm }}>
          <View style={{ paddingHorizontal: spacing.lg }}>
            <Text variant="caption" tone="secondary" style={styles.upper}>
              {t('transport.allWays')}
            </Text>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            accessibilityLabel={t('transport.filters')}
            contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.sm }}>
            <Chip label={t('transport.filterAll')} selected={filter === 'all'} onPress={() => setFilter('all')} testID="transport-filter-all" />
            {sections.map((section) => (
              <Chip
                key={section.category}
                label={t(`transport.categories.${section.category}`)}
                icon={CATEGORY_ICONS[section.category]}
                selected={filter === section.category}
                onPress={() => setFilter(section.category)}
                testID={`transport-filter-${section.category}`}
              />
            ))}
          </ScrollView>
        </View>

        {/* --- Toutes les options, par famille --------------------------------- */}
        {shownSections.map((section) => (
          <View key={section.category} style={{ paddingHorizontal: spacing.lg, gap: spacing.md }} testID={`transport-section-${section.category}`}>
            <SectionTitle
              icon={CATEGORY_ICONS[section.category]}
              title={t(`transport.categories.${section.category}`)}
              tone={CATEGORY_TONES[section.category]}
              count={section.options.length}
            />
            {section.options.map((option) => (
              <TransportOptionCard key={option.id} option={option} onOpen={(picked) => void open(picked)} testID={`transport-option-${option.id}`} />
            ))}
          </View>
        ))}

        <View style={[styles.note, { gap: spacing.sm, paddingHorizontal: spacing.lg }]}>
          <Icon name="information-circle-outline" size={18} tone="tertiary" />
          <Text variant="footnote" tone="tertiary" style={styles.flex} testID="transport-indicative">
            {t('transport.indicative')}
          </Text>
        </View>
      </ScrollView>
    </Screen>
  );

}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  note: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  upper: { textTransform: 'uppercase', letterSpacing: 0.6 },
});
