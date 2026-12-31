import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useRow } from '@/data/db';
import { useTripContext, type TripContext } from '@/data/hooks';
import { dateToZonedParts, deviceTimeZone, tzOffsetMinutes, zonedDayOf, zonedPartsToDate, zonedWallTimeToUtc, type WallTime } from '@/domain/dates';
import { JOURNEY_VEHICLES, type JourneyPlace, type JourneyVehicle } from '@/domain/journey';
import { draftJourney, draftOf, draftProblem, journeyOf, usualArrival, type DraftProblem, type JourneyDraft } from '@/domain/journeyPlan';
import { sourceOfEvent, sourceOfTicket } from '@/domain/myTransports';
import { journeyIn } from '@/domain/onTheWay';
import { townNear } from '@/domain/placeSearch';
import { mainDestination } from '@/domain/roadTrip';
import type { ID } from '@/domain/types';
import { sunAt } from '@/earth/sun';
import { errorMessage } from '@/features/common/errorMessage';
import { goBackOr } from '@/features/planning/planDisplay';
import { useMyProfile } from '@/features/profile/useMyProfile';
import { knownStopPoint } from '@/features/roadtrip/routePoints';
import { TripUnavailable } from '@/features/trip';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { editJourney, shareJourney } from '@/services/journeys';
import { Button, Card, Chip, DateField, EmptyState, Icon, Screen, ScreenHeader, SwitchRow, Text, useTheme, useToast } from '@/ui';

import { journeyPath, VEHICLE_ICONS } from './journeyDisplay';
import { readingBook, searchBook, type RadarFiles } from './placeBook';
import { PlaceField } from './PlaceField';
import { setPreview } from './previewStore';
import { SkyScene } from './SkyScene';
import { useRadarFiles } from './useRadarFiles';

/** Réseau lent : on n'attend pas plus longtemps la liste des aéroports, la personne écrira la ville. */
const PATIENCE_MS = 4_000;
const SCENE = 150;

/** « Mon trajet » : ce que le gang verra, à corriger ou à compléter avant de le montrer. */
export function JourneyShareScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  return <Loader key={ctx.me.id} ctx={ctx} />;
}

const one = (value: string | string[] | undefined): string | null => (typeof value === 'string' && value ? value : null);

function Loader({ ctx }: { ctx: TripContext }) {
  const { trip, tripId, me } = ctx;
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ event?: string; ticket?: string; edit?: string }>();
  const message = useRow('messages', one(params.edit));
  const shown = message?.senderId === me.id && message.tripId === tripId ? journeyIn(message) : null;
  // Un trajet à corriger vient peut-être d'un billet : on y relit son numéro.
  const event = useRow('planEvents', one(params.event) ?? shown?.refId);
  const ticket = useRow('tickets', one(params.ticket) ?? (event ? event.ticketId : shown?.refId));
  const profile = useMyProfile(me.id);
  const files = useRadarFiles(true);
  const [late, setLate] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setLate(true), PATIENCE_MS);
    return () => clearTimeout(timer);
  }, []);
  // Parti avec l'écran : une fois montré, un trajet retiré ailleurs ne doit pas vider le formulaire sous les doigts.
  const [asked] = useState(() => ({ edit: one(params.edit), gone: !!params.edit && !shown }));

  const source = event ? sourceOfEvent(event, ticket, me.id) : ticket ? sourceOfTicket(ticket, trip) : null;
  const header = <ScreenHeader look="route" sticker="scooter" title={t('journey.form.title')} back={() => goBackOr(journeyPath(tripId))} />;
  if (asked.gone) {
    return (
      <Screen header={header}>
        <EmptyState sticker="beacon" title={t('journey.form.gone')} />
      </Screen>
    );
  }
  if (source && !files && !late) {
    return (
      <Screen header={header}>
        <ActivityIndicator size="large" color={colors.primary} style={styles.wait} />
      </Screen>
    );
  }
  const read: RadarFiles = files ?? { rails: null, world: null };
  const found = source ? draftJourney(source, readingBook(trip, read)) : null;
  const byCar = (): JourneyDraft => {
    const { towns } = searchBook(trip, read);
    const { homeLatitude: latitude, homeLongitude: longitude } = profile ?? {};
    const home = typeof latitude === 'number' && typeof longitude === 'number' ? townNear({ latitude, longitude }, towns) : null;
    const point = knownStopPoint(mainDestination(trip.destination));
    return { vehicle: 'car', from: home, to: point && townNear(point, towns), departure: null, arrival: null, number: '' };
  };
  return (
    <ShareForm
      ctx={ctx}
      files={read}
      initial={shown ? draftOf(shown.journey) : (found ?? byCar())}
      number={found?.number ?? shown?.journey.number ?? ''}
      numbered={!!shown?.journey.number}
      fixedVehicle={!!source}
      editId={asked.edit}
      eventId={event?.id ?? null}
      ticketId={event ? null : (ticket?.id ?? null)}
      day={source ? new Date(`${zonedDayOf(source.startsAt, source.startTimezone)}T12:00:00`) : null}
    />
  );
}

