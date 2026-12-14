import { remainingCount, tripRemainingCount } from './checklists';
import type { Checklist, ChecklistItem, Trip } from './types';

const AT = '2026-06-01T10:00:00.000Z';
const trip: Pick<Trip, 'id' | 'memberIds'> = { id: 'rome', memberIds: ['camille', 'pierre', 'lea'] };

function list(id: string, ownerId: string, visibility: Checklist['visibility'], sharedWith: string[] = [], tripId = 'rome'): Checklist {
  return { id, tripId, ownerId, visibility, sharedWith, title: id, kind: 'packing', templateKey: null, createdAt: AT, updatedAt: AT };
}

function item(id: string, checklistId: string, done: boolean): ChecklistItem {
  return {
    id,
    checklistId,
    tripId: 'rome',
    label: id,
    category: 'clothes',
    quantity: 1,
    done,
    doneBy: null,
    doneAt: null,
    addedBy: 'camille',
    sortIndex: 0,
    createdAt: AT,
    updatedAt: AT,
  };
}

const lists = [
  list('mine', 'camille', 'private'),
  list('group', 'pierre', 'group'),
  list('secret', 'pierre', 'private'),
  list('forLea', 'pierre', 'custom', ['lea']),
  list('otherTrip', 'camille', 'group', [], 'paris'),
];
const items = [
  item('a', 'mine', false),
  item('b', 'mine', true),
  item('c', 'group', false),
  item('d', 'group', false),
  item('e', 'secret', false),
  item('f', 'forLea', false),
  item('g', 'otherTrip', false),
];

describe('remainingCount', () => {
  it('compte les lignes non cochées', () => {
    expect(remainingCount(items.slice(0, 2))).toBe(1);
    expect(remainingCount([])).toBe(0);
    expect(remainingCount([item('x', 'mine', true)])).toBe(0);
  });
});

describe('tripRemainingCount (pastille de l’onglet Listes)', () => {
  it('ne compte que les listes du voyage que la personne voit', () => {
    // Camille : sa liste (1) + celle du groupe (2). Ni la liste privée de Pierre, ni celle pour Léa, ni l’autre voyage.
    expect(tripRemainingCount(lists, items, 'camille', trip)).toBe(3);
    // Léa voit aussi la liste partagée avec elle.
    expect(tripRemainingCount(lists, items, 'lea', trip)).toBe(3);
    // Pierre voit ses trois listes du voyage.
    expect(tripRemainingCount(lists, items, 'pierre', trip)).toBe(4);
  });

  it('tombe à zéro quand tout est coché', () => {
    const allDone = items.map((entry) => ({ ...entry, done: true }));
    expect(tripRemainingCount(lists, allDone, 'camille', trip)).toBe(0);
  });

  it('rend 0 pour une personne hors du voyage ou sans identité', () => {
    expect(tripRemainingCount(lists, items, 'intrus', trip)).toBe(0);
    expect(tripRemainingCount(lists, items, null, trip)).toBe(0);
    expect(tripRemainingCount(lists, items, 'camille', null)).toBe(0);
  });
});
