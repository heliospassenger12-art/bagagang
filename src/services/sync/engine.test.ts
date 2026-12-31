/**
 * Synchronisation entre deux téléphones, avec un faux serveur qui applique les mêmes règles que
 * la base (`fakeRemote.ts`). Un seul programme joue les deux téléphones : on enregistre l'état de
 * l'un (données, session, synchro) avant de passer à l'autre.
 */
import * as fs from 'fs';
import * as path from 'path';

import { db, useDbStore, type TableState } from '@/data/db';
import { session, type SessionState } from '@/data/session';
import { syncState, type SyncState } from '@/data/syncState';
import { computeBalances } from '@/domain/balances';
import { toRemoteRow } from '@/domain/sync';
import { makeAlbum, makeEvent, makeExpense, makeItem, makeMessage, makeTrip } from '@/domain/testing';
import { readExcursion, writeExcursionNotes } from '@/domain/excursion';
import { DEFAULT_MONTAGE_EDIT } from '@/domain/montageEdit';
import type { Place } from '@/domain/places';
import { createBlankDesign } from '@/domain/postcards';
import { UNNAMED } from '@/domain/users';
import type { Checklist, Expense, ID, MediaItem, Montage, Postcard, Ticket, User, UserProfile } from '@/domain/types';
import { completeLinkSignIn, forgetAccountLocally, linkAccount } from '@/services/account';
import { sendTextMessage, toggleMessageReaction } from '@/services/chat';
import { sendPlaceToChat } from '@/services/chatShare';
import { ServiceError } from '@/services/errors';
import { addIdeas, joinIdea, setMyBudget, setMyInterestsShare } from '@/services/discover';
import { createInvite, inviteLink, joinTripWithCode, previewInvite, shareTripOnline } from '@/services/onlineTrips';
import * as filesModule from '@/services/files';
import { setPlannedGuests } from '@/services/trips';

import { keyFromText, openRow } from '@/domain/sealing';
import type { RemoteRow } from '@/domain/sync';
import { enterRecoveryCode } from '@/services/recovery';

import { settleForTests, setRemoteForTests, stopSync, syncNow } from './engine';
import * as clientModule from './client';
import { createFakeServer, type FakeServer } from './fakeRemote';
import { setPendingLinkForTests } from './linkSignIn';
import { sealedRemote } from './sealedRemote';
import { resetVaultForTests, vault } from './vault';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('expo-crypto', () => ({
  getRandomBytes: (count: number) => Uint8Array.from({ length: count }, (_, i) => (i * 37 + 11) % 256),
  // Un seul identifiant, sauf quand un test demande des identifiants tous différents (repli aléatoire).
  randomUUID: () => (mockIds.distinct ? '' : '00000000-0000-4000-8000-000000000000'),
}));
/** `engineSealed.test.ts` rejoue tous ces tests avec le chiffrement de bout en bout. */
const SEALED = (globalThis as { sealedSync?: boolean }).sealedSync === true;
const mockIds = { distinct: false };

const LOCAL_A = 'a0000000-0000-4000-8000-00000000000a';
const ALICE = 'a1111111-1111-4111-8111-111111111111';
const LOCAL_B = 'b0000000-0000-4000-8000-00000000000b';
const BRUNO = 'b2222222-2222-4222-8222-222222222222';
const LEA = 'c3333333-3333-4333-8333-333333333333';
const TRIP = 'd4444444-4444-4444-8444-444444444444';

interface Device {
  tables: TableState;
  session: SessionState;
  sync: SyncState;
}

function snapshot(): Device {
  const state = useDbStore.getState();
  const tables = {} as TableState;
  db.tableNames().forEach((name) => {
    (tables as Record<string, unknown>)[name] = state[name];
  });
  return { tables: structuredClone(tables), session: { ...session.get() }, sync: structuredClone(syncState.get()) };
}

function restore(device: Device): void {
  db.replaceAll(structuredClone(device.tables));
  session.reset();
  session.set(device.session);
  syncState.reset();
  syncState.set(structuredClone(device.sync));
  setRemoteForTests(device.sync.accountUserId ? server.as(device.sync.accountUserId) : null);
}

function person(id: ID, name: string, isSimulated = false): User {
  const at = '2026-12-16T10:00:00.000Z';
  return { id, createdAt: at, updatedAt: at, name, color: '#F2603F', isSimulated };
}

/** Un téléphone neuf dont la personne a fait l'accueil. */
function newPhone(localId: ID, name: string): void {
  db.reset();
  session.reset();
  syncState.reset();
  db.insert('users', person(localId, name));
  session.set({ deviceUserId: localId, currentUserId: localId, onboardingDone: true });
}

/** Connexion : le faux serveur « reconnaît » le compte, puis l'app relie le téléphone. */
async function signIn(accountId: ID): Promise<void> {
  setRemoteForTests(server.as(accountId));
  await linkAccount(accountId, `${accountId.slice(0, 4)}@example.com`);
  await settle();
}

async function settle(): Promise<void> {
  await settleForTests();
  await syncNow();
  await settleForTests();
}

async function expectError(promise: Promise<unknown>, code: ServiceError['code']) {
  await expect(promise).rejects.toMatchObject({ name: 'ServiceError', code });
}

function groupExpense(paidBy: ID, members: ID[], overrides: Partial<Expense> = {}): Expense {
  const shares: Record<ID, number> = {};
  members.forEach((id) => {
    shares[id] = 3000 / members.length;
  });
  return makeExpense(paidBy, 3000, shares, { tripId: TRIP, ownerId: paidBy, visibility: 'group', ...overrides });
}

let server: FakeServer;

/** Ligne du serveur, relue avec la clé du voyage (ou de la personne) quand elle est chiffrée. */
function stored(table: keyof FakeServer['tables'], id: ID): RemoteRow | undefined {
  const row = server.tables[table].get(id);
  if (!row?.sealed) return row;
  const { tripKeys, selfKey } = syncState.get();
  const key = keyFromText(table === 'profiles' ? selfKey : tripKeys[(table === 'trips' ? row.id : row.trip_id) as ID]);
  return (key && openRow(table, row, key)) ?? undefined;
}

beforeEach(() => {
  server = createFakeServer();
  server.sealing = SEALED;
  resetVaultForTests();
  setRemoteForTests(null);
});

afterEach(() => {
  stopSync();
  setRemoteForTests(undefined);
  mockIds.distinct = false;
});

/** Alice crée un voyage sur son téléphone, se connecte et le met en ligne. */
async function aliceSharesTrip(): Promise<Device> {
  newPhone(LOCAL_A, 'Alice');
  db.insert('trips', makeTrip({ id: TRIP, name: 'Lisbonne', memberIds: [LOCAL_A], createdBy: LOCAL_A }));
  db.insert('expenses', groupExpense(LOCAL_A, [LOCAL_A], { id: 'e1000000-0000-4000-8000-000000000001', title: 'Dîner' }));
  db.insert(
    'expenses',
    makeExpense(LOCAL_A, 500, { [LOCAL_A]: 500 }, {
      id: 'e2000000-0000-4000-8000-000000000002',
      tripId: TRIP,
      ownerId: LOCAL_A,
      visibility: 'private',
      title: 'Souvenir perso',
    }),
  );
  await signIn(ALICE);
  await shareTripOnline(TRIP, ALICE);
  await settle();
  return snapshot();
}

describe('compte', () => {
  it('relier le téléphone remplace l’identifiant local par celui du compte, partout', async () => {
    newPhone(LOCAL_A, 'Alice');
    db.insert('trips', makeTrip({ id: TRIP, memberIds: [LOCAL_A], createdBy: LOCAL_A }));
    await signIn(ALICE);
    expect(session.get()).toMatchObject({ deviceUserId: ALICE, currentUserId: ALICE });
    expect(db.get('users', LOCAL_A)).toBeUndefined();
    expect(db.get('users', ALICE)?.name).toBe('Alice');
    expect(db.get('trips', TRIP)).toMatchObject({ memberIds: [ALICE], createdBy: ALICE });
    // Sa fiche est partie au serveur ; le voyage, lui, reste sur le téléphone tant qu'il n'est pas partagé.
    expect(server.tables.users.get(ALICE)?.name).toBe('Alice');
    expect(server.tables.trips.size).toBe(0);
  });

  it('prénom passé sur un 2e téléphone : le compte garde le sien, et le téléphone le reprend', async () => {
    newPhone(LOCAL_A, 'Alice');
    await signIn(ALICE);
    newPhone(LOCAL_B, UNNAMED);
    await signIn(ALICE);
    expect(server.tables.users.get(ALICE)?.name).toBe('Alice');
    expect(db.get('users', ALICE)?.name).toBe('Alice');
  });

  it('refuse un autre compte que celui déjà relié', async () => {
    newPhone(LOCAL_A, 'Alice');
    await signIn(ALICE);
    syncState.set({ accountUserId: null });
    await expectError(linkAccount(BRUNO, 'b@example.com'), 'forbidden');
    expect(session.get().deviceUserId).toBe(ALICE);
  });

  it('après suppression du compte, les voyages restent sur le téléphone et un autre compte peut être relié', async () => {
    await aliceSharesTrip();
    forgetAccountLocally();
    const state = syncState.get();
    expect(state.accountUserId).toBeNull();
    expect(state.linkedUserId).toBeNull();
    expect(state.onlineTripIds).toEqual([]);
    expect(state.outbox).toEqual([]);
    expect(db.get('trips', TRIP)?.name).toBe('Lisbonne');
    await signIn(BRUNO);
    expect(session.get().deviceUserId).toBe(BRUNO);
  });
});

