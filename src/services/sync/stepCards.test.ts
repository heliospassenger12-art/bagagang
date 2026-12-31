/** « J'y vais », « Je n'y vais pas » et une heure changée par quelqu'un d'autre que l'auteur, de téléphone à téléphone. */
import { db, useDbStore, type TableState } from '@/data/db';
import { session, type SessionState } from '@/data/session';
import { syncState, type SyncState } from '@/data/syncState';
import { keyFromText, openCard, openRow, pickCard, sealCard } from '@/domain/sealing';
import { attendeesOf } from '@/domain/subgroups';
import { makeEvent, makeTrip } from '@/domain/testing';
import type { ID, PlanEvent, User } from '@/domain/types';
import { linkAccount } from '@/services/account';
import { createInvite, inviteLink, joinTripWithCode, leaveTrip, shareTripOnline } from '@/services/onlineTrips';
import { deletePlanEvent, setPlanEventShare, updatePlanEvent } from '@/services/planning';
import { enterRecoveryCode } from '@/services/recovery';
import { answerPlanEvent, movePlanEvent } from '@/services/stepVoices';

import { setRemoteForTests, settleForTests, stopSync, syncNow } from './engine';
import { createFakeServer, type FakeServer } from './fakeRemote';
import { resetTripKeysForTests } from './tripKeys';
import { resetVaultForTests, secureRandom } from './vault';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('expo-crypto', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  const node = require('crypto') as typeof import('crypto');
  return { getRandomBytes: (count: number) => new Uint8Array(node.randomBytes(count)), randomUUID: () => node.randomUUID() };
});

jest.mock('@/services/notifications', () => ({ syncScheduledReminders: jest.fn(async () => undefined), cancelAllReminders: jest.fn(async () => undefined) }));

const ALICE = 'a1111111-1111-4111-8111-111111111111';
const BRUNO = 'b2222222-2222-4222-8222-222222222222';
const CHLOE = 'c3333333-3333-4333-8333-333333333333';
const TRIP = 'd4444444-4444-4444-8444-444444444444';
const DINNER = 'e1000000-0000-4000-8000-000000000001';
const SURPRISE = 'e2000000-0000-4000-8000-000000000002';
const SECRET = 'e3000000-0000-4000-8000-000000000003';
const TICKET = 'e4000000-0000-4000-8000-000000000004';
/** Dans un an, à cette heure-là. */
const YEAR = new Date().getUTCFullYear() + 1;
const at = (hour: number, minute = 0) => new Date(Date.UTC(YEAR, 5, 12, hour, minute)).toISOString();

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
  expect(syncState.get().lastError ?? null).toBeNull();
}
/** Le téléphone de quelqu'un, le temps de ce qu'il fait ; il se synchronise avant et après. */
async function on(device: Device, act: () => Promise<unknown> = async () => undefined): Promise<Device> {
  await switchTo(device);
  await settle();
  await act();
  await settle();
  return snapshot();
}
async function newPhone(account: ID, name: string, extra: Partial<User> = {}): Promise<void> {
  await settleForTests();
  db.reset();
  session.reset();
  syncState.reset();
  forget();
  const local = `${account.slice(0, 1)}0000000-0000-4000-8000-0000000000ff`;
  const now = '2026-12-16T10:00:00.000Z';
  db.insert('users', { id: local, createdAt: now, updatedAt: now, name, color: '#F2603F', isSimulated: false, ...extra });
  session.set({ deviceUserId: local, currentUserId: local, onboardingDone: true });
  setRemoteForTests(server.as(account));
  await linkAccount(account, 'essai@example.com');
  await settle();
}

const WRITTEN = '2026-12-16T10:00:00.000Z';
const step = (id: ID, title: string, share: Partial<PlanEvent> = { visibility: 'group' }) =>
  makeEvent({ id, createdAt: WRITTEN, updatedAt: WRITTEN, title, tripId: TRIP, type: 'activity', ownerId: ALICE, startTimezone: 'UTC', startsAt: at(20), endTimezone: 'UTC', endsAt: at(22), location: '', endLocation: '', reference: '', ...share });

