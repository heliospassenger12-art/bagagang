/**
 * Vue « Agenda » d'une journée : où poser chaque bloc sur une grille de 6 h à minuit. Logique PURE, testée dans
 * dayAgenda.test.ts ; les hauteurs sont en points, pour garantir qu'un bloc court reste touchable (44) et que deux
 * blocs qui se touchent À L'ÉCRAN sont mis côte à côte, même si leurs heures ne se croisent pas.
 */
import { slotInstant, slotOf } from './places';
import type { ISODate, ISODateTime, TimeZone } from './types';

export const AGENDA_START_HOUR = 6;
export const AGENDA_END_HOUR = 24;
/** Un repas (1 h 30) tient en 90 points : deux zones touchables. */
export const AGENDA_HOUR_HEIGHT = 60;
export const AGENDA_MIN_HEIGHT = 44;
/** Petit jour entre deux blocs qui se suivent. */
const GAP = 2;
export const AGENDA_HEIGHT = (AGENDA_END_HOUR - AGENDA_START_HOUR) * AGENDA_HOUR_HEIGHT;

export interface AgendaItem {
  key: string;
  startsAt: ISODateTime;
  endsAt: ISODateTime;
}

export interface AgendaBox {
  key: string;
  top: number;
  height: number;
  /** Colonne (0 = à gauche) et nombre de colonnes du groupe de blocs qui se chevauchent. */
  column: number;
  columns: number;
}

/** Position d'un instant sur la grille (points depuis 6 h), sans la borner. */
export function agendaOffset(iso: ISODateTime, day: ISODate, tz: TimeZone): number {
  const start = Date.parse(slotInstant(day, AGENDA_START_HOUR * 60, tz));
  return ((Date.parse(iso) - start) / 3_600_000) * AGENDA_HOUR_HEIGHT;
}

/** Blocs placés ; ce qui déborde de la grille (vol de 5 h, soirée après minuit, location de plusieurs jours) est coupé au bord. */
export function layoutAgenda(items: readonly AgendaItem[], day: ISODate, tz: TimeZone): AgendaBox[] {
  const boxes = items
    .map((item) => {
      const from = agendaOffset(item.startsAt, day, tz);
      const to = agendaOffset(item.endsAt, day, tz);
      if (Number.isNaN(from) || Number.isNaN(to)) return null;
      const start = Math.min(AGENDA_HEIGHT, Math.max(0, from));
      const end = Math.min(AGENDA_HEIGHT, Math.max(start, to));
      const height = Math.max(AGENDA_MIN_HEIGHT, end - start - GAP);
      return { key: item.key, top: Math.min(start, AGENDA_HEIGHT - height), height, column: 0, columns: 1 };
    })
    .filter((box): box is AgendaBox => box !== null)
    .sort((a, b) => a.top - b.top || b.height - a.height || (a.key < b.key ? -1 : 1));

  // Groupes de blocs qui se chevauchent de proche en proche : chacun prend la première colonne libre.
  let group: AgendaBox[] = [];
  let ends: number[] = [];
  const close = () => {
    for (const box of group) box.columns = ends.length;
    group = [];
    ends = [];
  };
  for (const box of boxes) {
    if (group.length > 0 && ends.every((end) => end <= box.top)) close();
    const free = ends.findIndex((end) => end <= box.top);
    box.column = free === -1 ? ends.length : free;
    ends[box.column] = box.top + box.height;
    group.push(box);
  }
  close();
  return boxes;
}

/** Ligne « maintenant » : sa position si ce jour est aujourd'hui et l'heure dans la grille, sinon `null`. */
export function nowOffset(now: Date, day: ISODate, today: ISODate, tz: TimeZone): number | null {
  if (day !== today) return null;
  const at = agendaOffset(now.toISOString(), day, tz);
  return at >= 0 && at <= AGENDA_HEIGHT ? at : null;
}

/** Pas d'un déplacement à la main sur l'agenda. */
export const AGENDA_STEP_MINUTES = 15;

/**
 * Un bloc déplacé à la main : glissé de `deltaPoints` (vers le bas = plus tard, par pas de 15 min) et posé le jour `day`.
 * Il garde sa durée et reste dans la grille (pas avant 6 h, fini à minuit au plus tard). `deltaPoints` à 0 : mêmes heures.
 */
export function moveSpan(span: { startsAt: ISODateTime; endsAt: ISODateTime }, day: ISODate, deltaPoints: number, tz: TimeZone): { startsAt: ISODateTime; endsAt: ISODateTime } {
  const duration = Date.parse(span.endsAt) - Date.parse(span.startsAt);
  const steps = Math.round(((deltaPoints / AGENDA_HOUR_HEIGHT) * 60) / AGENDA_STEP_MINUTES);
  const wanted = slotOf(span.startsAt, tz).minutes + steps * AGENDA_STEP_MINUTES;
  const latest = Math.max(AGENDA_START_HOUR * 60, AGENDA_END_HOUR * 60 - Math.round(duration / 60_000));
  const minutes = Math.min(latest, Math.max(AGENDA_START_HOUR * 60, wanted));
  const startsAt = slotInstant(day, minutes, tz);
  return { startsAt, endsAt: new Date(Date.parse(startsAt) + duration).toISOString() };
}