describe('mettre un voyage en ligne', () => {
  it('il faut être connecté, et agir en son nom', async () => {
    newPhone(LOCAL_A, 'Alice');
    db.insert('trips', makeTrip({ id: TRIP, memberIds: [LOCAL_A], createdBy: LOCAL_A }));
    await expectError(shareTripOnline(TRIP, LOCAL_A), 'needs-account');
    await signIn(ALICE);
    db.insert('users', person(LEA, 'Léa', true));
    await expectError(shareTripOnline(TRIP, LEA), 'forbidden');
  });

  it('refuse un voyage avec des voyageurs de démonstration', async () => {
    newPhone(LOCAL_A, 'Alice');
    db.insert('users', person(LEA, 'Léa', true));
    db.insert('trips', makeTrip({ id: TRIP, memberIds: [LOCAL_A, LEA], createdBy: LOCAL_A }));
    await signIn(ALICE);
    await expectError(shareTripOnline(TRIP, ALICE), 'invalid');
    expect(syncState.isTripOnline(TRIP)).toBe(false);
    expect(server.tables.trips.size).toBe(0);
  });

  it('envoie le voyage, son créateur et ses dépenses (la perso reste à son auteur)', async () => {
    await aliceSharesTrip();
    expect(stored('trips', TRIP)).toMatchObject({ name: 'Lisbonne', created_by: ALICE });
    expect(server.members).toEqual([expect.objectContaining({ trip_id: TRIP, user_id: ALICE })]);
    expect(server.tables.expenses.size).toBe(2);
    expect(syncState.get().outbox).toEqual([]);
    expect(syncState.get().status).toBe('idle');
  });

  it('les voyages non partagés ne partent jamais', async () => {
    await aliceSharesTrip();
    db.insert('trips', makeTrip({ id: 'f5555555-5555-4555-8555-555555555555', memberIds: [ALICE], createdBy: ALICE }));
    await settle();
    expect(server.tables.trips.size).toBe(1);
  });
});

