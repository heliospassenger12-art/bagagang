/** Nouvelle clé quand quelqu'un part, de téléphone à téléphone. Et : qui vient d'arriver, quel appareil est nouveau. */
import { db, useDbStore, type TableState } from '@/data/db';
import { session, type SessionState } from '@/data/session';
import { syncState, type SyncState } from '@/data/syncState';
import { keyFromText, openRow, sealCard } from '@/domain/sealing';
import { makeExpense, makeTrip } from '@/domain/testing';
import type { ID, User } from '@/domain/types';
import { linkAccount } from '@/services/account';
import { createInvite, inviteLink, joinTripWithCode, leaveTrip, shareTripOnline } from '@/services/onlineTrips';
import { enterRecoveryCode } from '@/services/recovery';
import { removeMember } from '@/services/trips';

import { checkDevices, resetDevicesForTests } from './devices';
import { setRemoteForTests, settleForTests, stopSync, syncNow } from './engine';
import { createFakeServer, type FakeServer } from './fakeRemote';
import { resetTripKeysForTests } from './tripKeys';
import { resetVaultForTests } from './vault';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('expo-crypto', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  const node = require('crypto') as typeof import('crypto');
  return { getRandomBytes: (count: number) => new Uint8Array(node.randomBytes(count)), randomUUID: () => node.randomUUID() };
});

const ALICE = 'a1111111-1111-4111-8111-111111111111';
const BRUNO = 'b2222222-2222-4222-8222-222222222222';
const CHLOE = 'c3333333-3333-4333-8333-333333333333';
const TRIP = 'd4444444-4444-4444-8444-444444444444';
const row = (n: number) => `e${n}000000-0000-4000-8000-00000000000${n}`;

interface Device {
  tables: TableState;
  session: SessionState;
  sync: SyncState;
}
let server: FakeServer;

function snapshot(): Device {
  const state = useDbStore.getState();
  const tables = {} as TableState;
  db.tableNames().forEach((name) => {
    (tables as Record<string, unknown>)[name] = state[name];
  });
  return { tables: structuredClone(tables), session: { ...session.get() }, sync: structuredClone(syncState.get()) };
}
function forget(): void {
  resetVaultForTests();
  resetTripKeysForTests();
  resetDevicesForTests();
}
async function switchTo(device: Device): Promise<void> {
  await settleForTests();
  db.replaceAll(structuredClone(device.tables));
  session.reset();
  session.set(device.session);
  syncState.reset();
  syncState.set(structuredClone(device.sync));
  forget();
  setRemoteForTests(server.as(device.sync.accountUserId as string));
}
async function settle(): Promise<void> {
  await settleForTests();
  await syncNow();
  await syncNow();
  await settleForTests();
}
async function newPhone(account: ID, name: string, extra: Partial<User> = {}): Promise<void> {
  await settleForTests();
  db.reset();
  session.reset();
  syncState.reset();
  forget();
  const local = `${account.slice(0, 1)}0000000-0000-4000-8000-0000000000ff`;
  const at = '2026-12-16T10:00:00.000Z';
  db.insert('users', { id: local, createdAt: at, updatedAt: at, name, color: '#F2603F', isSimulated: false, ...extra });
  session.set({ deviceUserId: local, currentUserId: local, onboardingDone: true });
  setRemoteForTests(server.as(account));
  await linkAccount(account, 'essai@example.com');
  await settle();
}
const spend = (n: number, title: string, who: ID) =>
  db.insert('expenses', makeExpense(who, 3000, { [who]: 3000 }, { id: row(n), title, tripId: TRIP, ownerId: who, visibility: 'group' }));
const titles = () => db.list('expenses').map((one) => one.title).sort();
const keyNow = () => syncState.get().tripKeys[TRIP];
const canOpen = (n: number, key: string) => openRow('expenses', server.tables.expenses.get(row(n))!, keyFromText(key) as Uint8Array) !== null;