/** Alice écrit trois étapes : un dîner pour tous, une surprise que Chloé ne voit pas, une pour elle seule. */
async function three(): Promise<{ alice: Device; bruno: Device; chloe: Device }> {
  await newPhone(ALICE, 'Alice', { phone: '+33611111111' });
  db.insert('trips', makeTrip({ id: TRIP, name: 'Lisbonne', memberIds: [ALICE], createdBy: ALICE }));
  db.insert('planEvents', step(DINNER, 'Dîner'));
  db.insert('planEvents', step(SECRET, 'Bague', { visibility: 'private' }));
  await shareTripOnline(TRIP, ALICE);
  const link = inviteLink(await createInvite(TRIP, ALICE), TRIP);
  const alice = snapshot();
  await newPhone(BRUNO, 'Bruno', { phone: '+33622222222' });
  await joinTripWithCode(link, BRUNO);
  const bruno = snapshot();
  await newPhone(CHLOE, 'Chloé');
  await joinTripWithCode(link, CHLOE);
  await settle();
  const chloe = snapshot();
  const shown = await on(alice, async () => {
    db.insert('planEvents', step(SURPRISE, 'Surprise pour Chloé', { visibility: 'custom', sharedWith: [BRUNO] }));
  });
  return { alice: shown, bruno: await on(bruno), chloe: await on(chloe) };
}

const shown = (id = DINNER) => db.get('planEvents', id);
const goers = (id = DINNER) => attendeesOf(shown(id)!, db.get('trips', TRIP)!, []);
const key = () => keyFromText(syncState.get().tripKeys[TRIP]) as Uint8Array;
/** L'étape telle que le serveur la garde (ce que lit une ancienne version de l'app). */
const online = (id = DINNER) => openRow('plan_events', server.tables.plan_events.get(id)!, key())!;
const cardOf = (who: ID) => server.cards.get(`${TRIP}/${who}`)?.sealed as string;
const refused = (promise: Promise<unknown>, code: string) => expect(promise).rejects.toMatchObject({ code });

beforeEach(() => {
  server = createFakeServer();
  server.sealing = true;
  forget();
});
afterEach(async () => {
  await settleForTests();
  stopSync();
  setRemoteForTests(undefined);
});

it('« Je n’y vais pas » de Bruno arrive chez les autres, sans que le serveur ni l’étape n’en sachent rien', async () => {
  const phones = await three();
  const before = server.tables.plan_events.get(DINNER);
  await on(phones.bruno, () => answerPlanEvent(DINNER, false, BRUNO));
  expect(goers()).toEqual([ALICE, CHLOE]);
  expect(server.tables.plan_events.get(DINNER)).toEqual(before);
  await on(phones.alice);
  expect(goers()).toEqual([ALICE, CHLOE]);
  await on(phones.chloe);
  expect(goers()).toEqual([ALICE, CHLOE]);
  // L'auteur aussi répond pour lui, et change d'avis.
  const alice = await on(phones.alice, () => answerPlanEvent(DINNER, false, ALICE));
  await on(phones.chloe);
  expect(goers()).toEqual([CHLOE]);
  await on(alice, () => answerPlanEvent(DINNER, true, ALICE));
  await on(phones.chloe);
  expect(goers()).toEqual([ALICE, CHLOE]);
});

it('Bruno décale le dîner : Chloé le voit même si le téléphone d’Alice dort ; puis Alice le reprend dans son étape', async () => {
  const phones = await three();
  await on(phones.bruno, () => movePlanEvent(DINNER, at(21), BRUNO));
  await on(phones.chloe);
  expect(shown()).toMatchObject({ startsAt: at(21), endsAt: at(23), movedBy: BRUNO, movedFrom: at(20) });
  // « Quoi de neuf » part du moment où CE téléphone l'apprend, pas de celui où Bruno l'a fait.
  const heard = shown()?.heardAt;
  expect(Date.parse(heard ?? '')).toBeGreaterThanOrEqual(Date.parse(shown()!.movedAt!));
  const chloe = snapshot();
  expect(online()).toMatchObject({ starts_at: at(20) });
  await on(phones.alice);
  expect(shown()).toMatchObject({ startsAt: at(21), endsAt: at(23), movedBy: BRUNO, movedFrom: at(20) });
  expect(shown()?.authored).toBeUndefined();
  expect(online()).toMatchObject({ starts_at: at(21), ends_at: at(23), moved_by: BRUNO });
  // Sous scellé seulement : ces colonnes n'existent pas dans la base.
  expect(Object.keys(server.tables.plan_events.get(DINNER)!)).not.toEqual(expect.arrayContaining(['moved_by']));
  await on(chloe);
  expect(shown()).toMatchObject({ startsAt: at(21), movedBy: BRUNO, movedFrom: at(20), heardAt: heard });
  expect(shown()?.authored).toBeUndefined();
});

