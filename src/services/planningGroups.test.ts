/**
 * Sous-groupes et « Qui y va ? » : droits (créateur, propriétaire de l'événement), confidentialité
 * (jamais de participant qui ne voit pas l'événement, sauf partage élargi explicitement) et rappels
 * (seulement pour ceux qui y vont).
 */
import { db } from '@/data/db';
import { session } from '@/data/session';
import { makeTrip } from '@/domain/testing';
import type { ID, User } from '@/domain/types';

import { attendeesOf, filterProgram, PROGRAM_MINE } from '@/domain/subgroups';

import * as discover from './discover';
import * as groups from './planningGroups';
import * as planning from './planning';
import { collectRemindersFor } from './reminderSync';
import * as tickets from './tickets';
import * as trips from './trips';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('./files', () => ({ deleteFile: jest.fn(async () => undefined) }));
jest.mock('./notifications', () => ({
  syncScheduledReminders: jest.fn(async () => ({ permission: 'granted', scheduled: 0, cancelled: 0, skipped: 0 })),
  cancelAllReminders: jest.fn(async () => undefined),
}));

const TRIP = 'trip-1';
const GROUP = { visibility: 'group' as const, sharedWith: [] };

function user(id: ID): User {
  return { id, createdAt: 'x', updatedAt: 'x', name: id, color: '#000000', isSimulated: id !== 'me' };
}

async function expectError(promise: Promise<unknown>, code: string) {
  await expect(promise).rejects.toMatchObject({ name: 'ServiceError', code });
}

// Dans un an : les rappels sont « à venir ».
const LATER = new Date(Date.now() + 365 * 86_400_000).toISOString();
const escape = {
  type: 'activity' as const,
  title: 'Escape game',
  startsAt: LATER,
  startTimezone: 'Europe/Rome',
  reminders: [{ offsetMinutes: 60, label: 'Départ' }],
};

beforeEach(() => {
  db.reset();
  session.reset();
  session.set({ deviceUserId: 'me', currentUserId: 'me', onboardingDone: true, simulateReplies: false });
  for (const id of ['me', 'lea', 'malik', 'chloe', 'intrus']) db.insert('users', user(id));
  db.insert('trips', makeTrip({ id: TRIP, memberIds: ['me', 'lea', 'malik', 'chloe'] }));
});

describe('sous-groupes', () => {
  it('n’importe quel participant en crée un, avec une couleur libre', async () => {
    const boys = await groups.createSubgroup(TRIP, { name: '  Les garçons ', memberIds: ['me', 'malik'] }, 'malik');
    const girls = await groups.createSubgroup(TRIP, { name: 'Les filles', memberIds: ['lea', 'chloe'] }, 'lea');
    expect(boys).toMatchObject({ name: 'Les garçons', memberIds: ['me', 'malik'], createdBy: 'malik', color: 'coral' });
    // Léa ne voit pas « Les garçons » : la couleur ne doit pas trahir son existence.
    expect(girls.color).toBe('coral');
    const team = await groups.createSubgroup(TRIP, { name: 'Équipe', memberIds: ['me', 'lea'] }, 'me');
    // « me » voit « Les garçons » (corail) : la couleur suivante lui est donnée.
    expect(team.color).toBe('violet');
  });

  it('refuse un intrus, un nom vide, en double ou trop long, un sous-groupe vide', async () => {
    await expectError(groups.createSubgroup(TRIP, { name: 'X', memberIds: ['me'] }, 'intrus'), 'forbidden');
    await expectError(groups.createSubgroup(TRIP, { name: '  ', memberIds: ['me'] }, 'me'), 'invalid');
    await expectError(groups.createSubgroup(TRIP, { name: 'X', memberIds: [] }, 'me'), 'invalid');
    await expectError(groups.createSubgroup(TRIP, { name: 'X', memberIds: ['intrus'] }, 'me'), 'invalid');
    await expectError(groups.createSubgroup(TRIP, { name: 'x'.repeat(41), memberIds: ['me'] }, 'me'), 'invalid');
    await groups.createSubgroup(TRIP, { name: 'Équipe marché', memberIds: ['me'] }, 'me');
    // Doublon parmi les sous-groupes que l'on voit.
    await expectError(groups.createSubgroup(TRIP, { name: 'equipe MARCHE', memberIds: ['lea'] }, 'me'), 'invalid');
  });

  it('seul le créateur le modifie ou le supprime', async () => {
    const boys = await groups.createSubgroup(TRIP, { name: 'Les garçons', memberIds: ['malik'] }, 'malik');
    await expectError(groups.updateSubgroup(boys.id, { name: 'Autre' }, 'lea'), 'forbidden');
    await expectError(groups.deleteSubgroup(boys.id, 'lea'), 'forbidden');
    await expect(groups.updateSubgroup(boys.id, { memberIds: ['malik', 'me'] }, 'malik')).resolves.toMatchObject({
      memberIds: ['malik', 'me'],
    });
  });

  it('supprimer un sous-groupe ne retire personne d’un programme', async () => {
    const boys = await groups.createSubgroup(TRIP, { name: 'Les garçons', memberIds: ['malik', 'me'] }, 'me');
    const event = await planning.createPlanEvent(
      TRIP,
      { ...escape, share: GROUP, attendance: { mode: 'subgroup', subgroupId: boys.id } },
      'me',
    );
    await groups.deleteSubgroup(boys.id, 'me');
    expect(db.get('subgroups', boys.id)).toBeUndefined();
    expect(db.get('planEvents', event.id)).toMatchObject({ attendeeMode: 'people', attendeeIds: ['malik', 'me'] });
  });
});

