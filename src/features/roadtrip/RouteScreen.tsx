import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { catalogCityFor } from '@/data/catalog';
import { useTripContext, type TripContext } from '@/data/hooks';
import { session } from '@/data/session';
import { formatDateRange, formatDayShort, todayISO } from '@/domain/dates';
import { cameraToFit, type GlobeCamera } from '@/domain/globe';
import { appleMapsRouteUrl, formatDistance, googleMapsRouteUrl, type GeoPoint } from '@/domain/itinerary';
import { datedStops, parseRoute, routeLabel, routeLegs, routeTotal, stopOnDay } from '@/domain/roadTrip';
import { GlobeView, type GlobeViewHandle } from '@/features/globe/GlobeView';
import type { GlobeMarker } from '@/features/globe/globeData';
import { TripUnavailable } from '@/features/trip';
import { t, tn } from '@/i18n';
import { haptics } from '@/services/haptics';
import { openMapLink } from '@/services/places';
import { Button, Chip, Icon, InfoButton, PressableScale, Screen, ScreenHeader, Text, useTheme } from '@/ui';

import { placedPoints, useRoutePoints } from './routePoints';

const EUROPE: GlobeCamera = { lon: 12, lat: 46, zoom: 2.2 };

export function RouteScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  return <RouteContent ctx={ctx} />;
}

