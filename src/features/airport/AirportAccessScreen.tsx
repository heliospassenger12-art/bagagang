import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { AIRPORTS } from '@/data/airports';
import { useRow } from '@/data/db';
import { useTripContext, type TripContext } from '@/data/hooks';
import {
  ACCESS_MODES,
  AIRPORT_BUFFERS,
  DEFAULT_AIRPORT_BUFFER,
  DEFAULT_CONSUMPTION_L100,
  DEFAULT_FUEL_PRICE_MINOR,
  DEFAULT_PARKING_DAY_MINOR,
  DEFAULT_PORT_BUFFER,
  departureAirportOf,
  PORT_BUFFERS,
  parkingDays,
  planAccess,
  type AccessMode,
  type Airport,
} from '@/domain/airportAccess';
import { hasAccessInfo } from '@/domain/airportInfo';
import { formatTime, zonedDayOf } from '@/domain/dates';
import { startTimeKnown } from '@/domain/eventTime';
import { appleMapsRouteUrl, googleMapsRouteUrl, isValidLatitude, isValidLongitude, type GeoPoint } from '@/domain/itinerary';
import { formatMoney } from '@/domain/money';
import { neutralSearchUrl } from '@/domain/partners';
import { canView } from '@/domain/permissions';
import type { PlanEvent } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { PointChooser } from '@/features/itinerary/PointChooser';
import { ItemUnavailable } from '@/features/planning/ItemUnavailable';
import { goBackOr, planEventPath, planningPath } from '@/features/planning/planDisplay';
import { useMyProfile } from '@/features/profile/useMyProfile';
import { TripUnavailable } from '@/features/trip';
import { OptionSheet } from '@/features/trip/OptionSheet';
import { t, type TKey } from '@/i18n';
import { addAccessTripToPlanning } from '@/services/airportAccess';
import { haptics } from '@/services/haptics';
import { openMapLink } from '@/services/places';
import { setTravelDefaults } from '@/services/profile';
import {
  Button,
  Card,
  Chip,
  Divider,
  Icon,
  InfoButton,
  ListRow,
  MoreOptions,
  Screen,
  ScreenHeader,
  Text,
  TextField,
  useTheme,
  useToast,
} from '@/ui';

import { AirportInfoCard } from './AirportInfoCard';
import { useAirportInfo } from './useAirportInfo';
import { accessNotes, approxMoney, costLines, decimalText, durationLabel, parseDecimal } from './airportModel';

/**
 * « Aller à l'aéroport » depuis la fiche d'un vol, « Aller au port » depuis celle d'un bateau : heure de départ
 * conseillée, essence, péages, parking. Pour un bateau, le port est le point de départ de l'événement (ou un point
 * placé ici, seulement pour le calcul) : aucune info officielle de port n'est connue de l'app.
 */
export default function AirportAccessScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  return <AirportAccess key={ctx.me.id} ctx={ctx} />;
}

function AirportAccess({ ctx }: { ctx: TripContext }) {
  const { tripId, trip, me } = ctx;
  const params = useLocalSearchParams<{ eventId?: string | string[] }>();
  const eventId = Array.isArray(params.eventId) ? params.eventId[0] : params.eventId;
  const flight = useRow('planEvents', eventId);

  const kindOk = flight?.type === 'flight' || flight?.type === 'boat';
  if (!flight || flight.tripId !== tripId || !kindOk || !canView(flight, me.id, trip)) {
    return (
      <ItemUnavailable
        headerTitle={t('airport.title')}
        title={t('planning.unavailable.title')}
        message={t('planning.unavailable.message')}
        backLabel={t('planning.unavailable.back')}
        onBack={() => goBackOr(planningPath(tripId))}
        testID="airport-unavailable"
      />
    );
  }
  return <AirportAccessForm ctx={ctx} flight={flight} />;
}

