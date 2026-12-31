/** Se déconnecter = visiteur : plus rien ne se voit, et tout revient à la reconnexion. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { webcrypto } from 'node:crypto';

import type { CipherLookup } from '@/data/cipherTypes';
import { db } from '@/data/db';
import { session } from '@/data/session';
import { flushStorage, hasShelves } from '@/data/storage';
import { syncState } from '@/data/syncState';
import { makeTrip } from '@/domain/testing';
import type { ID, User } from '@/domain/types';

import { hideAccountData, linkAccount } from './account';
import { settleForTests, stopSync } from './sync/engine';
import { resetApp } from './users';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const mockVault: { key: CryptoKey | null; answer: 'ok' | 'unavailable' } = { key: null, answer: 'ok' };
jest.mock('@/data/cipher', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  const { cipherFromKey } = require('@/data/cipher.web');
  return {
    forgetCiphers: async () => {
      mockVault.key = null;
    },
    loadCipher: async (): Promise<CipherLookup> => {
      if (mockVault.answer !== 'ok') return { status: mockVault.answer };
      mockVault.key ??= await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
      return { status: 'ready', cipher: cipherFromKey(mockVault.key) };
    },
  };
});

const ALICE = 'aaaaaaaa-0000-4000-8000-000000000001';
const BRUNO = 'bbbbbbbb-0000-4000-8000-000000000002';
const LOCAL = 'cccccccc-0000-4000-8000-000000000003';
const VISITOR = 'dddddddd-0000-4000-8000-000000000004';
const AT = '2026-12-27T10:00:00.000Z';

const person = (id: ID, name: string): User => ({ id, name, color: '#123456', isSimulated: false, createdAt: AT, updatedAt: AT });

function start(id: ID, name: string): void {
  db.insert('users', person(id, name));
  session.set({ deviceUserId: id, currentUserId: id, onboardingDone: true });
}

const setItem = AsyncStorage.setItem as unknown as jest.Mock;
const write = setItem.getMockImplementation() as (key: string, value: string) => Promise<void>;

const multiSet = AsyncStorage.multiSet as unknown as jest.Mock;
const writeMany = multiSet.getMockImplementation() as (pairs: [string, string][]) => Promise<void>;

/** Plus de place sur l'appareil, pour certaines clés. */
function refuseWrites(refused: (key: string) => boolean): void {
  setItem.mockImplementation(async (key: string, value: string) => {
    if (refused(key)) throw new Error('quota');
    return write(key, value);
  });
  multiSet.mockImplementation(async (pairs: [string, string][]) => {
    if (pairs.some(([key]) => refused(key))) throw new Error('quota');
    return writeMany(pairs);
  });
}

/** Alice, déconnectée, avec un voyage, un réglage, une clé et un changement en attente. */
async function aliceLeft(): Promise<void> {
  start(LOCAL, 'Alice');
  db.insert('trips', makeTrip({ id: 'trip-a', name: 'Lyon', memberIds: [LOCAL], createdBy: LOCAL }));
  await linkAccount(ALICE, 'a@example.com');
  session.set({ themePreference: 'dark', pinnedTripIds: ['trip-a'] });
  syncState.set({ tripKeys: { 'trip-a': 'cle' }, onlineTripIds: ['trip-a'], outbox: [{ table: 'trips', id: 'trip-a', op: 'upsert' } as never] });
  syncState.set({ accountUserId: null, accountEmail: null, status: 'off' });
}

beforeAll(() => {
  if (!globalThis.crypto?.subtle) Object.defineProperty(globalThis, 'crypto', { value: webcrypto });
});

beforeEach(async () => {
  setItem.mockImplementation(write);
  multiSet.mockImplementation(writeMany);
  mockVault.answer = 'ok';
  db.reset();
  session.reset();
  syncState.reset();
  await flushStorage();
  await AsyncStorage.clear();
});

afterEach(async () => {
  stopSync();
  await settleForTests();
});

it('déconnecté : plus de prénom, plus de voyage, plus de clé, et rien de lisible sur le disque', async () => {
  await aliceLeft();
  expect(await hideAccountData()).toBe(true);
  expect(db.list('users')).toEqual([]);
  expect(db.list('trips')).toEqual([]);
  expect(session.get()).toMatchObject({ deviceUserId: null, onboardingDone: false, themePreference: 'dark', pinnedTripIds: [] });
  expect(syncState.get()).toMatchObject({ linkedUserId: null, tripKeys: {}, onlineTripIds: [], outbox: [] });
  const disk = JSON.stringify(await AsyncStorage.multiGet(await AsyncStorage.getAllKeys()));
  expect(disk).not.toContain('Alice');
  expect(disk).not.toContain('Lyon');
});

it('reconnexion au même compte : tout revient, avec ce que le visiteur a créé', async () => {
  await aliceLeft();
  await hideAccountData();
  start(VISITOR, 'Zoé');
  db.insert('trips', makeTrip({ id: 'trip-v', name: 'Brest', memberIds: [VISITOR], createdBy: VISITOR }));
  await linkAccount(ALICE, 'a@example.com');
  expect(db.list('users').map((user) => [user.id, user.name])).toEqual([[ALICE, 'Alice']]);
  expect(db.get('trips', 'trip-a')?.memberIds).toEqual([ALICE]);
  expect(db.get('trips', 'trip-v')?.memberIds).toEqual([ALICE]);
  expect(session.get()).toMatchObject({ deviceUserId: ALICE, currentUserId: ALICE, onboardingDone: true, pinnedTripIds: ['trip-a'] });
  expect(syncState.get()).toMatchObject({ accountUserId: ALICE, linkedUserId: ALICE, tripKeys: { 'trip-a': 'cle' } });
  expect(syncState.get().outbox.some((entry) => entry.id === 'trip-a')).toBe(true);
  expect(await hasShelves()).toBe(false);
});

