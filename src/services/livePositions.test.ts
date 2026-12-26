/** Partager sa position, de téléphone à téléphone : avec qui, jusqu'à quand, et qui ne voit rien. */
import { db, useDbStore, type TableState } from '@/data/db';
import { session, type SessionState } from '@/data/session';
import { syncState, type SyncState } from '@/data/syncState';
import type { Fix } from '@/domain/livePosition';
import { makeTrip } from '@/domain/testing';
import type { ID, User } from '@/domain/types';
import { forgetAccountOnReset, linkAccount, signOut } from '@/services/account';
import {
  flushPositionStops, forgetEndedShares, hideMyPosition, myShares, reachableMembers, readPositions, resetPositionsForTests, sendPosition, shareBlock, sharePosition, stopElsewhere, stopSharing, useMyPosition,
} from '@/services/livePositions';
import { blockUser } from '@/services/moderation';
import { createInvite, inviteLink, joinTripWithCode, shareTripOnline } from '@/services/onlineTrips';
import { removeMember } from '@/services/trips';

import { resetDevicesForTests } from './sync/devices';
import { setRemoteForTests, settleForTests, stopSync, syncNow } from './sync/engine';
import { createFakeServer, type FakeServer } from './sync/fakeRemote';
import { resetTripKeysForTests } from './sync/tripKeys';
import { resetVaultForTests } from './sync/vault';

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
  resetPositionsForTests();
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
/** Alice, Bruno et Chloé dans le même voyage chiffré. Les trois ont déposé leur carte. */
async function three(): Promise<{ alice: Device; bruno: Device; chloe: Device; link: string }> {
  await newPhone(ALICE, 'Alice', { phone: '+33611111111' });
  db.insert('trips', makeTrip({ id: TRIP, name: 'Lisbonne', memberIds: [ALICE], createdBy: ALICE }));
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

const HOUR = 3_600_000;
const here = (over: Partial<Fix> = {}): Fix => ({ latitude: 45.75781, longitude: 4.83201, accuracy: 10, at: Date.now(), ...over });
const share = (viewerIds: ID[], actor: ID, over: { fix?: Fix; endsAt?: number } = {}) =>
  sharePosition(TRIP, { viewerIds, endsAt: Date.now() + HOUR, fix: here(), ...over }, actor);
const seenBy = async (device: Device) => {
  await switchTo(device);
  return (await readPositions(TRIP, device.sync.accountUserId as ID))?.seen ?? [];
};

beforeEach(() => {
  server = createFakeServer();
  server.sealing = true;
  server.rotation = true;
});
afterEach(async () => {
  jest.useRealTimers();
  stopSync();
  await settleForTests();
  setRemoteForTests(undefined);
});

it('personne ne partage par défaut ; la personne choisie voit, les autres non, et le serveur ne lit rien', async () => {
  const { bruno, chloe } = await three();
  expect(await readPositions(TRIP, ALICE)).toEqual({ seen: [], mine: [] });
  expect(syncState.get().positionShares).toEqual({});
  expect((await reachableMembers(TRIP, ALICE)).sort()).toEqual([BRUNO, CHLOE]);
  await share([BRUNO], ALICE);
  expect((await readPositions(TRIP, ALICE))?.mine).toEqual([{ viewerId: BRUNO, endsAt: expect.any(Number), elsewhere: false }]);
  expect(JSON.stringify(server.positions)).not.toMatch(/45\.7|4\.83/);
  const alice = snapshot();
  expect(await seenBy(chloe)).toEqual([]);
  const [seen] = await seenBy(bruno);
  expect(seen).toMatchObject({ userId: ALICE, fix: { latitude: 45.75781, longitude: 4.83201 } });
  // La base donnerait à Bruno la position prévue pour lui comme si elle venait de Chloé : il ne la croit pas.
  server.positions[0].user_id = CHLOE;
  expect(await seenBy(bruno)).toEqual([]);
  // Et Chloé, avec l'enveloppe de Bruno sous les yeux, ne peut pas l'ouvrir.
  Object.assign(server.positions[0], { user_id: ALICE, viewer_id: CHLOE });
  expect(await seenBy(chloe)).toEqual([]);
  await switchTo(alice);
});

it('la nouvelle position remplace l’ancienne ; à l’heure de fin, tout s’efface', async () => {
  const { bruno } = await three();
  await share([BRUNO], ALICE);
  jest.useFakeTimers({ now: Date.now() + 20_000, doNotFake: ['setTimeout', 'setImmediate', 'nextTick', 'queueMicrotask', 'setInterval', 'clearTimeout', 'clearInterval'] });
  await sendPosition(here({ latitude: 45.77 }));
  expect(server.positions).toHaveLength(1);
  const alice = snapshot();
  server.seconds += 40;
  const [seen] = await seenBy(bruno);
  expect(seen.fix.latitude).toBe(45.77);
  expect(Date.now() - seen.at).toBe(40_000);
  server.seconds += 3_600;
  expect(await seenBy(bruno)).toEqual([]);
  await switchTo(alice);
  jest.setSystemTime(Date.now() + 2 * HOUR);
  expect(myShares()).toEqual({});
  forgetEndedShares();
  expect(syncState.get().positionShares).toEqual({});
});

it('arrêter efface tout de suite ; un autre appareil arrêté ne relance rien', async () => {
  const { bruno } = await three();
  await share([BRUNO, CHLOE], ALICE);
  expect(await stopSharing(TRIP, [CHLOE], ALICE)).toBe(true);
  expect(server.positions.map((one) => one.viewer_id)).toEqual([BRUNO]);
  // Arrêté depuis l'ordinateur d'Alice : son téléphone ne le rouvre pas, et l'apprend.
  server.positions = [];
  resetPositionsForTests();
  await sendPosition(here());
  expect(server.positions).toEqual([]);
  expect(myShares()).toEqual({});
  expect(await seenBy(bruno)).toEqual([]);
});

it('arrêter sans réseau : plus rien ne part, et le serveur est prévenu au retour', async () => {
  await three();
  await share([BRUNO], ALICE);
  server.offline = true;
  expect(await stopSharing(null, null, ALICE)).toBe(false);
  expect(myShares()).toEqual({});
  expect(useMyPosition.getState().mine).toBeNull();
  server.offline = false;
  await sendPosition(here({ latitude: 46 }));
  expect(await flushPositionStops()).toBe(true);
  expect(server.positions).toEqual([]);
  expect(syncState.get().positionStops).toEqual([]);
});

it('bloquer, retirer du voyage, oublier le compte : le partage s’arrête', async () => {
  const { bruno } = await three();
  await share([BRUNO, CHLOE], ALICE);
  await blockUser(ALICE, CHLOE);
  expect(server.positions.map((one) => one.viewer_id)).toEqual([BRUNO]);
  await expect(share([CHLOE], ALICE)).rejects.toMatchObject({ code: 'invalid' });
  expect(await reachableMembers(TRIP, ALICE)).toEqual([BRUNO]);
  await removeMember(TRIP, BRUNO, ALICE);
  expect(myShares()).toEqual({});
  await settle();
  await switchTo(bruno);
  await expect(readPositions(TRIP, BRUNO)).rejects.toMatchObject({ code: 'forbidden' });
});

it('réinitialiser le téléphone arrête mes partages', async () => {
  await three();
  await share([BRUNO], ALICE);
  await forgetAccountOnReset();
  expect(server.positions).toEqual([]);
});

it('refuse ce qui n’a pas de sens', async () => {
  await three();
  await expect(share([], ALICE)).rejects.toMatchObject({ code: 'invalid' });
  await expect(share([ALICE], ALICE)).rejects.toMatchObject({ code: 'invalid' });
  await expect(share(['f0000000-0000-4000-8000-000000000000'], ALICE)).rejects.toMatchObject({ code: 'invalid' });
  await expect(share([BRUNO], ALICE, { endsAt: Date.now() + 1000 })).rejects.toMatchObject({ code: 'invalid' });
  await expect(share([BRUNO], ALICE, { endsAt: Date.now() + 40 * 24 * HOUR })).rejects.toMatchObject({ code: 'invalid' });
  await expect(share([BRUNO], BRUNO)).rejects.toMatchObject({ code: 'needs-account' });
  expect(server.positions).toEqual([]);
});

it('base en ligne pas encore à jour, ou voyage resté sur le téléphone : rien ne part', async () => {
  await three();
  server.sharing = false;
  expect(await readPositions(TRIP, ALICE)).toBeNull();
  expect(syncState.get().positionsReady).toBe(false);
  await expect(share([BRUNO], ALICE)).rejects.toMatchObject({ code: 'forbidden' });
  expect(syncState.get().positionShares).toEqual({});
  syncState.removeOnlineTrip(TRIP);
  expect(shareBlock(TRIP, ALICE)).toBe('offline-trip');
});

it('se déconnecter arrête aussi un partage commencé sur un autre appareil', async () => {
  await three();
  await share([BRUNO], ALICE);
  syncState.set({ positionShares: {} });
  await signOut();
  expect(server.positions).toEqual([]);
});

it('déconnecter mes autres appareils arrête ce qu’ils partageaient, pas le partage d’ici', async () => {
  await three();
  await share([BRUNO, CHLOE], ALICE);
  const { [CHLOE]: _elsewhere, ...here } = syncState.get().positionShares[TRIP];
  syncState.set({ positionShares: { [TRIP]: here } });
  await stopElsewhere();
  expect(server.positions.map((one) => one.viewer_id)).toEqual([BRUNO]);
});

it('sans réseau, on sait dire que la position est encore visible ; sans partage, rien à dire', async () => {
  await three();
  server.offline = true;
  expect(await hideMyPosition()).toBe(true);
  server.offline = false;
  expect(await hideMyPosition()).toBe(true);
  await share([BRUNO], ALICE);
  server.offline = true;
  expect(await hideMyPosition()).toBe(false);
  expect(await hideMyPosition()).toBe(false);
  server.offline = false;
  expect(await hideMyPosition()).toBe(true);
  expect(server.positions).toEqual([]);
});

it('bloquer, arrêter ou se déconnecter pendant qu’un partage part : il ne commence pas', async () => {
  await three();
  for (const halt of [() => blockUser(ALICE, CHLOE), () => stopSharing(TRIP, null, ALICE), () => signOut()]) {
    const going = share([CHLOE, BRUNO], ALICE).catch((error: { code: string }) => error.code);
    await halt();
    await going;
    expect(server.positions.filter((one) => one.viewer_id === CHLOE)).toEqual([]);
    expect(syncState.get().positionShares[TRIP]?.[CHLOE]).toBeUndefined();
    session.set({ blockedByUser: {} });
    await stopSharing(null, null, ALICE).catch(() => false);
  }
  expect(server.positions).toEqual([]);
});

it('une position déjà vieille au départ garde son âge ; des chiffres absurdes du serveur ne passent pas', async () => {
  const { bruno } = await three();
  await share([BRUNO], ALICE, { fix: here({ at: Date.now() - 4 * 60_000 }) });
  const [seen] = await seenBy(bruno);
  expect(Date.now() - seen.at).toBeGreaterThanOrEqual(4 * 60_000);
  const { box } = server.positions[0];
  const row = { user_id: ALICE, viewer_id: BRUNO, left_seconds: 100, age_seconds: 0, box };
  const answer = async (rows: object[]) => {
    setRemoteForTests({ ...server.as(BRUNO), tripPositions: async () => rows as never });
    return (await readPositions(TRIP, BRUNO))?.seen ?? [];
  };
  expect(await answer([{ ...row, age_seconds: undefined }, { ...row, left_seconds: '100' }, { ...row, left_seconds: Infinity }])).toEqual([]);
  expect(await answer([row, row, row])).toHaveLength(1);
  expect((await answer([{ ...row, left_seconds: 1e300 }]))[0].endsAt).toBeLessThanOrEqual(Date.now() + 31 * 24 * HOUR);
});

it('une position arrivée après l’arrêt est oubliée', async () => {
  await three();
  await share([BRUNO], ALICE);
  await stopSharing(null, null, ALICE);
  await sendPosition(here());
  expect(useMyPosition.getState().mine).toBeNull();
});
