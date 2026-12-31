/** « Vous connaissez cette personne ? » : « Non » retire (qui a créé le voyage) ou dit à qui en parler (les autres). */
import { act, createElement } from 'react';
import { createRoot, type Root } from 'test-renderer';

import { db } from '@/data/db';
import { session } from '@/data/session';
import { syncState } from '@/data/syncState';
import { makeExpense, makeTrip } from '@/domain/testing';
import type { User } from '@/domain/types';

import { ArrivalsCard } from './ArrivalsCard';

const mockShow = jest.fn();
const mockConfirm = jest.fn();
jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('expo-notifications', () => ({}));
jest.mock('expo-router', () => ({ router: {} }));
jest.mock('@/ui', () => {
  const { createElement: h } = jest.requireActual('react');
  const { Text, View } = jest.requireActual('react-native');
  const plain = (props: object) => h(View, props);
  return {
    Avatar: plain,
    Button: plain,
    Card: plain,
    Text,
    confirm: (...args: unknown[]) => mockConfirm(...args),
    useTheme: () => ({ spacing: {} }),
    useToast: () => ({ show: mockShow }),
  };
});

const person = (id: string, name: string) => ({ id, name, color: '#0A7E8C', isSimulated: false, createdAt: '2027-01-01T00:00:00.000Z', updatedAt: '2027-01-01T00:00:00.000Z' }) as User;
let root: Root;
const byId = (id: string) => root.container.queryAll((node) => node.props.testID === id);
const press = (id: string) => act(async () => (byId(id)[0]!.props as { onPress: () => void }).onPress());

async function arrive(me: string) {
  syncState.set({ accountUserId: me, arrivals: [{ tripId: 'lyon', userId: 'inconnu' }] });
  session.set({ currentUserId: me, deviceUserId: me });
  await act(async () => root.render(createElement(ArrivalsCard, { tripId: 'lyon' })));
}

beforeEach(async () => {
  jest.clearAllMocks();
  await db.reset();
  syncState.reset();
  db.insert('users', person('camille', 'Camille'));
  db.insert('users', person('ines', 'Inès'));
  db.insert('users', person('inconnu', 'Zed'));
  db.insert('trips', makeTrip({ id: 'lyon', name: 'Lyon', createdBy: 'camille', memberIds: ['camille', 'ines', 'inconnu'] }));
  root = createRoot();
});
afterEach(async () => act(async () => root.unmount()));

it('« Oui » : la question ne revient pas', async () => {
  await arrive('ines');
  await press('arrival-ok');
  expect(syncState.get().arrivals).toEqual([]);
  expect(db.get('trips', 'lyon')?.memberIds).toContain('inconnu');
});

it('« Non », voyage créé par moi : retirée après confirmation, jamais avant', async () => {
  mockConfirm.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
  await arrive('camille');
  await press('arrival-no');
  expect(db.get('trips', 'lyon')?.memberIds).toContain('inconnu');
  await press('arrival-no');
  expect(mockConfirm).toHaveBeenLastCalledWith(expect.objectContaining({ title: 'Retirer Zed du voyage ?', destructive: true }));
  expect(db.get('trips', 'lyon')?.memberIds).toEqual(['camille', 'ines']);
  expect(byId('arrival')).toHaveLength(0);
});

it('« Non », voyage d’un autre : on dit à qui en parler, personne n’est retiré', async () => {
  await arrive('ines');
  await press('arrival-no');
  expect(byId('arrival-hint')[0]?.children.join('')).toContain('Prévenez Camille');
  expect(mockConfirm).not.toHaveBeenCalled();
  expect(db.get('trips', 'lyon')?.memberIds).toContain('inconnu');
  expect(byId('arrival-no')).toHaveLength(0);
});

it('dans une dépense : on dit pourquoi, et la question reste', async () => {
  mockConfirm.mockResolvedValue(true);
  db.insert('expenses', makeExpense('camille', 1000, { inconnu: 1000 }, { tripId: 'lyon' }));
  await arrive('camille');
  await press('arrival-no');
  expect(mockShow).toHaveBeenCalledWith(expect.stringContaining('dans une dépense'), { tone: 'danger' });
  expect(syncState.get().arrivals).toHaveLength(1);
});