describe('deux téléphones', () => {
  it('Bruno rejoint avec le code, voit le voyage et la dépense commune, pas la perso d’Alice', async () => {
    const alice = await aliceSharesTrip();
    const code = await createInvite(TRIP, ALICE);
    const link = inviteLink(code, TRIP);
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{8}$/);
    expect(await createInvite(TRIP, ALICE)).toBe(code); // même code pour tout le monde

    newPhone(LOCAL_B, 'Bruno');
    await expectError(previewInvite(code, LOCAL_B), 'needs-account');
    await signIn(BRUNO);
    await expectError(previewInvite('ZZZZ2345', BRUNO), 'not-found');
    expect(await previewInvite(link.replace(code, code.toLowerCase()), BRUNO)).toMatchObject({ name: 'Lisbonne', member_count: 1 });

    expect(await joinTripWithCode(link, BRUNO)).toBe(TRIP);
    expect(db.get('trips', TRIP)?.memberIds).toEqual([ALICE, BRUNO]);
    expect(db.get('users', ALICE)?.name).toBe('Alice');
    const titles = db.list('expenses').map((row) => row.title);
    expect(titles).toEqual(['Dîner']);
    expect(syncState.isTripOnline(TRIP)).toBe(true);
    // Ce que Bruno vient de recevoir ne repart pas au serveur.
    expect(syncState.get().outbox).toEqual([]);

    // Bruno ajoute une dépense, Alice la reçoit et voit Bruno parmi les participants.
    db.insert('expenses', groupExpense(BRUNO, [ALICE, BRUNO], { id: 'e3000000-0000-4000-8000-000000000003', title: 'Taxi' }));
    await settle();
    const bruno = snapshot();

    restore(alice);
    await settle();
    expect(db.get('trips', TRIP)?.memberIds).toEqual([ALICE, BRUNO]);
    expect(db.get('users', BRUNO)?.name).toBe('Bruno');
    expect(
      db
        .list('expenses')
        .map((row) => row.title)
        .sort(),
    ).toEqual(['Dîner', 'Souvenir perso', 'Taxi']);

    // Alice corrige la dépense de Bruno (commune : tout participant peut), puis supprime le dîner.
    const taxi = db.get('expenses', 'e3000000-0000-4000-8000-000000000003') as Expense;
    db.update('expenses', taxi.id, { title: 'Taxi aéroport' });
    db.remove('expenses', 'e1000000-0000-4000-8000-000000000001');
    await settle();

    restore(bruno);
    await settle();
    expect(db.list('expenses').map((row) => row.title)).toEqual(['Taxi aéroport']);
  });

  it('personnes prévues : Bruno se reconnaît en rejoignant, seul le créateur change la liste', async () => {
    const alice = await aliceSharesTrip();
    mockIds.distinct = true;
    await setPlannedGuests(TRIP, ['Bruno B.', 'Zoé'], ALICE);
    mockIds.distinct = false;
    await settle();
    expect((server.tables.trips.get(TRIP)?.planned_guests as unknown[]).length).toBe(2);
    const code = await createInvite(TRIP, ALICE);
    const link = inviteLink(code, TRIP);

    newPhone(LOCAL_B, 'Bruno');
    await signIn(BRUNO);
    const preview = await previewInvite(link, BRUNO);
    const guest = preview?.planned_guests?.find((row) => row.name === 'Bruno B.');
    expect(guest).toBeDefined();
    expect(await joinTripWithCode(link, BRUNO, guest?.id)).toBe(TRIP);
    expect(db.get('trips', TRIP)?.plannedGuests?.map((row) => row.name)).toEqual(['Zoé']);
    await expectError(setPlannedGuests(TRIP, [], BRUNO), 'forbidden');

    // Même en passant outre l'app, la base garde la liste du créateur.
    db.update('trips', TRIP, { plannedGuests: [], name: 'Lisbonne 2027' });
    await settle();
    expect(stored('trips', TRIP)).toMatchObject({ name: 'Lisbonne 2027' });
    expect((server.tables.trips.get(TRIP)?.planned_guests as unknown[]).length).toBe(1);

    restore(alice);
    await settle();
    expect(db.get('trips', TRIP)?.plannedGuests?.map((row) => row.name)).toEqual(['Zoé']);
  });

  it('listes, planning, billets et chat passent d’un téléphone à l’autre ; le privé reste chez son auteur', async () => {
    const AT = '2026-12-16T10:00:00.000Z';
    const list = (id: ID, title: string, visibility: Checklist['visibility']): Checklist => ({
      id,
      createdAt: AT,
      updatedAt: AT,
      tripId: TRIP,
      title,
      kind: 'packing',
      templateKey: null,
      ownerId: ALICE,
      visibility,
      sharedWith: [],
    });
    const GROUP_LIST = '11111111-0000-4000-8000-000000000001';
    const PRIVATE_LIST = '11111111-0000-4000-8000-000000000002';
    const ITEM = '22222222-0000-4000-8000-000000000001';
    const TICKET = '33333333-0000-4000-8000-000000000001';
    const EVENT = '44444444-0000-4000-8000-000000000001';
    const ticket: Ticket = {
      id: TICKET,
      createdAt: AT,
      updatedAt: AT,
      tripId: TRIP,
      type: 'flight',
      title: 'Vol aller',
      file: null,
      fileKind: null,
      fileName: '',
      barcode: null,
      startsAt: '2027-05-12T06:30:00.000Z',
      timezone: 'Europe/Paris',
      location: 'Paris CDG',
      reference: 'AF1204',
      seat: '',
      passengerName: '',
      notes: '',
      planEventId: EVENT,
      ownerId: ALICE,
      visibility: 'group',
      sharedWith: [],
    };

    // Alice prépare tout AVANT de mettre le voyage en ligne : tout part d'un coup.
    newPhone(LOCAL_A, 'Alice');
    db.insert('trips', makeTrip({ id: TRIP, name: 'Lisbonne', memberIds: [LOCAL_A], createdBy: LOCAL_A }));
    await signIn(ALICE);
    db.insert('checklists', list(GROUP_LIST, 'Valise commune', 'group'));
    db.insert('checklists', list(PRIVATE_LIST, 'Mes affaires', 'private'));
    db.insert('checklistItems', makeItem({ id: ITEM, checklistId: GROUP_LIST, tripId: TRIP, addedBy: ALICE, label: 'Crème solaire' }));
    // Le billet et son événement se citent l'un l'autre.
    db.insert('tickets', ticket);
    db.insert('planEvents', makeEvent({ id: EVENT, tripId: TRIP, ownerId: ALICE, visibility: 'group', ticketId: TICKET }));
    db.insert('messages', makeMessage({ id: '55555555-0000-4000-8000-000000000001', tripId: TRIP, senderId: ALICE, text: 'On part !' }));
    db.insert('messages', makeMessage({ id: '55555555-0000-4000-8000-000000000002', tripId: TRIP, senderId: ALICE, text: 'brouillon', status: 'pending' }));
    await shareTripOnline(TRIP, ALICE);
    await settle();
    await settle();
    expect(syncState.get().outbox).toEqual([]);
    expect(syncState.get().rejectedCount).toBe(0);
    expect(server.tables.tickets.get(TICKET)?.plan_event_id).toBe(EVENT);
    expect(server.tables.plan_events.get(EVENT)?.ticket_id).toBe(TICKET);
    // Un message pas encore parti reste sur le téléphone.
    expect(server.tables.messages.size).toBe(1);
    const code = await createInvite(TRIP, ALICE);
    const link = inviteLink(code, TRIP);
    const alice = snapshot();

    newPhone(LOCAL_B, 'Bruno');
    await signIn(BRUNO);
    await joinTripWithCode(link, BRUNO);
    expect(db.list('checklists').map((row) => row.title)).toEqual(['Valise commune']);
    expect(db.get('tickets', TICKET)).toMatchObject({ title: 'Vol aller', planEventId: EVENT, startsAt: ticket.startsAt });
    expect(db.get('planEvents', EVENT)).toMatchObject({ ticketId: TICKET, startsAt: '2027-05-12T06:30:00.000Z' });
    expect(db.list('messages').map((row) => row.text)).toEqual(['On part !']);
    expect(syncState.get().outbox).toEqual([]);

    // Bruno coche la crème solaire et répond.
    db.update('checklistItems', ITEM, { done: true, doneBy: BRUNO, doneAt: '2026-12-16T12:00:00.000Z' });
    db.insert('messages', makeMessage({ id: '55555555-0000-4000-8000-000000000003', tripId: TRIP, senderId: BRUNO, text: 'Top' }));
    // Il réagit au message d'Alice et l'a lu : ces marques partent, le texte d'Alice ne change pas.
    db.update('messages', '55555555-0000-4000-8000-000000000001', { reactions: { '👍': [BRUNO] }, readBy: [ALICE, BRUNO] });
        // Le titre de l'événement d'Alice n'est pas à lui : il ne part pas.
    db.update('planEvents', EVENT, { title: 'Bidouillé' });
    await settle();
    expect(stored('plan_events', EVENT)?.title).toBe('Vol Paris → Rome');

    restore(alice);
    await settle();
    expect(db.get('checklistItems', ITEM)).toMatchObject({ done: true, doneBy: BRUNO });
    expect(
      db
        .list('messages')
        .map((row) => row.text)
        .sort(),
    ).toEqual(['On part !', 'Top', 'brouillon']);
    expect(db.get('planEvents', EVENT)?.title).toBe('Vol Paris → Rome');
    expect(db.get('messages', '55555555-0000-4000-8000-000000000001')).toMatchObject({
      text: 'On part !',
      reactions: { '👍': [BRUNO] },
      readBy: expect.arrayContaining([BRUNO]),
    });
    expect(syncState.get().rejectedCount).toBe(0);
  });

  it('envies : la liste privée reste chez son autrice, la liste partagée arrive chez les autres', async () => {
    // Identifiants vraiment différents pour chaque ligne (le faux module en donne un seul).
    mockIds.distinct = true;
    try {
      const alice = await aliceSharesTrip();
      const code = await createInvite(TRIP, ALICE);
    const link = inviteLink(code, TRIP);
      newPhone(LOCAL_B, 'Bruno');
      await signIn(BRUNO);
      await joinTripWithCode(link, BRUNO);
      const brunoJoined = snapshot();

      restore(alice);
      await addIdeas(TRIP, 'Concert\nFruits de mer', ALICE);
      await settle();
      const alicePrivate = snapshot();

      restore(brunoJoined);
      await settle();
      expect(db.list('tripInterests')).toEqual([]);
      const brunoBefore = snapshot();

      restore(alicePrivate);
      await setMyInterestsShare(TRIP, { visibility: 'group', sharedWith: [] }, ALICE);
      await settle();
      const aliceShared = snapshot();

      restore(brunoBefore);
      await settle();
      const rows = db.list('tripInterests');
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({ ownerId: ALICE, visibility: 'group' });
      expect(rows[0].ideas?.map((idea) => idea.title)).toEqual(['Concert', 'Fruits de mer']);
      // « Moi aussi » : Bruno copie l'envie dans SA ligne, partagée à son tour.
      await joinIdea(TRIP, { title: 'Concert', outdoor: null }, BRUNO);
      await setMyInterestsShare(TRIP, { visibility: 'group', sharedWith: [] }, BRUNO);
      await settle();
      // Bruno ne peut pas réécrire la ligne d'Alice : rien ne part.
      db.update('tripInterests', rows[0].id, { ideas: [] });
      await settle();

      restore(aliceShared);
      await settle();
      const mine = db.list('tripInterests').find((row) => row.ownerId === ALICE);
      const his = db.list('tripInterests').find((row) => row.ownerId === BRUNO);
      expect(mine?.ideas).toHaveLength(2);
      expect(his?.ideas?.map((idea) => idea.title)).toEqual(['Concert']);
    } finally {
      mockIds.distinct = false;
    }
  });

  it('les fichiers (billet, photo du chat) suivent ; le billet privé ne quitte pas sa propriétaire', async () => {
    const AT = '2026-12-16T10:00:00.000Z';
    const ticket = (id: ID, file: string, visibility: Ticket['visibility']): Ticket => ({
      id,
      createdAt: AT,
      updatedAt: AT,
      tripId: TRIP,
      type: 'train',
      title: file,
      file,
      fileKind: 'pdf',
      fileName: 'billet.pdf',
      barcode: null,
      startsAt: null,
      timezone: null,
      location: '',
      reference: '',
      seat: '',
      passengerName: '',
      notes: '',
      planEventId: null,
      ownerId: ALICE,
      visibility,
      sharedWith: [],
    });
    newPhone(LOCAL_A, 'Alice');
    db.insert('trips', makeTrip({ id: TRIP, name: 'Lisbonne', memberIds: [LOCAL_A], createdBy: LOCAL_A }));
    await signIn(ALICE);
    server.phoneFiles[ALICE] = new Set(['tickets/commun.pdf', 'tickets/prive.pdf', 'chat/photo.jpg']);
    db.insert('tickets', ticket('33333333-0000-4000-8000-0000000000a1', 'tickets/commun.pdf', 'group'));
    db.insert('tickets', ticket('33333333-0000-4000-8000-0000000000a2', 'tickets/prive.pdf', 'private'));
    db.insert(
      'messages',
      makeMessage({ id: '55555555-0000-4000-8000-0000000000a1', tripId: TRIP, senderId: ALICE, kind: 'photo', mediaFile: 'chat/photo.jpg' }),
    );
    await shareTripOnline(TRIP, ALICE);
    await settle();
    expect([...server.files.keys()].sort()).toEqual(
      [`${TRIP}/chat/photo.jpg`, `${TRIP}/tickets/commun.pdf`, `${TRIP}/tickets/prive.pdf`].sort(),
    );
    // Déjà déposés : pas de second envoi à la modification suivante.
    server.files.clear();
    db.update('tickets', '33333333-0000-4000-8000-0000000000a1', { title: 'Train' });
    await settle();
    expect(server.files.size).toBe(0);
    server.files.set(`${TRIP}/chat/photo.jpg`, ALICE);
    server.files.set(`${TRIP}/tickets/commun.pdf`, ALICE);
    server.files.set(`${TRIP}/tickets/prive.pdf`, ALICE);
    const code = await createInvite(TRIP, ALICE);
    const link = inviteLink(code, TRIP);

    newPhone(LOCAL_B, 'Bruno');
    await signIn(BRUNO);
    await joinTripWithCode(link, BRUNO);
    await settle();
    expect([...(server.phoneFiles[BRUNO] ?? [])].sort()).toEqual(['chat/photo.jpg', 'tickets/commun.pdf']);
  });

  it('albums : la couverture et les photos suivent, l’album privé reste chez Alice', async () => {
    const AT = '2026-12-16T10:00:00.000Z';
    const GROUP_ALBUM = '66666666-0000-4000-8000-000000000001';
    const PRIVATE_ALBUM = '66666666-0000-4000-8000-000000000002';
    const PHOTO = '77777777-0000-4000-8000-000000000001';
    const photo = (id: ID, albumId: ID, authorId: ID, file: string): MediaItem => ({
      id,
      createdAt: AT,
      updatedAt: AT,
      tripId: TRIP,
      albumId,
      kind: 'photo',
      file,
      thumbnailFile: null,
      width: 100,
      height: 80,
      durationMs: null,
      sizeBytes: 1234,
      authorId,
      takenAt: AT,
      favoriteBy: [],
    });
    newPhone(LOCAL_A, 'Alice');
    db.insert('trips', makeTrip({ id: TRIP, name: 'Lisbonne', memberIds: [LOCAL_A], createdBy: LOCAL_A }));
    await signIn(ALICE);
    server.phoneFiles[ALICE] = new Set(['media/plage.jpg', 'media/secret.jpg']);
    db.insert('albums', makeAlbum({ id: GROUP_ALBUM, tripId: TRIP, ownerId: ALICE, visibility: 'group', coverMediaId: PHOTO }));
    db.insert('albums', makeAlbum({ id: PRIVATE_ALBUM, tripId: TRIP, ownerId: ALICE, visibility: 'private', name: 'Perso' }));
    db.insert('media', photo(PHOTO, GROUP_ALBUM, ALICE, 'media/plage.jpg'));
    db.insert('media', photo('77777777-0000-4000-8000-000000000002', PRIVATE_ALBUM, ALICE, 'media/secret.jpg'));
    await shareTripOnline(TRIP, ALICE);
    await settle();
    await settle();
    expect(syncState.get().outbox).toEqual([]);
    expect(syncState.get().rejectedCount).toBe(0);
    expect(server.tables.albums.get(GROUP_ALBUM)?.cover_media_id).toBe(PHOTO);
    const code = await createInvite(TRIP, ALICE);
    const link = inviteLink(code, TRIP);
    const alice = snapshot();

    newPhone(LOCAL_B, 'Bruno');
    await signIn(BRUNO);
    server.phoneFiles[BRUNO] = new Set(['media/bruno.jpg']);
    await joinTripWithCode(link, BRUNO);
    await settle();
    expect(db.list('albums').map((row) => row.id)).toEqual([GROUP_ALBUM]);
    expect(db.list('media').map((row) => row.file)).toEqual(['media/plage.jpg']);
    expect(server.phoneFiles[BRUNO].has('media/plage.jpg')).toBe(true);
    expect(server.phoneFiles[BRUNO].has('media/secret.jpg')).toBe(false);

    // Bruno ajoute sa photo, et met celle d'Alice en favori (par la fonction dédiée de la base).
    db.insert('media', photo('77777777-0000-4000-8000-000000000003', GROUP_ALBUM, BRUNO, 'media/bruno.jpg'));
    db.update('media', PHOTO, { favoriteBy: [BRUNO] });
    await settle();
    expect(syncState.get().rejectedCount).toBe(0);
    expect(server.tables.media.get(PHOTO)?.favorite_by).toEqual([BRUNO]);
    expect(db.get('media', PHOTO)?.favoriteBy).toEqual([BRUNO]);

    restore(alice);
    server.phoneFiles[ALICE].delete('media/bruno.jpg');
    await settle();
    expect(
      db
        .list('media', (row) => row.albumId === GROUP_ALBUM)
        .map((row) => row.file)
        .sort(),
    ).toEqual(['media/bruno.jpg', 'media/plage.jpg']);
    expect(server.phoneFiles[ALICE].has('media/bruno.jpg')).toBe(true);
  });

  it('une synchro sans nouveauté ne réécrit aucune ligne ; une vraie nouveauté, seulement la sienne', async () => {
    const [ALBUM, OTHER, EVENT] = ['66666666-0000-4000-8000-0000000000b1', '66666666-0000-4000-8000-0000000000b2', '44444444-0000-4000-8000-0000000000b1'];
    await aliceSharesTrip();
    db.insert('albums', makeAlbum({ id: ALBUM, tripId: TRIP, ownerId: ALICE, visibility: 'group' }));
    db.insert('albums', makeAlbum({ id: OTHER, tripId: TRIP, ownerId: ALICE, visibility: 'group', name: 'Soirée' }));
    db.insert('planEvents', makeEvent({ id: EVENT, tripId: TRIP, ownerId: ALICE, visibility: 'group' }));
    // Le serveur date lui-même chaque écriture : la première relecture rapporte cette date.
    await settle();
    await settle();
    const kept = db.tableNames().map((name) => [name, useDbStore.getState()[name]] as const);
    // Chaque passage relit la dernière minute : tout ce qui précède revient, à l'identique.
    await settle();
    await settle();
    kept.forEach(([name, table]) => expect(useDbStore.getState()[name]).toBe(table));

    // Les champs dans un autre ordre, un champ vide en moins : toujours la même ligne.
    const online = server.tables.albums.get(ALBUM)!;
    const { cover_media_id: cover, ...rest } = Object.fromEntries(Object.entries(online).reverse());
    expect(cover).toBeNull();
    server.tables.albums.set(ALBUM, rest);
    await settle();
    kept.forEach(([name, table]) => expect(useDbStore.getState()[name]).toBe(table));

    // Une vraie nouveauté passe, et ne touche pas la voisine.
    const [album, other] = [db.get('albums', ALBUM), db.get('albums', OTHER)];
    server.tables.albums.set(ALBUM, { ...online, updated_at: '2030-06-01T00:00:00.000Z', synced_at: '2030-06-01T00:00:00.000Z' });
    await settle();
    expect(db.get('albums', ALBUM)).not.toBe(album);
    expect(db.get('albums', ALBUM)?.updatedAt).toBe('2030-06-01T00:00:00.000Z');
    expect(db.get('albums', OTHER)).toBe(other);
  });

  it('Alice renomme le voyage sans réseau pendant que Bruno le rejoint : Bruno reste dedans', async () => {
    await aliceSharesTrip();
    const code = await createInvite(TRIP, ALICE);
    const link = inviteLink(code, TRIP);
    const alice = snapshot();

    newPhone(LOCAL_B, 'Bruno');
    await signIn(BRUNO);
    await joinTripWithCode(link, BRUNO);

    restore(alice);
    server.offline = true;
    db.update('trips', TRIP, { name: 'Lisbonne 2027' });
    await settle();
    server.offline = false;
    await settle();
    expect(stored('trips', TRIP)?.name).toBe('Lisbonne 2027');
    expect(server.members.map((m) => m.user_id).sort()).toEqual([ALICE, BRUNO].sort());
    expect(db.get('trips', TRIP)?.memberIds).toEqual([ALICE, BRUNO]);
  });

  it('un message dit « en attente » jusqu’à ce qu’il soit vraiment parti ; une réaction ne l’y remet pas', async () => {
    mockIds.distinct = true;
    try {
      await aliceSharesTrip();
      const waiting = () => syncState.get().outbox.filter((entry) => entry.fresh).map((entry) => entry.id);
      server.offline = true;
      const message = await sendTextMessage(TRIP, ALICE, 'Rendez-vous à 8 h');
      expect(message.status).toBe('sent');
      expect(waiting()).toEqual([message.id]);
      await toggleMessageReaction(message.id, '👍', ALICE);
      await settle();
      expect(waiting()).toEqual([message.id]);

      server.offline = false;
      await settle();
      expect(server.tables.messages.has(message.id)).toBe(true);
      expect(syncState.get().outbox).toEqual([]);

      server.offline = true;
      await toggleMessageReaction(message.id, '❤️', ALICE);
      expect(syncState.get().outbox).toHaveLength(1);
      expect(waiting()).toEqual([]);
    } finally {
      mockIds.distinct = false;
    }
  });

  it('un lieu envoyé dans la discussion arrive avec sa fiche, qui s’ouvre sans rien avoir chargé', async () => {
    const cafe: Place = {
      id: 'osm:node/42', city: 'Lisbonne', name: 'Café du Chiado', kind: 'cafe', themes: [], latitude: 38.7107, longitude: -9.1421,
      durationMin: 45, price: null, priceNote: '', hours: '', description: '', address: 'Rua Garrett 120', escaleStars: null, bookingAdvised: false,
      source: 'osm', website: 'https://exemple.pt/', phone: '+351 000 000 000',
    };
    await aliceSharesTrip();
    const { id } = await sendPlaceToChat(TRIP, cafe, ALICE);
    await settle();
    expect(syncState.get().rejectedCount).toBe(0);
    const link = inviteLink(await createInvite(TRIP, ALICE), TRIP);
    // La base en ligne n'a rien lu de lisible, en voyage chiffré.
    if (SEALED) expect(JSON.stringify(server.tables.messages.get(id))).not.toContain('Chiado');

    newPhone(LOCAL_B, 'Bruno');
    await signIn(BRUNO);
    await joinTripWithCode(link, BRUNO);
    const { website: _website, phone: _phone, ...sheet } = cafe;
    expect(db.get('messages', id)).toMatchObject({ kind: 'attachment', attachment: { type: 'place', refId: 'osm:node/42', place: sheet } });
    expect(JSON.stringify(db.get('messages', id))).not.toMatch(/exemple\.pt|\+351/);
  });

  it('sans réseau, les changements attendent puis partent au retour du réseau', async () => {
    await aliceSharesTrip();
    server.offline = true;
    db.insert('expenses', groupExpense(ALICE, [ALICE], { id: 'e4000000-0000-4000-8000-000000000004', title: 'Café' }));
    await settle();
    expect(syncState.get().outbox).toHaveLength(1);
    expect(syncState.get().status).toBe('error');
    expect(server.tables.expenses.has('e4000000-0000-4000-8000-000000000004')).toBe(false);

    server.offline = false;
    await settle();
    expect(syncState.get().outbox).toEqual([]);
    expect(syncState.get().status).toBe('idle');
    expect(stored('expenses', 'e4000000-0000-4000-8000-000000000004')?.title).toBe('Café');
  });

  it('un participant retiré perd le voyage sur son téléphone ; un voyage supprimé disparaît chez tous', async () => {
    const alice = await aliceSharesTrip();
    const code = await createInvite(TRIP, ALICE);
    const link = inviteLink(code, TRIP);
    newPhone(LOCAL_B, 'Bruno');
    await signIn(BRUNO);
    await joinTripWithCode(link, BRUNO);
    const bruno = snapshot();

    restore(alice);
    await settle();
    db.update('trips', TRIP, { memberIds: [ALICE] });
    await settle();
    expect(server.members.map((m) => m.user_id)).toEqual([ALICE]);

    restore(bruno);
    await settle();
    expect(db.get('trips', TRIP)).toBeUndefined();
    expect(db.list('expenses')).toEqual([]);
    expect(syncState.isTripOnline(TRIP)).toBe(false);

    restore(alice);
    await settle();
    db.list('expenses', (row) => row.tripId === TRIP).forEach((row) => db.remove('expenses', row.id));
    db.remove('trips', TRIP);
    await settle();
    expect(server.tables.trips.size).toBe(0);
    expect(syncState.get().onlineTripIds).toEqual([]);
  });

  it('un changement refusé par le serveur ne bloque pas les suivants', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    await aliceSharesTrip();
    // Montant incohérent forcé : le serveur le refuse (contrainte), on l'abandonne.
    server.as = ((original) => (me: string) => {
      const remote = original(me);
      return {
        ...remote,
        async save(table, row) {
          if (row.id === 'e5000000-0000-4000-8000-000000000005') {
            const { RemoteFailure } = jest.requireActual<typeof import('./remote')>('./remote');
            throw new RemoteFailure('check constraint', '23514', 400);
          }
          return remote.save(table, row);
        },
      };
    })(server.as);
    setRemoteForTests(server.as(ALICE));
    db.insert('expenses', groupExpense(ALICE, [ALICE], { id: 'e5000000-0000-4000-8000-000000000005', title: 'Refusée' }));
    db.insert('expenses', groupExpense(ALICE, [ALICE], { id: 'e6000000-0000-4000-8000-000000000006', title: 'Acceptée' }));
    await settle();
    expect(syncState.get().outbox).toEqual([]);
    expect(syncState.get().rejectedCount).toBe(1);
    expect(stored('expenses', 'e6000000-0000-4000-8000-000000000006')?.title).toBe('Acceptée');
    expect(warn).toHaveBeenCalledWith('[sync] changement refusé', expect.anything(), expect.anything());
    warn.mockRestore();
  });
});

