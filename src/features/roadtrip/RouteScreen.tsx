import { router } from 'expo-router';
import { useMemo, useRef } from 'react';
import { Platform, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { useTripContext, type TripContext } from '@/data/hooks';
import { formatDateRange, formatDayShort, todayISO } from '@/domain/dates';
import { cameraToFit, type GlobeCamera } from '@/domain/globe';
import { appleMapsRouteUrl, formatDistance, googleMapsRouteUrl, type GeoPoint } from '@/domain/itinerary';
import { shortPlaceName } from '@/domain/placeNames';
import { datedStops, parseRoute, routeLabel, routeLegs, routeTotal, stopOnDay, type DatedStop } from '@/domain/roadTrip';
import type { EarthLine, EarthPin } from '@/earth/protocol';
import { EarthCard } from '@/features/earth/EarthCard';
import type { EarthMapHandle } from '@/features/earth/earthMapTypes';
import { frameOfPoints } from '@/features/earth/frames';
import { MapCallout } from '@/features/earth/MapCallout';
import { GlobeView, type GlobeViewHandle } from '@/features/globe/GlobeView';
import type { GlobeMarker } from '@/features/globe/globeData';
import { TripUnavailable } from '@/features/trip';
import { t, tn } from '@/i18n';
import { haptics } from '@/services/haptics';
import { openMapLink } from '@/services/places';
import { Button, Chip, EmptyState, globeColors, Icon, InfoButton, PressableScale, Screen, ScreenHeader, Text, useTheme } from '@/ui';

import { placedPoints, useRoutePoints } from './routePoints';
import { pickStop } from './useFocusDestination';
import { usePickedStop } from './usePickedStop';

const EUROPE: GlobeCamera = { lon: 12, lat: 46, zoom: 2.2 };

/** « 12 – 15 janv. · 3 nuits », ou « À décider ». */
function whenOf({ arrival, departure, nights }: DatedStop): string {
  const days = arrival && departure && nights ? formatDateRange(arrival, departure) : arrival ? formatDayShort(arrival) : null;
  const stay = nights === null ? null : nights === 0 ? t('roadtrip.passing') : tn('roadtrip.nightsCount', nights);
  return [days, stay].filter(Boolean).join(' · ') || t('roadtrip.undecided');
}

function StopNumber({ n }: { n: number }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.badge, { backgroundColor: colors.primary }]}>
      <Text variant="subhead" weight="bold" tone="inverse">
        {n}
      </Text>
    </View>
  );
}

export function RouteScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  return <RouteContent ctx={ctx} />;
}

