/**
 * Sous-groupes et « Qui y va ? » : logique PURE, testée dans subgroups.test.ts.
 *
 * Deux notions distinctes sur un événement du planning :
 * - la VISIBILITÉ (`visibility` / `sharedWith`) dit qui VOIT l'événement ;
 * - les PARTICIPANTS (`attendeeMode`…) disent qui Y VA (son « programme »).
 * Règle de confidentialité : on ne va jamais à un événement qu'on ne voit pas. `attendeesOf`
 * renvoie donc toujours des personnes qui le voient ; un écran ou un service qui veut ajouter
 * quelqu'un qui ne le voit pas doit d'abord élargir le partage (`widenShareFor`), en le disant.
 * L'auteur choisit une liste, mais chacun répond pour soi (`stepVoices.ts`) : sa réponse passe avant.
 */
import { startTimeKnown } from './eventTime';
import { isExcursion } from './excursion';
import { audienceOf, normalizeShare, PRIVATE, type ShareSettings } from './permissions';
import { answerOf } from './stepVoices';
import type { AttendeeMode, ID, PlanEvent, Subgroup, SubgroupColor, Trip } from './types';

/** Couleurs proposées aux sous-groupes, dans l'ordre d'attribution. */
export const SUBGROUP_COLORS: readonly SubgroupColor[] = ['coral', 'violet', 'green', 'amber', 'blue'];

/** Nom d'un sous-groupe : 40 caractères au plus. */
export const SUBGROUP_NAME_MAX = 40;

/** Première couleur pas encore prise dans le voyage (on recommence la liste si tout est pris). */
export function nextSubgroupColor(existing: readonly Pick<Subgroup, 'color'>[]): SubgroupColor {
  const used = new Set(existing.map((group) => group.color));
  return SUBGROUP_COLORS.find((color) => !used.has(color)) ?? SUBGROUP_COLORS[existing.length % SUBGROUP_COLORS.length];
}

/**
 * Confidentialité : un sous-groupe n'est visible QUE de son créateur et de ses membres (pas du reste
 * du voyage, qui ne doit pas découvrir « Surprise pour Léa »). Même règle que `subgroups_select`
 * dans supabase/schema.sql. Les écrans et les services ne manipulent que ces sous-groupes-là.
 */
export function canSeeSubgroup(group: Pick<Subgroup, 'createdBy' | 'memberIds'>, userId: ID): boolean {
  return group.createdBy === userId || group.memberIds.includes(userId);
}

/** Sous-groupes qu'une personne a le droit de voir. */
export function visibleSubgroups<T extends Pick<Subgroup, 'createdBy' | 'memberIds'>>(groups: readonly T[], userId: ID): T[] {
  return groups.filter((group) => canSeeSubgroup(group, userId));
}

/** Membres d'un sous-groupe qui participent encore au voyage (une personne retirée n'y est plus). */
export function activeMembers(group: Pick<Subgroup, 'memberIds'>, trip: Pick<Trip, 'memberIds'>): ID[] {
  const members = new Set(trip.memberIds);
  return Array.from(new Set(group.memberIds)).filter((id) => members.has(id));
}

/** Deux noms identiques à la casse, aux accents et aux espaces près (« Les filles » = « les  Filles »). */
export function sameSubgroupName(a: string, b: string): boolean {
  const clean = (value: string) =>
    value
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  return clean(a) === clean(b);
}

// ---------------------------------------------------------------------------
// « Qui y va ? »
// ---------------------------------------------------------------------------

/**
 * Ce qu'un écran envoie pour « Qui y va ? ». Pour un sous-groupe, `memberIds` est la copie de ses
 * membres enregistrée dans l'événement (`attendeeIds`) : quelqu'un qui voit l'événement mais pas le
 * sous-groupe (il n'en est pas membre) sait ainsi QUI y va, sans connaître le nom du sous-groupe.
 * Elle est remplie par le service ; un écran n'a pas à la fournir.
 */
export type Attendance =
  | { mode: 'all' }
  | { mode: 'subgroup'; subgroupId: ID; memberIds?: ID[] }
  | { mode: 'people'; userIds: ID[] };