describe('argent : modifications en même temps', () => {
  const DINER = 'e1000000-0000-4000-8000-000000000001';

  /** Alice et Bruno ont tous deux le voyage et le « Dîner » (30 €, payé par Alice). */
  async function twoPhones(): Promise<{ alice: Device; bruno: Device }> {
    await aliceSharesTrip();
    const code = await createInvite(TRIP, ALICE);
    const link = inviteLink(code, TRIP);
    const aliceBefore = snapshot();
    newPhone(LOCAL_B, 'Bruno');
    await signIn(BRUNO);
    await joinTripWithCode(link, BRUNO);
    await settle();
    const bruno = snapshot();
    restore(aliceBefore);
    await settle();
    return { alice: snapshot(), bruno };
  }

  /** Nouveau montant du dîner (une seule part : celle d'Alice). */
  function resized(amountMinor: number): Partial<Expense> {
    const shares = db.get('expenses', DINER)!.shares;
    return { amountMinor, shares: [{ ...shares[0], amountMinor }] };
  }

  /** Ce que chaque téléphone affiche des comptes communs. */
  function commonAccounts() {
    const common = db.list('expenses').filter((row) => row.visibility === 'group');
    return {
      expenses: common
        .map((row) => ({ id: row.id, title: row.title, amountMinor: row.amountMinor, paidBy: row.paidBy }))
        .sort((a, b) => a.id.localeCompare(b.id)),
      balances: computeBalances(common, [ALICE, BRUNO], 'EUR'),
    };
  }

  it('la même dépense changée hors ligne des deux côtés : les deux téléphones finissent avec les mêmes comptes', async () => {
    let { alice, bruno } = await twoPhones();

    restore(alice);
    server.offline = true;
    db.update('expenses', DINER, resized(4000));
    await settle();
    alice = snapshot();

    restore(bruno);
    db.update('expenses', DINER, { title: 'Resto' });
    await settle(); // toujours sans réseau
    bruno = snapshot();

    // Le réseau revient : Alice envoie d'abord, Bruno ensuite. La dernière version arrivée gagne.
    server.offline = false;
    restore(alice);
    await settle();
    alice = snapshot();
    restore(bruno);
    await settle();
    const brunoView = commonAccounts();
    restore(alice);
    await settle();
    expect(commonAccounts()).toEqual(brunoView);
    expect(brunoView.expenses.find((row) => row.id === DINER)?.title).toBe('Resto');
    expect(syncState.get().outbox).toEqual([]);
  });

  it('un téléphone à l’heure fausse (en avance) reçoit quand même les corrections des autres', async () => {
    let { alice, bruno } = await twoPhones();

    // Bruno corrige le titre ; son téléphone a une heure d'avance sur tout le monde (ici : très en avance).
    restore(bruno);
    db.update('expenses', DINER, { title: 'Dîner (Bruno)' });
    await settle();
    bruno = snapshot();
    (bruno.tables.expenses as Record<ID, Expense>)[DINER] = {
      ...(bruno.tables.expenses as Record<ID, Expense>)[DINER],
      updatedAt: '2099-01-01T00:00:00.000Z',
    };

    // Alice corrige ensuite le montant.
    restore(alice);
    await settle();
    db.update('expenses', DINER, resized(4500));
    await settle();
    alice = snapshot();

    restore(bruno);
    await settle();
    expect(db.get('expenses', DINER)?.amountMinor).toBe(4500);
    const brunoView = commonAccounts();
    restore(alice);
    expect(commonAccounts()).toEqual(brunoView);
  });

  it('une dépense supprimée d’un côté et corrigée de l’autre : les deux téléphones finissent pareil', async () => {
    let { alice, bruno } = await twoPhones();

    restore(alice);
    server.offline = true;
    db.remove('expenses', DINER);
    await settle();
    alice = snapshot();

    restore(bruno);
    db.update('expenses', DINER, { title: 'Dîner corrigé' });
    await settle();
    bruno = snapshot();

    server.offline = false;
    restore(alice);
    await settle();
    alice = snapshot();
    restore(bruno);
    await settle();
    bruno = snapshot();
    restore(alice);
    await settle();
    const aliceView = commonAccounts();
    restore(bruno);
    await settle();
    expect(commonAccounts()).toEqual(aliceView);
  });

  it('deux dépenses ajoutées en même temps hors ligne : aucune ne se perd, mêmes soldes partout', async () => {
    let { alice, bruno } = await twoPhones();
    server.offline = true;

    restore(alice);
    db.insert('expenses', groupExpense(ALICE, [ALICE, BRUNO], { id: 'e5000000-0000-4000-8000-000000000005', title: 'Essence' }));
    await settle();
    alice = snapshot();

    restore(bruno);
    db.insert('expenses', groupExpense(BRUNO, [ALICE, BRUNO], { id: 'e6000000-0000-4000-8000-000000000006', title: 'Péage' }));
    await settle();
    bruno = snapshot();

    server.offline = false;
    restore(alice);
    await settle();
    alice = snapshot();
    restore(bruno);
    await settle();
    const brunoView = commonAccounts();
    restore(alice);
    await settle();
    expect(commonAccounts()).toEqual(brunoView);
    expect(brunoView.expenses.map((row) => row.title).sort()).toEqual(['Dîner', 'Essence', 'Péage']);
    // Dîner 30 € payé par Alice pour elle seule ; Essence 30 € par Alice et Péage 30 € par Bruno, partagés : quittes.
    expect(brunoView.balances).toEqual({ [ALICE]: 0, [BRUNO]: 0 });
  });
});