describe('« Qui y va ? »', () => {
  it('sans choix explicite : rien d’enregistré, tous ceux qui voient l’événement y vont', async () => {
    const event = await planning.createPlanEvent(TRIP, { ...escape, share: GROUP }, 'me');
    expect(event.attendeeMode).toBeUndefined();
    expect(event.attendeeIds).toBeUndefined();
    expect(attendeesOf(event, db.get('trips', TRIP)!, [])).toEqual(['me', 'lea', 'malik', 'chloe']);
    // Privé, puis partagé plus tard : les participants suivent le partage.
    const later = await planning.createPlanEvent(TRIP, escape, 'me');
    expect(collectRemindersFor('lea')).toHaveLength(1);
    await planning.setPlanEventShare(later.id, GROUP, 'me');
    expect(collectRemindersFor('lea')).toHaveLength(2);
  });

  it('billet partagé ajouté au planning : rappel chez Léa et étape dans « Mon programme » de Léa', async () => {
    const ticket = await tickets.createTicket(
      TRIP,
      { type: 'flight', title: 'Paris → Rome', startsAt: LATER, timezone: 'Europe/Paris', share: GROUP },
      'me',
    );
    const event = await tickets.addTicketToPlanning(ticket.id, 'me');
    expect(collectRemindersFor('lea').length).toBeGreaterThan(0);
    const trip = db.get('trips', TRIP)!;
    expect(filterProgram([event], PROGRAM_MINE, 'lea', trip, [])).toHaveLength(1);
  });

  it('Découvrir « Tout le groupe » : toute la bande y va', async () => {
    const event = await discover.addPlaceToProgram(
      TRIP,
      { name: 'Colisée', latitude: 41.89, longitude: 12.49, address: '', description: '' },
      { startsAt: LATER, durationMin: 90, share: GROUP },
      'me',
    );
    expect(attendeesOf(event, db.get('trips', TRIP)!, [])).toHaveLength(4);
  });

  it('le formulaire, qui envoie un choix explicite, peut garder l’auteur seul', async () => {
    const event = await planning.createPlanEvent(TRIP, { ...escape, share: GROUP, attendance: { mode: 'people', userIds: ['me'] } }, 'me');
    expect(event).toMatchObject({ attendeeMode: 'people', attendeeIds: ['me'], attendeeSubgroupId: null });
    expect(collectRemindersFor('lea')).toHaveLength(0);
  });

  it('refuse d’inscrire quelqu’un qui ne voit pas l’événement privé', async () => {
    await expectError(planning.createPlanEvent(TRIP, { ...escape, attendance: { mode: 'people', userIds: ['me', 'lea'] } }, 'me'), 'invalid');
    const secret = await planning.createPlanEvent(TRIP, escape, 'me');
    await expectError(groups.setPlanEventAttendance(secret.id, { mode: 'all' }, 'me'), 'invalid');
    expect(db.get('planEvents', secret.id)?.visibility).toBe('private');
  });

  it('élargit le partage quand l’écran l’a demandé (et l’a dit)', async () => {
    const created = await planning.createPlanEvent(
      TRIP,
      { ...escape, attendance: { mode: 'people', userIds: ['me', 'lea'] }, widenShare: true },
      'me',
    );
    expect(created).toMatchObject({ visibility: 'custom', sharedWith: ['lea'], attendeeIds: ['me', 'lea'] });
    const updated = await groups.setPlanEventAttendance(created.id, { mode: 'all' }, 'me', { widenShare: true });
    expect(updated).toMatchObject({ visibility: 'group', attendeeMode: 'all' });
  });

  it('seul le propriétaire de l’événement change qui y va', async () => {
    const event = await planning.createPlanEvent(TRIP, { ...escape, share: GROUP }, 'me');
    await expectError(groups.setPlanEventAttendance(event.id, { mode: 'people', userIds: ['lea'] }, 'lea'), 'forbidden');
    await expectError(groups.setPlanEventAttendance(event.id, { mode: 'people', userIds: [] }, 'me'), 'invalid');
    await expectError(groups.setPlanEventAttendance(event.id, { mode: 'people', userIds: ['intrus'] }, 'me'), 'invalid');
    await expectError(groups.setPlanEventAttendance(event.id, { mode: 'subgroup', subgroupId: 'zut' }, 'me'), 'invalid');
  });
});