interface ShareFormProps {
  ctx: TripContext;
  files: RadarFiles;
  initial: JourneyDraft;
  /** Le numéro lu sur le billet : il ne part que si la personne l'allume. */
  number: string;
  numbered: boolean;
  /** Le billet dit déjà en quoi l'on voyage. */
  fixedVehicle: boolean;
  editId: ID | null;
  eventId: ID | null;
  ticketId: ID | null;
  /** Le jour du billet : la roue des dates s'y ouvre quand l'heure manque. */
  day: Date | null;
}

/** « À l'heure d'Ajaccio » : seulement si ce n'est pas celle du téléphone. */
function localHint(place: JourneyPlace | null, time: WallTime | null): string | undefined {
  if (!place || !time) return undefined;
  const iso = zonedWallTimeToUtc(time, place.timezone);
  return tzOffsetMinutes(iso, place.timezone) === tzOffsetMinutes(iso, deviceTimeZone()) ? undefined : t('journey.form.local', { name: place.name });
}

function ShareForm({ ctx: { trip, tripId, me }, files, initial, number, numbered, fixedVehicle, editId, eventId, ticketId, day }: ShareFormProps) {
  const { colors, radius, spacing } = useTheme();
  const toast = useToast();
  const [draft, setDraft] = useState<JourneyDraft>({ ...initial, number: '' });
  const [withNumber, setWithNumber] = useState(numbered);
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const book = useMemo(() => searchBook(trip, files), [trip, files]);
  const change = (next: Partial<JourneyDraft>) => setDraft((before) => ({ ...before, ...next }));

  const { vehicle, from, to, departure } = draft;
  const arrival = draft.arrival ?? usualArrival(draft);
  const final: JourneyDraft = { ...draft, number: withNumber && vehicle === initial.vehicle ? number : '' };
  const problem = tried ? draftProblem(final) : null;
  const errorOf = (...fields: DraftProblem[]) => (problem && fields.includes(problem) ? t(`journey.form.problem.${problem}`) : undefined);

  // Le ciel du départ, dès qu'on connaît la ville et l'heure ; sinon, celui de maintenant.
  const [opened] = useState(() => Date.now());
  const at = from && departure ? Date.parse(zonedWallTimeToUtc(departure, from.timezone)) : opened;
  const sun = sunAt(from?.longitude ?? 6, from?.latitude ?? 47, at).height;

  const ready = () => {
    setTried(true);
    const journey = journeyOf(final);
    if (journey && !draftProblem(final)) return journey;
    haptics.warning();
    return null;
  };
  const submit = async () => {
    const journey = ready();
    if (!journey || saving) return;
    setSaving(true);
    try {
      const message = editId ? await editJourney(editId, journey, me.id) : await shareJourney(tripId, { journey, eventId, ticketId }, me.id);
      haptics.success();
      toast.show(t(editId ? 'journey.form.saved' : 'journey.own.shared'), { tone: 'success', icon: 'eye' });
      // Tout de suite, ce que le gang voit.
      router.dismissTo(journeyPath(tripId, message.id) as Href);
    } catch (error) {
      setSaving(false);
      toast.show(errorMessage(error, { invalid: t('journey.form.over'), 'not-found': t('journey.form.gone') }), { tone: 'danger' });
    }
  };
  const preview = () => {
    const journey = ready();
    if (!journey) return;
    setPreview(journey);
    router.push(`/trip/${tripId}/journey?preview=1` as Href);
  };

  const pickDeparture = (date: Date) => {
    const next = dateToZonedParts(date);
    // Une arrivée devenue impossible est de nouveau estimée.
    setDraft((before) => {
      const moved = { ...before, departure: next };
      return before.arrival && before.from && before.to && !journeyOf(moved) ? { ...moved, arrival: null } : moved;
    });
  };

  return (
    <Screen
      scroll
      keyboardAvoiding
      header={<ScreenHeader look="route" sticker="scooter" title={t('journey.form.title')} back={() => goBackOr(journeyPath(tripId))} />}
      footer={
        <Button title={t(editId ? 'journey.form.save' : 'journey.form.submit')} icon="eye-outline" variant="accent" size="lg" fullWidth loading={saving} onPress={() => void submit()} testID="journey-form-submit" />
      }
      testID="journey-form">
      <View style={{ gap: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xl }}>
        <View style={[styles.scene, { borderRadius: radius.lg }]}>
          <SkyScene vehicle={vehicle} sun={sun} height={SCENE} />
          <View style={[styles.play, { right: spacing.sm, bottom: spacing.sm }]}>
            <Button title={t('journey.form.preview')} icon="play" variant="secondary" size="sm" onPress={preview} testID="journey-form-preview" />
          </View>
        </View>

        {fixedVehicle ? null : (
          <View style={{ gap: spacing.sm }}>
            <Text variant="subhead" weight="medium" tone="secondary">
              {t('journey.form.vehicle')}
            </Text>
            <View style={[styles.chips, { gap: spacing.sm }]}>
              {JOURNEY_VEHICLES.map((kind: JourneyVehicle) => (
                <Chip key={kind} label={t(`journey.vehicle.${kind}`)} icon={VEHICLE_ICONS[kind]} selected={vehicle === kind} onPress={() => change({ vehicle: kind })} testID={`journey-form-${kind}`} />
              ))}
            </View>
          </View>
        )}

        <Card elevated={false} style={{ gap: spacing.md }}>
          <PlaceField label={t('journey.form.from')} vehicle={vehicle} book={book} value={from} onChange={(place) => change({ from: place })} error={errorOf('from', 'same')} testID="journey-form-from" />
          <DateField label={t('journey.form.leaves')} mode="datetime" short value={departure ? zonedPartsToDate(departure) : null} openAt={day} onChange={pickDeparture} error={errorOf('departure')} helper={localHint(from, departure)} testID="journey-form-leaves" />
        </Card>
        <Card elevated={false} style={{ gap: spacing.md }}>
          <PlaceField label={t('journey.form.to')} vehicle={vehicle} book={book} value={to} onChange={(place) => change({ to: place })} error={errorOf('to')} testID="journey-form-to" />
          <DateField
            label={t('journey.form.arrives')}
            mode="datetime"
            short
            value={arrival ? zonedPartsToDate(arrival) : null}
            openAt={departure ? zonedPartsToDate(departure) : null}
            onChange={(date) => change({ arrival: dateToZonedParts(date) })}
            error={errorOf('arrival')}
            helper={arrival && !draft.arrival ? t('journey.form.estimated') : localHint(to, arrival)}
            testID="journey-form-arrives"
          />
        </Card>

        {number && vehicle === initial.vehicle && vehicle !== 'car' ? (
          <Card padding="none" elevated={false} style={styles.scene}>
            <SwitchRow label={t(`journey.form.number.${vehicle}`)} description={t('journey.form.numberHint', { number })} value={withNumber} onValueChange={setWithNumber} testID="journey-form-number" />
          </Card>
        ) : null}

        <View style={{ gap: spacing.sm }} testID="journey-form-seen">
          <Text variant="headline">{t('journey.form.seen')}</Text>
          {(['seenYes', 'seenNo'] as const).map((line) => (
            <View key={line} style={[styles.row, { gap: spacing.sm }]}>
              <Icon name={line === 'seenYes' ? 'eye-outline' : 'lock-closed-outline'} size={20} color={line === 'seenYes' ? colors.primary : colors.private} />
              <Text variant="subhead" tone="secondary" style={styles.flex}>
                {t(`journey.form.${line}`)}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
  scene: { overflow: 'hidden' },
  play: { position: 'absolute' },
  wait: { flex: 1 },
});