describe('cartes postales, films souvenirs et fiche privée', () => {
  const AT = '2026-12-16T10:00:00.000Z';
  const GROUP_ALBUM = '66666666-0000-4000-8000-000000000011';
  const PRIVATE_ALBUM = '66666666-0000-4000-8000-000000000012';
  const BEACH = '77777777-0000-4000-8000-000000000011';
  const SECRET = '77777777-0000-4000-8000-000000000012';
  const CARD = '88888888-0000-4000-8000-000000000001';
  const PRIVATE_CARD = '88888888-0000-4000-8000-000000000002';
  const FILM = '99999999-0000-4000-8000-000000000001';
  const PRIVATE_FILM = '99999999-0000-4000-8000-000000000002';

  const photo = (id: ID, albumId: ID, file: string): MediaItem => ({
    id,
    createdAt: AT,
    updatedAt: AT,
    tripId: TRIP,
    albumId,
    kind: 'photo',
    file,
    thumbnailFile: null,
    width: 100,
    height: 80,
    durationMs: null,
    sizeBytes: 1234,
    authorId: ALICE,
    takenAt: AT,
    favoriteBy: [],
  });

  function card(id: ID, visibility: Postcard['visibility'], copy: string, front: string): Postcard {
    const design = createBlankDesign();
    const [first, ...rest] = design.front.photos;
    return {
      id,
      createdAt: AT,
      updatedAt: AT,
      tripId: TRIP,
      title: id === CARD ? 'Bises de Lisbonne' : 'Pour moi',
      design: { ...design, front: { ...design.front, photos: [{ ...first, photo: { file: copy, width: 100, height: 80 } }, ...rest] } },
      frontFile: front,
      backFile: null,
      sends: [],
      ownerId: ALICE,
      visibility,
      sharedWith: [],
    };
  }

  function film(id: ID, visibility: Montage['visibility'], resultFile: string | null): Montage {
    return {
      id,
      createdAt: AT,
      updatedAt: AT,
      tripId: TRIP,
      title: id === FILM ? 'Notre semaine' : 'Brouillon perso',
      mediaIds: [BEACH, SECRET],
      format: '9:16',
      intro: '',
      status: resultFile ? 'done' : 'draft',
      exportedAt: null,
      exportAlbumName: null,
      resultFile,
      resultThumbnailFile: null,
      resultDurationMs: resultFile ? 15000 : null,
      edit: {
        ...DEFAULT_MONTAGE_EDIT,
        clips: {
          [BEACH]: { transition: 'fade', caption: 'Plage', durationMs: 3000 },
          [SECRET]: { transition: null, caption: 'Chez le médecin', durationMs: null },
        },
      },
      ownerId: ALICE,
      visibility,
      sharedWith: [],
    };
  }

  it('la carte et le film partagés arrivent chez Bruno avec leurs fichiers ; le privé et la légende d’une photo privée restent chez Alice', async () => {
    newPhone(LOCAL_A, 'Alice');
    db.insert('trips', makeTrip({ id: TRIP, name: 'Lisbonne', memberIds: [LOCAL_A], createdBy: LOCAL_A }));
    await signIn(ALICE);
    server.phoneFiles[ALICE] = new Set([
      'media/plage.jpg',
      'media/secret.jpg',
      'postcards/copie.jpg',
      'postcards/recto.jpg',
      'postcards/prive.jpg',
      'postcards/prive-recto.jpg',
      'montages/film.mp4',
      'montages/perso.mp4',
    ]);
    db.insert('albums', makeAlbum({ id: GROUP_ALBUM, tripId: TRIP, ownerId: ALICE, visibility: 'group' }));
    db.insert('albums', makeAlbum({ id: PRIVATE_ALBUM, tripId: TRIP, ownerId: ALICE, visibility: 'private', name: 'Perso' }));
    db.insert('media', photo(BEACH, GROUP_ALBUM, 'media/plage.jpg'));
    db.insert('media', photo(SECRET, PRIVATE_ALBUM, 'media/secret.jpg'));
    db.insert('postcards', card(CARD, 'group', 'postcards/copie.jpg', 'postcards/recto.jpg'));
    db.insert('postcards', card(PRIVATE_CARD, 'private', 'postcards/prive.jpg', 'postcards/prive-recto.jpg'));
    db.insert('montages', film(FILM, 'group', 'montages/film.mp4'));
    db.insert('montages', film(PRIVATE_FILM, 'private', 'montages/perso.mp4'));
    await shareTripOnline(TRIP, ALICE);
    await settle();
    await settle();
    expect(syncState.get().outbox).toEqual([]);
    expect(syncState.get().rejectedCount).toBe(0);
    // En ligne, le film n'emporte pas ses légendes : elles sont à part, une ligne par média.
    expect(server.tables.montages.get(FILM)?.edit).not.toHaveProperty('clips');
    expect(server.tables.montage_clips.size).toBe(4);
    const code = await createInvite(TRIP, ALICE);
    const link = inviteLink(code, TRIP);
    const alice = snapshot();

    newPhone(LOCAL_B, 'Bruno');
    await signIn(BRUNO);
    await joinTripWithCode(link, BRUNO);
    await settle();
    expect(db.list('postcards').map((row) => row.id)).toEqual([CARD]);
    expect(db.get('postcards', CARD)?.design.front.photos[0].photo?.file).toBe('postcards/copie.jpg');
    expect(db.list('montages').map((row) => row.id)).toEqual([FILM]);
    const received = db.get('montages', FILM) as Montage;
    expect(received.mediaIds).toEqual([BEACH, SECRET]);
    // La légende de la photo privée d'Alice ne quitte jamais son téléphone.
    expect(received.edit?.clips).toEqual({ [BEACH]: { transition: 'fade', caption: 'Plage', durationMs: 3000 } });
    expect([...(server.phoneFiles[BRUNO] ?? [])].sort()).toEqual([
      'media/plage.jpg',
      'montages/film.mp4',
      'postcards/copie.jpg',
      'postcards/recto.jpg',
    ]);
    // Le téléphone de Bruno ne renvoie rien de ce qu'il a reçu.
    expect(syncState.get().outbox).toEqual([]);
    const bruno = snapshot();

    // Alice change la légende et retire la photo privée du film, puis supprime la carte.
    restore(alice);
    const mine = db.get('montages', FILM) as Montage;
    db.update('montages', FILM, {
      mediaIds: [BEACH],
      edit: { ...mine.edit!, clips: { [BEACH]: { transition: 'fade', caption: 'Plage du Guincho', durationMs: 3000 } } },
    });
    db.remove('postcards', CARD);
    await settle();
    expect(syncState.get().rejectedCount).toBe(0);
    expect([...server.tables.montage_clips.keys()].filter((key) => key.startsWith(FILM))).toEqual([`${FILM}/${BEACH}`]);

    restore(bruno);
    await settle();
    expect(db.list('postcards')).toEqual([]);
    expect(db.get('montages', FILM)?.edit?.clips?.[BEACH]?.caption).toBe('Plage du Guincho');
  });

  it('Bruno ne peut ni modifier le film d’Alice ni y écrire une légende', async () => {
    newPhone(LOCAL_A, 'Alice');
    db.insert('trips', makeTrip({ id: TRIP, name: 'Lisbonne', memberIds: [LOCAL_A], createdBy: LOCAL_A }));
    await signIn(ALICE);
    db.insert('albums', makeAlbum({ id: GROUP_ALBUM, tripId: TRIP, ownerId: ALICE, visibility: 'group' }));
    db.insert('media', photo(BEACH, GROUP_ALBUM, 'media/plage.jpg'));
    db.insert('montages', { ...film(FILM, 'group', null), mediaIds: [BEACH] });
    await shareTripOnline(TRIP, ALICE);
    await settle();
    const code = await createInvite(TRIP, ALICE);
    const link = inviteLink(code, TRIP);

    newPhone(LOCAL_B, 'Bruno');
    await signIn(BRUNO);
    await joinTripWithCode(link, BRUNO);
    await settle();
    const remote = server.as(BRUNO);
    await expect(remote.save('montages', { ...server.tables.montages.get(FILM)!, title: 'Piraté' })).rejects.toMatchObject({ code: '42501' });
    await expect(
      remote.replaceMontageClips(FILM, [
        { montage_id: FILM, media_id: BEACH, trip_id: TRIP, owner_id: BRUNO, transition: null, caption: 'Moqueur', duration_ms: null },
      ]),
    ).rejects.toMatchObject({ code: '42501' });
    expect(stored('montage_clips', `${FILM}/${BEACH}`)?.caption).toBe('Plage');
  });

  it('la fiche privée suit la personne sur son 2e téléphone et reste invisible pour les autres', async () => {
    const profile = (id: ID, userId: ID, updatedAt: string, homeLabel: string): UserProfile => ({
      id,
      createdAt: updatedAt,
      updatedAt,
      userId,
      homeCurrency: 'EUR',
      themes: ['museums'],
      homeLabel,
      homeLatitude: 48.85,
      homeLongitude: 2.35,
      carConsumptionL100: 6.5,
      fuelPriceMinor: 189,
      airportAccessOff: false,
    });
    const FIRST = 'aaaa0000-0000-4000-8000-000000000001';
    const SECOND = 'aaaa0000-0000-4000-8000-000000000002';

    // Téléphone 1 : fiche remplie AVANT la connexion, elle part quand même.
    newPhone(LOCAL_A, 'Alice');
    db.insert('profiles', profile(FIRST, LOCAL_A, '2026-12-16T10:00:00.000Z', 'Maison'));
    await signIn(ALICE);
    expect(stored('profiles', FIRST)).toMatchObject({ user_id: ALICE, home_label: 'Maison' });

    const { recoveryCode } = syncState.get();

    // Téléphone 2 : une autre fiche, plus récente, d'un autre identifiant. Le serveur n'en garde qu'une.
    newPhone('a0000000-0000-4000-8000-0000000000aa', 'Alice');
    db.insert('profiles', profile(SECOND, 'a0000000-0000-4000-8000-0000000000aa', '2026-12-16T12:00:00.000Z', 'Bureau'));
    await signIn(ALICE);
    if (SEALED) await enterRecoveryCode(recoveryCode ?? '');
    await settle();
    expect(server.tables.profiles.size).toBe(1);
    expect(stored('profiles', FIRST)).toMatchObject({ home_label: 'Bureau' });
    expect(db.list('profiles').map((row) => [row.id, row.userId, row.homeLabel])).toEqual([[FIRST, ALICE, 'Bureau']]);
    expect(syncState.get().outbox).toEqual([]);

    // Bruno, connecté, ne lit pas la fiche d'Alice.
    newPhone(LOCAL_B, 'Bruno');
    await signIn(BRUNO);
    expect(db.list('profiles')).toEqual([]);
    expect(await server.as(BRUNO).selectWhere('profiles', 'user_id', [ALICE])).toEqual([]);
  });

  it('mes budgets suivent sur mon 2e téléphone, sous scellé seulement ; un effacement aussi, et celui d’un voyage d’ici reste', async () => {
    const budget = (maxMinor: number) => ({ minMinor: null, maxMinor });
    const mine = () => db.list('profiles')[0]?.tripBudgets;
    const HERE = '77777777-0000-4000-8000-0000000000e1';
    const PHONE_2 = 'a0000000-0000-4000-8000-0000000000aa';
    mockIds.distinct = true;

    // Avant la connexion, puis voyage mis en ligne.
    newPhone(LOCAL_A, 'Alice');
    db.insert('trips', makeTrip({ id: TRIP, memberIds: [LOCAL_A], createdBy: LOCAL_A }));
    await setMyBudget(TRIP, budget(60000), LOCAL_A);
    await signIn(ALICE);
    await shareTripOnline(TRIP, ALICE);
    await settle();
    expect(mine()).toEqual({ [TRIP]: budget(60000) });
    const line = JSON.stringify([...server.tables.profiles.values(), ...server.tables.trip_interests.values()]);
    expect(line).not.toContain('60000');
    const first = snapshot();

    // Second téléphone : il avait déjà un budget pour un voyage qui n'existe que chez lui.
    newPhone(PHONE_2, 'Alice');
    db.insert('trips', makeTrip({ id: HERE, memberIds: [PHONE_2], createdBy: PHONE_2 }));
    await setMyBudget(HERE, budget(20000), PHONE_2);
    await signIn(ALICE);
    if (SEALED) await enterRecoveryCode(first.sync.recoveryCode ?? '');
    await settle();
    expect(db.list('profiles')).toHaveLength(1);
    // Base pas encore chiffrée : les budgets ne quittent pas le téléphone.
    expect(mine()).toEqual(SEALED ? { [TRIP]: budget(60000), [HERE]: budget(20000) } : { [HERE]: budget(20000) });
    const second = snapshot();

    // Le premier efface le sien : l'autre l'apprend, et garde celui du voyage que lui seul connaît.
    restore(first);
    await settle();
    await setMyBudget(TRIP, { minMinor: null, maxMinor: null }, ALICE);
    await settle();
    restore(second);
    await settle();
    expect(mine()).toEqual({ [HERE]: budget(20000) });
  });

  it('une fiche envoyée par une version de l’app qui ignore les budgets ne les efface pas', async () => {
    newPhone(LOCAL_A, 'Alice');
    db.insert('trips', makeTrip({ id: TRIP, memberIds: [LOCAL_A], createdBy: LOCAL_A }));
    await setMyBudget(TRIP, { minMinor: null, maxMinor: 60000 }, LOCAL_A);
    await signIn(ALICE);
    await shareTripOnline(TRIP, ALICE);
    await settle();
    const [{ tripBudgets, ...before }] = db.list('profiles');
    expect(tripBudgets).toEqual({ [TRIP]: { minMinor: null, maxMinor: 60000 } });
    await sealedRemote(server.as(ALICE), vault).save('profiles', toRemoteRow('profiles', { ...before, themes: ['art'], updatedAt: '2030-01-01T00:00:00.000Z' }));
    await settle();
    expect(db.list('profiles')).toEqual([expect.objectContaining({ themes: ['art'], tripBudgets })]);
  });
});

