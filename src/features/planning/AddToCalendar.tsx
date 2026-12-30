import { calendarFile, calendarFileName } from '@/domain/calendarFile';
import type { PlanEvent } from '@/domain/types';
import { t } from '@/i18n';
import { addToCalendar, calendarNeedsSharing } from '@/services/calendar';
import { haptics } from '@/services/haptics';
import { Button, Text, useToast } from '@/ui';

/** Sur le site, « Ajouter à mon calendrier » : l'agenda du téléphone range l'étape et sonne à l'heure de ses rappels. */
export function AddToCalendar({ event }: { event: PlanEvent }) {
  const toast = useToast();

  const add = async () => {
    haptics.light();
    const file = calendarFile(event, {
      now: new Date(),
      endUnknown: t('planning.calendar.endUnknown'),
      arrival: (place) => t('planning.calendar.arrival', { place }),
    });
    const outcome = file ? await addToCalendar(file, calendarFileName(event.title)) : 'failed';
    if (outcome === 'file') toast.show(t('planning.calendar.downloaded'), { tone: 'success', icon: 'calendar' });
    if (outcome === 'failed') toast.show(t('planning.calendar.failed'), { tone: 'danger' });
  };

  return (
    <>
      <Button title={t('planning.calendar.add')} icon="calendar-outline" variant="tonal" onPress={() => void add()} fullWidth testID="plan-event-calendar" />
      <Text variant="footnote" tone="secondary" align="center">
        {t(calendarNeedsSharing() ? 'planning.calendar.shareHint' : 'planning.calendar.hint')}
      </Text>
    </>
  );
}