describe('confidentialité des sous-groupes', () => {
  it('seuls le créateur et les membres voient un sous-groupe', async () => {
    const surprise = await groups.createSubgroup(TRIP, { name: 'Surprise pour Léa', memberIds: ['malik', 'chloe'] }, 'me');
    expect(groups.subgroupsVisibleTo(TRIP, 'me').map((group) => group.id)).toEqual([surprise.id]);
    expect(groups.subgroupsVisibleTo(TRIP, 'malik')).toHaveLength(1);
    expect(groups.subgroupsVisibleTo(TRIP, 'lea')).toHaveLength(0);
  });

  it('un nom pris par un sous-groupe invisible ne se devine pas (pas de refus)', async () => {
    await groups.createSubgroup(TRIP, { name: 'Surprise', memberIds: ['malik'] }, 'malik');
    await expect(groups.createSubgroup(TRIP, { name: 'surprise', memberIds: ['lea'] }, 'lea')).resolves.toMatchObject({ name: 'surprise' });
  });

  it('on ne vise pas un sous-groupe qu’on ne voit pas', async () => {
    const secret = await groups.createSubgroup(TRIP, { name: 'Secret', memberIds: ['malik'] }, 'malik');
    await expectError(
      planning.createPlanEvent(TRIP, { ...escape, share: GROUP, attendance: { mode: 'subgroup', subgroupId: secret.id } }, 'lea'),
      'invalid',
    );
  });

  it('qui voit l’événement sans voir le sous-groupe voit quand même qui y va', async () => {
    const boys = await groups.createSubgroup(TRIP, { name: 'Les garçons', memberIds: ['malik', 'me'] }, 'me');
    const event = await planning.createPlanEvent(
      TRIP,
      { ...escape, share: GROUP, attendance: { mode: 'subgroup', subgroupId: boys.id } },
      'me',
    );
    const trip = db.get('trips', TRIP)!;
    // Léa n'a pas le sous-groupe (liste vide, comme côté serveur) : la copie des membres suffit.
    expect(attendeesOf(event, trip, groups.subgroupsVisibleTo(TRIP, 'lea'))).toEqual(['malik', 'me']);
    // Les membres changent : la copie suit.
    await groups.updateSubgroup(boys.id, { memberIds: ['malik', 'me', 'chloe'] }, 'me');
    const updated = db.get('planEvents', event.id)!;
    expect(updated.attendeeIds).toEqual(['malik', 'me', 'chloe']);
    expect(attendeesOf(updated, trip, [])).toEqual(['malik', 'me', 'chloe']);
    expect(collectRemindersFor('chloe')).toHaveLength(1);
    expect(collectRemindersFor('lea')).toHaveLength(0);
  });
});