/** « Road trip » : la route tracée sur le globe, puis les étapes dans l'ordre avec leurs dates et distances. */
function RouteContent({ ctx }: { ctx: TripContext }) {
  const { trip, tripId } = ctx;
  const { colors, spacing, radius } = useTheme();
  const { height } = useWindowDimensions();
  const globe = useRef<GlobeViewHandle>(null);
  const [selected, setSelected] = useState<number | null>(null);

  const stops = useMemo(() => parseRoute(trip.destination), [trip.destination]);
  const dated = useMemo(() => datedStops(stops, trip.startDate), [stops, trip.startDate]);
  const here = useMemo(() => stopOnDay(dated, todayISO(new Date(), trip.timezone))?.index ?? null, [dated, trip.timezone]);
  const found = useRoutePoints(useMemo(() => stops.map((stop) => stop.name), [stops]));
  const points = useMemo(() => placedPoints(found), [found]);
  const legs = useMemo(() => routeLegs(points), [points]);
  const total = useMemo(() => routeTotal(legs), [legs]);

  const markers = useMemo<GlobeMarker[]>(
    () =>
      stops.flatMap((stop, index) => {
        const point = points[index];
        if (!point) return [];
        return [
          {
            id: `stop-${index}`,
            lon: point.longitude,
            lat: point.latitude,
            weight: 100 - index,
            kind: 'stop' as const,
            label: stop.name,
            icon: 'flag' as const,
            color: 'city' as const,
            count: index + 1,
            city: null,
            idea: null,
            place: null,
          },
        ];
      }),
    [stops, points],
  );
  // Le trait ne relie que des étapes qui se suivent ET sont placées : jamais de raccourci par-dessus une inconnue.
  const line = useMemo(() => points.map((point) => (point ? { lon: point.longitude, lat: point.latitude } : null)), [points]);
  const drawn = useMemo(() => {
    const runs: { lon: number; lat: number }[][] = [];
    let run: { lon: number; lat: number }[] = [];
    for (const point of line) {
      if (point) run.push(point);
      else {
        if (run.length > 1) runs.push(run);
        run = [];
      }
    }
    if (run.length > 1) runs.push(run);
    return runs;
  }, [line]);
  const longest = useMemo(() => drawn.reduce<{ lon: number; lat: number }[]>((best, run) => (run.length > best.length ? run : best), []), [drawn]);

  const fit = useMemo(() => cameraToFit(markers), [markers]);
  const fitKey = fit ? `${fit.lon.toFixed(2)},${fit.lat.toFixed(2)},${fit.zoom.toFixed(2)}` : '';
  const first = useRef(true);
  // Une étape trouvée après coup (nom cherché en ligne) : la caméra se recadre en douceur.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (fit) globe.current?.flyTo(fit, 700);
    // `fitKey` résume `fit`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey]);

  const showStop = (index: number) => {
    setSelected(index);
    const point = points[index];
    if (!point) return;
    const zoom = Math.max(globe.current?.getCamera().zoom ?? 1, 14);
    globe.current?.flyTo({ lon: point.longitude, lat: point.latitude, zoom }, 700);
  };

  const allPlaced = points.length >= 2 && points.every((point) => point !== null);
  const openRoute = async () => {
    const path = points.filter((point): point is GeoPoint => point !== null);
    const url = Platform.OS === 'ios' ? appleMapsRouteUrl(path, 'driving') : googleMapsRouteUrl(path, 'driving');
    if (url && (await openMapLink(url))) haptics.light();
  };

  if (stops.length === 0) {
    return (
      <Screen header={<ScreenHeader title={t('roadtrip.title')} subtitle={trip.name} back />}>
        <Text variant="body" tone="secondary" style={{ marginTop: spacing.lg }}>
          {t('roadtrip.helpEdit')}
        </Text>
      </Screen>
    );
  }

  return (
    <Screen
      padded={false}
      edges={['top']}
      header={
        <View style={{ paddingHorizontal: spacing.lg }}>
          <ScreenHeader
            title={t('roadtrip.title')}
            subtitle={trip.name}
            back
            right={<InfoButton title={t('roadtrip.title')} lines={[t('roadtrip.help'), t('roadtrip.helpRoute'), t('roadtrip.helpEdit')]} testID="route-info" />}
          />
        </View>
      }
      testID="route-screen">
      <View
        style={{ height: Math.round(Math.min(380, Math.max(240, height * 0.4))) }}
        accessible
        accessibilityLabel={t('roadtrip.mapA11y', { route: routeLabel(trip.destination) })}>
        <GlobeView
          ref={globe}
          initial={fit ?? EUROPE}
          far={markers}
          near={[]}
          selectedId={selected === null ? null : `stop-${selected}`}
          onPressMarker={(marker) => showStop(Number(marker.id.slice(5)))}
          onPressBackground={() => setSelected(null)}
          spin={false}
          bottomInset={0}
          route={longest}
          clusterRadius={0}
        />
      </View>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.xs }}
        showsVerticalScrollIndicator={false}>
        {dated.map((stop, index) => {
          const state = found[index];
          const leg = legs[index];
          const city = catalogCityFor(stop.name);
          return (
            <View key={`${index}-${stop.name}`}>
              <PressableScale
                onPress={() => showStop(index)}
                haptic="selection"
                accessibilityRole="button"
                accessibilityLabel={t('roadtrip.stop', { n: index + 1 }) + ` : ${stop.name}`}
                style={[
                  styles.stop,
                  {
                    backgroundColor: colors.surface,
                    borderColor: selected === index ? colors.primary : colors.border,
                    borderRadius: radius.md,
                    padding: spacing.md,
                    gap: spacing.md,
                  },
                ]}
                testID={`route-row-${index}`}>
                <View style={[styles.badge, { backgroundColor: colors.primary }]}>
                  <Text variant="subhead" weight="bold" tone="inverse">
                    {index + 1}
                  </Text>
                </View>
                <View style={[styles.flex, { gap: 2 }]}>
                  <Text variant="headline" numberOfLines={1}>
                    {stop.name}
                  </Text>
                  <Text variant="footnote" tone="secondary">
                    {[
                      stop.arrival && stop.departure && stop.nights
                        ? formatDateRange(stop.arrival, stop.departure)
                        : stop.arrival
                          ? formatDayShort(stop.arrival)
                          : null,
                      stop.nights === null ? null : stop.nights === 0 ? t('roadtrip.passing') : tn('roadtrip.nightsCount', stop.nights),
                    ]
                      .filter(Boolean)
                      .join(' · ') || t('roadtrip.undecided')}
                  </Text>
                  {state === 'searching' ? (
                    <Text variant="footnote" tone="secondary">
                      {t('roadtrip.searching')}
                    </Text>
                  ) : state === null ? (
                    <Text variant="footnote" tone="danger" testID={`route-missing-${index}`}>
                      {t('roadtrip.notFound')}
                    </Text>
                  ) : null}
                  {here === index ? (
                    <View style={[styles.inline, { gap: spacing.xs }]}>
                      <Icon name="navigate" size={14} tone="primary" />
                      <Text variant="footnote" tone="primary" weight="semibold">
                        {t('roadtrip.today')}
                      </Text>
                    </View>
                  ) : null}
                </View>
                {city ? (
                  <Chip
                    label={t('roadtrip.activities')}
                    icon="sparkles"
                    onPress={() => {
                      session.setRouteStop(tripId, stop.name);
                      router.dismissTo(`/trip/${tripId}/discover`);
                    }}
                    accessibilityLabel={t('roadtrip.activitiesA11y', { name: stop.name })}
                    testID={`route-activities-${index}`}
                  />
                ) : null}
              </PressableScale>
              {leg ? (
                <View style={[styles.leg, { gap: spacing.sm, paddingVertical: spacing.sm, paddingLeft: spacing.md + 12 }]}>
                  <View style={[styles.dots, { borderColor: colors.border }]} />
                  <Text variant="footnote" tone="secondary" testID={`route-leg-${index}`}>
                    {leg.meters === null ? t('roadtrip.legUnknown') : t('roadtrip.leg', { distance: formatDistance(leg.meters) })}
                  </Text>
                </View>
              ) : null}
            </View>
          );
        })}

        <View style={[styles.total, { marginTop: spacing.md, gap: spacing.sm }]}>
          <Icon name="car-sport-outline" size={20} tone="secondary" />
          <Text variant="callout" weight="semibold" style={styles.flex} testID="route-total">
            {total.meters > 0
              ? t(total.complete ? 'roadtrip.total' : 'roadtrip.totalAtLeast', { distance: formatDistance(total.meters) })
              : t('roadtrip.legUnknown')}
          </Text>
        </View>
        <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
          {allPlaced ? (
            <Button
              title={t('roadtrip.openRoute')}
              icon="navigate-outline"
              onPress={() => void openRoute()}
              accessibilityLabel={t('roadtrip.openRouteA11y')}
              fullWidth
              testID="route-open"
            />
          ) : null}
          <Button
            title={t('roadtrip.edit')}
            icon="create-outline"
            variant="secondary"
            onPress={() => router.push(`/trip/${tripId}/edit`)}
            fullWidth
            testID="route-edit"
          />
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  stop: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5 },
  badge: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  inline: { flexDirection: 'row', alignItems: 'center' },
  leg: { flexDirection: 'row', alignItems: 'center' },
  dots: { height: 22, borderLeftWidth: 2, borderStyle: 'dotted' },
  total: { flexDirection: 'row', alignItems: 'center' },
});