/** Alice, Bruno et Chloé dans le même voyage chiffré. Les trois ont déposé leur carte. */
async function three(): Promise<{ alice: Device; bruno: Device; chloe: Device; link: string }> {
  await newPhone(ALICE, 'Alice', { phone: '+33611111111' });
  db.insert('trips', makeTrip({ id: TRIP, name: 'Lisbonne', memberIds: [ALICE], createdBy: ALICE }));
  spend(1, 'Dîner', ALICE);
  await shareTripOnline(TRIP, ALICE);
  const link = inviteLink(await createInvite(TRIP, ALICE), TRIP);
  const alice = snapshot();
  await newPhone(BRUNO, 'Bruno');
  await joinTripWithCode(link, BRUNO);
  await settle();
  const bruno = snapshot();
  await newPhone(CHLOE, 'Chloé');
  await joinTripWithCode(link, CHLOE);
  await settle();
  const chloe = snapshot();
  await switchTo(alice);
  await settle();
  return { alice: snapshot(), bruno, chloe, link };
}

beforeEach(() => {
  server = createFakeServer();
  server.sealing = true;
  server.rotation = true;
  forget();
});
afterEach(async () => {
  await settleForTests();
  stopSync();
  setRemoteForTests(undefined);
});

it('Bruno est retiré : la suite est fermée avec une clé qu’il n’a pas ; Chloé suit sans rien faire', async () => {
  const { bruno, chloe, link } = await three();
  const before = keyNow();
  expect(bruno.sync.tripKeys[TRIP]).toBe(before);
  await removeMember(TRIP, BRUNO, ALICE);
  await settle();
  const after = keyNow();
  expect(after).not.toBe(before);
  expect(server.keyStates.get(TRIP)).toEqual({ epoch: 1, due: false });
  spend(2, 'Taxi', ALICE);
  await settle();
  expect(canOpen(2, before)).toBe(false);
  expect(canOpen(2, after)).toBe(true);
  // Aucune clé ne traîne en clair sur le serveur.
  expect(JSON.stringify([server.keySteps, server.keyBoxes, [...server.cards.values()], [...server.keyrings.values()]])).not.toContain(after);

  await switchTo(chloe);
  await settle();
  expect(keyNow()).toBe(after);
  expect(titles()).toEqual(['Dîner', 'Taxi']);
  spend(3, 'Musée', CHLOE);
  await settle();
  expect(canOpen(3, before)).toBe(false);

  await switchTo(bruno);
  await settle();
  expect(db.get('trips', TRIP)).toBeUndefined();
  await expect(joinTripWithCode(link, BRUNO)).rejects.toMatchObject({ code: 'not-found' });
});

it('Bruno part de lui-même : même chose à la prochaine ouverture du créateur', async () => {
  const { alice, bruno, chloe } = await three();
  await switchTo(bruno);
  await settle();
  await removeMember(TRIP, BRUNO, BRUNO);
  await settle();
  expect(server.keyStates.get(TRIP)).toEqual({ epoch: 0, due: true });
  // Chloé n'est pas la créatrice : elle ne change rien.
  await switchTo(chloe);
  await settle();
  expect(server.keyStates.get(TRIP)?.epoch).toBe(0);
  await switchTo(alice);
  await settle();
  expect(server.keyStates.get(TRIP)).toEqual({ epoch: 1, due: false });
});

it('Bruno revient avec un nouveau lien : il relit tout, l’ancien comme le nouveau', async () => {
  const { bruno } = await three();
  await removeMember(TRIP, BRUNO, ALICE);
  await settle();
  spend(2, 'Taxi', ALICE);
  await settle();
  const fresh = inviteLink(await createInvite(TRIP, ALICE), TRIP);
  await switchTo(bruno);
  await settle();
  await joinTripWithCode(fresh, BRUNO);
  await settle();
  expect(titles()).toEqual(['Dîner', 'Taxi']);
  expect(db.get('trips', TRIP)?.name).toBe('Lisbonne');
});

