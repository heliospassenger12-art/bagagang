/** De Safari à l'icône de l'écran d'accueil : les voyages passent par le presse-papiers, illisibles sans leur code. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Clipboard from 'expo-clipboard';
import { webcrypto } from 'node:crypto';
import { Platform } from 'react-native';

import type { CipherLookup } from '@/data/cipherTypes';
import { db } from '@/data/db';
import { newId } from '@/data/ids';
import { session } from '@/data/session';
import { flushStorage } from '@/data/storage';
import { syncState } from '@/data/syncState';
import { MOST_LEVELS, tooDeep } from '@/domain/depth';
import { formatInviteCode } from '@/domain/sync';
import { makeTrip } from '@/domain/testing';
import type { TableName } from '@/domain/types';

import { pickTables } from './accountShelf';
import { createDemoTrip } from './demo';
import { copyLuggage, prepareLuggage, tripsOnlyHere, unpackLuggage, type PackedLuggage } from './luggage';
import { leftForIcon } from './webApp';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(async () => true), getStringAsync: jest.fn(async () => '') }));

const mockVault: { key: CryptoKey | null } = { key: null };
jest.mock('@/data/cipher', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  const { cipherFromKey } = require('@/data/cipher.web');
  return {
    loadCipher: async (): Promise<CipherLookup> => {
      mockVault.key ??= await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
      return { status: 'ready', cipher: cipherFromKey(mockVault.key) };
    },
  };
});

const NOTE = 'Mes voyages BagaGang';
const os = Platform.OS;
/** Les cookies du navigateur : un seul nom à la fois suffit ici. */
let cookie = '';
const rounds: number[] = [];

/** Safari, avec Zoé et un voyage à Brest. */
function safari(): void {
  const id = newId();
  const at = '2026-12-01T10:00:00.000Z';
  db.insert('users', { id, name: 'Zoé', color: '#123456', isSimulated: false, createdAt: at, updatedAt: at });
  session.set({ deviceUserId: id, currentUserId: id, onboardingDone: true, themePreference: 'dark' });
  db.insert('trips', makeTrip({ id: newId(), name: 'Brest', memberIds: [id], createdBy: id, createdAt: at, updatedAt: at }));
}

/** La mémoire de l'icône : vide. */
async function icon(): Promise<void> {
  db.reset();
  session.reset();
  syncState.reset();
  await flushStorage();
  await AsyncStorage.clear();
}

beforeAll(() => {
  if (!globalThis.crypto?.subtle) Object.defineProperty(globalThis, 'crypto', { value: webcrypto });
  // Le vrai calcul est lent exprès : un tour suffit pour ces essais.
  const derive = crypto.subtle.deriveBits.bind(crypto.subtle);
  jest.spyOn(crypto.subtle, 'deriveBits').mockImplementation((how, key, length) => {
    rounds.push((how as Pbkdf2Params).iterations);
    return derive({ ...(how as Pbkdf2Params), iterations: 1 }, key, length as number);
  });
  const g = globalThis as Record<string, unknown>;
  Object.defineProperty(g, 'navigator', { configurable: true, value: { userAgent: 'iPhone' } });
  Object.defineProperty(g, 'window', { configurable: true, value: { location: { origin: 'https://site.test' } } });
  Object.defineProperty(g, 'document', {
    configurable: true,
    value: {
      get cookie() {
        return cookie;
      },
      set cookie(text: string) {
        cookie = /Max-Age=0;/.test(text) ? '' : text.split(';')[0];
      },
    },
  });
  Platform.OS = 'web';
});
afterAll(() => {
  Platform.OS = os;
});
beforeEach(async () => {
  cookie = '';
  await icon();
});

it('emporter puis reprendre : le voyage est là, sans rien à taper', async () => {
  safari();
  const packed = (await prepareLuggage(NOTE)) as PackedLuggage;
  expect(packed.text.startsWith(`${NOTE}\n`)).toBe(true);
  for (const secret of ['Brest', 'Zoé', packed.code]) expect(packed.text).not.toContain(secret);
  expect(Math.min(...rounds)).toBeGreaterThanOrEqual(1_000_000);
  expect(await copyLuggage(packed)).toBe(true);
  expect(Clipboard.setStringAsync).toHaveBeenCalledWith(packed.text);
  expect(leftForIcon()).toBe(packed.code);

  await icon();
  jest.mocked(Clipboard.setStringAsync).mockClear();
  expect(await unpackLuggage(packed.text)).toEqual({ status: 'done', trips: 1, kept: 0, account: false });
  const [me] = db.list('users');
  expect(me.name).toBe('Zoé');
  expect(db.list('trips')).toEqual([expect.objectContaining({ name: 'Brest', memberIds: [me.id] })]);
  expect(session.get()).toMatchObject({ deviceUserId: me.id, currentUserId: me.id, onboardingDone: true, themePreference: 'dark' });
  // Ni le code ni le texte copié ne traînent.
  expect(leftForIcon()).toBeNull();
  expect(jest.mocked(Clipboard.setStringAsync).mock.calls).toEqual([['']]);
  expect(JSON.stringify(await AsyncStorage.multiGet(await AsyncStorage.getAllKeys()))).not.toContain('Brest');
});

