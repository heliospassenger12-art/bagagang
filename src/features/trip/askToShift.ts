import type { ID, ISODate, Trip } from '@/domain/types';
import { t, tn } from '@/i18n';
import { programShift, shiftProgram } from '@/services/shiftProgram';
import { confirm } from '@/ui';

/** Le départ a changé : « Décaler aussi le programme ? ». Renvoie la phrase à montrer, `null` si rien n'a bougé. */
export async function askToShift(before: Pick<Trip, 'id' | 'startDate'>, startDate: ISODate, meId: ID): Promise<string | null> {
  const shift = programShift(before, startDate, meId);
  if (!shift) return null;
  const days = tn('trip.dates.shiftDays', Math.abs(shift.days));
  const yes = await confirm({
    title: t('trip.dates.shiftTitle'),
    message: [tn(shift.days > 0 ? 'trip.dates.shiftLater' : 'trip.dates.shiftSooner', shift.steps.length, { days }), shift.booked > 0 ? tn('trip.dates.shiftBooked', shift.booked) : null].filter(Boolean).join('\n'),
    confirmLabel: t('trip.dates.shiftYes'),
    cancelLabel: t('trip.dates.shiftNo'),
  });
  return yes ? tn('trip.dates.shifted', await shiftProgram(shift, meId)) : null;
}