it('une nouvelle venue lit aussi ce qui date d’avant le changement', async () => {
  await three();
  await removeMember(TRIP, BRUNO, ALICE);
  await settle();
  const link = inviteLink(await createInvite(TRIP, ALICE), TRIP);
  await newPhone('f6666666-6666-4666-8666-666666666666', 'Farid');
  await joinTripWithCode(link, 'f6666666-6666-4666-8666-666666666666');
  await settle();
  expect(titles()).toEqual(['Dîner']);
  expect(syncState.get().tripEpochs[TRIP]).toBe(1);
});

it('deux départs pendant que Chloé est absente : elle rattrape les deux clés', async () => {
  const { chloe } = await three();
  const link = inviteLink(await createInvite(TRIP, ALICE), TRIP);
  const alice = snapshot();
  await newPhone('f6666666-6666-4666-8666-666666666666', 'Farid');
  await joinTripWithCode(link, 'f6666666-6666-4666-8666-666666666666');
  await settle();
  await switchTo(alice);
  await settle();
  await removeMember(TRIP, BRUNO, ALICE);
  await settle();
  const alice2 = snapshot();
  // Chloé rouvre une fois : sa carte repart avec la nouvelle clé, sinon le 2e changement l'attendrait.
  await switchTo(chloe);
  await settle();
  const chloe2 = snapshot();
  await switchTo(alice2);
  await settle();
  await removeMember(TRIP, 'f6666666-6666-4666-8666-666666666666', ALICE);
  await settle();
  expect(server.keyStates.get(TRIP)).toEqual({ epoch: 2, due: false });
  const last = keyNow();
  await switchTo(chloe2);
  await settle();
  expect(keyNow()).toBe(last);
  // Un téléphone resté à la toute première clé rattrape aussi les deux.
  await switchTo(chloe);
  await settle();
  expect(keyNow()).toBe(last);
  expect(titles()).toEqual(['Dîner']);
});

it('une personne n’a pas encore d’adresse : on attend, personne ne se retrouve dehors', async () => {
  const { chloe } = await three();
  server.cards.delete(`${TRIP}/${CHLOE}`);
  const before = keyNow();
  await removeMember(TRIP, BRUNO, ALICE);
  await settle();
  expect(keyNow()).toBe(before);
  expect(server.keyStates.get(TRIP)).toEqual({ epoch: 0, due: true });
  const alice = snapshot();
  await switchTo({ ...chloe, sync: { ...chloe.sync, sentCards: {} } });
  await settle();
  await switchTo(alice);
  await settle();
  expect(keyNow()).not.toBe(before);
});

it('nouveau téléphone d’Alice : le trousseau contient la dernière clé', async () => {
  const { alice } = await three();
  await removeMember(TRIP, BRUNO, ALICE);
  await settle();
  const { recoveryCode } = syncState.get();
  const after = keyNow();
  await newPhone(ALICE, 'Alice');
  await enterRecoveryCode(recoveryCode as string);
  await settle();
  expect(keyNow()).toBe(after);
  expect(titles()).toEqual(['Dîner']);
  // Son ancien téléphone, resté à la clé d'avant, ne la remet pas dans le trousseau.
  await switchTo(alice);
  await settle();
  expect(keyNow()).toBe(after);
});

it('réponse perdue juste après le changement : la clé est retrouvée dans sa propre enveloppe', async () => {
  await three();
  const real = server.as;
  server.as = (me) => {
    const remote = real(me);
    return { ...remote, rotateTripKey: async (...args) => ((await remote.rotateTripKey(...args)), Promise.reject(new Error('coupure'))) };
  };
  setRemoteForTests(server.as(ALICE));
  await removeMember(TRIP, BRUNO, ALICE);
  await settle();
  server.as = real;
  setRemoteForTests(server.as(ALICE));
  await settle();
  expect(syncState.get().tripEpochs[TRIP]).toBe(1);
  spend(2, 'Taxi', ALICE);
  await settle();
  expect(canOpen(2, keyNow())).toBe(true);
});

it('un faux lien (bonne invitation, autre clé) ne remplace pas la clé d’un participant', async () => {
  await three();
  const before = keyNow();
  const code = await createInvite(TRIP, ALICE);
  const evil = inviteLink(code, TRIP).replace(/k=.{8}/, 'k=AAAAAAAA');
  await joinTripWithCode(evil, ALICE);
  expect(keyNow()).toBe(before);
});