describe('départ du créateur d’un sous-groupe', () => {
  it('le sous-groupe passe au créateur du voyage s’il en est membre', async () => {
    const team = await groups.createSubgroup(TRIP, { name: 'Équipe', memberIds: ['malik', 'me', 'lea'] }, 'malik');
    await trips.removeMember(TRIP, 'malik', 'me');
    expect(db.get('subgroups', team.id)?.createdBy).toBe('me');
    await expect(groups.updateSubgroup(team.id, { name: 'Équipe B' }, 'me')).resolves.toMatchObject({ name: 'Équipe B' });
  });

  it('sinon au premier membre restant', async () => {
    const team = await groups.createSubgroup(TRIP, { name: 'Équipe', memberIds: ['malik', 'lea', 'chloe'] }, 'malik');
    await trips.removeMember(TRIP, 'malik', 'me');
    expect(db.get('subgroups', team.id)?.createdBy).toBe('lea');
  });

  it('sans membre restant, il disparaît et ses événements passent à « ces personnes »', async () => {
    const solo = await groups.createSubgroup(TRIP, { name: 'Solo', memberIds: ['malik'] }, 'malik');
    const event = await planning.createPlanEvent(
      TRIP,
      { ...escape, share: GROUP, attendance: { mode: 'subgroup', subgroupId: solo.id } },
      'malik',
    );
    await trips.removeMember(TRIP, 'malik', 'me');
    expect(db.get('subgroups', solo.id)).toBeUndefined();
    // L'événement est passé au créateur du voyage (élément partagé) ; il n'y a plus de sous-groupe.
    expect(db.get('planEvents', event.id)).toMatchObject({ attendeeMode: 'people', attendeeSubgroupId: null });
  });
});

describe('rappels', () => {
  it('ne sonnent que chez ceux qui y vont', async () => {
    const boys = await groups.createSubgroup(TRIP, { name: 'Les garçons', memberIds: ['malik', 'me'] }, 'me');
    await planning.createPlanEvent(TRIP, { ...escape, share: GROUP, attendance: { mode: 'subgroup', subgroupId: boys.id } }, 'me');
    expect(collectRemindersFor('me')).toHaveLength(1);
    expect(collectRemindersFor('malik')).toHaveLength(1);
    expect(collectRemindersFor('lea')).toHaveLength(0);
  });

  it('un ancien événement (sans « Qui y va ? ») sonne chez tous ceux qui le voient', async () => {
    const event = await planning.createPlanEvent(TRIP, { ...escape, share: GROUP }, 'me');
    db.update('planEvents', event.id, { attendeeMode: undefined, attendeeIds: undefined, attendeeSubgroupId: undefined });
    expect(collectRemindersFor('lea')).toHaveLength(1);
  });

  it('un événement privé ne sonne pas chez un « participant » qui ne le voit pas', async () => {
    const event = await planning.createPlanEvent(
      TRIP,
      { ...escape, attendance: { mode: 'people', userIds: ['me', 'lea'] }, widenShare: true },
      'me',
    );
    await planning.setPlanEventShare(event.id, { visibility: 'private', sharedWith: [] }, 'me');
    expect(collectRemindersFor('lea')).toHaveLength(0);
    expect(collectRemindersFor('me')).toHaveLength(1);
  });
});
