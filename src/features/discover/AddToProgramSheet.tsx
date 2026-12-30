import { useMemo, useState } from 'react';
import { View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { useTownBook } from '@/data/townBook';
import { formatDayShort } from '@/domain/dates';
import { firstFreeSlot } from '@/domain/freeSlot';
import { PRIVATE, GROUP } from '@/domain/permissions';
import {
  closestDuration,
  DURATION_CHOICES,
  slotInstant,
  SLOT_MINUTES,
  slotLabel,
  slotOf,
  tripDayList,
  type Place,
} from '@/domain/places';
import type { ISODateTime, PlanEvent, Visibility } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { useMyProgram } from '@/features/planning/useMyProgram';
import { daysNearPlace } from '@/features/rides';
import { knownStopPoint } from '@/features/roadtrip/routePoints';
import { t } from '@/i18n';
import { addPlaceToProgram } from '@/services/discover';
import { haptics } from '@/services/haptics';
import { Button, Chip, SegmentedControl, Sheet, Text, useTheme, type SegmentedOption } from '@/ui';

import { ChipScroller } from './ChipScroller';
import { durationLabel } from './discoverDisplay';

export interface AddToProgramSheetProps {
  visible: boolean;
  onClose: () => void;
  ctx: TripContext;
  place: Place;
  /** Heure proposée (ex. après l'activité précédente) ; sinon le premier créneau libre de mon programme. */
  suggestedStart?: ISODateTime | null;
  /** Partage proposé d'abord (celui de la « Proposition de séjour ») ; privé sinon. */
  initialVisibility?: Extract<Visibility, 'private' | 'group'>;
  /** Rappel discret sous le nom du lieu (« Pour mardi matin »). */
  note?: string;
  onAdded: (event: PlanEvent) => void;
  /** Feuille réellement fermée : moment d'afficher un toast (sinon caché dessous sur iPhone). */
  onClosed?: () => void;
}

const SHARE_OPTIONS: SegmentedOption<Visibility>[] = [
  { value: 'private', label: t('discover.add.private'), icon: 'lock-closed-outline' },
  { value: 'group', label: t('discover.add.group'), icon: 'people-outline' },
];

/**
 * « Ajouter au programme » : jour, heure (à l'heure du voyage), durée, et qui voit l'étape (privée par
 * défaut). Crée un événement du planning avec le point GPS du lieu : il apparaît dans l'itinéraire.
 */
export function AddToProgramSheet({ visible, onClose, ctx, place, suggestedStart, initialVisibility, note, onAdded, onClosed }: AddToProgramSheetProps) {
  const { spacing } = useTheme();
  const { trip, me, tripId } = ctx;
  const days = useMemo(() => tripDayList(trip.startDate, trip.endDate), [trip.startDate, trip.endDate]);
  const myProgram = useMyProgram(ctx);
  const book = useTownBook((state) => state.byName);
  const [duration, setDuration] = useState(closestDuration(place.durationMin));
  // Heure proposée, sinon le premier créneau libre de mon programme : jamais pendant le vol d'arrivée, et en road trip un jour où l'on est dans
  // cette ville. Suivi tant que la personne n'a rien choisi : la ville d'une étape peut arriver juste après l'ouverture (`book`).
  const proposed = useMemo(
    () =>
      suggestedStart
        ? slotOf(suggestedStart, trip.timezone)
        : firstFreeSlot({ trip, events: myProgram, days: daysNearPlace(place, days, trip, myProgram, knownStopPoint), durationMin: closestDuration(place.durationMin) }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [suggestedStart, trip, myProgram, days, place, book],
  );
  const [pickedDay, setDay] = useState<string | null>(null);
  const [pickedMinutes, setMinutes] = useState<number | null>(null);
  const day = pickedDay ?? (proposed && days.includes(proposed.day) ? proposed.day : (days[0] ?? ''));
  const minutes = pickedMinutes ?? proposed?.minutes ?? 10 * 60;
  const [visibility, setVisibility] = useState<Visibility>(initialVisibility ?? 'private');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const slots = SLOT_MINUTES.includes(minutes) ? SLOT_MINUTES : [...SLOT_MINUTES, minutes].sort((a, b) => a - b);

  const submit = async () => {
    if (!day || busy) return;
    // Ce qui est écrit sur le bouton ne bouge plus.
    setDay(day);
    setMinutes(minutes);
    setBusy(true);
    setError(null);
    try {
      const event = await addPlaceToProgram(
        tripId,
        place,
        {
          startsAt: slotInstant(day, minutes, trip.timezone),
          durationMin: duration,
          share: visibility === 'group' ? GROUP : PRIVATE,
        },
        me.id,
      );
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
          <Button
            title={t('discover.add.confirm', { day: formatDayShort(day), time: slotLabel(minutes) })}
            icon="add-circle-outline"
            onPress={() => void submit()}
            loading={busy}
            fullWidth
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
              <ChipScroller accessibilityLabel={t('discover.add.day')} testID="add-days">
                {days.map((item) => (
                  <Chip key={item} label={formatDayShort(item)} selected={item === day} onPress={() => setDay(item)} testID={`add-day-${item}`} />
                ))}
              </ChipScroller>
            </View>
            <View style={{ gap: spacing.sm }}>
              <Text variant="subhead" weight="semibold" tone="secondary">
                {t('discover.add.time')}
              </Text>
              <ChipScroller accessibilityLabel={t('discover.add.time')} testID="add-times">
                {slots.map((item) => (
                  <Chip key={item} label={slotLabel(item)} selected={item === minutes} onPress={() => setMinutes(item)} testID={`add-time-${item}`} />
                ))}
              </ChipScroller>
            </View>
            <View style={{ gap: spacing.sm }}>
              <Text variant="subhead" weight="semibold" tone="secondary">
                {t('discover.add.duration')}
              </Text>
              <ChipScroller accessibilityLabel={t('discover.add.duration')} testID="add-durations">
                {DURATION_CHOICES.map((item) => (
                  <Chip key={item} label={durationLabel(item)} selected={item === duration} onPress={() => setDuration(item)} testID={`add-duration-${item}`} />
                ))}
              </ChipScroller>
            </View>
            <View style={{ gap: spacing.sm }}>
              <Text variant="subhead" weight="semibold" tone="secondary">
                {t('discover.add.who')}
              </Text>
              <SegmentedControl options={SHARE_OPTIONS} value={visibility} onChange={setVisibility} accessibilityLabel={t('discover.add.who')} testID="add-visibility" />
              <Text variant="footnote" tone="secondary">
                {visibility === 'private' ? t('discover.add.privateHint') : t('discover.add.groupHint')}
              </Text>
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
