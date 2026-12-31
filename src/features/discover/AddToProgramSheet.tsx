import { useMemo, useState } from 'react';
import { View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { useTownBook } from '@/data/townBook';
import { formatDayShort } from '@/domain/dates';
import { askedStart, FIRST_SLOT_MINUTES, firstFreeSlot, meanwhile, stillAhead } from '@/domain/freeSlot';
import { PRIVATE, type ShareSettings } from '@/domain/permissions';
import { closestDuration, DURATION_CHOICES, slotInstant, SLOT_MINUTES, slotLabel, slotOf, tripDayList, type Place } from '@/domain/places';
import type { ISODate, ISODateTime, PlanEvent } from '@/domain/types';
import { visitStarts } from '@/domain/visitHours';
import { errorMessage } from '@/features/common/errorMessage';
import { SaveFor, useTogether } from '@/features/common/SaveFor';
import { useNow } from '@/features/live/useLiveTransit';
import { SameTimeLine } from '@/features/planning/SameTimeLine';
import { useMyTime } from '@/features/planning/useGangTime';
import { useMyProgram } from '@/features/planning/useMyProgram';
import { daysNearPlace } from '@/features/rides';
import { knownStopPoint } from '@/features/roadtrip/routePoints';
import { closedLabel } from '@/features/stay/stayDisplay';
import { t } from '@/i18n';
import { addPlaceToProgram } from '@/services/discover';
import { haptics } from '@/services/haptics';
import { Chip, Sheet, Text, useTheme } from '@/ui';

import { ChipScroller } from './ChipScroller';
import { durationLabel } from './discoverDisplay';

export interface AddToProgramSheetProps {
  visible: boolean;
  onClose: () => void;
  ctx: TripContext;
  place: Place;
  /** Case de la « Proposition de séjour » à remplir ; sinon le premier moment libre où l'on va dans ce genre d'endroit. */
  suggestedStart?: ISODateTime | null;
  /** Rappel discret sous le nom du lieu (« Pour mardi matin »). */
  note?: string;
  onAdded: (event: PlanEvent) => void;
  /** Feuille réellement fermée : moment d'afficher un toast (sinon caché dessous sur iPhone). */
  onClosed?: () => void;
}

/**
 * « Ajouter au programme » : jour, heure (à l'heure du voyage), durée, puis « Juste moi » ou « Tout le gang ».
 * Crée un événement du planning avec le point GPS du lieu : il apparaît dans l'itinéraire.
 */
export function AddToProgramSheet({ visible, onClose, ctx, place, suggestedStart, note, onAdded, onClosed }: AddToProgramSheetProps) {
  const { spacing } = useTheme();
  const { trip, me, tripId } = ctx;
  const { timezone } = trip;
  const now = useNow(60_000, visible);
  // Ni jour ni heure déjà passés, tant que le voyage dure.
  const ahead = useMemo(() => stillAhead(tripDayList(trip.startDate, trip.endDate), SLOT_MINUTES, now, timezone), [trip.startDate, trip.endDate, now, timezone]);
  const { days } = ahead;
  const mine = useMyTime(ctx);
  const program = useMyProgram(ctx);
  const together = useTogether(trip, me.id);
  const book = useTownBook((state) => state.byName);
  const [duration, setDuration] = useState(closestDuration(place.durationMin));
  // Le premier moment libre : jamais pendant mon train, à une heure où l'on va dans ce genre d'endroit, et en road trip un jour où l'on est dans
  // cette ville. Suivi tant que la personne n'a rien choisi : la ville d'une étape peut arriver juste après l'ouverture (`book`).
  const { proposed, onDay } = useMemo(() => {
    const durationMin = closestDuration(place.durationMin);
    const startsOn = (one: ISODate) => visitStarts(place, one, durationMin);
    const near = daysNearPlace(place, tripDayList(trip.startDate, trip.endDate), trip, program, knownStopPoint);
    const free = (day: ISODate | null) => firstFreeSlot({ trip, events: mine, day, days: near, durationMin, startsOn, now });
    const asked = suggestedStart ? slotOf(suggestedStart, timezone) : null;
    return { proposed: asked ? { day: asked.day, minutes: askedStart(asked.minutes, startsOn(asked.day)) } : free(null), onDay: free };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [suggestedStart, trip, timezone, mine, program, place, book, now]);
  const [pickedDay, setDay] = useState<string | null>(null);
  const [pickedMinutes, setMinutes] = useState<number | null>(null);
  const day = pickedDay ?? (proposed && days.includes(proposed.day) ? proposed.day : (days[0] ?? ''));
  const slots = ahead.slotsOn(day);
  // Une heure choisie pour demain puis « aujourd'hui » : si elle est passée, on en repropose une.
  const picked = pickedMinutes !== null && slots.includes(pickedMinutes) ? pickedMinutes : null;
  const minutes = picked ?? (proposed?.day === day ? proposed.minutes : day ? onDay(day)?.minutes : undefined) ?? FIRST_SLOT_MINUTES;
  const times = slots.includes(minutes) ? slots : [...slots, minutes].sort((a, b) => a - b);
  const startsAt = day ? slotInstant(day, minutes, timezone) : null;
  const sameTime = startsAt ? meanwhile({ id: '', type: 'activity', startsAt, endsAt: new Date(Date.parse(startsAt) + duration * 60_000).toISOString() }, mine) : [];
  const closed = closedLabel(place, day || null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (share: ShareSettings = PRIVATE) => {
    if (!startsAt || busy) return;
    // Ce qui est écrit sur le bouton ne bouge plus.
    setDay(day);
    setMinutes(minutes);
    setBusy(true);
    setError(null);
    try {
      const event = await addPlaceToProgram(tripId, place, { startsAt, durationMin: duration, share }, me.id);
      haptics.success();
      onAdded(event);
    } catch (caught) {
      // Le message s'affiche DANS la feuille : un toast passerait dessous sur iPhone.
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      onClosed={onClosed}
      title={t('discover.add.title')}
      scroll
      testID="add-to-program-sheet"
      footer={
        days.length > 0 ? (
          <SaveFor
            title={t('discover.add.confirm', { day: formatDayShort(day), time: slotLabel(minutes) })}
            ask={together}
            icon="add-circle-outline"
            size="md"
            loading={busy}
            onSave={(share) => void submit(share)}
            testID="add-to-program-confirm"
          />
        ) : undefined
      }>
      <View style={{ gap: spacing.lg, paddingBottom: spacing.md }}>
        <Text variant="headline" numberOfLines={2}>
          {place.name}
        </Text>
        {note ? (
          <Text variant="footnote" tone="secondary" testID="add-to-program-note">
            {note}
          </Text>
        ) : null}
        {days.length === 0 ? (
          <Text tone="secondary">{t('discover.add.noDays')}</Text>
        ) : (
          <>
            <View style={{ gap: spacing.sm }}>
              <Text variant="subhead" weight="semibold" tone="secondary">
                {t('discover.add.day')}
              </Text>
              <ChipScroller accessibilityLabel={t('discover.add.day')} selectedIndex={days.indexOf(day)} testID="add-days">
                {days.map((item) => (
                  <Chip key={item} label={formatDayShort(item)} selected={item === day} onPress={() => setDay(item)} testID={`add-day-${item}`} />
                ))}
              </ChipScroller>
              {closed ? (
                <Text variant="footnote" tone="warning" testID="add-closed">
                  {closed}
                </Text>
              ) : null}
            </View>
            <View style={{ gap: spacing.sm }}>
              <Text variant="subhead" weight="semibold" tone="secondary">
                {t('discover.add.time')}
              </Text>
              <ChipScroller accessibilityLabel={t('discover.add.time')} selectedIndex={times.indexOf(minutes)} testID="add-times">
                {times.map((item) => (
                  <Chip key={item} label={slotLabel(item)} selected={item === minutes} onPress={() => setMinutes(item)} testID={`add-time-${item}`} />
                ))}
              </ChipScroller>
              <SameTimeLine titles={sameTime.map(({ title }) => title)} testID="add-same-time" />
            </View>
            <View style={{ gap: spacing.sm }}>
              <Text variant="subhead" weight="semibold" tone="secondary">
                {t('discover.add.duration')}
              </Text>
              <ChipScroller accessibilityLabel={t('discover.add.duration')} selectedIndex={DURATION_CHOICES.findIndex((item) => item === duration)} testID="add-durations">
                {DURATION_CHOICES.map((item) => (
                  <Chip key={item} label={durationLabel(item)} selected={item === duration} onPress={() => setDuration(item)} testID={`add-duration-${item}`} />
                ))}
              </ChipScroller>
            </View>
          </>
        )}
        {error ? (
          <Text variant="footnote" tone="danger" testID="add-to-program-error">
            {error}
          </Text>
        ) : null}
      </View>
    </Sheet>
  );
}
