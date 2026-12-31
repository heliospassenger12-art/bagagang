import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { deviceTimeZone, formatRelativeDay, formatTime, pickerDateToUtcKeeping, utcToPickerDate, zonedDayOf } from '@/domain/dates';
import { startTimeKnown } from '@/domain/eventTime';
import { canReschedule, lastMove } from '@/domain/stepVoices';
import type { ID, PlanEvent } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { carriesVoices, movePlanEvent } from '@/services/stepVoices';
import { Button, Sheet, Text, useTheme, useToast } from '@/ui';

import { DayTimeField } from './DayTimeField';
import { formerTime } from './planModel';

/** Sous les horaires d'une étape : qui les a changés, et « Changer l'heure » pour le reste du gang (l'auteur a « Modifier »). */
export function StepTimeChange({ ctx, event }: { ctx: TripContext; event: PlanEvent }) {
  const { trip, me, usersById } = ctx;
  const { spacing } = useTheme();
  const toast = useToast();
  const deviceTz = useMemo(() => deviceTimeZone(), []);
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const moved = lastMove(event, me.id);
  const allowed = event.ownerId !== me.id && canReschedule(event, me.id, trip) && carriesVoices(trip.id);
  if (!moved && !allowed) return null;

  return (
    <View style={[styles.row, { gap: spacing.sm }]}>
      {moved ? (
        <Text variant="footnote" tone="secondary" style={styles.flex} testID="plan-event-moved">
          {t('planning.moved.line', {
            name: usersById[moved.by]?.name ?? '?',
            when: t('planning.moved.when', { day: formatRelativeDay(zonedDayOf(moved.at, deviceTz)).toLowerCase(), time: formatTime(moved.at, deviceTz) }),
            before: formerTime(event, moved.from),
          })}
        </Text>
      ) : null}
      {allowed ? (
        <Button
          title={t('planning.moved.action')}
          icon="time-outline"
          variant="tonal"
          size="sm"
          onPress={() => {
            setSaved(false);
            setOpen(true);
          }}
          testID="plan-event-move"
        />
      ) : null}
      <Sheet
        visible={open}
        onClose={() => setOpen(false)}
        onClosed={() => {
          if (saved) toast.show(t('planning.list.moved'), { tone: 'success' });
        }}
        title={t('planning.moved.action')}
        testID="plan-event-move-sheet">
        <StepTimeForm
          event={event}
          meId={me.id}
          onDone={(changed) => {
            setSaved(changed);
            setOpen(false);
          }}
        />
      </Sheet>
    </View>
  );
}

function StepTimeForm({ event, meId, onDone }: { event: PlanEvent; meId: ID; onDone: (changed: boolean) => void }) {
  const { spacing } = useTheme();
  const toast = useToast();
  const tz = event.startTimezone;
  const [start, setStart] = useState(() => utcToPickerDate(event.startsAt, tz));
  const [timed, setTimed] = useState(() => startTimeKnown(event));
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const startsAt = pickerDateToUtcKeeping(start, tz, { iso: event.startsAt, tz });
      await movePlanEvent(event.id, startsAt, meId);
      haptics.success();
      onDone(Date.parse(startsAt) !== Date.parse(event.startsAt));
    } catch (error) {
      setSaving(false);
      toast.show(errorMessage(error), { tone: 'danger' });
    }
  };

  return (
    <View style={{ gap: spacing.lg, paddingBottom: spacing.sm }}>
      <DayTimeField
        label={t('planning.moved.field')}
        value={start}
        timed={timed}
        onChange={(date, known) => {
          setStart(date);
          setTimed(known);
        }}
        helper={t('planning.moved.help')}
        testID="plan-event-move-field"
      />
      <Button title={t('common.save')} onPress={save} loading={saving} fullWidth testID="plan-event-move-save" />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', flexWrap: 'wrap' },
  flex: { flexGrow: 1, flexShrink: 1, flexBasis: 180 },
});
