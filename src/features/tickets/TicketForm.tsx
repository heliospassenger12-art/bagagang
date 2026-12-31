import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useRow } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import type { BookingDate } from '@/domain/bookingImport';
import { parseISODate, pickerDateToUtcKeeping, toISODate, utcToPickerDate } from '@/domain/dates';
import { atMidnight } from '@/domain/eventTime';
import { PRIVATE, type ShareSettings } from '@/domain/permissions';
import { livesByItself } from '@/domain/ticketLinks';
import type { ISODateTime, PlanEvent, Ticket, TicketType, TimeZone } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { useFilesReach } from '@/features/common/useSharedFiles';
import { useUnsavedGuard } from '@/features/common/useUnsavedGuard';
import { goBackOr, planEventPath, planningPath, ticketPath, ticketsPath } from '@/features/planning/planDisplay';
import { ShareCard } from '@/features/planning/ShareCard';
import { TimeZoneField } from '@/features/planning/TimeZoneField';
import { t } from '@/i18n';
import type { PickedDocument } from '@/services/documents';
import { haptics } from '@/services/haptics';
import { attachTicketToEvent, createTicket, updateTicket } from '@/services/tickets';
import {
  Button,
  Card,
  Chip,
  DateField,
  Icon,
  MoreOptions,
  Screen,
  ScreenHeader,
  SwitchRow,
  Text,
  TextField,
  confirm,
  useTheme,
  useToast,
} from '@/ui';

import { DateChoices } from './DateChoices';
import { DetectionCard } from './DetectionCard';
import { TICKET_TYPE_ICONS, ticketTypeLabel } from './ticketDisplay';
import { emptyDetection, TICKET_TYPES, typesOf, type TicketDetection, type TicketScope } from './ticketModel';

export interface TicketFormProps {
  ctx: TripContext;
  /** Billet à modifier ; absent = création. */
  ticket?: Ticket;
  /** Création : fichier importé (déjà copié dans l'app), s'il y en a un. */
  picked?: PickedDocument | null;
  /** Création : ce que l'import a permis de pré-remplir. */
  detection?: TicketDetection;
  /** Création : transport, ou sortie ajoutée depuis Programme. Une modification propose tous les types. */
  scope?: TicketScope;
  /** Création : excursion déjà au programme à laquelle relier ce billet. */
  forEvent?: PlanEvent | null;
  /** Création : revient au choix de la source. */
  onChangeFile?: () => void;
  /** Création : le billet est enregistré, son fichier ne doit plus être nettoyé. */
  onSaved?: () => void;
  /** Modification : rend la main à la fiche (après enregistrement ou abandon). */
  onDone?: () => void;
}

/** Jour (minuit, heure du téléphone) et heure à donner aux deux sélecteurs pour un instant vu depuis un fuseau. Rangé à 0 h : heure inconnue. */
function splitInstant(iso: ISODateTime, tz: TimeZone): { day: Date; time: Date | null } {
  const time = utcToPickerDate(iso, tz);
  return { day: new Date(time.getFullYear(), time.getMonth(), time.getDate()), time: atMidnight(iso, tz) ? null : time };
}

/**
 * Formulaire d'un billet (création et modification). La date est facultative, et son heure aussi :
 * elle est saisie à l'heure DU LIEU, puis convertie avec le fuseau choisi ; inconnue, le billet est
 * rangé à 0 h, sans rappel (« Heure à préciser »). Un nouveau billet est PRIVÉ par défaut.
 */
