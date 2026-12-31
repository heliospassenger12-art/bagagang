/**
 * Sous-groupes d'un voyage (« Les garçons », « Équipe marché ») et « Qui y va ? » d'un événement.
 *
 * Règles :
 * - n'importe quel participant crée un sous-groupe ; il n'est visible QUE de son créateur et de
 *   ses membres (`canSeeSubgroup`) : les autres participants ne connaissent ni son nom ni son
 *   existence. Un événement qui le vise garde une copie de ses membres (`attendeeIds`) : celui qui
 *   voit l'événement sans voir le sous-groupe voit quand même QUI y va ;
 * - seul son créateur le renomme, change ses membres ou le supprime ; s'il quitte le voyage, le
 *   sous-groupe passe à un membre restant (`handOverSubgroupsAfterRemoval`) ;
 * - supprimer un sous-groupe ne retire personne d'un programme : les événements qui le visaient
 *   passent à « ces personnes-là » (ses membres du moment) ;
 * - « Qui y va ? » se règle par le propriétaire de l'événement ; on n'y inscrit jamais quelqu'un
 *   qui ne voit pas l'événement (`invalid`), sauf si l'écran demande explicitement d'élargir le
 *   partage (`widenShare: true`), après l'avoir dit à l'utilisateur.
 */
import { db } from '@/data/db';
import { newEntity } from '@/data/ids';
import { answerOf, withAnswer } from '@/domain/stepVoices';
import {
  activeMembers,
  attendanceFields,
  attendeesOf,
  hiddenAttendees,
  nextSubgroupColor,
  sameSubgroupName,
  SUBGROUP_COLORS,
  SUBGROUP_NAME_MAX,
  visibleSubgroups,
  widenShareFor,
  type Attendance,
} from '@/domain/subgroups';
import type { ID, PlanEvent, Subgroup, SubgroupColor, Trip } from '@/domain/types';

import { ServiceError } from './errors';
import { requireCanManage, requireRow, requireText, requireTripMember } from './guards';
import { syncRemindersForCurrentUser } from './reminderSync';

export interface SubgroupInput {
  name: string;
  memberIds: ID[];
  color?: SubgroupColor;
}

/** Sous-groupes d'un voyage que cette personne a le droit de voir. */
export function subgroupsVisibleTo(tripId: ID, userId: ID): Subgroup[] {
  return visibleSubgroups(
    db.list('subgroups', (group) => group.tripId === tripId),
    userId,
  );
}

function cleanName(trip: Trip, name: string, exceptId: ID | null, actorId: ID): string {
  const text = requireText(name, 'name');
  if (text.length > SUBGROUP_NAME_MAX) throw new ServiceError('invalid', 'name too long');
  // Doublon cherché parmi les seuls sous-groupes que l'on voit : sinon le refus trahirait
  // l'existence d'un sous-groupe dont on n'est pas membre.
  const taken = subgroupsVisibleTo(trip.id, actorId)
    .filter((group) => group.id !== exceptId)
    .some((group) => sameSubgroupName(group.name, text));
  if (taken) throw new ServiceError('invalid', 'name already used');
  return text;
}

function cleanMembers(trip: Trip, memberIds: readonly ID[]): ID[] {
  const members = activeMembers({ memberIds: [...memberIds] }, trip);
  // Quelqu'un d'extérieur au voyage ne peut pas être ajouté.
  if (memberIds.some((id) => !trip.memberIds.includes(id))) throw new ServiceError('invalid', 'not a trip member');
  if (members.length === 0) throw new ServiceError('invalid', 'empty subgroup');
  return members;
}

function requireCreator(group: Subgroup, actorId: ID): void {
  if (group.createdBy !== actorId) throw new ServiceError('forbidden', 'creator only');
}

export async function createSubgroup(tripId: ID, input: SubgroupInput, actorId: ID): Promise<Subgroup> {
  const trip = requireTripMember(tripId, actorId);
  // Couleur choisie parmi les seuls sous-groupes visibles : sinon la couleur attribuée trahirait
  // l'existence de sous-groupes dont on n'est pas membre.
  const existing = subgroupsVisibleTo(tripId, actorId);
  const color = input.color && SUBGROUP_COLORS.includes(input.color) ? input.color : nextSubgroupColor(existing);
  const group: Subgroup = {
    ...newEntity(),
    tripId,
    name: cleanName(trip, input.name, null, actorId),
    memberIds: cleanMembers(trip, input.memberIds),
    color,
    createdBy: actorId,
  };
  db.insert('subgroups', group);
  void syncRemindersForCurrentUser();
  return group;
}

export async function updateSubgroup(groupId: ID, patch: Partial<SubgroupInput>, actorId: ID): Promise<Subgroup> {
  const group = requireRow('subgroups', groupId);
  const trip = requireTripMember(group.tripId, actorId);
  requireCreator(group, actorId);
  const next: Partial<Subgroup> = {};
  if (patch.name !== undefined) next.name = cleanName(trip, patch.name, group.id, actorId);
  if (patch.memberIds !== undefined) next.memberIds = cleanMembers(trip, patch.memberIds);
  if (patch.color !== undefined) {
    if (!SUBGROUP_COLORS.includes(patch.color)) throw new ServiceError('invalid', 'color');
    next.color = patch.color;
  }
  const updated = db.update('subgroups', groupId, next) ?? group;
  if (next.memberIds) {
    // La copie des membres gardée dans les événements suit le sous-groupe.
    const memberIds = next.memberIds;
    db.list('planEvents', (event) => event.attendeeMode === 'subgroup' && event.attendeeSubgroupId === groupId).forEach((event) =>
      db.update('planEvents', event.id, { attendeeIds: memberIds }),
    );
  }
  // Les membres ont pu changer : les rappels suivent le programme de chacun.
  void syncRemindersForCurrentUser();
  return updated;
}