/** « Road trip » : la route tracée sur la Terre, puis les étapes dans l'ordre avec leurs dates et distances. */
function RouteContent({ ctx }: { ctx: TripContext }) {
  const { trip, tripId } = ctx;
  const { colors, spacing, radius } = useTheme();
  const { height } = useWindowDimensions();
  const mapHeight = Math.round(Math.min(400, Math.max(240, height * 0.42)));
  const map = useRef<EarthMapHandle>(null);
  /** L'ancien globe dessiné, quand la Terre en 3D ne peut pas s'afficher. */
  const drawn = useRef<GlobeViewHandle>(null);
  const [selected, setSelected] = usePickedStop(trip.destination);

  const stops = useMemo(() => parseRoute(trip.destination), [trip.destination]);
  const dated = useMemo(() => datedStops(stops, trip.startDate), [stops, trip.startDate]);
  const here = useMemo(() => stopOnDay(dated, todayISO(new Date(), trip.timezone), trip.endDate)?.index ?? null, [dated, trip.timezone, trip.endDate]);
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
            label: shortPlaceName(stop.name),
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
  const runs = useMemo(() => {
    const out: { lon: number; lat: number }[][] = [];
    let run: { lon: number; lat: number }[] = [];
    for (const point of points) {
      if (point) run.push({ lon: point.longitude, lat: point.latitude });
      else {
        out.push(run);
        run = [];
      }
    }
    return [...out, run].filter((part) => part.length > 1);
  }, [points]);
  const longest = useMemo(() => runs.reduce<{ lon: number; lat: number }[]>((best, run) => (run.length > best.length ? run : best), []), [runs]);

  const pins = useMemo<EarthPin[]>(
    () =>
      markers.map((marker, index) => ({
        id: marker.id,
        lon: marker.lon,
        lat: marker.lat,
        color: marker.id === `stop-${selected}` ? globeColors.pins.city : globeColors.pins.step,
        text: String(marker.count),
        label: marker.label,
        weight: 100 - index,
      })),
    [markers, selected],
  );
  const lines = useMemo<EarthLine[]>(
    () => runs.map((run, index) => ({ id: `run-${index}`, points: run.map(({ lon, lat }) => [lon, lat] as const), color: globeColors.pins.step, arc: true })),
    [runs],
  );
  // Une étape trouvée après coup (nom cherché en ligne) : nouvelle zone, la carte se recadre en douceur.
  const frame = useMemo(() => frameOfPoints(points.filter((point) => point !== null), { maxZoom: 9, flat: true }), [points]);

  /** On s'envole vers l'étape ; la toucher encore montre toute la route. */
  const showStop = (index: number) => {
    const point = points[index];
    const next = selected === index ? null : index;
    setSelected(next);
    if (next === null) {
      if (frame) map.current?.fit(frame, 1200);
      return;
    }
    if (!point) return;
    if (drawn.current) drawn.current.flyTo({ lon: point.longitude, lat: point.latitude, zoom: 14 }, 700);
    else map.current?.fly({ lon: point.longitude, lat: point.latitude, zoom: 14.7, pitch: 58 }, { voyage: true, name: shortPlaceName(stops[index].name) });
  };

  const allPlaced = points.length >= 2 && points.every((point) => point !== null);
  const openRoute = async () => {
    const path = points.filter((point): point is GeoPoint => point !== null);
    const url = Platform.OS === 'ios' ? appleMapsRouteUrl(path, 'driving') : googleMapsRouteUrl(path, 'driving');
    if (url && (await openMapLink(url))) haptics.light();
  };

  if (stops.length === 0) {
    return (
      <Screen header={<ScreenHeader look="route" sticker="van" title={t('roadtrip.title')} subtitle={trip.name} back />}>
        <EmptyState sticker="van" title={t('roadtrip.title')} message={t('roadtrip.helpEdit')} actionLabel={t('roadtrip.edit')} onAction={() => router.push(`/trip/${tripId}/edit`)} />
      </Screen>
    );
  }

  return (
    <Screen
      padded={false}
      edges={['top']}
      header={
        <ScreenHeader
          look="route"
          sticker="van"
          title={t('roadtrip.title')}
          subtitle={trip.name}
          back
          right={<InfoButton title={t('roadtrip.title')} lines={[t('roadtrip.help'), t('roadtrip.helpRoute'), t('roadtrip.helpEdit')]} testID="route-info" />}
        />
      }
      testID="route-screen">
      <View style={{ paddingHorizontal: spacing.lg }}>
        <EarthCard
          ref={map}
          height={mapHeight}
          frame={frame}
          pins={pins}
          lines={lines}
          clusterRadius={24}
          selectedId={selected === null ? null : `stop-${selected}`}
          onPin={(id) => showStop(Number(id.slice(5)))}
          card={
            selected === null ? null : (
              <MapCallout left={<StopNumber n={selected + 1} />} title={shortPlaceName(dated[selected].name)} subtitle={whenOf(dated[selected])} onClose={() => showStop(selected)} testID="route-map-stop" />
            )
          }
          cardWhen="wide"
          fallback={
            <View style={{ height: mapHeight }}>
              <GlobeView
                ref={drawn}
                initial={cameraToFit(markers) ?? EUROPE}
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
          }
          accessibilityLabel={t('roadtrip.mapA11y', { route: routeLabel(trip.destination) })}
          testID="route-map"
        />
      </View>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.xs }}
        showsVerticalScrollIndicator={false}>
        {dated.map((stop, index) => {
          const state = found[index];
          const leg = legs[index];
          const name = shortPlaceName(stop.name);
          return (
            <View key={`${index}-${stop.name}`}>
              <View
                style={[
                  styles.stop,
                  {
                    backgroundColor: colors.surface,
                    borderColor: selected === index ? colors.primary : colors.border,
                    borderRadius: radius.md,
                    padding: spacing.md,
                    gap: spacing.md,
                  },
                ]}>
                <PressableScale
                  onPress={() => showStop(index)}
                  haptic="selection"
                  accessibilityRole="button"
                  accessibilityLabel={t('roadtrip.stop', { n: index + 1 }) + ` : ${name}`}
                  style={[styles.flex, styles.line, { gap: spacing.md }]}
                  testID={`route-row-${index}`}>
                  <StopNumber n={index + 1} />
                  <View style={[styles.flex, { gap: 2 }]}>
                    <Text variant="headline" numberOfLines={1}>
                      {name}
                    </Text>
                    <Text variant="footnote" tone="secondary">
                      {whenOf(stop)}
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
                </PressableScale>
                  {state && state !== 'searching' ? (
                    <Chip
                      label={t('roadtrip.activities')}
                      icon="sparkles"
                      onPress={() => {
                        pickStop(tripId, stop.name);
                        router.dismissTo(`/trip/${tripId}/discover`);
                      }}
                      accessibilityLabel={t('roadtrip.activitiesA11y', { name })}
                      testID={`route-activities-${index}`}
                    />
                  ) : null}
              </View>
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
  line: { flexDirection: 'row', alignItems: 'center' },
  stop: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5 },
  badge: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  inline: { flexDirection: 'row', alignItems: 'center' },
  leg: { flexDirection: 'row', alignItems: 'center' },
  dots: { height: 22, borderLeftWidth: 2, borderStyle: 'dotted' },
  total: { flexDirection: 'row', alignItems: 'center' },
});