export function TicketForm({ ctx, ticket, picked = null, detection, scope = 'transport', forEvent = null, onChangeFile, onSaved, onDone }: TicketFormProps) {
  const { tripId, trip, me, members } = ctx;
  const { spacing } = useTheme();
  const toast = useToast();
  const editing = !!ticket;
  const detected = detection ?? emptyDetection();

  const initialTz = ticket?.timezone ?? forEvent?.startTimezone ?? trip.timezone;
  const initialInstant = ticket ? ticket.startsAt : (forEvent?.startsAt ?? detected.startsAt);
  const initialParts = initialInstant ? splitInstant(initialInstant, initialTz) : null;
  const detectedDay = !ticket && detected.day ? parseISODate(detected.day) : null;
  // Heure écrite dans le document (texte d'un PDF) : proposée avec le jour, à l'heure du lieu.
  const detectedClock = detectedDay && !Number.isNaN(detectedDay.getTime()) ? /^(\d{2}):(\d{2})$/.exec(detected.time ?? '') : null;
  const detectedTime = detectedDay && detectedClock
    ? new Date(detectedDay.getFullYear(), detectedDay.getMonth(), detectedDay.getDate(), Number(detectedClock[1]), Number(detectedClock[2]), 0, 0)
    : null;

  // Rien de reconnu : pour un transport, on demande lequel plutôt que de ranger le billet dans « Autre ».
  const types = editing ? TICKET_TYPES : typesOf(scope);
  const [type, setType] = useState<TicketType | null>(ticket?.type ?? (forEvent ? 'other' : types.includes(detected.type) ? detected.type : null));
  const [typeError, setTypeError] = useState(false);
  const [title, setTitle] = useState(ticket?.title ?? forEvent?.title ?? detected.title);
  const [titleError, setTitleError] = useState<string | undefined>(undefined);
  const [day, setDay] = useState<Date | null>(
    initialParts?.day ?? (detectedDay && !Number.isNaN(detectedDay.getTime()) ? detectedDay : null),
  );
  const [time, setTime] = useState<Date | null>(initialParts?.time ?? detectedTime);
  const chooseDate = ({ date, time: clock }: BookingDate) => {
    const at = parseISODate(date);
    setDay(at);
    setTime(clock ? new Date(at.getFullYear(), at.getMonth(), at.getDate(), Number(clock.slice(0, 2)), Number(clock.slice(3)), 0, 0) : null);
  };
  const [tz, setTz] = useState<TimeZone>(initialTz);
  const [location, setLocation] = useState(ticket?.location ?? (forEvent?.location || detected.location));
  const [reference, setReference] = useState(ticket?.reference ?? (forEvent?.reference || detected.reference));
  const [seat, setSeat] = useState(ticket?.seat ?? detected.seat);
  const [passengerName, setPassengerName] = useState(ticket?.passengerName ?? detected.passengerName);
  const [notes, setNotes] = useState(ticket?.notes ?? '');
  const [share, setShare] = useState<ShareSettings>(PRIVATE);
  const [addToPlanning, setAddToPlanning] = useState(true);
  const { saving, setSaving, askFirst } = useUnsavedGuard([title, day, time, location, reference, seat, passengerName, notes]);
  // Une excursion garde son rendez-vous, un logement ses nuits, même si leur billet perd sa date.
  const linkedEvent = useRow('planEvents', ticket?.planEventId);
  const reach = useFilesReach(tripId);
  const keepsEvent = !!linkedEvent && livesByItself(linkedEvent);
  // Champs facultatifs rangés ; ouverts d'office s'ils sont déjà remplis (billet lu ou modifié).
  const [optionsOpen, setOptionsOpen] = useState(
    () =>
      initialTz !== trip.timezone ||
      [location, reference, seat, passengerName, notes].some((value) => value.trim() !== ''),
  );

  /** Instant UTC du billet : le jour et l'heure saisis (0 h si on ne la sait pas), lus dans le fuseau du lieu. */
  const startsAt: ISODateTime | null = day
    ? pickerDateToUtcKeeping(
        new Date(day.getFullYear(), day.getMonth(), day.getDate(), time?.getHours() ?? 0, time?.getMinutes() ?? 0, 0, 0),
        tz,
        // Date laissée telle quelle : on garde l'instant enregistré (pas de décalage au ré-enregistrement).
        { iso: ticket?.startsAt, tz: ticket?.timezone },
      )
    : null;

  const leave = () => {
    if (onDone) onDone();
    else goBackOr(scope === 'program' ? planningPath(tripId) : ticketsPath(tripId));
  };

  const clearDate = () => {
    setDay(null);
    setTime(null);
  };

  const submit = async () => {
    if (saving) return;
    const untitled = title.trim().length === 0;
    if (untitled) setTitleError(t('tickets.form.titleRequired'));
    if (!type) setTypeError(true);
    if (untitled || !type) {
      // Le champ en cause est parfois plus haut, hors de l'écran : on dit ce qui manque.
      haptics.warning();
      toast.show(t(type ? 'tickets.form.titleRequired' : 'tickets.form.typeRequired'), { tone: 'danger' });
      return;
    }
    // Sans date, l'événement du planning qui vient de ce billet disparaît : on prévient avant.
    if (ticket?.planEventId && ticket.startsAt && !startsAt && !keepsEvent) {
      const confirmed = await confirm({
        title: t('tickets.form.removeDateTitle'),
        message: t('tickets.form.removeDateMessage'),
        confirmLabel: t('tickets.form.removeDateConfirm'),
        destructive: true,
      });
      if (!confirmed) return;
    }
    setSaving(true);
    const fields = {
      type,
      title,
      startsAt,
      timezone: startsAt ? tz : null,
      location,
      reference,
      seat,
      passengerName,
      notes,
    };
    try {
      if (ticket) {
        await updateTicket(ticket.id, fields, me.id);
        haptics.success();
        toast.show(t('tickets.form.saved'), { tone: 'success' });
        leave();
      } else {
        const withEvent = addToPlanning && !!startsAt && !forEvent;
        const created = await createTicket(
          tripId,
          {
            ...fields,
            file: picked?.file ?? null,
            fileKind: picked?.fileKind ?? null,
            fileName: picked?.fileName ?? '',
            barcode: detected.barcode,
            share,
          },
          me.id,
          { addToPlanning: withEvent },
        );
        if (forEvent) await attachTicketToEvent(created.id, forEvent.id, me.id);
        onSaved?.();
        haptics.success();
        if (forEvent) {
          toast.show(t('tickets.form.created'), { tone: 'success' });
          goBackOr(planEventPath(tripId, forEvent.id));
          return;
        }
        toast.show(withEvent ? t('tickets.form.createdWithEvent') : t(scope === 'program' ? 'tickets.form.createdUndated' : 'tickets.form.created'), { tone: 'success' });
        // Transport : retour à la liste, où l'on ajoute le billet suivant (le retour) sans chercher.
        if (scope === 'transport') {
          router.dismissTo(startsAt ? `${ticketsPath(tripId)}?offer=${created.id}` : ticketsPath(tripId));
          return;
        }
        // `replace` : le bouton retour du billet ramène à la liste, pas à ce formulaire.
        router.replace(ticketPath(tripId, created.id));
      }
    } catch (error) {
      setSaving(false);
      toast.show(
        errorMessage(error, { invalid: t('tickets.form.invalid'), forbidden: t('tickets.form.forbidden') }),
        { tone: 'danger' },
      );
    }
  };

  return (
    <Screen
      scroll
      keyboardAvoiding
      header={<ScreenHeader title={editing ? t('tickets.form.editTitle') : t(scope === 'program' ? 'tickets.form.createProgramTitle' : 'tickets.form.createTitle')} back={() => void askFirst(leave)} />}
      footer={
        <Button
          title={editing ? t('tickets.form.save') : t('tickets.form.create')}
          onPress={submit}
          loading={saving}
          fullWidth
          size="lg"
          testID="ticket-form-submit"
        />
      }
      testID="ticket-form-screen">
      <View style={{ gap: spacing.xl, paddingTop: spacing.sm }}>
        {!editing && picked && onChangeFile ? (
          <DetectionCard
            detection={detected}
            fileName={picked.fileName}
            timezone={trip.timezone}
            onChangeFile={onChangeFile}
          />
        ) : null}

        <View style={{ gap: spacing.sm }}>
          <Text variant="subhead" weight="medium" tone="secondary">
            {t('tickets.form.typeLabel')}
          </Text>
          <View style={[styles.chips, { gap: spacing.sm }]} accessibilityRole="radiogroup">
            {types.map((option) => (
              <Chip
                key={option}
                label={ticketTypeLabel(option)}
                icon={TICKET_TYPE_ICONS[option]}
                selected={option === type}
                onPress={() => {
                  haptics.selection();
                  setType(option);
                  setTypeError(false);
                }}
                testID={`ticket-form-type-${option}`}
              />
            ))}
          </View>
          {typeError ? (
            <Text variant="footnote" tone="danger" accessibilityLiveRegion="polite" testID="ticket-form-type-error">
              {t('tickets.form.typeRequired')}
            </Text>
          ) : null}
        </View>

        <TextField
          label={t('tickets.form.titleLabel')}
          placeholder={t(scope === 'program' && !editing ? 'tickets.form.titlePlaceholderProgram' : 'tickets.form.titlePlaceholder')}
          value={title}
          onChangeText={(text) => {
            setTitle(text);
            if (titleError) setTitleError(undefined);
          }}
          error={titleError}
          maxLength={80}
          returnKeyType="done"
          testID="ticket-form-title"
        />

        {!editing && !forEvent && detected.dateChoices ? <DateChoices choices={detected.dateChoices} selected={day ? toISODate(day) : null} onChoose={chooseDate} /> : null}

        <View style={{ gap: spacing.md }}>
          <DateField
            label={t('tickets.form.dateLabel')}
            mode="date"
            value={day}
            onChange={setDay}
            placeholder={t('tickets.form.datePlaceholder')}
            testID="ticket-form-date"
          />
          {day ? (
            <>
              <DateField
                label={t('tickets.form.timeLabel')}
                mode="time"
                value={time}
                onChange={setTime}
                placeholder={t('planning.timeMissing')}
                testID="ticket-form-time"
              />
              <Button
                title={t('tickets.form.clearDate')}
                icon="close"
                variant="ghost"
                size="sm"
                onPress={clearDate}
                style={styles.start}
                testID="ticket-form-date-clear"
              />
            </>
          ) : null}
        </View>

        <MoreOptions
          open={optionsOpen}
          onOpenChange={setOptionsOpen}
          summary={t('tickets.form.moreSummary')}
          testID="ticket-form-more">
          <TextField
            label={t('tickets.form.locationLabel')}
            placeholder={t('tickets.form.locationPlaceholder')}
            value={location}
            onChangeText={setLocation}
            maxLength={120}
            testID="ticket-form-location"
          />
          <TextField
            label={t('tickets.form.referenceLabel')}
            placeholder={t('tickets.form.referencePlaceholder')}
            value={reference}
            onChangeText={setReference}
            maxLength={40}
            autoCapitalize="characters"
            autoCorrect={false}
            testID="ticket-form-reference"
          />
          <TextField
            label={t('tickets.form.seatLabel')}
            placeholder={t('tickets.form.seatPlaceholder')}
            value={seat}
            onChangeText={setSeat}
            maxLength={40}
            testID="ticket-form-seat"
          />
          <TextField
            label={t('tickets.form.passengerLabel')}
            placeholder={t('tickets.form.passengerPlaceholder')}
            value={passengerName}
            onChangeText={setPassengerName}
            maxLength={60}
            autoCapitalize="words"
            testID="ticket-form-passenger"
          />
          <TextField
            label={t('tickets.form.notesLabel')}
            placeholder={t('tickets.form.notesPlaceholder')}
            value={notes}
            onChangeText={setNotes}
            maxLength={500}
            multiline
            testID="ticket-form-notes"
          />
          {day ? (
            <TimeZoneField
              label={t('tickets.form.zoneLabel')}
              value={tz}
              onChange={setTz}
              referenceIso={startsAt ?? undefined}
              tripTimezone={trip.timezone}
              testID="ticket-form-zone"
            />
          ) : null}
        </MoreOptions>

        {editing ? (
          ticket?.planEventId ? (
            <View style={[styles.note, { gap: spacing.sm }]}>
              <Icon name="calendar-outline" size={16} tone="secondary" />
              <Text variant="footnote" tone="secondary" style={styles.flex}>
                {t('tickets.form.linkedEventFollows')}
              </Text>
            </View>
          ) : null
        ) : (
          <>
            {/* Le partage d'un billet existant se règle sur sa fiche (badge privé / partagé). */}
            <ShareCard
              title={t('tickets.form.visibilitySection')}
              value={share}
              onChange={setShare}
              members={members}
              ownerId={me.id}
              hints={{
                private: t('tickets.form.privateHint'),
                group: t(reach === 'notOnline' ? 'tickets.form.laterHint' : reach === 'stays' ? 'tickets.form.groupHintStays' : 'tickets.form.groupHint'),
                custom: t(reach === 'notOnline' ? 'tickets.form.laterHint' : reach === 'stays' ? 'tickets.form.customHintStays' : 'tickets.form.customHint'),
              }}
              changeLabel={t('tickets.form.changeVisibility')}
              testID="ticket-form"
            />
            {forEvent ? null : (
            <Card elevated={false} padding="none">
              <SwitchRow
                label={t('tickets.form.addToPlanning')}
                description={startsAt ? t('tickets.form.addToPlanningHint') : t('tickets.form.addToPlanningNeedsDate')}
                icon="calendar-outline"
                value={addToPlanning && !!startsAt}
                onValueChange={setAddToPlanning}
                disabled={!startsAt}
                testID="ticket-form-planning"
              />
            </Card>
            )}
          </>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
  start: { alignSelf: 'flex-start' },
  note: { flexDirection: 'row', alignItems: 'flex-start' },
  flex: { flex: 1 },
});