it('deux changements croisés : la même heure partout, la dernière', async () => {
  const phones = await three();
  // Tous deux sans réseau, sans voir le changement de l'autre.
  await switchTo(phones.bruno);
  await movePlanEvent(DINNER, at(21), BRUNO);
  const bruno = snapshot();
  await switchTo(phones.chloe);
  await movePlanEvent(DINNER, at(19), CHLOE);
  const chloe = snapshot();
  const [sleepy, first] = [await on(chloe), await on(bruno)];
  expect(shown()).toMatchObject({ startsAt: at(19), movedBy: CHLOE });
  await on(sleepy);
  expect(shown()).toMatchObject({ startsAt: at(19), movedBy: CHLOE });
  // Alice la reprend, puis choisit la sienne : c'est elle qui compte alors.
  await on(phones.alice, () => updatePlanEvent(DINNER, { startsAt: at(18), endsAt: at(20) }, ALICE));
  expect(online()).toMatchObject({ starts_at: at(18), moved_by: ALICE });
  await on(first);
  expect(shown()).toMatchObject({ startsAt: at(18), endsAt: at(20), movedBy: ALICE, movedFrom: at(19) });
});

it('une étape que Chloé ne voit pas : la carte de Bruno ne la trahit pas', async () => {
  const phones = await three();
  const silent = cardOf(BRUNO);
  await on(phones.bruno, async () => {
    await answerPlanEvent(SURPRISE, false, BRUNO);
    await movePlanEvent(SURPRISE, at(17), BRUNO);
  });
  // Même taille qu'une carte qui ne dit rien, et pas un identifiant dedans.
  expect(cardOf(BRUNO)).toHaveLength(silent.length);
  await on(phones.chloe);
  expect(shown(SURPRISE)).toBeUndefined();
  const inside = JSON.stringify(openCard(cardOf(BRUNO), TRIP, BRUNO, key()));
  expect(inside).not.toContain(SURPRISE);
  expect(syncState.get().saidSteps[TRIP] ?? []).toEqual([]);
  await on(phones.alice);
  expect(shown(SURPRISE)).toMatchObject({ startsAt: at(17), movedBy: BRUNO });
  expect(goers(SURPRISE)).toEqual([ALICE]);
});

it('les droits : pas une étape qu’on ne voit pas, ni celle d’un autre voyage, ni une étape privée', async () => {
  const phones = await three();
  await switchTo(phones.alice);
  await refused(answerPlanEvent(SURPRISE, true, CHLOE), 'forbidden');
  await refused(movePlanEvent(SURPRISE, at(9), CHLOE), 'forbidden');
  await refused(answerPlanEvent(SECRET, true, ALICE), 'forbidden');
  await refused(movePlanEvent(SECRET, at(9), BRUNO), 'forbidden');
  await refused(answerPlanEvent(DINNER, true, 'inconnu'), 'forbidden');
  await refused(movePlanEvent(DINNER, 'demain', BRUNO), 'invalid');
  await refused(answerPlanEvent('rien', true, ALICE), 'not-found');
  await refused(updatePlanEvent(DINNER, { title: 'À moi' }, BRUNO), 'forbidden');
});

it('un train ne se décale pas, même avec une carte fabriquée ; « Je n’y vais pas » reste possible', async () => {
  const phones = await three();
  const alice = await on(phones.alice, async () => {
    db.insert('tickets', {
      id: TICKET, createdAt: WRITTEN, updatedAt: WRITTEN, tripId: TRIP, type: 'train', title: 'Train', file: null, fileKind: null, fileName: '', barcode: null, startsAt: at(20), timezone: 'UTC',
      location: '', reference: '', seat: '', passengerName: '', notes: '', planEventId: DINNER, ownerId: ALICE, visibility: 'group', sharedWith: [],
    });
    db.update('planEvents', DINNER, { type: 'train', ticketId: TICKET });
  });
  // Bruno a décalé le dîner avant d'apprendre que c'était un train.
  await switchTo(phones.bruno);
  await movePlanEvent(DINNER, at(21), BRUNO);
  await answerPlanEvent(DINNER, false, BRUNO);
  await settle();
  await refused(movePlanEvent(DINNER, at(21), BRUNO), 'forbidden');
  await on(alice);
  expect(shown()?.startsAt).toBe(at(20));
  expect(goers()).toEqual([ALICE, CHLOE]);
});

