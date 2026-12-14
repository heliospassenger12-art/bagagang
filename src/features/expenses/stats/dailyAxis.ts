import { formatMonthShort } from '@/domain/dates';
import type { ISODate } from '@/domain/types';

/** Un mois à écrire sous l'axe « Jour après jour », sous la barre `index`. */
export interface MonthMark {
  index: number;
  label: string;
}

/**
 * Où écrire le mois sous l'axe : sous le premier jour, puis à chaque changement de mois.
 * Ainsi « 2 3 4 … » se lit « 2 déc., 3, 4 … » sans hésiter.
 */
export function monthMarks(days: readonly ISODate[]): MonthMark[] {
  const marks: MonthMark[] = [];
  let previous = '';
  days.forEach((day, index) => {
    const month = day.slice(0, 7);
    if (month === previous) return;
    previous = month;
    marks.push({ index, label: formatMonthShort(day) });
  });
  return marks;
}
