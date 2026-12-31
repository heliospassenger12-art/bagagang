/**
 * Ce que chacun dit LUI-MÊME d'une étape partagée : « J'y vais », « Je n'y vais pas », ou un autre jour et une autre heure
 * (30/12 : tout le gang peut décaler une étape ; le titre, le partage et la suppression restent à l'auteur).
 *
 * La base ne laisse écrire une étape qu'à son auteur : chacun range ce qu'il dit dans SA carte scellée du voyage
 * (`stepMarks.ts`), et chaque téléphone calcule l'étape montrée à partir des deux.
 * - Une réponse ne vaut que pour soi, et passe avant la liste de l'auteur.
 * - Le dernier changement d'heure gagne, qu'il vienne de l'auteur ou d'un autre. Le téléphone de l'auteur le reprend
 *   ensuite dans l'étape elle-même : une ancienne version de l'app le voit, et il survit au départ de la personne.
 * - Rien d'une étape privée, d'une étape qu'on ne voit pas, ni de quelqu'un qui a quitté le voyage.
 * - Rien qui soit daté d'après-demain : une montre mal réglée, ou une date fabriquée pour gagner toujours (`believable`).
 *
 * Fichier PUR (aucun import React ni Expo).
 */
import { addDays, diffDays, zonedDayOf } from './dates';
import { isHomeStay, startTimeKnown } from './eventTime';
import { canView, isTripMember } from './permissions';
import { slotInstant, slotOf } from './places';
import { livesByItself } from './ticketLinks';
import type { ID, ISODateTime, PlanEvent, StepMove, StepTimes, StepVoice, Trip } from './types';

type Members = Pick<Trip, 'memberIds'>;
type Voices = Record<ID, StepVoice>;

/** L'horaire écrit par l'auteur, même quand on en montre un autre. */
export function authoredTimes(event: PlanEvent): StepTimes {
  const { startsAt, endsAt, movedBy = null, movedAt = null, movedFrom = null } = event.authored ?? event;
  return { startsAt, endsAt, movedBy, movedAt, movedFrom };
}

/**
 * Peut-on changer le jour et l'heure de cette étape ? Son auteur, et tous ceux qui la voient. Pas l'horaire d'un billet
 * (le train ne se décale pas), ni « chez soi », qui n'a pas d'heure.
 */
export function canReschedule(event: PlanEvent, userId: ID, trip: Members): boolean {
  if (!isTripMember(trip, userId) || !canView(event, userId, trip)) return false;
  if (event.ticketId && !livesByItself(event)) return false;
  return event.ownerId === userId || !isHomeStay(event);
}

/** Peut-on dire « J'y vais » ? Une étape partagée, que l'on voit. */
export function canAnswer(event: PlanEvent, userId: ID, trip: Members): boolean {
  return event.visibility !== 'private' && isTripMember(trip, userId) && canView(event, userId, trip);
}

/** Ce qu'une personne a répondu elle-même, sinon `null` (la liste de l'auteur compte). */
export function answerOf(event: Pick<PlanEvent, 'visibility' | 'voices'>, userId: ID): boolean | null {
  return event.visibility === 'private' ? null : (event.voices?.[userId]?.answer?.going ?? null);
}

const DAY_MS = 24 * 60 * 60_000;
/** Une montre avance de quelques heures, pas de plus d'un jour. */
const likely = (at: ISODateTime, now: Date) => Date.parse(at) <= now.getTime() + DAY_MS;

/** Ce que l'on croit de ce que quelqu'un dit : pas ce qui est daté de l'an 2099, que plus personne ne pourrait changer. */
export function believable({ answer, move }: StepVoice, now: Date): StepVoice {
  return { ...(answer && likely(answer.at, now) ? { answer } : null), ...(move && likely(move.at, now) ? { move } : null) };
}

/**
 * Ce changement compte encore : fait après le dernier de l'auteur. Une ancienne version de l'app ne date pas les siens, et sa montre peut
 * être fausse : son horaire est alors celui d'avant.
 */
function stillCounts(move: StepMove, own: StepTimes, now: Date): boolean {
  return own.movedAt && likely(own.movedAt, now) ? move.at > own.movedAt : Date.parse(move.base) === Date.parse(own.startsAt);
}

