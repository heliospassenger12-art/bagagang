import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import {
  deviceTimeZone,
  parseISODate,
  pickerDateToUtc,
  pickerDateToUtcKeeping,
  todayISO,
  utcToPickerDate,
  timeZoneLabel,
} from '@/domain/dates';
import { PRIVATE, type ShareSettings } from '@/domain/permissions';
import { defaultReminders } from '@/domain/reminders';
import type { PlanEvent, PlanEventType, TimeZone, Trip } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { createPlanEvent, updatePlanEvent } from '@/services/planning';
import { Button, Chip, DateField, Screen, ScreenHeader, Text, TextField, useTheme, useToast } from '@/ui';

import { goBackOr, PLAN_TYPE_ICONS, planEventPath, planningPath, planTypeLabel } from './planDisplay';
import { isTransport, PLAN_TYPES, sortReminders, type ReminderDraft } from './planModel';
import { RemindersEditor } from './RemindersEditor';
import { ShareCard } from './ShareCard';
import { TimeZoneField } from './TimeZoneField';

export interface PlanEventFormProps {
  ctx: TripContext;
  /** Événement à modifier ; absent = création. */
  event?: PlanEvent;
  /** Appelé après l'enregistrement d'une modification (ou son abandon) : l'écran de détail reprend la main. */
  onDone?: () => void;
}

/** Date proposée à la création : le premier jour du voyage à 9 h (rien si le voyage est terminé). */
function defaultStart(trip: Trip): Date | null {
  if (trip.endDate < todayISO()) return null;
  const date = parseISODate(trip.startDate);
  if (Number.isNaN(date.getTime())) return null;
  date.setHours(9, 0, 0, 0);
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
export function PlanEventForm({ ctx, event, onDone }: PlanEventFormProps) {
  const { tripId, trip, me, members } = ctx;
  const { spacing } = useTheme();
  const toast = useToast();
  const editing = !!event;
  const phoneTz = useMemo(() => deviceTimeZone(), []);

  const [type, setType] = useState<PlanEventType>(event?.type ?? 'flight');
  const [title, setTitle] = useState(event?.title ?? '');
  const [titleError, setTitleError] = useState<string | undefined>(undefined);
  const [startTz, setStartTz] = useState<TimeZone>(event?.startTimezone ?? trip.timezone);
  const [start, setStart] = useState<Date | null>(() =>
    event ? utcToPickerDate(event.startsAt, event.startTimezone) : defaultStart(trip),
  );
  const [startError, setStartError] = useState<string | undefined>(undefined);
  const [endTz, setEndTz] = useState<TimeZone>(event?.endTimezone ?? event?.startTimezone ?? trip.timezone);
  // Tant que le fuseau d'arrivée n'a pas été choisi à la main, il suit celui du départ.
  const [endTzTouched, setEndTzTouched] = useState(!!event?.endTimezone && event.endTimezone !== event.startTimezone);
  const [end, setEnd] = useState<Date | null>(() =>
    event?.endsAt ? utcToPickerDate(event.endsAt, event.endTimezone ?? event.startTimezone) : null,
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
        : defaultReminders('flight'),
    ),
  );
  // En création, les rappels conseillés suivent le type tant qu'on n'y a pas touché.
  const [remindersTouched, setRemindersTouched] = useState(editing);
  const [share, setShare] = useState<ShareSettings>(PRIVATE);
  const [saving, setSaving] = useState(false);

  const transport = isTransport(type);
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
    else goBackOr(planningPath(tripId));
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
    };
    try {
      if (event) {
        await updatePlanEvent(event.id, input, me.id);
        haptics.success();
        toast.show(t('planning.form.saved'), { tone: 'success' });
        leave();
      } else {
        const created = await createPlanEvent(tripId, { ...input, share }, me.id);
        haptics.success();
        toast.show(t('planning.form.created'), { tone: 'success' });
        // `replace` : le bouton retour de la fiche ramène au planning, pas à ce formulaire.
        router.replace(planEventPath(tripId, created.id));
      }
    } catch (error) {
      setSaving(false);
      toast.show(
        errorMessage(error, { invalid: t('planning.form.invalid'), forbidden: t('planning.form.forbidden') }),
        { tone: 'danger' },
      );
    }
  };

  return (
    <Screen
      scroll
      keyboardAvoiding
      header={<ScreenHeader title={editing ? t('planning.form.editTitle') : t('planning.form.createTitle')} back={leave} />}
      footer={
        <Button
          title={editing ? t('planning.form.save') : t('planning.form.create')}
          onPress={submit}
          loading={saving}
          fullWidth
          size="lg"
          testID="plan-form-submit"
        />
      }
      testID="plan-form-screen">
      <View style={{ gap: spacing.xl, paddingTop: spacing.sm }}>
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
          </View>
        </View>

        <TextField
          label={t('planning.form.titleLabel')}
          placeholder={t('planning.form.titlePlaceholder')}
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

        <View style={{ gap: spacing.md }}>
          <DateField
            label={t('planning.form.startLabel')}
            mode="datetime"
            value={start}
            onChange={(date) => {
              setStart(date);
              setStartError(undefined);
              setEndError(undefined);
            }}
            error={startError}
            testID="plan-form-start"
          />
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
        </View>

        <View style={{ gap: spacing.md }}>
          <DateField
            label={t('planning.form.endLabel')}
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
                  setEndError(undefined);
                }}
                style={styles.start}
                testID="plan-form-end-clear"
              />
            </>
          ) : null}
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

        {/* Le partage d'un événement existant se règle sur sa fiche (badge privé / partagé). */}
        {editing ? null : (
          <ShareCard
            title={t('planning.form.visibilitySection')}
            value={share}
            onChange={setShare}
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

      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
  start: { alignSelf: 'flex-start' },
});
