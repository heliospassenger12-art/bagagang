import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { addDays, parseISODate, pickerDateToUtc, pickerDateToUtcKeeping, toISODate, utcToPickerDate, zonedDayOf } from '@/domain/dates';
import { startTimeKnown } from '@/domain/eventTime';
import {
  BRING_MAX,
  EXCURSION_KINDS,
  EXCURSION_REMINDERS,
  excursionDeparture,
  PROVIDER_MAX,
  readExcursion,
  splitBring,
  writeExcursionNotes,
  type ExcursionKind,
} from '@/domain/excursion';
import { startPointOf, type GeoPoint } from '@/domain/itinerary';
import { PRIVATE, type ShareSettings } from '@/domain/permissions';
import { attendanceOf, sameTimeAs, type Attendance } from '@/domain/subgroups';
import type { PlanEvent, TimeZone } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { useUnsavedGuard } from '@/features/common/useUnsavedGuard';
import { GpsPointSection } from '@/features/itinerary/GpsPointSection';
import { itineraryPath } from '@/features/itinerary/itineraryPaths';
import type { PointSource } from '@/features/itinerary/PointChooser';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { reverseGeocode } from '@/services/places';
import { createPlanEvent, updatePlanEvent } from '@/services/planning';
import { setPlanEventAttendance } from '@/services/planningGroups';
import { Button, Chip, DateField, Icon, MoreOptions, Screen, ScreenHeader, Text, TextField, useTheme, useToast } from '@/ui';

import { AttendeesField } from './AttendeesField';
import { EXCURSION_ICONS, excursionKindLabel } from './excursionDisplay';
import { defaultStart } from './planDefaults';
import { goBackOr, planEventPath, planningPath } from './planDisplay';
import type { PlanEventPreset } from './PlanEventForm';
import { sortReminders, type ReminderDraft } from './planModel';
import { RemindersEditor } from './RemindersEditor';
import { ShareCard } from './ShareCard';
import { useSubgroups } from './subgroupDisplay';
import { TimeZoneField } from './TimeZoneField';
import { useMyProgram } from './useMyProgram';

export interface ExcursionFormProps {
  ctx: TripContext;
  /** Excursion à modifier, ou activité à transformer en excursion ; absent = création. */
  event?: PlanEvent;
  /** Modification : rend la main à la fiche. */
  onDone?: () => void;
  preset?: PlanEventPreset;
  origin?: 'planning' | 'itinerary';
  /** Création : revient au choix du type d'événement. */
  onOther?: () => void;
}

