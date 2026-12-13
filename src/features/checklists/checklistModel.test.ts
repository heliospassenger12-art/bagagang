import { groupByCategory } from '@/domain/checklists';
import type { Checklist, ChecklistItem } from '@/domain/types';

import {
  buildDetailRows,
  buildSections,
  clampQuantity,
  defaultCategory,
  dePrefix,
  itemsByChecklist,
  matchesFilter,
  sortLists,
} from './checklistModel';

function list(patch: Partial<Checklist>): Checklist {
  return {
    id: 'l1',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
    tripId: 't1',
    title: 'Liste',
    kind: 'packing',
    templateKey: null,
    ownerId: 'me',
    visibility: 'private',
    sharedWith: [],
    ...patch,
  };
}

function item(patch: Partial<ChecklistItem>): ChecklistItem {
  return {
    id: 'i1',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
    checklistId: 'l1',
    tripId: 't1',
    label: 'Pull',
    category: 'clothes',
    quantity: 1,
    done: false,
    doneBy: null,
    doneAt: null,
    addedBy: 'me',
    sortIndex: 0,
    ...patch,
  };
}

describe('filtre et tri des listes', () => {
  it('« Partagées » regroupe le groupe et « certains participants »', () => {
    expect(matchesFilter(list({ visibility: 'private' }), 'shared')).toBe(false);
    expect(matchesFilter(list({ visibility: 'group' }), 'shared')).toBe(true);
    expect(matchesFilter(list({ visibility: 'custom' }), 'shared')).toBe(true);
    expect(matchesFilter(list({ visibility: 'custom' }), 'private')).toBe(false);
    expect(matchesFilter(list({ visibility: 'private' }), 'all')).toBe(true);
  });

  it('place mes listes avant celles des autres', () => {
    const sorted = sortLists(
      [
        list({ id: 'a', ownerId: 'lea', createdAt: '2026-11-01T10:00:00.000Z' }),
        list({ id: 'b', ownerId: 'me', createdAt: '2026-12-02T10:00:00.000Z' }),
        list({ id: 'c', ownerId: 'me', createdAt: '2026-12-01T10:00:00.000Z' }),
      ],
      'me',
    );
    expect(sorted.map((entry) => entry.id)).toEqual(['c', 'b', 'a']);
  });

  it('construit les sections Valises puis To-do, sans section vide', () => {
    const lists = [
      list({ id: 'todo', kind: 'todo', visibility: 'group' }),
      list({ id: 'bag', kind: 'packing' }),
    ];
    expect(buildSections(lists, 'me', 'all').map((section) => section.kind)).toEqual(['packing', 'todo']);
    expect(buildSections(lists, 'me', 'shared').map((section) => section.kind)).toEqual(['todo']);
    expect(buildSections(lists, 'me', 'private')[0]?.data.map((entry) => entry.id)).toEqual(['bag']);
    expect(buildSections([], 'me', 'all')).toEqual([]);
  });

  it('range les lignes par liste', () => {
    const byList = itemsByChecklist([
      item({ id: '1', checklistId: 'a' }),
      item({ id: '2', checklistId: 'b' }),
      item({ id: '3', checklistId: 'a' }),
    ]);
    expect(byList.a?.map((entry) => entry.id)).toEqual(['1', '3']);
    expect(byList.b).toHaveLength(1);
  });
});

describe('mise à plat du détail', () => {
  const items = [
    item({ id: '1', category: 'clothes', sortIndex: 0, done: true }),
    item({ id: '2', category: 'clothes', sortIndex: 1 }),
    item({ id: '3', category: 'clothes', sortIndex: 2 }),
    item({ id: '4', category: 'documents', sortIndex: 3, done: true }),
  ];

  it('alterne en-têtes et lignes, avec la place de chaque ligne dans son bloc', () => {
    const rows = buildDetailRows(groupByCategory(items, { hideDone: false }));
    expect(rows.map((row) => (row.type === 'header' ? row.group.category : `${row.item.id}:${row.position}`))).toEqual([
      'documents',
      '4:only',
      'clothes',
      '1:first',
      '2:middle',
      '3:last',
    ]);
  });

  it('garde l’en-tête d’une catégorie entièrement masquée', () => {
    const rows = buildDetailRows(groupByCategory(items, { hideDone: true }));
    expect(rows.map((row) => (row.type === 'header' ? row.group.category : row.item.id))).toEqual([
      'documents',
      'clothes',
      '2',
      '3',
    ]);
  });
});

describe('petits utilitaires', () => {
  it('propose « tâches » pour une to-do, sinon la dernière catégorie utilisée', () => {
    expect(defaultCategory('todo')).toBe('tasks');
    expect(defaultCategory('packing')).toBe('clothes');
    expect(defaultCategory('packing', 'health')).toBe('health');
  });

  it('élide « de » devant une voyelle ou un h', () => {
    expect(dePrefix('Léa')).toBe('de ');
    expect(dePrefix('Hugo')).toBe('d’');
    expect(dePrefix('Élise')).toBe('d’');
    expect(dePrefix('')).toBe('de ');
  });

  it('borne la quantité entre 1 et 99', () => {
    expect(clampQuantity(0)).toBe(1);
    expect(clampQuantity(100)).toBe(99);
    expect(clampQuantity(2.6)).toBe(3);
    expect(clampQuantity(Number.NaN)).toBe(1);
  });
});