function AirportAccessForm({ ctx, flight }: { ctx: TripContext; flight: PlanEvent }) {
  const { tripId, trip, me } = ctx;
  const { spacing } = useTheme();
  const toast = useToast();
  const profile = useMyProfile(me.id);
  const currency = trip.baseCurrency;
  const tz = flight.startTimezone;
  // Un vol dont on ne sait que le jour est rangé à 0 h : « Départ conseillé 21:15 », la veille, ferait n'importe quoi.
  const timed = startTimeKnown(flight);
  const isPort = flight.type === 'boat';
  const tx = (key: string) => (isPort ? `airport.port.${key}` : `airport.${key}`) as TKey;

  const [airport, setAirport] = useState<Airport | null>(() => (isPort ? null : departureAirportOf(flight, AIRPORTS)));
  // Bateau : le port = point de départ de l'événement, sinon placé ici (pour le calcul seulement).
  const [portPoint, setPortPoint] = useState<GeoPoint | null>(() =>
    isValidLatitude(flight.latitude) && isValidLongitude(flight.longitude)
      ? { latitude: flight.latitude as number, longitude: flight.longitude as number }
      : null,
  );
  const [portChooser, setPortChooser] = useState(false);
  const portName = flight.location?.trim() || flight.title;
  const target: Pick<Airport, 'point' | 'name'> | null = isPort
    ? portPoint
      ? { point: portPoint, name: portName }
      : null
    : airport;
  const [airportSheet, setAirportSheet] = useState(false);
  const [fromLabel, setFromLabel] = useState(profile?.homeLabel ?? '');
  const [from, setFrom] = useState<GeoPoint | null>(() =>
    profile?.homeLatitude != null && profile.homeLongitude != null
      ? { latitude: profile.homeLatitude, longitude: profile.homeLongitude }
      : null,
  );
  const [chooser, setChooser] = useState(false);
  const [mode, setMode] = useState<AccessMode>('car');
  const [buffer, setBuffer] = useState<number>(isPort ? DEFAULT_PORT_BUFFER : DEFAULT_AIRPORT_BUFFER);
  const [consumption, setConsumption] = useState(decimalText(profile?.carConsumptionL100 ?? DEFAULT_CONSUMPTION_L100));
  const [fuelPrice, setFuelPrice] = useState(decimalText((profile?.fuelPriceMinor ?? DEFAULT_FUEL_PRICE_MINOR) / 100));
  const [days, setDays] = useState(String(parkingDays(zonedDayOf(flight.startsAt, tz), trip.oneWay ? null : trip.endDate)));
  const [parkingPrice, setParkingPrice] = useState(decimalText(DEFAULT_PARKING_DAY_MINOR / 100));
  const [saving, setSaving] = useState(false);

  const consumptionValue = parseDecimal(consumption);
  const fuelValue = parseDecimal(fuelPrice);
  const daysValue = parseDecimal(days);
  const parkingValue = parseDecimal(parkingPrice);
  const settingsValid =
    consumptionValue !== null &&
    consumptionValue >= 1 &&
    consumptionValue <= 40 &&
    fuelValue !== null &&
    fuelValue > 0 &&
    fuelValue <= 100 &&
    daysValue !== null &&
    Number.isInteger(daysValue) &&
    parkingValue !== null;

  const plan = useMemo(() => {
    if (!target || !from || !settingsValid) return null;
    return planAccess(from, target, flight.startsAt, {
      mode,
      bufferMinutes: buffer,
      consumptionL100: consumptionValue,
      fuelPriceMinor: Math.round(fuelValue * 100),
      parkingDays: Math.max(1, daysValue),
      parkingDayMinor: Math.round(parkingValue * 100),
    });
  }, [target, from, settingsValid, flight.startsAt, mode, buffer, consumptionValue, fuelValue, daysValue, parkingValue]);

  const lines = plan ? costLines(plan, mode, Math.max(1, daysValue ?? 1), currency) : [];
  const totalText = plan?.totalMinor != null ? approxMoney(plan.totalMinor, currency) : null;
  const fromText = fromLabel.trim() || t('airport.fromHome');
  const path = target && from ? [from, target.point] : [];
  const travel = mode === 'transit' ? 'transit' : 'driving';
  const routeUrl = Platform.OS === 'ios' ? appleMapsRouteUrl(path, travel) : googleMapsRouteUrl(path, travel);

  const openLink = async (url: string | null) => {
    if (await openMapLink(url)) haptics.light();
    else toast.show(t('airport.linkFailed'), { tone: 'danger' });
  };

  const chooseFrom = async (point: GeoPoint | null) => {
    setFrom(point);
    try {
      await setTravelDefaults(me.id, { home: point ? { label: fromText, ...point } : null }, me.id);
      if (point) toast.show(t('airport.fromSaved'), { tone: 'success', icon: 'home' });
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    }
  };

  const add = async () => {
    if (!plan || !target || !from) return;
    setSaving(true);
    try {
      const created = await addAccessTripToPlanning(
        flight.id,
        {
          type: mode === 'transit' ? 'bus' : 'car',
          title: isPort ? t('airport.port.eventTitle') : t('airport.eventTitle', { code: airport?.code ?? '' }),
          leaveAt: plan.leaveAt,
          arriveAt: plan.arriveAt,
          from,
          fromLabel: fromText,
          airport: target.point,
          airportLabel: target.name,
          notes: accessNotes(plan, mode, lines, totalText),
        },
        me.id,
      );
      if (mode === 'car' || mode === 'dropoff') {
        await setTravelDefaults(
          me.id,
          { home: { label: fromText, ...from }, carConsumptionL100: consumptionValue, fuelPriceMinor: Math.round((fuelValue ?? 0) * 100) },
          me.id,
        );
      }
      haptics.success();
      toast.show(t('airport.added'), { tone: 'success', icon: 'car' });
      router.replace(planEventPath(tripId, created.id));
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    } finally {
      setSaving(false);
    }
  };

  const airportOptions = AIRPORTS.map((item) => ({
    value: item.code,
    label: t('airport.airportOption', { code: item.code, name: item.name }),
  }));
  const official = useAirportInfo(isPort ? null : airport?.code);
  const fuelText = fuelValue !== null ? formatMoney(Math.round(fuelValue * 100), currency) : '—';

  return (
    <Screen
      scroll
      keyboardAvoiding
      header={<ScreenHeader look="transport" sticker="van" title={t(tx('title'))} back={() => goBackOr(planEventPath(tripId, flight.id))} />}
      testID="airport-screen"
    >
      <View style={{ gap: spacing.lg, paddingBottom: spacing.xl }}>
        <Text variant="subhead" tone="secondary">
          {timed ? `${flight.title} · ${formatTime(flight.startsAt, tz)}` : flight.title}
        </Text>

        {/* --- Aéroport et point de départ ------------------------------- */}
        {isPort ? (
          <Card padding="sm">
            <ListRow
              title={portName}
              subtitle={portPoint ? t('airport.port.placed') : t('airport.port.place')}
              left={<Icon name="boat-outline" size={22} tone="primary" />}
              onPress={() => setPortChooser(true)}
              chevron
              accessibilityLabel={`${t('airport.port.port')} : ${portName}`}
              testID="airport-port"
            />
          </Card>
        ) : (
        <Card padding="sm">
          <ListRow
            title={airport ? airport.name : t('airport.airportUnknown')}
            subtitle={airport ? airport.code : undefined}
            left={<Icon name="airplane-outline" size={22} tone="primary" />}
            onPress={() => setAirportSheet(true)}
            chevron
            accessibilityLabel={`${t('airport.airport')} : ${airport ? airport.name : t('airport.airportUnknown')}`}
            testID="airport-airport"
          />
        </Card>
        )}
        <View style={{ gap: spacing.sm }}>
          <TextField
            label={t('airport.from')}
            value={fromLabel}
            onChangeText={setFromLabel}
            placeholder={t('airport.fromPlaceholder')}
            testID="airport-from-label"
          />
          <Button
            title={from ? t('airport.fromPlaced') : t('airport.fromNone')}
            icon={from ? 'checkmark-circle-outline' : 'location-outline'}
            variant={from ? 'secondary' : 'primary'}
            onPress={() => setChooser(true)}
            fullWidth
            testID="airport-from"
          />
        </View>

        {/* --- Mode et marge -------------------------------------------- */}
        <View style={{ gap: spacing.sm }}>
          <Text variant="headline">{t('airport.mode')}</Text>
          <View style={styles.chips}>
            {ACCESS_MODES.map((item) => (
              <Chip
                key={item}
                label={t(`airport.modes.${item}`)}
                selected={mode === item}
                onPress={() => setMode(item)}
                testID={`airport-mode-${item}`}
              />
            ))}
          </View>
          <Text variant="footnote" tone="secondary">
            {t(tx('buffer'))}
          </Text>
          <View style={styles.chips}>
            {(isPort ? PORT_BUFFERS : AIRPORT_BUFFERS).map((minutes) => (
              <Chip
                key={minutes}
                label={t('airport.bufferOption', { label: durationLabel(minutes) })}
                selected={buffer === minutes}
                onPress={() => setBuffer(minutes)}
                testID={`airport-buffer-${minutes}`}
              />
            ))}
          </View>
        </View>

        {mode === 'car' || mode === 'dropoff' ? (
          <MoreOptions
            summary={t('airport.moreSummary', { consumption, fuel: fuelText, days })}
            open={settingsValid ? undefined : true}
            testID="airport-more"
          >
            <TextField
              label={t('airport.consumption')}
              value={consumption}
              onChangeText={setConsumption}
              keyboardType="decimal-pad"
              error={consumptionValue === null || consumptionValue < 1 || consumptionValue > 40 ? t('airport.numberError') : undefined}
              testID="airport-consumption"
            />
            <TextField
              label={`${t('airport.fuelPrice')} (${currency})`}
              value={fuelPrice}
              onChangeText={setFuelPrice}
              keyboardType="decimal-pad"
              error={fuelValue === null || fuelValue <= 0 || fuelValue > 100 ? t('airport.numberError') : undefined}
              testID="airport-fuel"
            />
            {mode === 'car' ? (
              <>
                <TextField
                  label={t('airport.parkingDays')}
                  value={days}
                  onChangeText={setDays}
                  keyboardType="number-pad"
                  error={daysValue === null || !Number.isInteger(daysValue) ? t('airport.numberError') : undefined}
                  testID="airport-days"
                />
                <TextField
                  label={`${t('airport.parkingPrice')} (${currency})`}
                  value={parkingPrice}
                  onChangeText={setParkingPrice}
                  keyboardType="decimal-pad"
                  error={parkingValue === null ? t('airport.numberError') : undefined}
                  testID="airport-parking-price"
                />
              </>
            ) : null}
          </MoreOptions>
        ) : null}

        {/* --- Résultat --------------------------------------------------- */}
        {plan && target ? (
          <View style={{ gap: spacing.sm }} testID="airport-result">
            <View style={styles.titleRow}>
              <Text variant="headline">{t('airport.result')}</Text>
              <InfoButton
                title={t('airport.estimate')}
                lines={[t('airport.info1'), t('airport.info2'), t('airport.info3')]}
                testID="airport-info"
              />
            </View>
            <Card padding="md">
              <View style={{ gap: spacing.xs }}>
                {timed ? (
                  <>
                    <Text variant="title2" testID="airport-leave">
                      {t('airport.leaveAt', { time: formatTime(plan.leaveAt, tz) })}
                    </Text>
                    <Text variant="footnote" tone="secondary">
                      {t(tx('arriveAt'), { time: formatTime(plan.arriveAt, tz), takeoff: formatTime(flight.startsAt, tz) })}
                    </Text>
                  </>
                ) : (
                  <Text variant="headline" testID="airport-time-missing">
                    {t(tx('timeMissing'))}
                  </Text>
                )}
                <Text variant="footnote" tone="secondary" testID="airport-road">
                  {t('airport.road', { km: plan.road.km, duration: durationLabel(plan.road.minutes) })}
                </Text>
              </View>
              {lines.length > 0 ? (
                <View style={{ gap: spacing.xs, marginTop: spacing.md }}>
                  {lines.map((line) => (
                    <View key={line.id} style={styles.costRow} testID={`airport-cost-${line.id}`}>
                      <Text variant="callout">{line.label}</Text>
                      <Text variant="callout">{line.value}</Text>
                    </View>
                  ))}
                  {mode === 'dropoff' ? (
                    <Text variant="caption" tone="tertiary">
                      {t('airport.dropoffNote')}
                    </Text>
                  ) : null}
                  {totalText ? (
                    <>
                      <Divider />
                      <View style={styles.costRow} testID="airport-total">
                        <Text variant="headline">{t('airport.total')}</Text>
                        <Text variant="headline">{totalText}</Text>
                      </View>
                    </>
                  ) : null}
                </View>
              ) : (
                <Text variant="footnote" tone="secondary" style={{ marginTop: spacing.md }}>
                  {t('airport.transitNote')}
                </Text>
              )}
            </Card>

            <Button
              title={t('airport.route')}
              icon="navigate-outline"
              variant="secondary"
              onPress={() => void openLink(routeUrl)}
              fullWidth
              testID="airport-route"
            />
            {mode === 'car' && official !== undefined && !official?.parkingUrl ? (
              <Button
                title={t('airport.parkings')}
                icon="car-outline"
                variant="secondary"
                onPress={() => void openLink(neutralSearchUrl(t(tx('parkingsQuery'), { airport: target.name })))}
                fullWidth
                testID="airport-parkings"
              />
            ) : null}
            {(mode === 'car' || mode === 'dropoff') && plan.tolls && plan.tolls.max > 0 ? (
              <Button
                title={t('airport.tollsCalc')}
                icon="cash-outline"
                variant="secondary"
                onPress={() =>
                  void openLink(neutralSearchUrl(t(tx('tollsQuery'), { from: fromLabel.trim(), airport: target.name })))
                }
                fullWidth
                testID="airport-tolls-calc"
              />
            ) : null}
            {/* Sans l'heure du vol, celle du départ de chez soi serait inventée. */}
            {timed ? <Button title={t('airport.add')} icon="add-circle-outline" onPress={() => void add()} loading={saving} fullWidth testID="airport-add" /> : null}
          </View>
        ) : null}

        {/* --- Ce que dit le site officiel de l'aéroport ----------------------- */}
        {official && (hasAccessInfo(official) || official.parkingUrl) ? (
          <AirportInfoCard info={official} direction="to" showParking={mode === 'car'} testID="airport-official" />
        ) : null}
      </View>

      <OptionSheet
        visible={airportSheet}
        onClose={() => setAirportSheet(false)}
        title={t('airport.airportSheet')}
        options={airportOptions}
        value={airport?.code ?? ''}
        onSelect={(code) => setAirport(AIRPORTS.find((item) => item.code === code) ?? null)}
        searchPlaceholder={t('airport.airportSearch')}
        emptyLabel={t('airport.airportNone')}
        testID="airport-airport-sheet"
      />
      <PointChooser
        visible={chooser}
        onClose={() => setChooser(false)}
        title={t('airport.fromChooser')}
        value={from}
        placeText={fromLabel}
        around={target?.point ?? null}
        onChange={(point) => void chooseFrom(point)}
      />
      {isPort ? (
        <PointChooser
          visible={portChooser}
          onClose={() => setPortChooser(false)}
          title={t('airport.port.chooser')}
          value={portPoint}
          placeText={portName}
          around={from}
          onChange={setPortPoint}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  costRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
});