describe('sécurité : invitations, partage retiré, fichiers', () => {
  const AT = '2026-12-16T10:00:00.000Z';
  const ALBUM = '66666666-0000-4000-8000-0000000000b1';
  const PHOTO = '77777777-0000-4000-8000-0000000000b1';
  const TICKET = '33333333-0000-4000-8000-0000000000b1';
  const photo = (id: ID, authorId: ID, file: string): MediaItem => ({
    id,
    createdAt: AT,
    updatedAt: AT,
    tripId: TRIP,
    albumId: ALBUM,
    kind: 'photo',
    file,
    thumbnailFile: null,
    width: 100,
    height: 80,
    durationMs: null,
    sizeBytes: 1234,
    authorId,
    takenAt: AT,
    favoriteBy: [],
  });
  const ticket = (id: ID, ownerId: ID, file: string): Ticket => ({
    id,
    createdAt: AT,
    updatedAt: AT,
    tripId: TRIP,
    type: 'train',
    title: file,
    file,
    fileKind: 'pdf',
    fileName: 'billet.pdf',
    barcode: null,
    startsAt: null,
    timezone: null,
    location: '',
    reference: '',
    seat: '',
    passengerName: '',
    notes: '',
    planEventId: null,
    ownerId,
    visibility: 'group',
    sharedWith: [],
  });

  /** Alice partage le voyage, Bruno le rejoint : un état par téléphone. */
  async function twoPhones(): Promise<{ alice: Device; bruno: Device; code: string }> {
    await aliceSharesTrip();
    const code = await createInvite(TRIP, ALICE);
    const link = inviteLink(code, TRIP);
    const alice = snapshot();
    newPhone(LOCAL_B, 'Bruno');
    await signIn(BRUNO);
    await joinTripWithCode(link, BRUNO);
    await settle();
    return { alice, bruno: snapshot(), code };
  }

  it('le code vient du serveur ; un mauvais code ne dit rien, dix de suite font patienter', async () => {
    await aliceSharesTrip();
    const code = await createInvite(TRIP, ALICE);
    const link = inviteLink(code, TRIP);
    expect(server.invites).toEqual([expect.objectContaining({ code, trip_id: TRIP, created_by: ALICE })]);

    newPhone(LOCAL_B, 'Bruno');
    await signIn(BRUNO);
    await expectError(joinTripWithCode('ZZZZ2345', BRUNO), 'not-found');
    // Un code expiré répond exactement comme un code inconnu.
    server.invites[0].expired = true;
    await expectError(previewInvite(link, BRUNO), 'not-found');
    await expectError(joinTripWithCode(link, BRUNO), 'not-found');
    server.invites[0].expired = false;
    for (let attempt = 0; attempt < 7; attempt += 1) await expectError(previewInvite('ZZZZ2345', BRUNO), 'not-found');
    // 10 mauvais codes : même le bon est refusé pendant une heure.
    await expect(previewInvite(link, BRUNO)).rejects.toMatchObject({ code: 'forbidden', message: expect.stringContaining('too-many') });
    await expect(joinTripWithCode(link, BRUNO)).rejects.toMatchObject({ code: 'forbidden', message: expect.stringContaining('too-many') });
    expect(server.members.map((m) => m.user_id)).toEqual([ALICE]);
  });

  it('personne n’entre sans invitation ; retirer quelqu’un annule le code', async () => {
    const { alice, bruno, code } = await twoPhones();

    // Alice ajoute Léa « à la main » sur son téléphone : le serveur n'en sait rien, Léa n'entre pas.
    restore(alice);
    await settle();
    db.insert('users', person(LEA, 'Léa'));
    db.update('trips', TRIP, { memberIds: [ALICE, BRUNO, LEA] });
    await settle();
    expect(server.members.map((m) => m.user_id).sort()).toEqual([ALICE, BRUNO].sort());

    // Alice retire Bruno : l'ancien code (qu'il connaît) ne marche plus, un nouveau est fabriqué.
    db.update('trips', TRIP, { memberIds: [ALICE] });
    await settle();
    expect(server.invites).toEqual([]);
    const fresh = await createInvite(TRIP, ALICE);
    expect(fresh).not.toBe(code);

    restore(bruno);
    await settle();
    expect(db.get('trips', TRIP)).toBeUndefined();
    await expectError(joinTripWithCode(inviteLink(code, TRIP), BRUNO), 'not-found');
    await expectError(createInvite(TRIP, BRUNO), 'not-found');
  });

  it('un album retiré du partage disparaît chez Bruno avec ses photos ; repartagé, il revient et reste', async () => {
    const { alice, bruno } = await twoPhones();
    const dropped = jest.spyOn(filesModule, 'deleteFile').mockResolvedValue(undefined);

    restore(alice);
    await settle();
    server.phoneFiles[ALICE] = new Set(['media/plage.jpg']);
    db.insert('albums', makeAlbum({ id: ALBUM, tripId: TRIP, ownerId: ALICE, visibility: 'group' }));
    db.insert('media', photo(PHOTO, ALICE, 'media/plage.jpg'));
    await settle();
    const aliceWithAlbum = snapshot();

    restore(bruno);
    await settle();
    expect(db.get('albums', ALBUM)).toBeDefined();
    expect(db.get('media', PHOTO)).toBeDefined();
    expect(server.phoneFiles[BRUNO]?.has('media/plage.jpg')).toBe(true);
    const brunoWithAlbum = snapshot();

    restore(aliceWithAlbum);
    db.update('albums', ALBUM, { visibility: 'private' });
    await settle();
    const alicePrivate = snapshot();

    // Bruno : l'album, la photo ET la copie du fichier sur son téléphone s'en vont.
    restore(brunoWithAlbum);
    await settle();
    expect(db.get('albums', ALBUM)).toBeUndefined();
    expect(db.get('media', PHOTO)).toBeUndefined();
    expect(dropped).toHaveBeenCalledWith('media/plage.jpg');
    const brunoWithout = snapshot();

    restore(alicePrivate);
    db.update('albums', ALBUM, { visibility: 'group' });
    await settle();

    // Repartagé : tout revient, et reste là aux passages suivants (la trace n'est pas rejouée).
    restore(brunoWithout);
    await settle();
    expect(db.get('albums', ALBUM)).toBeDefined();
    expect(db.get('media', PHOTO)).toBeDefined();
    await settle();
    await settle();
    expect(db.get('albums', ALBUM)).toBeDefined();
    expect(db.get('media', PHOTO)).toBeDefined();
    dropped.mockRestore();
  });

  it('Bruno ne peut ni écraser le fichier d’Alice, ni le citer dans une de ses lignes', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { alice, bruno } = await twoPhones();
    restore(alice);
    await settle();
    server.phoneFiles[ALICE] = new Set(['tickets/alice.pdf']);
    db.insert('tickets', ticket(TICKET, ALICE, 'tickets/alice.pdf'));
    await settle();
    expect(server.files.get(`${TRIP}/tickets/alice.pdf`)).toBe(ALICE);

    restore(bruno);
    await settle();
    // Dépôt direct par-dessus : refusé. Dossier interdit (« Mes papiers ») : refusé aussi.
    const remote = server.as(BRUNO);
    await expect(remote.uploadFile(`${TRIP}/tickets/alice.pdf`, 'tickets/alice.pdf', 'application/pdf')).rejects.toMatchObject({ status: 403 });
    server.phoneFiles[BRUNO]?.add('papers/passeport.jpg');
    await expect(remote.uploadFile(`${TRIP}/papers/passeport.jpg`, 'papers/passeport.jpg', 'image/jpeg')).rejects.toMatchObject({ status: 403 });
    expect(server.files.get(`${TRIP}/tickets/alice.pdf`)).toBe(ALICE);

    // Un billet de Bruno qui cite le fichier d'Alice : la ligne est refusée, le fichier reste à Alice.
    db.insert('tickets', ticket('33333333-0000-4000-8000-0000000000b2', BRUNO, 'tickets/alice.pdf'));
    await settle();
    expect(server.tables.tickets.has('33333333-0000-4000-8000-0000000000b2')).toBe(false);
    expect(syncState.get().rejectedCount).toBe(1);
    expect(server.files.get(`${TRIP}/tickets/alice.pdf`)).toBe(ALICE);
    warn.mockRestore();
  });

  it('seul l’auteur dépose son fichier : une photo « de Bruno » ne part pas du téléphone d’Alice', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { alice } = await twoPhones();
    restore(alice);
    await settle();
    server.phoneFiles[ALICE] = new Set(['media/plage.jpg']);
    db.insert('albums', makeAlbum({ id: ALBUM, tripId: TRIP, ownerId: ALICE, visibility: 'group' }));
    db.insert('media', photo(PHOTO, BRUNO, 'media/plage.jpg'));
    await settle();
    // La photo est « de Bruno » : le téléphone d'Alice ne dépose pas son fichier à sa place.
    expect(server.files.has(`${TRIP}/media/plage.jpg`)).toBe(false);
    warn.mockRestore();
  });

  it('un fichier que plus rien ne cite est effacé du serveur au ménage quotidien', async () => {
    await aliceSharesTrip();
    server.phoneFiles[ALICE] = new Set(['tickets/billet.pdf', 'tickets/garde.pdf']);
    db.insert('tickets', ticket(TICKET, ALICE, 'tickets/billet.pdf'));
    db.insert('tickets', ticket('33333333-0000-4000-8000-0000000000b3', ALICE, 'tickets/garde.pdf'));
    await settle();
    expect(server.files.size).toBe(2);

    db.remove('tickets', TICKET);
    await settle();
    // Le ménage a déjà eu lieu aujourd'hui : le fichier attend.
    expect(server.files.size).toBe(2);
    syncState.set({ lastFileSweepAt: '2026-01-01T00:00:00.000Z' });
    await settle();
    expect([...server.files.keys()]).toEqual([`${TRIP}/tickets/garde.pdf`]);
    expect(server.removedFiles).toEqual([`${TRIP}/tickets/billet.pdf`]);
    expect(syncState.get().uploadedFiles).toEqual([`${TRIP}/tickets/garde.pdf`]);
  });

  it('une erreur de l’app sur un changement ne bloque pas la file pour toujours', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    await aliceSharesTrip();
    server.as = ((original) => (me: string) => {
      const remote = original(me);
      return {
        ...remote,
        async save(table, row) {
          if (row.id === 'e7000000-0000-4000-8000-000000000007') throw new TypeError('ligne illisible');
          return remote.save(table, row);
        },
      };
    })(server.as);
    setRemoteForTests(server.as(ALICE));
    db.insert('expenses', groupExpense(ALICE, [ALICE], { id: 'e7000000-0000-4000-8000-000000000007', title: 'Cassée' }));
    db.insert('expenses', groupExpense(ALICE, [ALICE], { id: 'e8000000-0000-4000-8000-000000000008', title: 'Suivante' }));
    await syncNow();
    await syncNow();
    expect(syncState.get().outbox.length).toBeGreaterThan(0);
    await syncNow();
    await syncNow();
    expect(syncState.get().outbox).toEqual([]);
    expect(stored('expenses', 'e8000000-0000-4000-8000-000000000008')?.title).toBe('Suivante');
    warn.mockRestore();
  });
});

