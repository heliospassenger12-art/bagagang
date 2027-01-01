import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import {
  deviceTimeZone,
  formatDayShort,
  parseISODate,
  pickerDateToUtc,
  pickerDateToUtcKeeping,
  toISODate,
  utcToPickerDate,
  timeZoneLabel,
  zonedDayOf,
} from '@/domain/dates';
import { endTimeKnown, startTimeKnown } from '@/domain/eventTime';
import { meanwhile } from '@/domain/freeSlot';
import { endPointOf, startPointOf, type GeoPoint } from '@/domain/itinerary';
import { PRIVATE, type ShareSettings } from '@/domain/permissions';
import { defaultReminders } from '@/domain/reminders';
import { withoutSameHours } from '@/domain/stepVoices';
import { attendanceOf, namesOthers, newStepFor, type Attendance } from '@/domain/subgroups';
import type { ISODate, PlanEvent, PlanEventType, TimeZone } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { SaveFor, useTogether } from '@/features/common/SaveFor';
import { savedDraft, useDraft } from '@/features/common/useDraft';
import { useUnsavedGuard } from '@/features/common/useUnsavedGuard';
import { GpsPointSection } from '@/features/itinerary/GpsPointSection';
import { itineraryPath } from '@/features/itinerary/itineraryPaths';
import type { PointSource } from '@/features/itinerary/PointChooser';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { reverseGeocode } from '@/services/places';
import { createPlanEvent, updatePlanEvent } from '@/services/planning';
import { setPlanEventAttendance } from '@/services/planningGroups';
import { Button, ChoiceTiles, MoreOptions, Screen, ScreenHeader, Text, TextField, useTheme, useToast } from '@/ui';

import { AttendeesField } from './AttendeesField';
import { DayTimeField } from './DayTimeField';
import { ExcursionForm } from './ExcursionForm';
import { defaultStart } from './planDefaults';
import { capitalize, goBackOr, PLAN_TYPE_ICONS, planEventPath, planningPath, planTypeLabel } from './planDisplay';
import { isTransport, NEW_STEP_TYPE, PLAN_TYPES, sortReminders, type ReminderDraft } from './planModel';
import { RemindersEditor } from './RemindersEditor';
import { SameTimeLine } from './SameTimeLine';
import { useSubgroups } from './subgroupDisplay';
import { TimeZoneField } from './TimeZoneField';
import { useMyTime } from './useGangTime';

export interface PlanEventFormProps {
  ctx: TripContext;
  /** Événement à modifier ; absent = création. */
  event?: PlanEvent;
  /** Appelé après l'enregistrement d'une modification (ou son abandon) : l'écran de détail reprend la main. */
  onDone?: () => void;
  /** Valeurs proposées à la création (étape ajoutée depuis l'itinéraire). */
  preset?: PlanEventPreset;
  /** D'où vient la création : `itinerary` adapte les titres et ramène à l'itinéraire une fois l'étape créée. */
  origin?: 'planning' | 'itinerary';
}

export interface PlanEventPreset {
  type?: PlanEventType;
  /** Jour choisi dans l'itinéraire : l'heure reste à régler. */
  day?: ISODate | null;
  /** Point GPS choisi sur la carte (appui long). */
  point?: GeoPoint | null;
  /** Titre proposé (« Chez des proches »). */
  title?: string;
  /** Dernier jour proposé (un logement dure tout le séjour). */
  endDay?: ISODate | null;
}

/** Fin proposée : le jour demandé, en fin de matinée. */
function presetEnd(day?: ISODate | null): Date | null {
  if (!day) return null;
  const date = parseISODate(day);
  if (Number.isNaN(date.getTime())) return null;
  date.setHours(11, 0, 0, 0);
  return date;
}

/** Fin d'un séjour qui commence ce jour-là : le lendemain, en fin de matinée. */
export function morningAfter(start: Date): Date {
  return new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1, 11, 0, 0, 0);
}