it('sans enveloppe : rien ne part avec l’ancienne clé, et un nouveau lien remet tout en ordre', async () => {
  const { chloe } = await three();
  await removeMember(TRIP, BRUNO, ALICE);
  await settle();
  const alice = snapshot();
  server.keyBoxes = server.keyBoxes.filter((box) => box.user_id !== CHLOE);
  await switchTo(chloe);
  await settle();
  expect(syncState.get().strandedTripIds).toEqual([TRIP]);
  spend(3, 'Musée', CHLOE);
  await settle();
  expect(server.tables.expenses.get(row(3))).toBeUndefined();
  await expect(createInvite(TRIP, CHLOE)).rejects.toMatchObject({ code: 'needs-link' });
  const stranded = snapshot();
  await switchTo(alice);
  const link = inviteLink(await createInvite(TRIP, ALICE), TRIP);
  const key = keyNow();
  await switchTo(stranded);
  await joinTripWithCode(link, CHLOE);
  await settle();
  expect(syncState.get().strandedTripIds).toEqual([]);
  expect(keyNow()).toBe(key);
  expect(canOpen(3, key)).toBe(true);
});

it('coupure pendant la relecture : elle recommence, aucune dépense ne manque', async () => {
  const { chloe } = await three();
  await removeMember(TRIP, BRUNO, ALICE);
  await settle();
  spend(2, 'Taxi', ALICE);
  await settle();
  await switchTo(chloe);
  // Les lignes fermées avec la nouvelle clé ont déjà été « passées » : le curseur est après elles.
  syncState.set({ cursors: { ...syncState.get().cursors, expenses: '2999-01-01T00:00:00.000Z' } });
  const real = server.as(CHLOE);
  setRemoteForTests({ ...real, selectWhere: async (table, ...rest) => (table === 'expenses' ? Promise.reject(new Error('coupure')) : real.selectWhere(table, ...rest)) });
  await syncNow();
  await settleForTests();
  expect(syncState.get().tripEpochs[TRIP]).toBe(1);
  expect(titles()).toEqual(['Dîner']);
  setRemoteForTests(real);
  await settle();
  expect(titles()).toEqual(['Dîner', 'Taxi']);
  expect(syncState.get().rereadTripIds).toEqual([]);
});

it('adresse effacée par une ancienne version ouverte ailleurs : elle est redéposée', async () => {
  const { alice, bruno, chloe } = await three();
  await switchTo(bruno);
  await removeMember(TRIP, BRUNO, BRUNO);
  await settle();
  const key = keyFromText(chloe.sync.tripKeys[TRIP]) as Uint8Array;
  const mine = server.cards.get(`${TRIP}/${CHLOE}`)!;
  mine.sealed = sealCard({ name: 'Chloé' }, TRIP, CHLOE, key, (count) => new Uint8Array(count).fill(7));
  await switchTo(alice);
  await settle();
  expect(syncState.get().keyWaitsFor[TRIP]).toEqual([CHLOE]);
  const waiting = snapshot();
  await switchTo(chloe);
  await settle();
  await switchTo(waiting);
  await settle();
  expect(syncState.get().tripEpochs[TRIP]).toBe(1);
  expect(syncState.get().keyWaitsFor[TRIP]).toEqual([]);
});

it('chaîne tronquée par le serveur : ni la clé, ni les anciennes ne sont oubliées', async () => {
  await three();
  await removeMember(TRIP, BRUNO, ALICE);
  await settle();
  const link = inviteLink(await createInvite(TRIP, ALICE), TRIP);
  const before = syncState.get();
  server.keySteps = [];
  await joinTripWithCode(link, ALICE);
  await settle();
  expect(syncState.get().tripKeys).toEqual(before.tripKeys);
  expect(syncState.get().tripEpochs).toEqual(before.tripEpochs);
  expect(syncState.get().tripOldKeys).toEqual(before.tripOldKeys);
});