describe('connexion par le lien de l’e-mail (version web)', () => {
  afterEach(() => {
    setPendingLinkForTests(null);
    jest.restoreAllMocks();
  });

  /** Faux service de connexion : `getUser` dit à qui est le lien, `setSession` l'adopte. */
  function fakeAuth(result: { user?: { id: string; email: string }; status?: number }) {
    const answer = async () => ({
      data: { user: result.user ?? null, session: null },
      error: result.status ? { status: result.status, message: 'bad' } : null,
    });
    const getUser = jest.fn(answer);
    const setSession = jest.fn(answer);
    const signOut = jest.fn(async () => ({ error: null }));
    jest
      .spyOn(clientModule, 'supabaseClient')
      .mockReturnValue({ auth: { getUser, setSession, signOut } } as unknown as ReturnType<typeof clientModule.supabaseClient>);
    return { getUser, setSession, signOut };
  }

  const askedHere = (email: string) => syncState.set({ pendingLogin: { email, at: new Date().toISOString() } });

  it('relie le téléphone au compte, une fois l’accueil fait', async () => {
    const { setSession } = fakeAuth({ user: { id: ALICE, email: 'Alice@Example.com' } });
    db.reset();
    session.reset();
    syncState.reset();
    setPendingLinkForTests({ kind: 'session', accessToken: 'a', refreshToken: 'r' });
    // Pas encore d'accueil : on attend, le lien reste en attente.
    expect(await completeLinkSignIn()).toBe('waiting');
    expect(setSession).not.toHaveBeenCalled();

    newPhone(LOCAL_A, 'Alice');
    askedHere('alice@example.com');
    setRemoteForTests(server.as(ALICE));
    expect(await completeLinkSignIn()).toBe('linked');
    expect(setSession).toHaveBeenCalledWith({ access_token: 'a', refresh_token: 'r' });
    expect(syncState.get().accountUserId).toBe(ALICE);
    expect(syncState.get().accountEmail).toBe('alice@example.com');
    expect(syncState.get().pendingLogin).toBeNull();
    expect(session.get().deviceUserId).toBe(ALICE);
    // Traité une seule fois.
    expect(await completeLinkSignIn()).toBe('none');
    await settle();
  });

  it('signale un lien trop vieux sans rien changer', async () => {
    const { getUser, setSession } = fakeAuth({ status: 403 });
    newPhone(LOCAL_A, 'Alice');
    setPendingLinkForTests({ kind: 'error', code: 'otp_expired' });
    expect(await completeLinkSignIn()).toBe('expired');
    setPendingLinkForTests({ kind: 'session', accessToken: 'a', refreshToken: 'r' });
    expect(await completeLinkSignIn()).toBe('expired');
    expect(getUser).toHaveBeenCalledTimes(1);
    expect(setSession).not.toHaveBeenCalled();
    expect(syncState.get().accountUserId).toBeNull();
    expect(session.get().deviceUserId).toBe(LOCAL_A);
  });

  it('un lien que ce navigateur n’a pas demandé (compte d’un autre) n’est jamais adopté sans accord', async () => {
    const { setSession } = fakeAuth({ user: { id: BRUNO, email: 'pirate@example.com' } });
    newPhone(LOCAL_A, 'Alice');
    // Alice a demandé un e-mail pour SON adresse ; le lien reçu connecte à un autre compte.
    askedHere('alice@example.com');
    setPendingLinkForTests({ kind: 'session', accessToken: 'a', refreshToken: 'r' });
    expect(await completeLinkSignIn()).toBe('refused');
    expect(setSession).not.toHaveBeenCalled();
    expect(syncState.get().accountUserId).toBeNull();
    expect(session.get().deviceUserId).toBe(LOCAL_A);

    // On lui montre l'adresse : elle refuse.
    const ask = jest.fn(() => false);
    setPendingLinkForTests({ kind: 'session', accessToken: 'a', refreshToken: 'r' });
    expect(await completeLinkSignIn(ask)).toBe('refused');
    expect(ask).toHaveBeenCalledWith('pirate@example.com');
    expect(setSession).not.toHaveBeenCalled();
  });

  it('avec l’accord de la personne, un lien ouvert dans un autre navigateur connecte quand même', async () => {
    const { setSession } = fakeAuth({ user: { id: ALICE, email: 'alice@example.com' } });
    newPhone(LOCAL_A, 'Alice');
    setRemoteForTests(server.as(ALICE));
    setPendingLinkForTests({ kind: 'session', accessToken: 'a', refreshToken: 'r' });
    expect(await completeLinkSignIn(() => true)).toBe('linked');
    expect(setSession).toHaveBeenCalledTimes(1);
    expect(syncState.get().accountUserId).toBe(ALICE);
    await settle();
  });

  it('un téléphone déjà relié à un compte n’adopte jamais la session d’un autre', async () => {
    await aliceSharesTrip();
    const { setSession } = fakeAuth({ user: { id: BRUNO, email: 'bruno@example.com' } });
    askedHere('bruno@example.com');
    setPendingLinkForTests({ kind: 'session', accessToken: 'a', refreshToken: 'r' });
    expect(await completeLinkSignIn(() => true)).toBe('other');
    expect(setSession).not.toHaveBeenCalled();
    expect(syncState.get().accountUserId).toBe(ALICE);
  });
});