/**
 * Formulaire d'un événement du planning (création et modification).
 *
 * Les heures saisies sont celles DU LIEU : le sélecteur de date ne connaît
 * que l'heure du téléphone, on convertit donc au moment d'enregistrer
 * (`pickerDateToUtc`) avec le fuseau choisi juste en dessous.
 * À plusieurs, un nouvel événement se crée « Juste moi » ou « Tout le gang » (`SaveFor`) ; seul, il est privé.
 */
export function PlanEventForm({ ctx, event, onDone, preset, origin = 'planning' }: PlanEventFormProps) {
  const { tripId, trip, me, members, usersById } = ctx;
  const { spacing } = useTheme();
  const toast = useToast();
  const editing = !!event;
  const fromItinerary = origin === 'itinerary' && !editing;
  const phoneTz = useMemo(() => deviceTimeZone(), []);
  const initialType: PlanEventType = event?.type ?? preset?.type ?? NEW_STEP_TYPE;

  const [opened] = useState(event);
  const draftKey = `step:${trip.id}`;
  const [resumed] = useState(() => (event || preset ? null : savedDraft<{ type: PlanEventType; title: string; start: string; end: string; location: string; endLocation: string; reference: string; notes: string }>(draftKey)));
  const [type, setType] = useState<PlanEventType>(resumed?.type ?? initialType);
  const [title, setTitle] = useState(event?.title ?? preset?.title ?? resumed?.title ?? '');
  const [titleError, setTitleError] = useState<string | undefined>(undefined);
  const [startTz, setStartTz] = useState<TimeZone>(event?.startTimezone ?? trip.timezone);
  const mine = useMyTime(ctx);
  const together = useTogether(trip, me.id);
  const [start, setStart] = useState<Date | null>(() =>
    event ? utcToPickerDate(event.startsAt, event.startTimezone) : resumed?.start ? new Date(resumed.start) : defaultStart(trip, mine, preset?.day),
  );
  // Réservation importée dont on ne sait que le jour : l'heure reste à donner.
  const [startTimed, setStartTimed] = useState(!event || startTimeKnown(event));
  const [endTimed, setEndTimed] = useState(!event?.endsAt || endTimeKnown(event));
  // Jour repris de l'itinéraire : on rappelle que l'heure reste à régler, jusqu'à ce qu'elle le soit.
  const [startTouched, setStartTouched] = useState(false);
  const [startError, setStartError] = useState<string | undefined>(undefined);
  const [endTz, setEndTz] = useState<TimeZone>(event?.endTimezone ?? event?.startTimezone ?? trip.timezone);
  // Tant que le fuseau d'arrivée n'a pas été choisi à la main, il suit celui du départ.
  const [endTzTouched, setEndTzTouched] = useState(!!event?.endTimezone && event.endTimezone !== event.startTimezone);
  const [end, setEnd] = useState<Date | null>(() =>
    event?.endsAt ? utcToPickerDate(event.endsAt, event.endTimezone ?? event.startTimezone) : resumed?.end ? new Date(resumed.end) : presetEnd(preset?.endDay),
  );
  const [endError, setEndError] = useState<string | undefined>(undefined);
  const [location, setLocation] = useState(event?.location ?? resumed?.location ?? '');
  const [endLocation, setEndLocation] = useState(event?.endLocation ?? resumed?.endLocation ?? '');
  const [reference, setReference] = useState(event?.reference ?? resumed?.reference ?? '');
  const [notes, setNotes] = useState(event?.notes ?? resumed?.notes ?? '');
  const [reminders, setReminders] = useState<ReminderDraft[]>(() =>
    sortReminders(
      event
        ? event.reminders.map((reminder) => ({ offsetMinutes: reminder.offsetMinutes, label: reminder.label }))
        : defaultReminders(initialType),
    ),
  );
  // En création, les rappels conseillés suivent le type tant qu'on n'y a pas touché.
  const [remindersTouched, setRemindersTouched] = useState(editing);
  // Points GPS (facultatifs) : le lieu, ou le départ et l'arrivée d'un transport.
  const [startPoint, setStartPoint] = useState<GeoPoint | null>(() => (event ? startPointOf(event) : preset?.point ?? null));
  const [endPoint, setEndPoint] = useState<GeoPoint | null>(() => (event ? endPointOf(event) : null));
  // « Qui y va ? » : rien tant qu'on n'y a pas touché (création, voir `newStepFor`) ; un ancien événement (sans réglage) = tous ceux qui le voient.
  const subgroups = useSubgroups(tripId);
  const initialAttendance: Attendance | null = useMemo(() => {
    if (!event) return null;
    const stored = attendanceOf(event);
    if (stored) return stored;
    if (event.visibility === 'group') return { mode: 'all' };
    return { mode: 'people', userIds: [event.ownerId, ...(event.visibility === 'custom' ? event.sharedWith : [])] };
  }, [event]);
  const [attendance, setAttendance] = useState<Attendance | null>(initialAttendance);
  const { saving, setSaving, askFirst } = useUnsavedGuard([type, title, start, end, startTz, endTz, location, endLocation, reference, notes, startPoint, endPoint, attendance], resumed !== null);
  useDraft(draftKey, event || preset || saving || ![title, location, endLocation, reference, notes].some((text) => text.trim()) ? null : { type, title, start: start?.toISOString(), end: end?.toISOString(), location, endLocation, reference, notes });
  // « Excursion » a son propre formulaire (rendez-vous, retour, à emporter).
  const [excursion, setExcursion] = useState(false);

  const transport = isTransport(type);
  const stay = type === 'lodging';
  // « Plus d'options » s'ouvre d'office si l'événement en a déjà de remplies (ou si un point vient de la carte).
  const [optionsOpen, setOptionsOpen] = useState(
    () =>
      !!preset?.point ||
      (!!event &&
        (!!event.endsAt || !!event.reference || !!event.notes || !!startPointOf(event) || event.startTimezone !== trip.timezone)),
  );
  const optionsSummary = t(!editing && members.length > 1 ? 'planning.form.moreSummaryGang' : 'planning.form.moreSummary', { count: reminders.length });
  const startIso = start ? pickerDateToUtc(start, startTz) : undefined;
  const sameTime = useMemo(
    () => (startIso && startTimed ? meanwhile({ id: event?.id ?? '', type, startsAt: startIso, endsAt: end ? pickerDateToUtc(end, endTz) : null }, mine) : []),
    [startIso, startTimed, event?.id, type, end, endTz, mine],
  );

  const chooseType = (next: PlanEventType) => {
    haptics.selection();
    setType(next);
    if (!remindersTouched) setReminders(sortReminders(defaultReminders(next)));
  };

  const chooseStart = (date: Date, timed: boolean) => {
    // La fin suit le début : une visite de deux heures en dure toujours deux. Un séjour garde son départ, s'il reste possible.
    if (end && stay) {
      if (end.getTime() <= date.getTime()) setEnd(morningAfter(date));
    } else if (end && start) setEnd(new Date(end.getTime() + date.getTime() - start.getTime()));
    // L'heure est enfin connue : ses rappels habituels, sauf si l'on en a déjà choisi.
    if (timed && !startTimed && reminders.length === 0) setReminders(sortReminders(defaultReminders(type)));
    setStart(date);
    setStartTimed(timed);
    setStartTouched(true);
    setStartError(undefined);
    setEndError(undefined);
  };

  const chooseStartTz = (tz: TimeZone) => {
    setStartTz(tz);
    if (!endTzTouched) setEndTz(tz);
  };

  const leave = () => {
    if (onDone) onDone();
    else goBackOr(fromItinerary ? itineraryPath(tripId) : planningPath(tripId));
  };

  /**
   * Un point vient d'être choisi sur la carte ou par la position : si le champ « Lieu » est vide,
   * on le complète avec l'adresse que le téléphone connaît (rien dans un navigateur ou hors ligne).
   */
  const fillPlace = async (point: GeoPoint | null, source: PointSource, which: 'start' | 'end') => {
    if (!point || (source !== 'map' && source !== 'position')) return;
    if ((which === 'start' ? location : endLocation).trim().length > 0) return;
    const address = await reverseGeocode(point);
    if (!address) return;
    // Mise à jour « si toujours vide » : on n'écrase jamais ce qui a été tapé pendant la recherche.
    const fill = (current: string) => (current.trim().length > 0 ? current : address);
    if (which === 'start') setLocation(fill);
    else setEndLocation(fill);
    toast.show(t('planning.gps.placeFilled'), { icon: 'location-outline' });
  };

  const submit = async (answer?: ShareSettings) => {
    if (saving) return;
    const missing: string[] = [];
    if (title.trim().length === 0) {
      setTitleError(t('planning.form.titleRequired'));
      missing.push(t('planning.form.titleRequired'));
    }
    if (!start) {
      setStartError(t('planning.form.startRequired'));
      missing.push(t('planning.form.startRequired'));
    }
    // Une heure laissée telle quelle garde l'instant enregistré (pas de décalage au ré-enregistrement).
    const startsAt = start
      ? pickerDateToUtcKeeping(start, startTz, { iso: event?.startsAt, tz: event?.startTimezone })
      : null;
    const endsAt = end
      ? pickerDateToUtcKeeping(end, endTz, { iso: event?.endsAt, tz: event?.endTimezone ?? event?.startTimezone })
      : null;
    if (startsAt && endsAt && Date.parse(endsAt) < Date.parse(startsAt)) {
      setEndError(t('planning.form.endBeforeStart'));
      // La fin est rangée dans « Plus d'options » : on l'ouvre pour montrer l'erreur.
      setOptionsOpen(true);
      missing.push(t('planning.form.endBeforeStart'));
    }
    if (missing.length || !startsAt) {
      // Le champ en cause est parfois plus haut, hors de l'écran : on dit ce qui manque.
      haptics.warning();
      toast.show(missing[0], { tone: 'danger' });
      return;
    }
    setSaving(true);
    const input = {
      type,
      title,
      startsAt,
      startTimezone: startTz,
      endsAt,
      endTimezone: endsAt ? endTz : null,
      location,
      // Un hébergement ou une activité n'a qu'un lieu : on ne garde pas une arrivée devenue invisible.
      endLocation: transport ? endLocation : '',
      reference,
      notes,
      // Heure inconnue : rangée à 0 h SANS rappel (voir `eventTime.ts`).
      reminders: startTimed ? reminders : [],
      latitude: startPoint ? startPoint.latitude : null,
      longitude: startPoint ? startPoint.longitude : null,
      // Seul un transport a un point d'arrivée.
      endLatitude: transport && endPoint ? endPoint.latitude : null,
      endLongitude: transport && endPoint ? endPoint.longitude : null,
    };
    try {
      if (event) {
        await updatePlanEvent(event.id, withoutSameHours(input, opened ?? event), me.id);
        if (attendance && JSON.stringify(attendance) !== JSON.stringify(initialAttendance)) {
          // Le formulaire a prévenu si le partage devait être élargi pour les personnes choisies.
          await setPlanEventAttendance(event.id, attendance, me.id, { widenShare: true });
        }
        haptics.success();
        toast.show(t('planning.form.saved'), { tone: 'success' });
        leave();
      } else {
        const created = await createPlanEvent(tripId, { ...input, ...newStepFor(attendance, me.id, answer), widenShare: true }, me.id);
        haptics.success();
        if (fromItinerary) {
          // Retour à l'itinéraire : l'étape y apparaît, au jour indiqué par le message.
          toast.show(
            t('itinerary.add.createdOn', { date: capitalize(formatDayShort(zonedDayOf(created.startsAt, created.startTimezone))) }),
            { tone: 'success', icon: 'location' },
          );
          leave();
        } else {
          toast.show(t('planning.form.created'), { tone: 'success' });
          // `replace` : le bouton retour de la fiche ramène au planning, pas à ce formulaire.
          router.replace(planEventPath(tripId, created.id));
        }
      }
    } catch (error) {
      setSaving(false);
      toast.show(
        errorMessage(error, { invalid: t('planning.form.invalid'), forbidden: t('planning.form.forbidden') }),
        { tone: 'danger' },
      );
    }
  };

  // Un logement n'est complet qu'avec son dernier jour et son point : on ne les cache pas dans « Plus d'options ».
  const endField = (
    <View style={{ gap: spacing.md }}>
      <DayTimeField
        label={stay ? t('planning.form.stayEndLabel') : t('planning.form.endLabel')}
        value={end}
        timed={endTimed}
        openAt={start ? (stay ? morningAfter(start) : start) : null}
        onChange={(date, timed) => {
          setEnd(date);
          setEndTimed(timed);
          setEndError(undefined);
        }}
        placeholder={t('planning.form.endPlaceholder')}
        error={endError}
        testID="plan-form-end"
      />
      {end ? (
        <>
          <TimeZoneField
            label={t('planning.form.endZoneLabel')}
            value={endTz}
            onChange={(tz) => {
              setEndTz(tz);
              setEndTzTouched(true);
              setEndError(undefined);
            }}
            referenceIso={pickerDateToUtc(end, endTz)}
            tripTimezone={trip.timezone}
            testID="plan-form-end-zone"
          />
          <Button
            title={t('planning.form.endClear')}
            icon="close"
            variant="ghost"
            size="sm"
            onPress={() => {
              setEnd(null);
              setEndTimed(true);
              setEndError(undefined);
            }}
            style={styles.start}
            testID="plan-form-end-clear"
          />
        </>
      ) : null}
    </View>
  );
  const gpsField = (
    <GpsPointSection
      transport={transport}
      stay={stay}
      start={startPoint}
      end={endPoint}
      onStartChange={(point, source) => {
        setStartPoint(point);
        void fillPlace(point, source, 'start');
      }}
      onEndChange={(point, source) => {
        setEndPoint(point);
        void fillPlace(point, source, 'end');
      }}
      location={location}
      endLocation={endLocation}
      around={null}
      day={start && toISODate(start)}
      stepId={stay && event?.type === 'lodging' ? event.id : null}
    />
  );

  const whoGoes = (
    <AttendeesField
      value={attendance}
      onChange={setAttendance}
      trip={trip}
      members={members}
      usersById={usersById}
      meId={me.id}
      ownerId={event?.ownerId ?? me.id}
      subgroups={subgroups}
      share={event ? { visibility: event.visibility, sharedWith: event.sharedWith } : PRIVATE}
    />
  );

  if (excursion) {
    return <ExcursionForm ctx={ctx} event={event} onDone={onDone} preset={preset} origin={origin} onOther={editing ? undefined : () => setExcursion(false)} />;
  }

  return (
    <Screen
      scroll
      keyboardAvoiding
      header={
        <ScreenHeader
          look="program"
          sticker="paperPlane"
          title={
            editing
              ? t('planning.form.editTitle')
              : fromItinerary
                ? t('itinerary.add.formTitle')
                : t('planning.form.createTitle')
          }
          back={() => void askFirst(leave)}
        />
      }
      footer={
        <SaveFor
          title={editing ? t('planning.form.save') : fromItinerary ? t('itinerary.add.submit') : t('planning.form.create')}
          ask={!editing && together && !namesOthers(attendance, me.id)}
          loading={saving}
          onSave={(answer) => void submit(answer)}
          testID="plan-form-submit"
        />
      }
      testID="plan-form-screen">
      <View style={{ gap: spacing.xl, paddingTop: spacing.sm }}>
        <View style={{ gap: spacing.sm }}>
          <Text variant="subhead" weight="medium" tone="secondary">
            {t('planning.form.typeLabel')}
          </Text>
          <ChoiceTiles
            options={[
              ...PLAN_TYPES.map((option) => ({ value: option, label: planTypeLabel(option), icon: PLAN_TYPE_ICONS[option], testID: `plan-form-type-${option}` })),
              { value: 'excursion' as const, label: t('planning.excursion.label'), icon: 'compass-outline' as const, testID: 'plan-form-type-excursion' },
            ]}
            value={type}
            onChange={(option) => (option === 'excursion' ? setExcursion(true) : chooseType(option))}
            accessibilityLabel={t('planning.form.typeLabel')}
          />
        </View>

        <TextField
          label={t('planning.form.titleLabel')}
          placeholder={t(`planning.form.titlePlaceholder.${transport ? 'ride' : stay ? 'stay' : 'visit'}`)}
          value={title}
          onChangeText={(text) => {
            setTitle(text);
            if (titleError) setTitleError(undefined);
          }}
          error={titleError}
          maxLength={80}
          returnKeyType="done"
          testID="plan-form-title"
        />

        <View style={{ gap: spacing.sm }}>
          <DayTimeField
            label={t('planning.form.startLabel')}
            value={start}
            timed={startTimed}
            onChange={chooseStart}
            error={startError}
            helper={!editing && preset?.day && !preset.title && !startTouched ? t('planning.form.startPresetHelper') : undefined}
            testID="plan-form-start"
          />
          <SameTimeLine titles={sameTime.map(({ title: other }) => other)} testID="plan-form-overlap" />
        </View>

        <TextField
          label={transport ? t('planning.form.fromLabel') : t('planning.form.locationLabel')}
          placeholder={transport ? t('planning.form.fromPlaceholder') : t('planning.form.locationPlaceholder')}
          value={location}
          onChangeText={setLocation}
          maxLength={120}
          testID="plan-form-location"
        />
        {transport ? (
          <TextField
            label={t('planning.form.toLabel')}
            placeholder={t('planning.form.toPlaceholder')}
            value={endLocation}
            onChangeText={setEndLocation}
            maxLength={120}
            testID="plan-form-end-location"
          />
        ) : null}

        {stay ? gpsField : null}
        {stay ? endField : null}

        {/* Le partage d'un événement existant se règle sur sa fiche (badge privé / partagé). */}
        {editing ? whoGoes : null}

        <MoreOptions open={optionsOpen} onOpenChange={setOptionsOpen} summary={optionsSummary} testID="plan-form-more">
          {editing ? null : whoGoes}
          <TimeZoneField
            label={t('planning.form.startZoneLabel')}
            value={startTz}
            onChange={chooseStartTz}
            referenceIso={startIso}
            tripTimezone={trip.timezone}
            helper={
              startTz === phoneTz ? undefined : t('planning.form.zoneHelper', { zone: timeZoneLabel(startTz) })
            }
            testID="plan-form-start-zone"
          />
          {stay ? null : endField}
          {stay ? null : gpsField}

          <TextField
            label={t('planning.form.referenceLabel')}
            placeholder={t('planning.form.referencePlaceholder')}
            value={reference}
            onChangeText={setReference}
            maxLength={40}
            autoCapitalize="characters"
            autoCorrect={false}
            testID="plan-form-reference"
          />

          <TextField
            label={t('planning.form.notesLabel')}
            placeholder={t('planning.form.notesPlaceholder')}
            value={notes}
            onChangeText={setNotes}
            maxLength={500}
            multiline
            testID="plan-form-notes"
          />

          {startTimed ? (
            <RemindersEditor
              value={reminders}
              onChange={(next) => {
                setReminders(next);
                setRemindersTouched(true);
              }}
            />
          ) : null}
        </MoreOptions>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
  start: { alignSelf: 'flex-start' },
});