it('base pas encore à jour : rien ne change', async () => {
  server.rotation = false;
  await three();
  const before = keyNow();
  await removeMember(TRIP, BRUNO, ALICE);
  await settle();
  expect(keyNow()).toBe(before);
  expect(syncState.get().lastError).toBeNull();
});

it('chaque arrivée est signalée une fois, et pas à celui qui arrive', async () => {
  const { chloe } = await three();
  expect(syncState.get().arrivals.map((one) => one.userId).sort()).toEqual([BRUNO, CHLOE]);
  expect(chloe.sync.arrivals).toEqual([]);
  await removeMember(TRIP, BRUNO, ALICE);
  await settle();
  expect(syncState.get().arrivals).toEqual([{ tripId: TRIP, userId: CHLOE }]);
});

it('nouvel appareil : signalé aux autres, jamais à la première lecture', async () => {
  await newPhone(ALICE, 'Alice');
  const device = (id: string) => ({ id, since: '2030-01-01T10:00:00Z', userAgent: 'iPhone' });
  server.devices[ALICE] = [device('ici'), device('tablette')];
  await checkDevices(server.as(ALICE), true);
  expect(syncState.get().newDevices).toEqual([]);
  server.devices[ALICE].push(device('intrus'));
  await checkDevices(server.as(ALICE), true);
  await checkDevices(server.as(ALICE), true);
  expect(syncState.get().newDevices.map((one) => one.id)).toEqual(['intrus']);
  server.devices[ALICE].pop();
  await checkDevices(server.as(ALICE), true);
  expect(syncState.get().newDevices).toEqual([]);
});

it('« Quitter le voyage » : il disparaît chez Bruno, reste entier chez Alice, et la clé change', async () => {
  const { alice, bruno } = await three();
  await switchTo(bruno);
  await settle();
  const at = '2026-12-20T10:00:00.000Z';
  db.insert('checklists', { id: row(5), createdAt: at, updatedAt: at, tripId: TRIP, title: 'Courses', type: 'custom', ownerId: BRUNO, visibility: 'group', sharedWith: [] } as never);
  // Écrit juste avant de partir : le groupe le reçoit quand même.
  await leaveTrip(TRIP, BRUNO);
  expect(db.get('trips', TRIP)).toBeUndefined();
  expect(db.list('expenses')).toEqual([]);
  await settle();
  expect(db.get('trips', TRIP)).toBeUndefined();
  expect(syncState.get().outbox).toEqual([]);
  await switchTo(alice);
  await settle();
  expect(db.get('trips', TRIP)?.memberIds).toEqual([ALICE, CHLOE]);
  expect(titles()).toEqual(['Dîner']);
  expect(db.list('checklists').map((one) => (one as unknown as { title: string }).title)).toEqual(['Courses']);
  expect(server.keyStates.get(TRIP)).toEqual({ epoch: 1, due: false });
});

it('on ne quitte ni son propre voyage, ni des comptes en cours, ni sans réseau', async () => {
  const { bruno } = await three();
  await expect(leaveTrip(TRIP, ALICE)).rejects.toMatchObject({ code: 'forbidden' });
  // Alice cite Bruno dans une dépense qu'il n'a pas encore reçue : elle arrive avant son départ.
  db.insert('expenses', makeExpense(ALICE, 2000, { [ALICE]: 1000, [BRUNO]: 1000 }, { id: row(6), title: 'Taxi', tripId: TRIP, ownerId: ALICE, visibility: 'group' }));
  await settle();
  const later = snapshot();
  await switchTo(bruno);
  await expect(leaveTrip(TRIP, BRUNO)).rejects.toMatchObject({ code: 'invalid' });
  expect(db.get('trips', TRIP)).toBeDefined();
  await switchTo(later);
  db.remove('expenses', row(6));
  await settle();
  await switchTo(bruno);
  await settle();
  const online = server.as(BRUNO);
  setRemoteForTests({ ...online, deleteMember: async () => Promise.reject(new Error('hors ligne')) });
  await expect(leaveTrip(TRIP, BRUNO)).rejects.toMatchObject({ code: 'network' });
  expect(db.get('trips', TRIP)?.memberIds).toContain(BRUNO);
});