it('le code n’a pas suivi : on le tape', async () => {
  safari();
  const { text, code } = (await prepareLuggage(NOTE)) as PackedLuggage;
  await icon();
  expect(await unpackLuggage(text)).toEqual({ status: 'needs-code' });
  expect(await unpackLuggage(text, 'AAAA-AAAA')).toEqual({ status: 'wrong-code' });
  expect(await unpackLuggage(text, 'trop court')).toEqual({ status: 'wrong-code' });
  expect(db.list('trips')).toEqual([]);
  expect(await unpackLuggage(` ${text}\n`, formatInviteCode(code).toLowerCase())).toMatchObject({ status: 'done', trips: 1 });
});

it('un code d’ouverture protège Safari : celui de la valise se tape, il ne passe pas dans l’icône tout seul', async () => {
  safari();
  session.set({ webLock: { salt: 's', print: 'p' } as never });
  const packed = (await prepareLuggage(NOTE)) as PackedLuggage;
  expect(await copyLuggage(packed)).toBe(true);
  expect(leftForIcon()).toBeNull();
  await icon();
  expect(await unpackLuggage(packed.text)).toEqual({ status: 'needs-code' });
});

it('repris une deuxième fois, alors que le voyage est en ligne ici depuis : rien n’y change, ses amis restent', async () => {
  safari();
  const [{ id: brest }] = db.list('trips');
  const first = (await prepareLuggage(NOTE)) as PackedLuggage;
  // Safari garde sa vieille copie, où l'on est encore seul ; elle est renommée APRÈS, et un deuxième voyage y est né.
  db.update('trips', brest, { name: 'Brest en mai' });
  const [{ id: zoe }] = db.list('users');
  db.insert('trips', makeTrip({ id: newId(), name: 'Nantes', memberIds: [zoe], createdBy: zoe }));
  const second = (await prepareLuggage(NOTE)) as PackedLuggage;

  await icon();
  await unpackLuggage(first.text, first.code);
  const [me] = db.list('users');
  const bruno = { ...me, id: newId(), name: 'Bruno' };
  db.insert('users', bruno);
  db.update('trips', brest, { memberIds: [me.id, bruno.id] });
  syncState.set({ accountUserId: me.id, onlineTripIds: [brest] });
  const online = db.get('trips', brest);

  expect(await unpackLuggage(second.text, second.code)).toMatchObject({ status: 'done', trips: 1, kept: 1 });
  expect(db.get('trips', brest)).toEqual(online);
  expect(db.list('trips').map((trip) => trip.name).sort()).toEqual(['Brest', 'Nantes']);
});

it('autre chose dans le presse-papiers', async () => {
  for (const text of ['', 'https://exemple.com', 'bagagang-valise.v1.court.bg2:AAAA']) expect(await unpackLuggage(text)).toEqual({ status: 'nothing' });
});

it('avec un compte : son code de secours suit, à essayer seulement ; ses voyages en ligne reviennent d’eux-mêmes', async () => {
  safari();
  const [trip] = db.list('trips');
  const recoveryCode = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  syncState.set({ accountUserId: 'compte', onlineTripIds: [trip.id], recoveryCode });
  expect(tripsOnlyHere()).toEqual([]);
  const packed = (await prepareLuggage(NOTE)) as PackedLuggage;
  await icon();
  expect(await unpackLuggage(packed.text, packed.code)).toEqual({ status: 'done', trips: 0, kept: 0, account: true });
  expect(db.list('trips')).toEqual([]);
  expect(syncState.get()).toMatchObject({ accountUserId: null, recoveryCode: null, pendingRecoveryCode: recoveryCode });
});

it('plus de place : rien ne change', async () => {
  safari();
  const packed = (await prepareLuggage(NOTE)) as PackedLuggage;
  await icon();
  const before = session.get();
  const writes = [AsyncStorage.setItem, AsyncStorage.multiSet] as unknown as jest.Mock[];
  const real = writes.map((write) => write.getMockImplementation());
  writes.forEach((write) => write.mockRejectedValue(new Error('quota')));
  jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  expect(await unpackLuggage(packed.text, packed.code)).toEqual({ status: 'no-room' });
  writes.forEach((write, index) => write.mockImplementation(real[index]));
  expect(db.list('trips')).toEqual([]);
  expect(session.get()).toEqual(before);
});

it('l’exemple reste ; un vrai voyage aussi rempli que lui arrive en entier', async () => {
  safari();
  const { deviceUserId } = session.get();
  const demo = await createDemoTrip(deviceUserId as string);
  expect(tripsOnlyHere().map((trip) => trip.name)).toEqual(['Brest']);
  db.update('trips', demo.id, { name: 'Rome en famille' });
  const count = (table: TableName) => db.list(table).filter((row) => !('mediaFile' in row) || !row.mediaFile).length;
  const tables: TableName[] = ['trips', 'subgroups', 'checklists', 'checklistItems', 'expenses', 'tickets', 'planEvents', 'messages', 'tripInterests'];
  const before = tables.map((table) => [table, count(table)]);
  expect(Math.min(...before.map(([, rows]) => rows as number))).toBeGreaterThan(0);
  const packed = (await prepareLuggage(NOTE)) as PackedLuggage;
  // Loin de la limite au-delà de laquelle un contenu est refusé (`depth.ts`).
  expect(tooDeep({ me: '', rows: pickTables() }, MOST_LEVELS / 2)).toBe(false);
  await icon();
  expect(await unpackLuggage(packed.text, packed.code)).toMatchObject({ status: 'done', trips: 2 });
  expect(tables.map((table) => [table, count(table)])).toEqual(before);
});