describe('session du compte', () => {
  it('si la session n’est plus celle du compte relié, rien ne part et l’app repasse hors compte', async () => {
    await aliceSharesTrip();
    // La session enregistrée est devenue celle de Bruno (ou a disparu) : Alice ne synchronise plus.
    setRemoteForTests(server.as(BRUNO));
    db.insert('expenses', groupExpense(ALICE, [ALICE], { id: 'e9000000-0000-4000-8000-000000000009', title: 'Après' }));
    await settle();
    expect(server.tables.expenses.has('e9000000-0000-4000-8000-000000000009')).toBe(false);
    expect(syncState.get().accountUserId).toBeNull();
    expect(syncState.get().status).toBe('off');
    // Le changement attend : il partira quand Alice se reconnectera.
    expect(syncState.get().outbox.length).toBe(1);
  });
});

describe('excursion guidée, avec la base en ligne ACTUELLE', () => {
  const EXCURSION = 'e7000000-0000-4000-8000-000000000007';
  const details = { kind: 'safari' as const, provider: 'Essai Savane', startTime: '09:00', bring: ['eau', 'jumelles'], notes: 'Essai de note' };

  it('n’envoie qu’un type et des colonnes que la base connaît, et revient à l’identique sur l’autre téléphone', async () => {
    const alice = await aliceSharesTrip();
    const code = await createInvite(TRIP, ALICE);
    const link = inviteLink(code, TRIP);
    db.insert(
      'planEvents',
      makeEvent({
        id: EXCURSION,
        tripId: TRIP,
        ownerId: ALICE,
        visibility: 'group',
        type: 'activity',
        title: 'Essai safari',
        startsAt: '2027-05-13T06:30:00.000Z',
        endsAt: '2027-05-13T15:00:00.000Z',
        location: 'Parking Essai',
        notes: writeExcursionNotes(details),
      }),
    );
    await settle();
    expect(alice).toBeDefined();

    // Le schéma de la base, tel qu'il est dans le dépôt : liste fermée des types, colonnes de `plan_events`.
    const schema = fs.readFileSync(path.resolve(__dirname, '../../../supabase/schema.sql'), 'utf8');
    const types = /create type plan_event_type as enum\s*\(([^)]*)\)/.exec(schema)?.[1] ?? '';
    const table = /create table plan_events \(([\s\S]*?)\n\);/.exec(schema)?.[1] ?? '';
    const columns = new Set(Array.from(table.matchAll(/^ {2}([a-z_]+)\s/gm), (match) => match[1]));
    const sent = stored('plan_events', EXCURSION);
    expect(types).not.toContain('excursion');
    expect(types).toContain(`'${sent?.type}'`);
    expect(columns.size).toBeGreaterThan(15);
    expect(Object.keys(sent ?? {}).filter((key) => key !== 'synced_at' && !columns.has(key))).toEqual([]);

    newPhone(LOCAL_B, 'Bruno');
    await signIn(BRUNO);
    await joinTripWithCode(link, BRUNO);
    await settle();
    const received = db.get('planEvents', EXCURSION);
    expect(received).toMatchObject({ type: 'activity', location: 'Parking Essai', startsAt: '2027-05-13T06:30:00.000Z', endsAt: '2027-05-13T15:00:00.000Z' });
    expect(received && readExcursion(received)).toEqual(details);
    // Une ancienne version affiche les notes telles quelles : du texte lisible.
    expect(received?.notes).toContain('Prestataire : Essai Savane');
  });
});