type AttendanceFields = Pick<PlanEvent, 'attendeeMode' | 'attendeeSubgroupId' | 'attendeeIds'>;
type AttendeeEvent = Pick<PlanEvent, 'ownerId' | 'visibility' | 'sharedWith' | 'voices'> & AttendanceFields;

/** Réglage « Qui y va ? » d'un événement ; `null` pour un ancien événement (= tous ceux qui le voient). */
export function attendanceOf(event: AttendanceFields): Attendance | null {
  switch (event.attendeeMode) {
    case 'all':
      return { mode: 'all' };
    case 'subgroup':
      if (event.attendeeSubgroupId) {
        return { mode: 'subgroup', subgroupId: event.attendeeSubgroupId, memberIds: event.attendeeIds ?? [] };
      }
      // Sous-groupe effacé sans passer par l'app (`on delete set null`) : on garde la copie des membres.
      return event.attendeeIds && event.attendeeIds.length > 0 ? { mode: 'people', userIds: event.attendeeIds } : null;
    case 'people':
      return { mode: 'people', userIds: event.attendeeIds ?? [] };
    default:
      return null;
  }
}

/** Colonnes à enregistrer pour un réglage « Qui y va ? ». */
export function attendanceFields(attendance: Attendance): Required<AttendanceFields> {
  const mode: AttendeeMode = attendance.mode;
  return {
    attendeeMode: mode,
    attendeeSubgroupId: attendance.mode === 'subgroup' ? attendance.subgroupId : null,
    attendeeIds:
      attendance.mode === 'people'
        ? Array.from(new Set(attendance.userIds))
        : attendance.mode === 'subgroup'
          ? Array.from(new Set(attendance.memberIds ?? []))
          : [],
  };
}

/**
 * Personnes VOULUES par un réglage, avant la règle de visibilité. Un sous-groupe absent de
 * `subgroups` (on ne le voit pas, ou il a été supprimé ailleurs) revient à la copie de ses membres
 * gardée dans l'événement, sinon à l'auteur seul ; une liste vide aussi.
 */
export function intendedAttendees(
  attendance: Attendance | null,
  event: Pick<PlanEvent, 'ownerId' | 'visibility' | 'sharedWith'>,
  trip: Pick<Trip, 'memberIds'>,
  subgroups: readonly Subgroup[],
): ID[] {
  const members = new Set(trip.memberIds);
  const keep = (ids: readonly ID[]) => {
    const kept = Array.from(new Set(ids)).filter((id) => members.has(id) || id === event.ownerId);
    return kept.length > 0 ? kept : [event.ownerId];
  };
  if (!attendance) return audienceOf(event, trip);
  if (attendance.mode === 'all') return keep(trip.memberIds);
  if (attendance.mode === 'subgroup') {
    const group = subgroups.find((candidate) => candidate.id === attendance.subgroupId);
    return keep(group ? activeMembers(group, trip) : (attendance.memberIds ?? []));
  }
  return keep(attendance.userIds);
}

/**
 * Personnes qui vont réellement à l'événement : celles voulues ET qui le voient, sauf qui a dit « Je n'y vais pas », plus qui a
 * dit « J'y vais ». Un événement privé reste privé, même si son auteur y avait inscrit quelqu'un d'autre. Peut être vide.
 */
export function attendeesOf(event: AttendeeEvent, trip: Pick<Trip, 'memberIds'>, subgroups: readonly Subgroup[]): ID[] {
  const viewers = audienceOf(event, trip);
  const intended = intendedAttendees(attendanceOf(event), event, trip, subgroups).filter((id) => viewers.includes(id));
  const added = viewers.filter((id) => !intended.includes(id) && answerOf(event, id) === true);
  return [...intended.filter((id) => answerOf(event, id) !== false), ...added];
}

export function isAttending(
  event: AttendeeEvent,
  userId: ID,
  trip: Pick<Trip, 'memberIds'>,
  subgroups: readonly Subgroup[],
): boolean {
  return attendeesOf(event, trip, subgroups).includes(userId);
}

