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
  utcToPickerDate,
  timeZoneLabel,
  zonedDayOf,
} from '@/domain/dates';
import { endPointOf, startPointOf, type GeoPoint } from '@/domain/itinerary';
import { PRIVATE, type ShareSettings } from '@/domain/permissions';
import { defaultReminders } from '@/domain/reminders';
import { attendanceOf, type Attendance } from '@/domain/subgroups';
import type { ISODate, PlanEvent, PlanEventType, TimeZone } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { GpsPointSection } from '@/features/itinerary/GpsPointSection';
import { itineraryPath } from '@/features/itinerary/itineraryPaths';
import type { PointSource } from '@/features/itinerary/PointChooser';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { reverseGeocode } from '@/services/places';
import { createPlanEvent, updatePlanEvent } from '@/services/planning';
import { setPlanEventAttendance } from '@/services/planningGroups';
import { Button, Chip, DateField, MoreOptions, Screen, ScreenHeader, Text, TextField, useTheme, useToast, type IconName } from '@/ui';

import { AttendeesField } from './AttendeesField';
import { ExcursionForm } from './ExcursionForm';
import { defaultStart } from './planDefaults';
import { capitalize, goBackOr, PLAN_TYPE_ICONS, planEventPath, planningPath, planTypeLabel } from './planDisplay';
import { isTransport, PLAN_TYPES, sortReminders, type ReminderDraft } from './planModel';
import { RemindersEditor } from './RemindersEditor';
import { ShareCard } from './ShareCard';
import { useSubgroups } from './subgroupDisplay';
import { useMyProgram } from './useMyProgram';
import { TimeZoneField } from './TimeZoneField';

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
  /** « Où dormez-vous ? » : pas de type d'événement, on choisit seulement la sorte de logement. */
  stayMode?: boolean;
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

/** Sortes de logement de « Où dormez-vous ? ». Rien n'est enregistré à part : la sorte choisie donne le TITRE. */
const STAY_KINDS = ['friends', 'rental', 'hotel', 'home', 'camper', 'tent', 'other'] as const;
type StayKind = (typeof STAY_KINDS)[number];
const STAY_ICONS: Record<StayKind, IconName> = {
  friends: 'people-outline',
  rental: 'key-outline',
  hotel: 'bed-outline',
  home: 'home-outline',
  camper: 'car-outline',
  tent: 'bonfire-outline',
  other: 'ellipsis-horizontal',
};

/** Fin proposée : le jour demandé, en fin de matinée. */
function presetEnd(day?: ISODate | null): Date | null {
  if (!day) return null;
  const date = parseISODate(day);
  if (Number.isNaN(date.getTime())) return null;
  date.setHours(11, 0, 0, 0);
  return date;
}

/**
 * Formulaire d'un événement du planning (création et modification).
 *
 * Les heures saisies sont celles DU LIEU : le sélecteur de date ne connaît
 * que l'heure du téléphone, on convertit donc au moment d'enregistrer
 * (`pickerDateToUtc`) avec le fuseau choisi juste en dessous.
 * Un nouvel événement est PRIVÉ par défaut.
 */
