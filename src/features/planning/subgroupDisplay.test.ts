import type { User } from '@/domain/types';

import { joinNames, peopleNames } from './subgroupDisplay';

jest.mock('@react-native-async-storage/async-storage', () => jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));

const user = (id: string, name: string) => [id, { id, name }] as const;
const users = Object.fromEntries([user('c', 'Camille'), user('t', 'Thomas'), user('l', 'Léa')]) as unknown as Record<string, User>;
const said = (ids: string[], me: string) => joinNames(peopleNames(ids, users, me));

it('dit les prénoms, et moi en dernier', () => {
  expect(said(['t', 'c'], 't')).toBe('Camille et moi');
  expect(said(['c', 't', 'l'], 'c')).toBe('Thomas, Léa et moi');
  expect(said(['c'], 'c')).toBe('Moi');
  expect(said(['c', 't'], 'l')).toBe('Camille et Thomas');
  expect(said([], 'c')).toBe('');
  expect(said(['x'], 'c')).toBe('?');
});