/** Personnes voulues qui NE VOIENT PAS l'événement avec ce partage (à prévenir ou à refuser). */
export function hiddenAttendees(
  attendance: Attendance | null,
  event: Pick<PlanEvent, 'ownerId' | 'visibility' | 'sharedWith'>,
  trip: Pick<Trip, 'memberIds'>,
  subgroups: readonly Subgroup[],
): ID[] {
  const viewers = new Set(audienceOf(event, trip));
  return intendedAttendees(attendance, event, trip, subgroups).filter((id) => !viewers.has(id));
}

/**
 * Partage élargi juste ce qu'il faut pour que `attendance` voie l'événement :
 * « Tout le groupe » demande un partage au groupe ; sinon on ajoute les personnes manquantes
 * au partage « à certains ». Un partage qui suffit déjà est rendu tel quel.
 */
export function widenShareFor(
  share: ShareSettings,
  ownerId: ID,
  attendance: Attendance,
  trip: Pick<Trip, 'memberIds'>,
  subgroups: readonly Subgroup[],
): ShareSettings {
  const event = { ownerId, visibility: share.visibility, sharedWith: share.sharedWith };
  const missing = hiddenAttendees(attendance, event, trip, subgroups);
  if (missing.length === 0) return normalizeShare(share, ownerId, trip);
  if (attendance.mode === 'all') return { visibility: 'group', sharedWith: [] };
  const base = share.visibility === 'custom' ? share.sharedWith : [];
  return normalizeShare({ visibility: 'custom', sharedWith: [...base, ...missing] }, ownerId, trip);
}

/** « Qui y va ? » nomme quelqu'un d'autre que moi. */
export function namesOthers(picked: Attendance | null, me: ID): boolean {
  return !!picked && !(picked.mode === 'people' && picked.userIds.every((id) => id === me));
}

/**
 * Qui voit une NOUVELLE étape, et qui y va. Nommer quelqu'un dans « Qui y va ? » suffit : le partage s'élargit pour lui
 * (`widenShareFor`). Sinon c'est la réponse donnée en enregistrant, « Juste moi » ou « Tout le gang ».
 */
export function newStepFor(picked: Attendance | null, me: ID, answer: ShareSettings = PRIVATE): { share: ShareSettings; attendance: Attendance } {
  if (picked && namesOthers(picked, me)) return { share: PRIVATE, attendance: picked };
  return { share: answer, attendance: picked ?? (answer.visibility === 'group' ? { mode: 'all' } : { mode: 'people', userIds: [me] }) };
}

// ---------------------------------------------------------------------------
// Programmes : « Mon programme », « Tout le groupe », un sous-groupe
// ---------------------------------------------------------------------------

export type ProgramFilter = { kind: 'all' } | { kind: 'mine' } | { kind: 'subgroup'; subgroupId: ID };

export const PROGRAM_ALL: ProgramFilter = { kind: 'all' };
export const PROGRAM_MINE: ProgramFilter = { kind: 'mine' };

export function sameProgram(a: ProgramFilter, b: ProgramFilter): boolean {
  if (a.kind === 'subgroup' && b.kind === 'subgroup') return a.subgroupId === b.subgroupId;
  return a.kind === b.kind;
}

/**
 * Garde les événements d'un programme. Les événements reçus doivent DÉJÀ être ceux que l'identité
 * affichée voit (`canView`) : ce filtre ne fait que réduire.
 * - `mine` : ceux où je vais ;
 * - `subgroup` : ceux où au moins un membre du sous-groupe va (dont les sorties de tout le groupe).
 * Un sous-groupe disparu revient à « Tout le groupe ».
 */
export function filterProgram<T extends AttendeeEvent>(
  events: readonly T[],
  filter: ProgramFilter,
  viewerId: ID,
  trip: Pick<Trip, 'memberIds'>,
  subgroups: readonly Subgroup[],
): T[] {
  if (filter.kind === 'all') return [...events];
  if (filter.kind === 'mine') return events.filter((event) => attendeesOf(event, trip, subgroups).includes(viewerId));
  const group = subgroups.find((candidate) => candidate.id === filter.subgroupId);
  if (!group) return [...events];
  const members = new Set(activeMembers(group, trip));
  return events.filter((event) => attendeesOf(event, trip, subgroups).some((id) => members.has(id)));
}

/**
 * Sous-groupe qui correspond EXACTEMENT aux participants d'un événement (pour l'afficher en
 * pastille de couleur), sinon `null`.
 */