function winningMove(event: PlanEvent, own: StepTimes, voices: Voices, trip: Members, now: Date): { by: ID; move: StepMove } | null {
  let best: { by: ID; move: StepMove } | null = null;
  for (const [by, { move }] of Object.entries(voices)) {
    if (!move || !stillCounts(move, own, now) || !canReschedule(event, by, trip)) continue;
    if (!best || move.at > best.move.at || (move.at === best.move.at && by > best.by)) best = { by, move };
  }
  return best;
}

/**
 * La même étape à partir d'un autre début : la fin suit, la durée ne change pas. On n'en savait que le jour ? La fin ne change
 * alors que de jour : lui donner une heure (« 15:00 » pour quitter l'hôtel) serait l'inventer.
 */
export function movedTo(event: PlanEvent, startsAt: ISODateTime): Pick<StepTimes, 'startsAt' | 'endsAt'> {
  const { endsAt, startTimezone } = event;
  if (!endsAt) return { startsAt, endsAt: null };
  if (startTimeKnown(event)) return { startsAt, endsAt: new Date(Date.parse(endsAt) + Date.parse(startsAt) - Date.parse(event.startsAt)).toISOString() };
  const endTimezone = event.endTimezone ?? startTimezone;
  const end = slotOf(endsAt, endTimezone);
  const days = diffDays(zonedDayOf(event.startsAt, startTimezone), zonedDayOf(startsAt, startTimezone));
  const moved = slotInstant(addDays(end.day, days), end.minutes, endTimezone);
  return { startsAt, endsAt: Date.parse(moved) < Date.parse(startsAt) ? null : moved };
}

/** L'étape à montrer : celle de l'auteur, avec ce que chacun en dit. */
export function withVoices(event: PlanEvent, voices: Voices | undefined, trip: Members, now: Date): PlanEvent {
  const own = authoredTimes(event);
  const { authored: _authored, voices: _voices, ...row } = event;
  const known = voices && Object.keys(voices).length > 0 ? voices : null;
  const mine: PlanEvent = { ...row, ...own, ...(known ? { voices: known } : null) };
  const winner = known && winningMove(mine, own, known, trip, now);
  if (!winner) return mine;
  const { by, move } = winner;
  return { ...mine, ...movedTo(mine, move.startsAt), movedBy: by, movedAt: move.at, movedFrom: move.from, authored: own };
}

const later = <T extends { at: ISODateTime }>(a: T | undefined, b: T | undefined): T | undefined => (!a || (b && b.at > a.at) ? b : a);

/** Deux versions de ce que les gens ont dit : pour chacun, le plus récent. Rien ne s'efface : une vieille carte ne ramène pas en arrière. */
export function mergeVoices(a: Voices | undefined, b: Voices | undefined, now: Date): Voices {
  const out: Voices = {};
  for (const [id, said] of [a, b].flatMap((voices) => Object.entries(voices ?? {}))) {
    const voice = believable(said, now);
    const answer = later(out[id]?.answer, voice.answer);
    const move = later(out[id]?.move, voice.move);
    if (answer || move) out[id] = { ...(answer ? { answer } : null), ...(move ? { move } : null) };
  }
  return out;
}

/** Maintenant, mais toujours APRÈS ce que l'on a sous les yeux : une montre en retard ne fait pas perdre un changement. */
function stamp(now: Date, ...seen: (ISODateTime | null | undefined)[]): ISODateTime {
  const latest = Math.max(now.getTime(), ...seen.map((at) => (at && likely(at, now) ? Date.parse(at) + 1 : 0)));
  return new Date(latest).toISOString();
}

const lastMoves = (event: PlanEvent) => [event.movedAt, event.authored?.movedAt, ...Object.values(event.voices ?? {}).map((voice) => voice.move?.at)];

/** « J'y vais » / « Je n'y vais pas », pour soi. */
export function withAnswer(event: PlanEvent, userId: ID, going: boolean, now: Date): Voices {
  const mine = event.voices?.[userId];
  return { ...event.voices, [userId]: { ...mine, answer: { going, at: stamp(now, mine?.answer?.at) } } };
}

/** Se corriger dans l'heure ne fait qu'UN changement ; une étape qu'on vient d'écrire se corrige sans l'annoncer. */
const SAME_CHANGE_MS = 60 * 60_000;
const JUST_WRITTEN_MS = 10 * 60_000;