export async function deleteSubgroup(groupId: ID, actorId: ID): Promise<void> {
  const group = requireRow('subgroups', groupId);
  const trip = requireTripMember(group.tripId, actorId);
  requireCreator(group, actorId);
  removeSubgroupKeepingPrograms(group, trip);
  void syncRemindersForCurrentUser();
}

/** Supprime un sous-groupe ; personne ne perd son programme : ses événements passent à « ces personnes ». */
function removeSubgroupKeepingPrograms(group: Subgroup, trip: Trip): void {
  const members = activeMembers(group, trip);
  db.list('planEvents', (event) => event.tripId === group.tripId && event.attendeeMode === 'subgroup' && event.attendeeSubgroupId === group.id).forEach(
    (event) => db.update('planEvents', event.id, attendanceFields({ mode: 'people', userIds: members.length > 0 ? members : [event.ownerId] })),
  );
  db.remove('subgroups', group.id);
}

/**
 * Après le départ (ou le retrait) de participants : leurs sous-groupes passent au créateur du voyage
 * s'il en est membre, sinon au premier membre restant ; sans membre restant, le sous-groupe est
 * supprimé (ses événements passent à « ces personnes »). Sans cela, plus personne ne pourrait le
 * modifier ni le supprimer. `trip` est le voyage APRÈS le retrait.
 */
export function handOverSubgroupsAfterRemoval(trip: Trip, removedIds: readonly ID[]): void {
  if (removedIds.length === 0) return;
  const removed = new Set(removedIds);
  for (const group of db.list('subgroups', (row) => row.tripId === trip.id && removed.has(row.createdBy))) {
    const remaining = activeMembers(group, trip);
    const heir = remaining.includes(trip.createdBy) ? trip.createdBy : remaining[0];
    if (heir) db.update('subgroups', group.id, { createdBy: heir });
    else removeSubgroupKeepingPrograms(group, trip);
  }
}

/**
 * Vérifie un réglage « Qui y va ? » et calcule ce qu'il faut enregistrer (participants, et partage
 * élargi si demandé). Utilisé à la création et à la modification d'un événement.
 */
export function resolveAttendance(
  trip: Trip,
  event: Pick<PlanEvent, 'ownerId' | 'visibility' | 'sharedWith'>,
  requested: Attendance,
  widenShare: boolean,
): { fields: ReturnType<typeof attendanceFields>; share: Pick<PlanEvent, 'visibility' | 'sharedWith'> | null } {
  // Le propriétaire de l'événement ne peut viser qu'un sous-groupe qu'il voit.
  const subgroups = subgroupsVisibleTo(trip.id, event.ownerId);
  let attendance = requested;
  if (requested.mode === 'subgroup') {
    const group = subgroups.find((candidate) => candidate.id === requested.subgroupId);
    if (!group) throw new ServiceError('invalid', 'unknown subgroup');
    // Copie des membres dans l'événement, pour ceux qui ne voient pas le sous-groupe.
    attendance = { mode: 'subgroup', subgroupId: group.id, memberIds: activeMembers(group, trip) };
  }
  if (attendance.mode === 'people') {
    if (attendance.userIds.length === 0) throw new ServiceError('invalid', 'nobody attends');
    if (attendance.userIds.some((id) => !trip.memberIds.includes(id))) throw new ServiceError('invalid', 'not a trip member');
  }
  const hidden = hiddenAttendees(attendance, event, trip, subgroups);
  let share: Pick<PlanEvent, 'visibility' | 'sharedWith'> | null = null;
  if (hidden.length > 0) {
    // Confidentialité : on n'inscrit pas quelqu'un à un événement qu'il ne voit pas.
    if (!widenShare) throw new ServiceError('invalid', 'attendees cannot see the event');
    share = widenShareFor({ visibility: event.visibility, sharedWith: event.sharedWith }, event.ownerId, attendance, trip, subgroups);
  }
  return { fields: attendanceFields(attendance), share };
}

/**
 * Change « Qui y va ? » d'un événement (propriétaire seulement). `widenShare: true` : élargit le
 * partage pour que les personnes choisies voient l'événement ; sinon `invalid` si l'une ne le voit pas.
 */
export async function setPlanEventAttendance(
  eventId: ID,
  attendance: Attendance,
  actorId: ID,
  options: { widenShare?: boolean } = {},
): Promise<PlanEvent> {
  const event = requireRow('planEvents', eventId);
  requireCanManage(event, actorId);
  const trip = requireTripMember(event.tripId, actorId);
  const { fields, share } = resolveAttendance(trip, event, attendance, options.widenShare === true);
  let updated = db.update('planEvents', eventId, { ...fields, ...(share ?? {}) }) ?? event;
  // L'auteur avait répondu pour lui-même : la liste qu'il vient de choisir dit s'il y va. Les autres gardent leur réponse.
  const answer = answerOf(updated, actorId);
  const listed = attendeesOf({ ...updated, voices: undefined }, trip, subgroupsVisibleTo(trip.id, actorId)).includes(actorId);
  if (answer !== null && answer !== listed) {
    updated = { ...updated, voices: withAnswer(updated, actorId, listed, new Date()) };
    db.putAside('planEvents', updated);
  }
  void syncRemindersForCurrentUser();
  return updated;
}