export function PlanEventForm({ ctx, event, onDone, preset, origin = 'planning', stayMode = false }: PlanEventFormProps) {
  const { tripId, trip, me, members, usersById } = ctx;
  const { spacing } = useTheme();
  const toast = useToast();
  const editing = !!event;
  const fromItinerary = origin === 'itinerary' && !editing;
  const phoneTz = useMemo(() => deviceTimeZone(), []);
  const initialType: PlanEventType = event?.type ?? preset?.type ?? 'flight';

  const [type, setType] = useState<PlanEventType>(initialType);
  const [title, setTitle] = useState(event?.title ?? preset?.title ?? '');
  const [titleError, setTitleError] = useState<string | undefined>(undefined);
  const [stayKind, setStayKind] = useState<StayKind>('friends');
  const [startTz, setStartTz] = useState<TimeZone>(event?.startTimezone ?? trip.timezone);
  const myProgram = useMyProgram(ctx);
  const [start, setStart] = useState<Date | null>(() =>
    event ? utcToPickerDate(event.startsAt, event.startTimezone) : defaultStart(trip, myProgram, preset?.day),
  );
  // Jour repris de l'itinéraire : on rappelle que l'heure reste à régler, jusqu'à ce qu'elle le soit.
  const [startTouched, setStartTouched] = useState(false);
  const [startError, setStartError] = useState<string | undefined>(undefined);
  const [endTz, setEndTz] = useState<TimeZone>(event?.endTimezone ?? event?.startTimezone ?? trip.timezone);
  // Tant que le fuseau d'arrivée n'a pas été choisi à la main, il suit celui du départ.
  const [endTzTouched, setEndTzTouched] = useState(!!event?.endTimezone && event.endTimezone !== event.startTimezone);
  const [end, setEnd] = useState<Date | null>(() =>
    event?.endsAt ? utcToPickerDate(event.endsAt, event.endTimezone ?? event.startTimezone) : presetEnd(preset?.endDay),
  );
  const [endError, setEndError] = useState<string | undefined>(undefined);
  const [location, setLocation] = useState(event?.location ?? '');
  const [endLocation, setEndLocation] = useState(event?.endLocation ?? '');
  const [reference, setReference] = useState(event?.reference ?? '');
  const [notes, setNotes] = useState(event?.notes ?? '');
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
  const [share, setShare] = useState<ShareSettings>(PRIVATE);
  // « Qui y va ? » : l'auteur seul par défaut ; un ancien événement (sans réglage) = tous ceux qui le voient.
  const subgroups = useSubgroups(tripId);
  const initialAttendance: Attendance = useMemo(() => {
    if (!event) return { mode: 'people', userIds: [me.id] };
    const stored = attendanceOf(event);
    if (stored) return stored;
    if (event.visibility === 'group') return { mode: 'all' };
    return { mode: 'people', userIds: [event.ownerId, ...(event.visibility === 'custom' ? event.sharedWith : [])] };
  }, [event, me.id]);
  const [attendance, setAttendance] = useState<Attendance>(initialAttendance);
  // En création, « Qui y va ? » suit le partage tant qu'on n'y a pas touché (partagé au groupe → tout le groupe).
  const [attendanceTouched, setAttendanceTouched] = useState(editing);
  const changeShare = (next: ShareSettings) => {
    setShare(next);
    if (attendanceTouched) return;
    setAttendance(next.visibility === 'group' ? { mode: 'all' } : { mode: 'people', userIds: [me.id] });
  };
  const [saving, setSaving] = useState(false);
  // « Excursion » a son propre formulaire (rendez-vous, retour, à emporter).
  const [excursion, setExcursion] = useState(false);

  const transport = isTransport(type);
  // « Plus d'options » s'ouvre d'office si l'événement en a déjà de remplies (ou si un point vient de la carte).
  const [optionsOpen, setOptionsOpen] = useState(
    () =>
      !!preset?.point ||
      (!!event &&
        (!!event.endsAt || !!event.reference || !!event.notes || !!startPointOf(event) || event.startTimezone !== trip.timezone)),
  );
  const optionsSummary = t('planning.form.moreSummary', { count: reminders.length });
  const startIso = start ? pickerDateToUtc(start, startTz) : undefined;

  const chooseType = (next: PlanEventType) => {
    haptics.selection();
    setType(next);
    if (!remindersTouched) setReminders(sortReminders(defaultReminders(next)));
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

  const submit = async () => {
    if (saving) return;
    let valid = true;
    if (title.trim().length === 0) {
      setTitleError(t('planning.form.titleRequired'));
      valid = false;
    }
    if (!start) {
      setStartError(t('planning.form.startRequired'));
      valid = false;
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
      valid = false;
    }
    if (!valid || !startsAt) {
      haptics.warning();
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
      reminders,
      latitude: startPoint ? startPoint.latitude : null,
      longitude: startPoint ? startPoint.longitude : null,
      // Seul un transport a un point d'arrivée.
      endLatitude: transport && endPoint ? endPoint.latitude : null,
      endLongitude: transport && endPoint ? endPoint.longitude : null,
    };
    try {
      if (event) {
        await updatePlanEvent(event.id, input, me.id);
        if (JSON.stringify(attendance) !== JSON.stringify(initialAttendance)) {
          // Le formulaire a prévenu si le partage devait être élargi pour les personnes choisies.
          await setPlanEventAttendance(event.id, attendance, me.id, { widenShare: true });
        }
        haptics.success();
        toast.show(t('planning.form.saved'), { tone: 'success' });
        leave();
      } else {
        const created = await createPlanEvent(tripId, { ...input, share, attendance, widenShare: true }, me.id);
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
  const stay = type === 'lodging';
  const endField = (
    <View style={{ gap: spacing.md }}>
      <DateField
        label={stayMode ? t('stay.home.departure') : stay ? t('planning.form.stayEndLabel') : t('planning.form.endLabel')}
        mode="datetime"
        value={end}
        onChange={(date) => {
          setEnd(date);
          setEndError(undefined);
        }}
        placeholder={t('planning.form.endPlaceholder')}
        error={endError}
        testID="plan-form-end"
      />
      {end && !stayMode ? (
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
          title={
            stayMode
              ? t('stay.home.title')
              : editing
              ? t('planning.form.editTitle')
              : fromItinerary
                ? t('itinerary.add.formTitle')
                : t('planning.form.createTitle')
          }
          back={leave}
        />
      }
      footer={
        <Button
          title={stayMode || editing ? t('planning.form.save') : fromItinerary ? t('itinerary.add.submit') : t('planning.form.create')}
          onPress={submit}
          loading={saving}
          fullWidth
          size="lg"
          testID="plan-form-submit"
        />
      }
      testID="plan-form-screen">
      <View style={{ gap: spacing.xl, paddingTop: spacing.sm }}>
        {stayMode ? (
          <View style={[styles.chips, { gap: spacing.sm }]} accessibilityRole="radiogroup">
            {STAY_KINDS.map((kind) => (
              <Chip
                key={kind}
                label={t(`stay.home.kinds.${kind}`)}
                icon={STAY_ICONS[kind]}
                selected={kind === stayKind}
                onPress={() => {
                  haptics.selection();
                  setStayKind(kind);
                  setTitle(kind === 'other' ? '' : t(`stay.home.kinds.${kind}`));
                  setTitleError(undefined);
                }}
                testID={`stay-kind-${kind}`}
              />
            ))}
          </View>
        ) : (
          <View style={{ gap: spacing.sm }}>
            <Text variant="subhead" weight="medium" tone="secondary">
              {t('planning.form.typeLabel')}
            </Text>
            <View style={[styles.chips, { gap: spacing.sm }]} accessibilityRole="radiogroup">
              {PLAN_TYPES.map((option) => (
                <Chip
                  key={option}
                  label={planTypeLabel(option)}
                  icon={PLAN_TYPE_ICONS[option]}
                  selected={option === type}
                  onPress={() => chooseType(option)}
                  testID={`plan-form-type-${option}`}
                />
              ))}
              <Chip
                label={t('planning.excursion.label')}
                icon="compass-outline"
                onPress={() => {
                  haptics.selection();
                  setExcursion(true);
                }}
                testID="plan-form-type-excursion"
              />
            </View>
          </View>
        )}

        {stayMode && stayKind !== 'other' ? null : (
        <TextField
          label={stayMode ? t('stay.home.otherLabel') : t('planning.form.titleLabel')}
          placeholder={stayMode ? t('stay.home.otherPlaceholder') : t('planning.form.titlePlaceholder')}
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
        )}

        <DateField
          label={stayMode ? t('stay.home.arrival') : t('planning.form.startLabel')}
          mode="datetime"
          value={start}
          onChange={(date) => {
            setStart(date);
            setStartTouched(true);
            setStartError(undefined);
            setEndError(undefined);
          }}
          error={startError}
          helper={!editing && preset?.day && !preset.title && !startTouched ? t('planning.form.startPresetHelper') : undefined}
          testID="plan-form-start"
        />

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
        {editing ? null : (
          <ShareCard
            title={t('planning.form.visibilitySection')}
            value={share}
            onChange={changeShare}
            members={members}
            ownerId={me.id}
            hints={{
              private: t('planning.form.privateHint'),
              group: t('planning.form.groupHint'),
              custom: t('planning.form.customHint'),
            }}
            changeLabel={t('planning.form.changeVisibility')}
            testID="plan-form"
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

        <MoreOptions open={optionsOpen} onOpenChange={setOptionsOpen} summary={optionsSummary} testID="plan-form-more">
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

          <RemindersEditor
            value={reminders}
            onChange={(next) => {
              setReminders(next);
              setRemindersTouched(true);
            }}
          />
        </MoreOptions>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
  start: { alignSelf: 'flex-start' },
});