it('reconnexion : la fiche à l’abri reste, et gagne les budgets des voyages faits entre-temps', async () => {
  const budget = (maxMinor: number) => ({ minMinor: null, maxMinor });
  await aliceLeft();
  db.insert('profiles', { id: 'fiche-a', createdAt: AT, updatedAt: AT, userId: ALICE, homeCurrency: 'CHF', themes: [], tripBudgets: { 'trip-a': budget(10000) } });
  await hideAccountData();
  start(VISITOR, 'Zoé');
  db.insert('profiles', { id: 'fiche-v', createdAt: AT, updatedAt: AT, userId: VISITOR, homeCurrency: null, themes: [], tripBudgets: { 'trip-v': budget(20000) } });
  await linkAccount(ALICE, 'a@example.com');
  expect(db.list('profiles')).toEqual([
    expect.objectContaining({ id: 'fiche-a', userId: ALICE, homeCurrency: 'CHF', tripBudgets: { 'trip-a': budget(10000), 'trip-v': budget(20000) } }),
  ]);
});

it('logements gardés : cachés à la déconnexion, revenus avec ceux du visiteur, jamais lisibles sur le disque', async () => {
  const stay = (id: ID, address: string) => ({ id, who: 'own' as const, kind: 'home' as const, name: '', address });
  start(LOCAL, 'Alice');
  session.set({ staysByUser: { [LOCAL]: [stay('a', '3 rue des Lilas')] } });
  // Le compte se crée après coup : ce qui était rangé à son nom sur l'appareil la suit.
  await linkAccount(ALICE, 'a@example.com');
  expect(session.get().staysByUser).toEqual({ [ALICE]: [stay('a', '3 rue des Lilas')] });
  syncState.set({ accountUserId: null, accountEmail: null, status: 'off' });
  await hideAccountData();
  expect(session.get().staysByUser).toEqual({});
  expect(JSON.stringify(await AsyncStorage.multiGet(await AsyncStorage.getAllKeys()))).not.toContain('Lilas');
  start(VISITOR, 'Zoé');
  session.set({ staysByUser: { [VISITOR]: [stay('v1', '3 Rue des Lilas'), stay('v2', 'Quimper')] } });
  await linkAccount(ALICE, 'a@example.com');
  expect(session.get().staysByUser[ALICE]!.map((one) => one.id)).toEqual(['v1', 'v2']);
});

it('un autre compte se connecte entre-temps : il ne voit rien d’Alice, et elle retrouve tout ensuite', async () => {
  await aliceLeft();
  await hideAccountData();
  start(VISITOR, 'Bruno');
  await linkAccount(BRUNO, 'b@example.com');
  expect(db.list('trips')).toEqual([]);
  expect(await hasShelves()).toBe(true);
  syncState.set({ accountUserId: null });
  expect(await hideAccountData()).toBe(true);
  start(LOCAL, 'x');
  await linkAccount(ALICE, 'a@example.com');
  expect(db.list('trips').map((trip) => trip.name)).toEqual(['Lyon']);
  expect(db.list('users').map((user) => user.name)).toEqual(['Alice']);
});

it('pas la place, ou coffre muet : rien n’est effacé, et on le dit', async () => {
  await aliceLeft();
  mockVault.answer = 'unavailable';
  expect(await hideAccountData()).toBe(false);
  mockVault.answer = 'ok';
  refuseWrites((key) => key.startsWith('escale.shelf'));
  expect(await hideAccountData()).toBe(false);
  expect(db.get('trips', 'trip-a')?.name).toBe('Lyon');
  expect(session.get().deviceUserId).toBe(ALICE);
});

it('coffre muet à la reconnexion : on ne relie rien, la copie reste', async () => {
  await aliceLeft();
  await hideAccountData();
  start(VISITOR, 'Zoé');
  mockVault.answer = 'unavailable';
  await expect(linkAccount(ALICE, 'a@example.com')).rejects.toMatchObject({ code: 'network' });
  expect(session.get().deviceUserId).toBe(VISITOR);
  mockVault.answer = 'ok';
  await linkAccount(ALICE, 'a@example.com');
  expect(db.get('trips', 'trip-a')?.name).toBe('Lyon');
});

it('pas la place d’écrire au retour : la copie n’est pas perdue', async () => {
  await aliceLeft();
  await hideAccountData();
  start(VISITOR, 'Zoé');
  await flushStorage();
  refuseWrites((key) => key === 'escale.db.v1');
  await expect(linkAccount(ALICE, 'a@example.com')).rejects.toThrow('no-room');
  expect(session.get().deviceUserId).toBe(VISITOR);
  expect(db.list('trips')).toEqual([]);
  expect(await hasShelves()).toBe(true);
  setItem.mockImplementation(write);
  multiSet.mockImplementation(writeMany);
  await linkAccount(ALICE, 'a@example.com');
  expect(db.get('trips', 'trip-a')?.name).toBe('Lyon');
  expect(await hasShelves()).toBe(false);
});

it('réinitialiser efface aussi ce qui était à l’abri', async () => {
  await aliceLeft();
  await hideAccountData();
  await resetApp();
  expect(await hasShelves()).toBe(false);
});