it('Bruno quitte le voyage : sa réponse part avec lui, l’heure reprise par Alice reste', async () => {
  const phones = await three();
  const bruno = await on(phones.bruno, async () => {
    await movePlanEvent(DINNER, at(21), BRUNO);
    await answerPlanEvent(DINNER, true, BRUNO);
  });
  const alice = await on(phones.alice);
  await on(bruno, () => leaveTrip(TRIP, BRUNO));
  await on(alice);
  expect(db.get('trips', TRIP)?.memberIds).toEqual([ALICE, CHLOE]);
  expect(shown()).toMatchObject({ startsAt: at(21) });
  expect(goers()).toEqual([ALICE, CHLOE]);
  await on(phones.chloe);
  expect(shown()).toMatchObject({ startsAt: at(21) });
});

it('… et s’il part avant que le téléphone d’Alice ne l’ait lue, l’heure d’Alice revient', async () => {
  const phones = await three();
  const bruno = await on(phones.bruno, () => movePlanEvent(DINNER, at(21), BRUNO));
  const chloe = await on(phones.chloe);
  expect(shown()?.startsAt).toBe(at(21));
  await on(bruno, () => leaveTrip(TRIP, BRUNO));
  await on(chloe);
  expect(shown()?.startsAt).toBe(at(20));
  await on(phones.alice);
  expect(shown()?.startsAt).toBe(at(20));
});

it('étape supprimée, ou redevenue privée : plus rien n’en est dit', async () => {
  const phones = await three();
  const bruno = await on(phones.bruno, async () => {
    await answerPlanEvent(DINNER, false, BRUNO);
    await answerPlanEvent(SURPRISE, false, BRUNO);
  });
  expect(bruno.sync.saidSteps[TRIP]).toHaveLength(2);
  const alice = await on(phones.alice, async () => {
    await deletePlanEvent(DINNER, ALICE);
    await setPlanEventShare(SURPRISE, { visibility: 'private', sharedWith: [] }, ALICE);
  });
  expect(goers(SURPRISE)).toEqual([ALICE]);
  const later = await on(bruno);
  expect(shown()).toBeUndefined();
  expect(shown(SURPRISE)).toBeUndefined();
  expect(later.sync.outbox).toEqual([]);
  // Montrée de nouveau : la réponse de Bruno tient toujours.
  await on(alice, () => setPlanEventShare(SURPRISE, { visibility: 'group', sharedWith: [] }, ALICE));
  expect(goers(SURPRISE)).toEqual([ALICE, CHLOE]);
});

it('une fois tout dit, plus rien ne part ; changer de numéro ne perd rien', async () => {
  const phones = await three();
  await on(phones.bruno, () => answerPlanEvent(DINNER, false, BRUNO));
  const [card, row] = [cardOf(BRUNO), server.tables.users.get(BRUNO)];
  await settle();
  await settle();
  expect(cardOf(BRUNO)).toBe(card);
  expect(server.tables.users.get(BRUNO)).toEqual(row);
  db.update('users', BRUNO, { phone: '+33633333333' });
  await settle();
  expect(cardOf(BRUNO)).not.toBe(card);
  await on(phones.alice);
  expect(db.get('users', BRUNO)?.phone).toBe('+33633333333');
  expect(goers()).toEqual([ALICE, CHLOE]);
});

it('mon autre téléphone retrouve ce que j’ai dit, et n’efface rien en répondant à son tour', async () => {
  const phones = await three();
  const first = await on(phones.bruno, async () => {
    await answerPlanEvent(DINNER, false, BRUNO);
    await movePlanEvent(SURPRISE, at(17), BRUNO);
  });
  await newPhone(BRUNO, 'Bruno');
  await enterRecoveryCode(first.sync.recoveryCode as string);
  await settle();
  expect(goers()).toEqual([ALICE, CHLOE]);
  expect(shown(SURPRISE)?.startsAt).toBe(at(17));
  await answerPlanEvent(SURPRISE, false, BRUNO);
  await settle();
  await on(phones.alice);
  expect(goers()).toEqual([ALICE, CHLOE]);
  expect(goers(SURPRISE)).toEqual([ALICE]);
  expect(shown(SURPRISE)?.startsAt).toBe(at(17));
  await on(first);
  expect(goers(SURPRISE)).toEqual([ALICE]);
});