export function matchingSubgroup(
  event: AttendeeEvent,
  trip: Pick<Trip, 'memberIds'>,
  subgroups: readonly Subgroup[],
): Subgroup | null {
  const attendance = attendanceOf(event);
  const answered = trip.memberIds.some((id) => answerOf(event, id) !== null);
  if (attendance?.mode === 'subgroup' && !answered) {
    const group = subgroups.find((candidate) => candidate.id === attendance.subgroupId);
    if (group) return group;
  }
  const goers = new Set(attendeesOf(event, trip, subgroups));
  if (goers.size === 0) return null;
  return (
    subgroups.find((group) => {
      const members = activeMembers(group, trip);
      return members.length === goers.size && members.every((id) => goers.has(id));
    }) ?? null
  );
}

// ---------------------------------------------------------------------------
// Activités en même temps
// ---------------------------------------------------------------------------

/** Au-delà, un événement (séjour à l'hôtel, location de voiture) est un « fond » : jamais mis côte à côte. */
export const BACKGROUND_HOURS = 12;
const DEFAULT_MINUTES = 60;

/** `notes` : dit si l'activité est une excursion (elle réserve toute sa durée, même longue). */
type Timed = Pick<PlanEvent, 'id' | 'type' | 'startsAt' | 'endsAt'> & Partial<Pick<PlanEvent, 'notes' | 'startTimezone' | 'reminders'>>;

function span(event: Timed): { start: number; end: number } | null {
  const start = Date.parse(event.startsAt);
  if (Number.isNaN(start)) return null;
  const parsedEnd = event.endsAt ? Date.parse(event.endsAt) : Number.NaN;
  const end = Number.isNaN(parsedEnd) || parsedEnd <= start ? start + DEFAULT_MINUTES * 60_000 : parsedEnd;
  return { start, end };
}

/**
 * Un hébergement, un événement très long ou une étape dont on ne sait pas l'heure ne compte pas comme « en même temps » ;
 * une longue excursion, si : on y est vraiment.
 */
export function isBackgroundEvent(event: Timed): boolean {
  if (event.type === 'lodging') return true;
  const { startsAt, startTimezone, reminders } = event;
  if (startTimezone && reminders && !startTimeKnown({ startsAt, startTimezone, reminders })) return true;
  const times = span(event);
  if (times && isExcursion(event)) return false;
  return !times || times.end - times.start > BACKGROUND_HOURS * 3_600_000;
}

/** Deux événements se chevauchent (le second commence avant la fin du premier). */
export function overlaps(a: Timed, b: Timed): boolean {
  const x = span(a);
  const y = span(b);
  if (!x || !y) return false;
  return x.start < y.end && y.start < x.end;
}

/**
 * Découpe une suite d'événements (dans l'ordre des heures) en blocs : un événement seul, ou
 * plusieurs qui ont lieu EN MÊME TEMPS (à afficher côte à côte). Les « fonds » restent seuls.
 * L'ordre d'origine est conservé.
 */
export function parallelBlocks<T extends Timed>(events: readonly T[]): T[][] {
  const blocks: T[][] = [];
  let current: T[] = [];
  let currentEnd = -Infinity;
  for (const event of events) {
    const times = span(event);
    if (isBackgroundEvent(event) || !times) {
      if (current.length > 0) blocks.push(current);
      blocks.push([event]);
      current = [];
      currentEnd = -Infinity;
      continue;
    }
    if (current.length > 0 && times.start < currentEnd) {
      current.push(event);
      currentEnd = Math.max(currentEnd, times.end);
    } else {
      if (current.length > 0) blocks.push(current);
      current = [event];
      currentEnd = times.end;
    }
  }
  if (current.length > 0) blocks.push(current);
  return blocks;
}

/** Pour chaque événement : les autres événements de la liste qui ont lieu en même temps. */
export function concurrentIds<T extends Timed>(events: readonly T[]): Map<ID, ID[]> {
  const result = new Map<ID, ID[]>();
  for (const block of parallelBlocks(events)) {
    for (const event of block) {
      result.set(
        event.id,
        block.filter((other) => other.id !== event.id && overlaps(event, other)).map((other) => other.id),
      );
    }
  }
  return result;
}
