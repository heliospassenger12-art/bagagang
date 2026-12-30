/**
 * Dates du voyage en DEUX touchers sur le même calendrier : le départ, puis le retour (au moins un jour plus tard),
 * ou en UN seul : sans retour, c'est un aller simple. L'app n'invente jamais un retour (demande du propriétaire, 27/12) et
 * n'efface jamais celui qui est déjà choisi, tant qu'il reste après le départ.
 * Logique pure, testée dans dateRange.test.ts ; l'écran est `TripDatesSheet`, le même sur iPhone et sur le site.
 */
import { addDays } from '@/domain/dates';
import type { ISODate } from '@/domain/types';

export type RangeSide = 'start' | 'end';

export interface RangeDraft {
  start: ISODate | null;
  /** `null` : le retour reste à choisir. */
  end: ISODate | null;
  /** Ce que le prochain toucher fixera. */
  picking: RangeSide;
  touched: boolean;
  /** La personne a retiré le retour. */
  dropped?: boolean;
}

/** Ouverture du calendrier depuis « Départ » ou « Retour ». Sans départ, on commence toujours par lui. */
export function openRange(start: ISODate | null, end: ISODate | null, side: RangeSide): RangeDraft {
  return { start, end, picking: start ? side : 'start', touched: false };
}

/** Un jour touché. `done` : la plage est complète, le calendrier peut se fermer. */
export function pickDay(draft: RangeDraft, day: ISODate): { draft: RangeDraft; done: boolean } {
  if (draft.picking === 'end' && draft.start) {
    if (day > draft.start) return { draft: { ...draft, end: day, touched: true }, done: true };
    // Le jour du départ n'est pas un retour : rien ne change, le retour reste à choisir.
    if (day === draft.start) return { draft, done: false };
  }
  // Premier toucher, ou jour AVANT le départ : c'est le nouveau départ. Le retour déjà choisi reste s'il tient encore.
  const end = draft.end && draft.end > day ? draft.end : null;
  return { draft: { start: day, end, picking: 'end', touched: true }, done: false };
}

/** Le retour est retiré : aller simple. */
export function dropEnd(draft: RangeDraft): RangeDraft {
  return { ...draft, end: null, picking: 'end', touched: true, dropped: true };
}

/**
 * Dates gardées à la fermeture ; `null` : rien n'a changé. `end: null` : pas de retour prévu. `previousEnd` : fermé par la
 * croix après avoir changé le seul départ, le retour déjà choisi reste s'il tient encore.
 */
export function closeRange(draft: RangeDraft, previousEnd: ISODate | null = null): { start: ISODate; end: ISODate | null } | null {
  if (!draft.touched || !draft.start) return null;
  const kept = previousEnd && !draft.dropped && previousEnd > draft.start ? previousEnd : null;
  return { start: draft.start, end: draft.end ?? kept };
}

/** Premier jour du mois d'une date, décalé de `months` mois. */
export function monthOf(day: ISODate, months = 0): ISODate {
  const total = Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1 + months;
  return `${String(Math.floor(total / 12)).padStart(4, '0')}-${String((total % 12) + 1).padStart(2, '0')}-01`;
}

/** Les semaines d'un mois, du lundi au dimanche ; `null` pour les cases hors du mois. */
export function monthWeeks(month: ISODate): (ISODate | null)[][] {
  const lead = (new Date(`${month}T00:00:00Z`).getUTCDay() + 6) % 7;
  const cells: (ISODate | null)[] = Array.from({ length: lead }, () => null);
  for (let day = month; day.slice(0, 7) === month.slice(0, 7); day = addDays(day, 1)) cells.push(day);
  while (cells.length % 7 !== 0) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7));
}