it('ancienne version : une carte sans ces marques ne fait rien oublier, et la mienne se complète', async () => {
  const phones = await three();
  const bruno = await on(phones.bruno, () => answerPlanEvent(DINNER, false, BRUNO));
  const alice = await on(phones.alice);
  // Le vieux téléphone de Bruno renvoie sa carte, sans rien savoir des étapes.
  const old = { ...pickCard({ name: 'Bruno', color: '#F2603F', phone: '+33622222222' }), box: null };
  await server.as(BRUNO).saveCard(TRIP, BRUNO, sealCard(old, TRIP, BRUNO, key(), secureRandom));
  await server.as(BRUNO).save('users', { ...server.tables.users.get(BRUNO)!, updated_at: new Date().toISOString() });
  await on(alice);
  expect(goers()).toEqual([ALICE, CHLOE]);
  await on(phones.chloe);
  expect(goers()).toEqual([ALICE, BRUNO, CHLOE]);
  await on(bruno);
  await on(phones.chloe);
  expect(goers()).toEqual([ALICE, CHLOE]);
});

it('une heure qu’une carte ne sait pas dire, ou datée de 2099 : rien ne repart sans fin, et personne n’est bloqué', async () => {
  const phones = await three();
  const OLD = 'e5000000-0000-4000-8000-000000000005';
  /** Combien de fois ma carte repart, sans que je ne fasse rien. */
  const writes = async (passes: number) => {
    const real = server.as(BRUNO);
    let count = 0;
    setRemoteForTests({ ...real, saveCard: async (...args: Parameters<typeof real.saveCard>) => ((count += 1), real.saveCard(...args)) });
    for (let pass = 0; pass < passes; pass += 1) await syncNow();
    await settleForTests();
    return count;
  };
  // Alice a noté un souvenir de 1999. Chloé fabrique une heure pour le dîner, datée du dernier instant permis.
  await on(phones.alice, async () => {
    db.insert('planEvents', step(OLD, 'Souvenir', { visibility: 'group', startsAt: '1999-06-12T20:00:00.000Z', endsAt: null }));
  });
  await on(phones.chloe, async () => {
    const event = shown()!;
    db.putAside('planEvents', { ...event, voices: { [CHLOE]: { move: { startsAt: at(3), base: event.startsAt, from: event.startsAt, at: '2099-12-31T23:59:59.999Z' } } } });
  });
  await on(phones.bruno, async () => {
    expect(shown()).toMatchObject({ startsAt: at(20) });
    await movePlanEvent(OLD, at(18), BRUNO);
    await movePlanEvent(DINNER, at(21), BRUNO);
    expect(await writes(6)).toBeLessThanOrEqual(2);
    expect(await writes(6)).toBe(0);
  });
  await on(phones.alice, async () => {
    expect(shown()).toMatchObject({ startsAt: at(21), movedBy: BRUNO });
  });
  await on(phones.chloe, async () => {
    expect(shown()).toMatchObject({ startsAt: at(21) });
  });
});

it('l’auteur a une ancienne version, qui ne date pas ses changements : son heure compte dès qu’il en choisit une autre', async () => {
  const phones = await three();
  const bruno = await on(phones.bruno, () => movePlanEvent(DINNER, at(21), BRUNO));
  // L'app d'Alice ne connaît ni les cartes complétées, ni « moved_at » : elle renvoie l'étape telle qu'elle la connaît.
  await switchTo(phones.alice);
  const { movedAt: _at, movedBy: _by, movedFrom: _from, ...plain } = shown()!;
  db.applyRemote({ table: 'planEvents', op: 'upsert', id: DINNER, row: plain, at: plain.updatedAt }, { serverWins: true });
  db.update('planEvents', DINNER, { title: 'Dîner au port' });
  const kept = snapshot();
  await on(bruno);
  expect(shown()).toMatchObject({ startsAt: at(21), movedBy: BRUNO });
  await switchTo(kept);
  db.update('planEvents', DINNER, { startsAt: at(18), endsAt: at(20) });
  await settle();
  await on(bruno);
  expect(shown()).toMatchObject({ title: 'Dîner au port', startsAt: at(18) });
});