const pad = (value: number) => String(value).padStart(2, '0');
const clockOf = (date: Date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`;

const MIDNIGHT = new Date(0, 0, 1);

/** Le jour de `day`, à l'heure de `time`. */
function at(day: Date, time: Date): Date {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), time.getHours(), time.getMinutes(), 0, 0);
}

function clockDate(clock: string | null): Date | null {
  if (!clock) return null;
  const date = new Date();
  date.setHours(Number(clock.slice(0, 2)), Number(clock.slice(3)), 0, 0);
  return date;
}

/**
 * Excursion guidée. Visible : la sorte, le rendez-vous (heure et lieu) et l'heure de retour ; le reste est replié.
 * Enregistrée comme une activité dont le début est le RENDEZ-VOUS (voir src/domain/excursion.ts).
 */
export function ExcursionForm({ ctx, event, onDone, preset, origin = 'planning', onOther }: ExcursionFormProps) {
  const { tripId, trip, me, members, usersById } = ctx;
  const { spacing } = useTheme();
  const toast = useToast();
  const editing = !!event;
  const fromItinerary = origin === 'itinerary' && !editing;
  const myProgram = useMyProgram(ctx);
  const [stored] = useState(() => (event ? readExcursion(event) : null));

  const [kind, setKind] = useState<ExcursionKind>(stored?.kind ?? 'other');
  const [title, setTitle] = useState(() => (stored && event?.title === excursionKindLabel(stored.kind) ? '' : (event?.title ?? '')));
  const [tz, setTz] = useState<TimeZone>(event?.startTimezone ?? trip.timezone);
  // Le jour est proposé, l'heure jamais : un rendez-vous inventé ferait rater le vrai. Sans heure, rangé à 0 h sans rappel.
  const [day, setDay] = useState<Date | null>(() =>
    event ? utcToPickerDate(event.startsAt, event.startTimezone) : defaultStart(trip, myProgram, preset?.day),
  );
  const timeKnown = !!event && startTimeKnown(event);
  const [meetTime, setMeetTime] = useState<Date | null>(() => (event && timeKnown ? utcToPickerDate(event.startsAt, event.startTimezone) : null));
  const start = useMemo(() => (day ? at(day, meetTime ?? MIDNIGHT) : null), [day, meetTime]);
  const [startError, setStartError] = useState<string>();
  const [place, setPlace] = useState(event?.location ?? '');
  const storedEnd = event?.endsAt ? utcToPickerDate(event.endsAt, event.endTimezone ?? event.startTimezone) : null;
  const [backTime, setBackTime] = useState<Date | null>(storedEnd);
  // Dernier jour, seulement pour une excursion de plusieurs jours ; sinon il se déduit de l'heure (le lendemain après minuit).
  const [lastDay, setLastDay] = useState<Date | null>(() => {
    if (!event?.endsAt || !storedEnd) return null;
    const first = zonedDayOf(event.startsAt, event.startTimezone);
    const short = Date.parse(event.endsAt) - Date.parse(event.startsAt) < 86_400_000;
    return short || toISODate(storedEnd) === first ? null : parseISODate(toISODate(storedEnd));
  });
  const [backError, setBackError] = useState<string>();
  const [provider, setProvider] = useState(stored?.provider ?? '');
  const [departure, setDeparture] = useState<Date | null>(() => clockDate(stored?.startTime ?? null));
  const [departureError, setDepartureError] = useState<string>();
  const [bring, setBring] = useState((stored?.bring ?? []).join(', '));
  const [reference, setReference] = useState(event?.reference ?? '');
  const [notes, setNotes] = useState(stored ? stored.notes : (event?.notes ?? ''));
  const [point, setPoint] = useState<GeoPoint | null>(() => (event ? startPointOf(event) : (preset?.point ?? null)));
  const [reminders, setReminders] = useState<ReminderDraft[]>(() =>
    sortReminders((timeKnown ? event.reminders : EXCURSION_REMINDERS).map(({ offsetMinutes, label }) => ({ offsetMinutes, label }))),
  );
  const [share, setShare] = useState<ShareSettings>(PRIVATE);
  const subgroups = useSubgroups(tripId);
  const initialAttendance: Attendance = useMemo(() => {
    if (!event) return { mode: 'people', userIds: [me.id] };
    const known = attendanceOf(event);
    if (known) return known;
    if (event.visibility === 'group') return { mode: 'all' };
    return { mode: 'people', userIds: [event.ownerId, ...(event.visibility === 'custom' ? event.sharedWith : [])] };
  }, [event, me.id]);
  const [attendance, setAttendance] = useState<Attendance>(initialAttendance);
  const [attendanceTouched, setAttendanceTouched] = useState(editing);
  const [optionsOpen, setOptionsOpen] = useState(
    () => !!preset?.point || !!(stored && (stored.provider || stored.startTime || stored.bring.length || stored.notes)) || !!event?.reference || lastDay !== null,
  );
  const { saving, setSaving, askFirst } = useUnsavedGuard([kind, title, day, meetTime, place, backTime, lastDay, provider, departure, bring, reference, notes, point, attendance, share]);

  /** Retour : le jour du rendez-vous (ou le dernier jour choisi), le lendemain si l'heure tombe avant. */
  const end = useMemo(() => {
    if (!start || !backTime) return null;
    if (lastDay) return at(lastDay, backTime);
    const same = at(start, backTime);
    return same > start ? same : at(parseISODate(addDays(toISODate(start), 1)), backTime);
  }, [start, backTime, lastDay]);
  const nextDay = !lastDay && !!start && !!end && toISODate(end) !== toISODate(start);

  const together = useMemo(() => {
    if (!start || !meetTime) return [];
    const startsAt = pickerDateToUtc(start, tz);
    return sameTimeAs({ id: event?.id ?? '', type: 'activity', notes: '[Excursion]', startsAt, endsAt: end ? pickerDateToUtc(end, tz) : null }, myProgram);
  }, [start, meetTime, end, tz, event?.id, myProgram]);

  const changeShare = (next: ShareSettings) => {
    setShare(next);
    if (!attendanceTouched) setAttendance(next.visibility === 'group' ? { mode: 'all' } : { mode: 'people', userIds: [me.id] });
  };

  const leave = () => {
    if (onDone) onDone();
    else goBackOr(fromItinerary ? itineraryPath(tripId) : planningPath(tripId));
  };

  /** Point choisi sur la carte et lieu encore vide : on propose l'adresse que le TÉLÉPHONE connaît. */
  const choosePoint = async (next: GeoPoint | null, source: PointSource) => {
    setPoint(next);
    if (!next || (source !== 'map' && source !== 'position') || place.trim()) return;
    const address = await reverseGeocode(next);
    if (address) setPlace((current) => (current.trim() ? current : address));
  };

  const submit = async () => {
    if (saving) return;
    const startsAt = start ? pickerDateToUtcKeeping(start, tz, { iso: event?.startsAt, tz: event?.startTimezone }) : null;
    const endsAt = end ? pickerDateToUtcKeeping(end, tz, { iso: event?.endsAt, tz: event?.endTimezone ?? event?.startTimezone }) : null;
    const startTime = departure ? clockOf(departure) : null;
    const noStart = !startsAt;
    const backProblem = lastDay && !backTime ? t('planning.excursion.form.backNeeded') : startsAt && endsAt && endsAt <= startsAt ? t('planning.excursion.form.backBefore') : undefined;
    const lateStart = !!startsAt && !!startTime && !backProblem && !excursionDeparture({ startsAt, startTimezone: tz, endsAt }, startTime);
    setStartError(noStart ? t('planning.form.startRequired') : undefined);
    setBackError(backProblem);
    setDepartureError(lateStart ? t('planning.excursion.form.departureInvalid') : undefined);
    if (lateStart) setOptionsOpen(true);
    if (!startsAt || backProblem || lateStart) {
      haptics.warning();
      toast.show(!startsAt ? t('planning.form.startRequired') : (backProblem ?? t('planning.excursion.form.departureInvalid')), { tone: 'danger' });
      return;
    }
    setSaving(true);
    const input = {
      type: 'activity' as const,
      title: title.trim() || excursionKindLabel(kind),
      startsAt,
      startTimezone: tz,
      endsAt,
      endTimezone: endsAt ? tz : null,
      location: place,
      endLocation: '',
      reference,
      notes: writeExcursionNotes({ kind, provider, startTime, bring: splitBring(bring), notes }),
      reminders: meetTime ? reminders : [],
      latitude: point ? point.latitude : null,
      longitude: point ? point.longitude : null,
      endLatitude: null,
      endLongitude: null,
    };
    try {
      if (event) {
        await updatePlanEvent(event.id, input, me.id);
        if (JSON.stringify(attendance) !== JSON.stringify(initialAttendance)) {
          await setPlanEventAttendance(event.id, attendance, me.id, { widenShare: true });
        }
        haptics.success();
        toast.show(t('planning.excursion.form.saved'), { tone: 'success' });
        leave();
        return;
      }
      const created = await createPlanEvent(tripId, { ...input, share, attendance, widenShare: true }, me.id);
      haptics.success();
      toast.show(t('planning.excursion.form.created'), { tone: 'success' });
      if (fromItinerary) leave();
      else router.replace(planEventPath(tripId, created.id));
    } catch (error) {
      setSaving(false);
      toast.show(errorMessage(error, { invalid: t('planning.form.invalid'), forbidden: t('planning.form.forbidden') }), { tone: 'danger' });
    }
  };

  const clear = (label: string, onPress: () => void, testID: string) => (
    <Button title={label} icon="close" variant="ghost" size="sm" onPress={onPress} style={styles.start} testID={testID} />
  );

  return (
    <Screen
      scroll
      keyboardAvoiding
      header={<ScreenHeader title={t(editing ? 'planning.excursion.form.editTitle' : 'planning.excursion.form.createTitle')} back={() => void askFirst(leave)} />}
      footer={
        <Button
          title={t(editing ? 'planning.form.save' : 'planning.excursion.form.create')}
          onPress={submit}
          loading={saving}
          fullWidth
          size="lg"
          testID="excursion-submit"
        />
      }
      testID="excursion-form">
      <View style={{ gap: spacing.xl, paddingTop: spacing.sm }}>
        <View style={{ gap: spacing.sm }}>
          <Text variant="subhead" weight="medium" tone="secondary">
            {t('planning.excursion.form.kind')}
          </Text>
          <View style={[styles.chips, { gap: spacing.sm }]} accessibilityRole="radiogroup">
            {EXCURSION_KINDS.map((option) => (
              <Chip
                key={option}
                label={option === 'other' ? t('planning.types.other') : excursionKindLabel(option)}
                icon={EXCURSION_ICONS[option]}
                selected={option === kind}
                onPress={() => {
                  haptics.selection();
                  setKind(option);
                }}
                testID={`excursion-kind-${option}`}
              />
            ))}
          </View>
        </View>

        <TextField
          label={t('planning.excursion.form.name')}
          placeholder={t('planning.excursion.form.namePlaceholder')}
          value={title}
          onChangeText={setTitle}
          maxLength={80}
          returnKeyType="done"
          testID="excursion-title"
        />

        <View style={{ gap: spacing.md }}>
          <DateField
            label={t('planning.excursion.form.meetingDay')}
            value={day}
            onChange={(date) => {
              setDay(date);
              setStartError(undefined);
              setBackError(undefined);
            }}
            error={startError}
            testID="excursion-day"
          />
          <DateField
            label={t('planning.excursion.form.meetingTime')}
            mode="time"
            value={meetTime}
            onChange={(date) => {
              setMeetTime(date);
              setBackError(undefined);
              setDepartureError(undefined);
            }}
            placeholder={t('planning.excursion.form.meetingPlaceholder')}
            helper={meetTime ? undefined : t('planning.excursion.form.meetingMissing')}
            testID="excursion-meeting"
          />
          <TextField
            label={t('planning.excursion.form.place')}
            placeholder={t('planning.excursion.form.placePlaceholder')}
            value={place}
            onChangeText={setPlace}
            maxLength={120}
            testID="excursion-place"
          />
          <DateField
            label={t('planning.excursion.form.back')}
            mode="time"
            value={backTime}
            onChange={(date) => {
              setBackTime(date);
              setBackError(undefined);
            }}
            placeholder={t('planning.excursion.form.backPlaceholder')}
            error={backError}
            helper={backTime ? (nextDay ? t('planning.excursion.form.backNextDay') : undefined) : t('planning.excursion.form.backMissing')}
            testID="excursion-back"
          />
          {backTime ? clear(t('planning.excursion.form.backClear'), () => setBackTime(null), 'excursion-back-clear') : null}
          {together.length > 0 ? (
            <View style={[styles.row, { gap: spacing.sm }]} accessibilityLiveRegion="polite" testID="excursion-overlap">
              <Icon name="git-compare-outline" size={18} tone="warning" />
              <Text variant="footnote" style={styles.flex}>
                {t('planning.excursion.form.overlap', { titles: together.map((other) => other.title).join(', ') })}
              </Text>
            </View>
          ) : null}
        </View>

        <MoreOptions open={optionsOpen} onOpenChange={setOptionsOpen} summary={t('planning.excursion.form.more')} testID="excursion-more">
          <TextField
            label={t('planning.excursion.form.provider')}
            placeholder={t('planning.excursion.form.providerPlaceholder')}
            value={provider}
            onChangeText={setProvider}
            maxLength={PROVIDER_MAX}
            testID="excursion-provider"
          />
          <DateField
            label={t('planning.excursion.form.departure')}
            mode="time"
            value={departure}
            onChange={(date) => {
              setDeparture(date);
              setDepartureError(undefined);
            }}
            placeholder={t('planning.excursion.form.departurePlaceholder')}
            error={departureError}
            testID="excursion-departure"
          />
          {departure ? clear(t('planning.excursion.form.departureClear'), () => setDeparture(null), 'excursion-departure-clear') : null}
          <TextField
            label={t('planning.excursion.form.bring')}
            placeholder={t('planning.excursion.form.bringPlaceholder')}
            helper={t('planning.excursion.form.bringHelper')}
            value={bring}
            onChangeText={setBring}
            maxLength={BRING_MAX}
            multiline
            testID="excursion-bring"
          />
          <TextField
            label={t('planning.form.referenceLabel')}
            placeholder={t('tickets.form.referencePlaceholder')}
            value={reference}
            onChangeText={setReference}
            maxLength={40}
            autoCapitalize="characters"
            autoCorrect={false}
            testID="excursion-reference"
          />
          <DateField
            label={t('planning.excursion.form.lastDay')}
            value={lastDay}
            openAt={day ? new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1) : null}
            onChange={(date) => {
              setLastDay(date);
              setBackError(undefined);
            }}
            minimumDate={start ? at(start, MIDNIGHT) : undefined}
            placeholder={t('planning.excursion.form.lastDayPlaceholder')}
            testID="excursion-last-day"
          />
          {lastDay ? clear(t('planning.excursion.form.lastDayClear'), () => setLastDay(null), 'excursion-last-day-clear') : null}
          <GpsPointSection
            transport={false}
            stay={false}
            start={point}
            end={null}
            onStartChange={(next, source) => void choosePoint(next, source)}
            onEndChange={() => undefined}
            location={place}
            endLocation=""
            around={null}
          />
          <TimeZoneField
            label={t('planning.form.startZoneLabel')}
            value={tz}
            onChange={setTz}
            referenceIso={start ? pickerDateToUtc(start, tz) : undefined}
            tripTimezone={trip.timezone}
            testID="excursion-zone"
          />
          <TextField
            label={t('planning.form.notesLabel')}
            placeholder={t('tickets.form.notesPlaceholder')}
            value={notes}
            onChangeText={setNotes}
            maxLength={500}
            multiline
            testID="excursion-notes"
          />
          <RemindersEditor value={reminders} onChange={setReminders} />
        </MoreOptions>

        {editing ? null : (
          <ShareCard
            title={t('planning.form.visibilitySection')}
            value={share}
            onChange={changeShare}
            members={members}
            ownerId={me.id}
            hints={{ private: t('planning.form.privateHint'), group: t('planning.form.groupHint'), custom: t('planning.form.customHint') }}
            changeLabel={t('planning.form.changeVisibility')}
            testID="excursion"
          />
        )}
        <AttendeesField
          value={attendance}
          onChange={(next) => {
            setAttendance(next);
            setAttendanceTouched(true);
          }}
          trip={trip}
          members={members}
          usersById={usersById}
          meId={me.id}
          ownerId={event?.ownerId ?? me.id}
          subgroups={subgroups}
          share={event ? { visibility: event.visibility, sharedWith: event.sharedWith } : share}
        />
        {onOther ? (
          <Button title={t('planning.excursion.form.otherType')} variant="ghost" size="sm" onPress={onOther} style={styles.start} testID="excursion-other-type" />
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  start: { alignSelf: 'flex-start' },
});