/** Trace d'un changement d'heure fait maintenant par `actorId`. `movedFrom` vide : personne n'avait vu l'ancienne. */
export function traceOf(event: PlanEvent, actorId: ID, now: Date): Pick<StepTimes, 'movedBy' | 'movedAt' | 'movedFrom'> {
  const correcting = event.movedBy === actorId && !!event.movedFrom && !!event.movedAt && now.getTime() - Date.parse(event.movedAt) < SAME_CHANGE_MS;
  const unseen = event.visibility === 'private' || (event.ownerId === actorId && now.getTime() - Date.parse(event.createdAt) < JUST_WRITTEN_MS);
  return {
    movedBy: actorId,
    movedAt: stamp(now, ...lastMoves(event)),
    movedFrom: unseen ? null : correcting ? event.movedFrom! : event.startsAt,
  };
}

/** Un autre jour ou une autre heure, pour l'étape de quelqu'un d'autre. */
export function withMove(event: PlanEvent, userId: ID, startsAt: ISODateTime, now: Date): Voices {
  const { movedAt, movedFrom } = traceOf(event, userId, now);
  const move: StepMove = { startsAt, base: authoredTimes(event).startsAt, from: movedFrom ?? event.startsAt, at: movedAt! };
  return { ...event.voices, [userId]: { ...event.voices?.[userId], move } };
}

/** Formulaire de l'auteur, ouvert avant que le gang ne change l'heure : s'il n'y a pas touché, il ne remet pas l'ancienne. */
export function withoutSameHours<T extends Pick<StepTimes, 'startsAt' | 'endsAt'>>(input: T, opened: PlanEvent): T | Omit<T, 'startsAt' | 'endsAt'> {
  const instant = (iso: ISODateTime | null) => (iso ? Date.parse(iso) : null);
  if (instant(input.startsAt) !== instant(opened.startsAt) || instant(input.endsAt) !== instant(opened.endsAt)) return input;
  const { startsAt: _startsAt, endsAt: _endsAt, ...rest } = input;
  return rest;
}

/** Le dernier changement d'heure, quand il y a quelque chose à en dire : par quelqu'un d'autre que moi, et l'heure est bien une autre. */
export function lastMove(event: PlanEvent, meId: ID): { by: ID; at: ISODateTime; from: ISODateTime } | null {
  const { movedBy, movedAt, movedFrom, startsAt } = event;
  if (!movedBy || !movedAt || !movedFrom || movedBy === meId || event.visibility === 'private') return null;
  return Date.parse(movedFrom) === Date.parse(startsAt) ? null : { by: movedBy, at: movedAt, from: movedFrom };
}

export interface StepMark {
  eventId: ID;
  voice: StepVoice;
}

/**
 * Ce que j'ai à dire au gang des étapes d'un voyage : mes réponses, et mes changements d'heure que l'auteur n'a pas encore
 * repris. Les étapes à venir d'abord, la plus proche en tête ; puis les passées, de la plus récente à la plus ancienne.
 */
export function marksOf(events: readonly PlanEvent[], meId: ID, trip: Members, now: Date): StepMark[] {
  const today = now.getTime() - DAY_MS;
  return events
    .filter((event) => canAnswer(event, meId, trip))
    .map((event) => {
      const { answer, move } = believable(event.voices?.[meId] ?? {}, now);
      const counts = !!move && event.ownerId !== meId && stillCounts(move, authoredTimes(event), now);
      return { eventId: event.id, start: Date.parse(event.startsAt), voice: { ...(answer ? { answer } : null), ...(counts ? { move } : null) } };
    })
    .filter(({ voice }) => voice.answer || voice.move)
    .sort((a, b) => {
      const [aheadA, aheadB] = [a.start >= today, b.start >= today];
      if (aheadA !== aheadB) return aheadA ? -1 : 1;
      return aheadA ? a.start - b.start : b.start - a.start;
    })
    .map(({ eventId, voice }) => ({ eventId, voice }));
}

/** Empreintes de ce qui est dit d'une étape (la réponse, l'heure) : pour savoir si ma carte en ligne le dit déjà. */
export function markPrints({ eventId, voice: { answer, move } }: StepMark): string[] {
  return [...(answer ? [`${eventId}|vient|${answer.at}`] : []), ...(move ? [`${eventId}|heure|${move.at}`] : [])];
}
