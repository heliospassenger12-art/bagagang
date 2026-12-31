/**
 * Chiffrement de bout en bout, de téléphone à téléphone : ce que le serveur voit, ce qu'il ne peut pas
 * faire (modifier, recopier, revenir en clair), et comment on retrouve ses voyages.
 */
import { db, useDbStore, type TableState } from '@/data/db';
import { session, type SessionState } from '@/data/session';
import { syncState, type SyncState } from '@/data/syncState';
import { PLAIN_LOOK, writeAvatar } from '@/domain/avatar/options';
import { readInviteCard, writeInviteCard } from '@/domain/inviteCard';
import { keyFromText, openCard, openKeyring, openText, sealContext, sealJson, sealText } from '@/domain/sealing';
import { fromRemoteRow, type RemoteRow } from '@/domain/sync';
import { makeExpense, makeMessage, makeTrip } from '@/domain/testing';
import type { ID, User, UserProfile } from '@/domain/types';
import { UNNAMED } from '@/domain/users';
import { linkAccount } from '@/services/account';
import type { ServiceErrorCode } from '@/services/errors';
import { reportMessage, setReportSenderForTests } from '@/services/moderation';
import { cancelInvite, createInvite, inviteLink, joinTripWithCode, previewInvite, refreshInvite, shareTripOnline } from '@/services/onlineTrips';
import { enterRecoveryCode, newCode } from '@/services/recovery';

import { setRemoteForTests, settleForTests, stopSync, syncNow } from './engine';
import { createFakeServer, type FakeServer } from './fakeRemote';
import { RemoteFailure, type Remote } from './remote';
import { resetVaultForTests, secureRandom, setSealingRequiredForTests } from './vault';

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
const TRIP = 'd4444444-4444-4444-8444-444444444444';
const OTHER = 'd5555555-5555-4555-8555-555555555555';
const PROFILE = 'f1000000-0000-4000-8000-000000000001';
const DINNER = 'e1000000-0000-4000-8000-000000000001';
const TAXI = 'e2000000-0000-4000-8000-000000000002';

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

/** Change de téléphone. */
async function use(device: Device): Promise<void> {
  await settleForTests();
  db.replaceAll(structuredClone(device.tables));
  session.reset();
  session.set(device.session);
  syncState.reset();
  syncState.set(structuredClone(device.sync));
  resetVaultForTests();
  setRemoteForTests(device.sync.accountUserId ? server.as(device.sync.accountUserId) : null);
}

async function settle(): Promise<void> {
  await settleForTests();
  await syncNow();
  await settleForTests();
}

/** Téléphone neuf, accueil fait, puis connexion au compte. */
async function newPhone(account: ID, name: string, extra: Partial<User> = {}): Promise<void> {
  await settleForTests();
  db.reset();
  session.reset();
  syncState.reset();
  resetVaultForTests();
  const local = `${account.slice(0, 1)}0000000-0000-4000-8000-0000000000ff`;
  const at = '2026-12-16T10:00:00.000Z';
  db.insert('users', { id: local, createdAt: at, updatedAt: at, name, color: '#F2603F', isSimulated: false, ...extra });
  session.set({ deviceUserId: local, currentUserId: local, onboardingDone: true });
  setRemoteForTests(server.as(account));
  await linkAccount(account, 'essai@example.com');
  await settle();
}

function expense(id: ID, title: string, tripId = TRIP) {
  return makeExpense(ALICE, 3000, { [ALICE]: 3000 }, { id, title, tripId, ownerId: ALICE, visibility: 'group' });
}

const CONTACT = { lastName: 'Martin', phone: '+33611111111', email: 'alice@example.com', paypalMe: 'alicemartin' };

/** Alice met « Lisbonne » en ligne ; renvoie son lien d'invitation. */
async function aliceShares(): Promise<string> {
  await newPhone(ALICE, 'Alice', CONTACT);
  db.insert('trips', makeTrip({ id: TRIP, name: 'Lisbonne', destination: 'Portugal', memberIds: [ALICE], createdBy: ALICE, plannedGuests: [{ id: 'g1', name: 'Théo' }] }));
  db.insert('expenses', expense(DINNER, 'Dîner'));
  db.insert('expenses', expense(TAXI, 'Taxi'));
  db.insert('messages', makeMessage({ id: 'c1000000-0000-4000-8000-000000000001', tripId: TRIP, senderId: ALICE, text: 'Rendez-vous 8 h', status: 'sent' }));
  await shareTripOnline(TRIP, ALICE);
  await settle();
  return inviteLink(await createInvite(TRIP, ALICE), TRIP);
}

const wholeServer = () =>
  JSON.stringify([...Object.values(server.tables).flatMap((table) => [...table.values()]), ...server.cards.values(), ...server.keyrings.values()]);
const refused = (promise: Promise<unknown>, code: ServiceErrorCode) => expect(promise).rejects.toMatchObject({ code });
const titles = () => db.list('expenses').map((row) => row.title).sort();

beforeEach(() => {
  server = createFakeServer();
  server.sealing = true;
  resetVaultForTests();
});
afterEach(async () => {
  await settleForTests();
  stopSync();
  setRemoteForTests(undefined);
  setReportSenderForTests(null);
});

describe('ce que le serveur voit', () => {
  it('ni le voyage, ni les dépenses, ni les messages, ni les coordonnées, ni les clés', async () => {
    await aliceShares();
    expect(server.tables.trips.size).toBe(1);
    expect(server.tables.expenses.size).toBe(2);
    expect(server.tables.messages.size).toBe(1);
    const { recoveryCode, selfKey, tripKeys } = syncState.get();
    // « Taxi » entre guillemets : quatre lettres seules finissent par sortir au hasard dans un texte chiffré.
    const secrets = ['Lisbonne', 'Portugal', 'Dîner', '"Taxi"', 'Rendez-vous', 'Théo', ...Object.values(CONTACT), recoveryCode, selfKey, tripKeys[TRIP]];
    for (const secret of secrets) {
      expect(secret).toBeTruthy();
      expect(wholeServer()).not.toContain(secret as string);
    }
    // Le prénom, lui, reste lisible (il est affiché avant même d'ouvrir un voyage).
    expect(server.tables.users.get(ALICE)?.name).toBe('Alice');
  });

  it('sans réponse du serveur, rien n’est mis en ligne (jamais « en clair en attendant »)', async () => {
    server.sealing = false;
    await newPhone(ALICE, 'Alice');
    db.insert('trips', makeTrip({ id: TRIP, name: 'Lisbonne', memberIds: [ALICE], createdBy: ALICE }));
    server.offline = true;
    await refused(shareTripOnline(TRIP, ALICE), 'network');
    expect(syncState.isTripOnline(TRIP)).toBe(false);
  });

  it('un serveur qui prétend n’avoir jamais su chiffrer ne reçoit rien', async () => {
    server.sealing = false;
    setSealingRequiredForTests(true);
    await newPhone(ALICE, 'Alice', CONTACT);
    db.insert('trips', makeTrip({ id: TRIP, name: 'Lisbonne', memberIds: [ALICE], createdBy: ALICE }));
    await refused(shareTripOnline(TRIP, ALICE), 'network');
    await settle();
    expect(syncState.isTripOnline(TRIP)).toBe(false);
    expect(wholeServer()).not.toMatch(/Lisbonne|alicemartin/);
    expect(server.tables.trips.size).toBe(0);
  });

  it('une base qui prétend ne plus savoir chiffrer n’obtient rien en clair', async () => {
    await aliceShares();
    server.as = ((original) => (me: string) => ({ ...original(me), sealingVersion: async () => 0 }))(server.as);
    setRemoteForTests(server.as(ALICE));
    db.insert('trips', makeTrip({ id: OTHER, name: 'Porto secret', memberIds: [ALICE], createdBy: ALICE }));
    await shareTripOnline(OTHER, ALICE);
    await settle();
    expect(server.tables.trips.has(OTHER)).toBe(true);
    expect(wholeServer()).not.toContain('Porto secret');
  });

  it('un ancien voyage en clair continue de marcher une fois la base mise à jour', async () => {
    server.sealing = false;
    const link = await aliceShares();
    expect(link).not.toContain('k=');
    const alice = snapshot();
    server.sealing = true;
    await newPhone(BRUNO, 'Bruno');
    await joinTripWithCode(link, BRUNO);
    await settle();
    expect(titles()).toEqual(['Dîner', 'Taxi']);
    expect(db.get('users', ALICE)?.phone).toBe(CONTACT.phone);
    await use(alice);
    db.update('expenses', TAXI, { title: 'Métro' });
    await settle();
    expect(server.tables.expenses.get(TAXI)?.title).toBe('Métro');
  });
});

describe('invitation', () => {
  it('le lien ouvre tout ; le code seul demande le lien', async () => {
    const link = await aliceShares();
    const code = await createInvite(TRIP, ALICE);
    await newPhone(BRUNO, 'Bruno');
    await refused(previewInvite(code, BRUNO), 'needs-link');
    await refused(joinTripWithCode(code, BRUNO), 'needs-link');
    expect(server.members).toHaveLength(1);
    expect(await previewInvite(link, BRUNO)).toMatchObject({ name: 'Lisbonne', destination: 'Portugal', planned_guests: [{ id: 'g1', name: 'Théo' }] });
    await joinTripWithCode(link, BRUNO, 'g1');
    await settle();
    expect(db.get('trips', TRIP)).toMatchObject({ name: 'Lisbonne', memberIds: [ALICE, BRUNO], plannedGuests: [] });
    expect(titles()).toEqual(['Dîner', 'Taxi']);
    expect(db.list('messages')[0]?.text).toBe('Rendez-vous 8 h');
  });

  it('« C’est moi » : les dépenses notées au nom de l’ami sans l’app lui reviennent, même arrivées en retard', async () => {
    const link = await aliceShares();
    const cited = { paidBy: 'g1', shares: [{ userId: ALICE, amountMinor: 2000, weight: 1 }, { userId: 'g1', amountMinor: 1000, weight: 1 }] };
    db.update('expenses', DINNER, { ...cited, guests: [{ id: 'g1', name: 'Théo' }], editedBy: ALICE, editedAt: '2027-05-12T10:00:00.000Z' });
    await settle();
    expect(syncState.get()).toMatchObject({ outbox: [], rejectedCount: 0 });
    // Le serveur ne voit ni qui a payé, ni les parts, ni qui a modifié.
    expect(server.tables.expenses.get(DINNER)).toMatchObject({ paid_by: ALICE, amount_minor: 1, shares: [{ userId: ALICE, amountMinor: 1, weight: 1 }] });
    expect(server.tables.expenses.get(DINNER)).not.toHaveProperty('edited_by');
    const alice = snapshot();

    await newPhone(BRUNO, 'Bruno');
    await joinTripWithCode(link, BRUNO, 'g1');
    await settle();
    expect(db.get('expenses', DINNER)).toMatchObject({ paidBy: BRUNO, guests: [], editedBy: ALICE });
    expect(db.get('expenses', DINNER)?.shares.map((share) => share.userId)).toEqual([ALICE, BRUNO]);
    const bruno = snapshot();

    // Alice, sans réseau, notait encore une dépense au nom de Théo.
    await use(alice);
    db.update('expenses', TAXI, { ...cited, paidBy: ALICE, guests: [{ id: 'g1', name: 'Théo' }] });
    await settle();
    expect(db.get('expenses', DINNER)).toMatchObject({ paidBy: BRUNO, ownerId: ALICE });
    const later = snapshot();
    await use(bruno);
    await settle();
    expect(db.get('expenses', TAXI)?.shares.map((share) => share.userId)).toEqual([ALICE, BRUNO]);
    await settle();
    await use(later);
    await settle();
    expect(db.get('expenses', TAXI)?.shares.map((share) => share.userId)).toEqual([ALICE, BRUNO]);
  });

  it('un lien annulé ne marche plus, même avec la clé ; le suivant marche', async () => {
    const link = await aliceShares();
    await cancelInvite(TRIP, ALICE);
    const alice = snapshot();
    await newPhone(BRUNO, 'Bruno');
    await refused(joinTripWithCode(link, BRUNO), 'not-found');
    expect(server.members).toHaveLength(1);
    const bruno = snapshot();
    await use(alice);
    const fresh = inviteLink(await createInvite(TRIP, ALICE), TRIP);
    expect(fresh).not.toBe(link);
    await use(bruno);
    await joinTripWithCode(fresh, BRUNO);
    expect(server.members).toHaveLength(2);
  });

  it('le lien dit qui invite et quel voyage, avant toute connexion ; le serveur n’en sait rien', async () => {
    const link = await aliceShares();
    expect(readInviteCard(link)).toMatchObject({ from: 'Alice', trip: 'Lisbonne', place: 'Portugal' });
    // Sans prénom choisi, on n'annonce pas « Moi vous invite ».
    db.update('users', ALICE, { name: UNNAMED });
    expect(readInviteCard(inviteLink('ABCD2345', TRIP))).toMatchObject({ from: '', trip: 'Lisbonne' });
    // Une annonce trafiquée ne change rien au voyage que l'on rejoint.
    await newPhone(BRUNO, 'Bruno');
    const evil = link.replace(/i=[^&]+/, `i=${writeInviteCard('Une star', { ...makeTrip(), name: 'Gagnez un voyage' })}`);
    expect(await previewInvite(evil, BRUNO)).toMatchObject({ name: 'Lisbonne' });
  });

  it('le lien se retrouve en revenant, même créé par quelqu’un d’autre ; annulé ou trop vieux, il s’oublie', async () => {
    const link = await aliceShares();
    const code = server.invites[0].code;
    const kept = () => syncState.get().invites[TRIP];
    expect(kept()).toEqual({ code, until: expect.any(String) });

    // Un autre téléphone (ici celui de Bruno, qui a rejoint) ne connaît que ce que dit le serveur.
    const alice = snapshot();
    await newPhone(BRUNO, 'Bruno');
    await joinTripWithCode(link, BRUNO);
    await settle();
    expect(kept()).toBeUndefined();
    await refreshInvite(TRIP);
    expect(kept()?.code).toBe(code);

    // Sans réseau, le lien connu reste ; trop vieux ou annulé ailleurs, il s'oublie, et rien n'est refait.
    server.offline = true;
    await refreshInvite(TRIP);
    expect(kept()?.code).toBe(code);
    server.offline = false;
    server.invites[0].expired = true;
    await refreshInvite(TRIP);
    expect(kept()).toBeUndefined();
    expect(server.invites).toHaveLength(1);

    await use(alice);
    server.invites[0].expired = false;
    await refreshInvite(TRIP);
    expect(kept()?.code).toBe(code);
    await cancelInvite(TRIP, ALICE);
    expect(kept()).toBeUndefined();
    await refreshInvite(TRIP);
    expect(kept()).toBeUndefined();
  });

  it('refuse une mauvaise clé, et un lien à clé vers un voyage en clair', async () => {
    const link = await aliceShares();
    await newPhone(BRUNO, 'Bruno');
    await refused(joinTripWithCode(link.replace(/k=.{10}/, 'k=AAAAAAAAAA'), BRUNO), 'needs-link');
    server.tables.trips.set(TRIP, { ...server.tables.trips.get(TRIP), name: 'Faux', sealed: null });
    await refused(joinTripWithCode(link, BRUNO), 'invalid');
    expect(server.members).toHaveLength(1);
  });
});

describe('un serveur malhonnête', () => {
  async function both(): Promise<Device> {
    const link = await aliceShares();
    await newPhone(BRUNO, 'Bruno');
    await joinTripWithCode(link, BRUNO);
    await settle();
    return snapshot();
  }
  const change = (table: 'expenses' | 'trips' | 'users', id: ID, next: Record<string, unknown>) =>
    server.tables[table].set(id, { ...server.tables[table].get(id), ...next, synced_at: '2031-01-01T00:00:00.000Z' });

  it('ne peut ni modifier, ni échanger deux lignes, ni les remplacer par du clair', async () => {
    await both();
    const dinner = server.tables.expenses.get(DINNER);
    change('expenses', DINNER, { sealed: server.tables.expenses.get(TAXI)?.sealed });
    change('expenses', TAXI, { sealed: null, title: 'Faux taxi', amount_minor: 99999 });
    change('trips', TRIP, { sealed: null, name: 'Faux voyage' });
    await settle();
    expect(titles()).toEqual(['Dîner', 'Taxi']);
    expect(db.get('trips', TRIP)?.name).toBe('Lisbonne');
    // Une lecture illisible ne bloque pas les suivantes.
    change('expenses', DINNER, { ...dinner });
    await settle();
    expect(syncState.get().status).toBe('idle');
  });

  it('ne peut pas glisser son PayPal ou son téléphone dans la fiche d’Alice', async () => {
    const bruno = await both();
    expect(db.get('users', ALICE)).toMatchObject(CONTACT);
    change('users', ALICE, { paypal_me: 'pirate', phone: '+33600000000' });
    await settle();
    expect(db.get('users', ALICE)).toMatchObject(CONTACT);
    // Même en effaçant sa carte chiffrée, et même sur un téléphone qui la découvre.
    server.cards.clear();
    await use({ ...bruno, tables: { ...bruno.tables, users: { [BRUNO]: bruno.tables.users[BRUNO] } }, sync: { ...bruno.sync, cursors: {} } });
    await settle();
    expect(db.get('users', ALICE)?.name).toBe('Alice');
    expect(db.get('users', ALICE)?.paypalMe ?? null).toBeNull();
  });

  it('un avatar glissé en clair par le serveur n’entre pas', async () => {
    const link = await aliceShares();
    const alice = snapshot();
    await newPhone(BRUNO, 'Bruno');
    await joinTripWithCode(link, BRUNO);
    await settle();
    change('users', ALICE, { avatar: writeAvatar(PLAIN_LOOK) });
    await settle();
    expect(db.get('users', ALICE)?.avatar ?? null).toBeNull();
    await use(alice);
    await settle();
    expect(db.get('users', ALICE)?.avatar ?? null).toBeNull();
  });

  it('un participant ne peut pas glisser de balise par la couleur de sa propre carte', async () => {
    const link = await aliceShares();
    const alice = snapshot();
    await newPhone(BRUNO, 'Bruno');
    await joinTripWithCode(link, BRUNO);
    await settle();
    const key = keyFromText(syncState.get().tripKeys[TRIP]) as Uint8Array;
    const good = server.tables.users.get(BRUNO)?.color;
    const avatar = writeAvatar(PLAIN_LOOK);
    let day = 1;
    for (const color of ["#F00'/><image href='https://exemple.fr/x'/>", null, 7]) {
      const at = `2031-02-0${day++}T00:00:00.000Z`;
      const sealed = sealJson({ name: 'Bruno', color, avatar }, key, sealContext('trip_cards', BRUNO, TRIP), secureRandom);
      server.cards.set(`${TRIP}/${BRUNO}`, { trip_id: TRIP, user_id: BRUNO, sealed, updated_at: at });
      server.tables.users.set(BRUNO, { ...(server.tables.users.get(BRUNO) as RemoteRow), updated_at: at, synced_at: at });
      await use(alice);
      await settle();
      // L'avatar prouve que la carte a bien été lue ; la couleur, elle, reste celle que la base a vérifiée.
      expect(db.get('users', BRUNO)).toMatchObject({ avatar, color: good });
    }
  });

  it('ne peut pas non plus changer MES coordonnées', async () => {
    await aliceShares();
    change('users', ALICE, { paypal_me: 'pirate', sealed: null });
    await settle();
    expect(db.get('users', ALICE)?.paypalMe).toBe(CONTACT.paypalMe);
  });

  it('un participant malveillant ne peut pas fausser les comptes avec une ligne incohérente', async () => {
    await both();
    const key = keyFromText(syncState.get().tripKeys[TRIP]) as Uint8Array;
    const forged = { title: 'Piège', amount_minor: 100, currency: 'EUR', shares: [{ userId: ALICE, amountMinor: 999999, weight: 1 }], _lie: {} };
    change('expenses', DINNER, { sealed: sealJson(forged, key, sealContext('expenses', DINNER, TRIP), secureRandom) });
    await settle();
    expect(titles()).toEqual(['Dîner', 'Taxi']);
  });

  it('une ligne imbriquée des milliers de fois est ignorée : les autres arrivent, et le téléphone s’enregistre encore', async () => {
    await both();
    const key = keyFromText(syncState.get().tripKeys[TRIP]) as Uint8Array;
    const contents = (id: ID) => openText(server.tables.expenses.get(id)?.sealed, key, sealContext('expenses', id, TRIP))!.trimEnd();
    const write = (id: ID, text: string) => change('expenses', id, { sealed: sealText(text, key, sealContext('expenses', id, TRIP), secureRandom) });
    const deep = '['.repeat(8000) + ']'.repeat(8000);
    write(DINNER, contents(DINNER).replace(/"shares":\[.*?\]/, `"shares":${deep}`));
    write(TAXI, contents(TAXI).replace('"Taxi"', '"Taxi du soir"'));
    expect(contents(DINNER)).toContain(deep);
    await settle();
    expect(titles()).toEqual(['Dîner', 'Taxi du soir']);
    expect(() => JSON.stringify(snapshot())).not.toThrow();
  });
});

describe('coordonnées', () => {
  it('un changement de numéro arrive chez les autres, chiffré', async () => {
    const link = await aliceShares();
    const alice = snapshot();
    await newPhone(BRUNO, 'Bruno', { phone: '+33622222222' });
    await joinTripWithCode(link, BRUNO);
    await settle();
    const bruno = snapshot();
    await use(alice);
    await settle();
    expect(db.get('users', BRUNO)?.phone).toBe('+33622222222');
    db.update('users', ALICE, { phone: '+33633333333' });
    await settle();
    await use(bruno);
    await settle();
    expect(db.get('users', ALICE)?.phone).toBe('+33633333333');
    expect(wholeServer()).not.toContain('+336');
  });

  it('l’avatar arrive chez les autres et sur mon autre téléphone ; le serveur ne le voit jamais', async () => {
    const link = await aliceShares();
    // Une recette assez particulière pour ne pas sortir par hasard dans un texte chiffré.
    const avatar = writeAvatar({ ...PLAIN_LOOK, hair: 'afro', top: 'hoodie', hat: 'cap', glasses: 'round' });
    db.update('users', ALICE, { avatar });
    await settle();
    expect(syncState.get().status).toBe('idle');
    const alice = snapshot();
    await newPhone(BRUNO, 'Bruno');
    await joinTripWithCode(link, BRUNO);
    await settle();
    const bruno = snapshot();
    expect(db.get('users', ALICE)?.avatar).toBe(avatar);
    expect(wholeServer()).not.toContain(avatar);
    expect(wholeServer()).not.toContain('avatar');

    // Mon autre téléphone le retrouve avec le code de secours.
    await newPhone(ALICE, 'Alice');
    expect(db.get('users', ALICE)?.avatar ?? null).toBeNull();
    await enterRecoveryCode(alice.sync.recoveryCode as string);
    await settle();
    expect(db.get('users', ALICE)?.avatar).toBe(avatar);

    // Retiré : les autres retrouvent les initiales.
    db.update('users', ALICE, { avatar: null });
    await settle();
    await use(bruno);
    await settle();
    expect(db.get('users', ALICE)?.avatar).toBeNull();
  });
});

describe('code de secours', () => {
  it('un nouveau téléphone attend le code, puis tout revient ; un mauvais code est refusé', async () => {
    await aliceShares();
    const code = syncState.get().recoveryCode as string;
    await newPhone(ALICE, 'Alice');
    expect(syncState.get()).toMatchObject({ keyringLocked: true, lockedTripIds: [TRIP], recoveryCode: null });
    expect(db.list('trips')).toEqual([]);
    await refused(enterRecoveryCode('ABCD'), 'invalid');
    await refused(enterRecoveryCode(code.replace(/^./, (char) => (char === 'A' ? 'B' : 'A'))), 'invalid');
    await enterRecoveryCode(code.toLowerCase());
    await settle();
    expect(db.get('trips', TRIP)?.name).toBe('Lisbonne');
    expect(titles()).toEqual(['Dîner', 'Taxi']);
    expect(syncState.get()).toMatchObject({ keyringLocked: false, lockedTripIds: [], recoveryCode: code });
    // Ses coordonnées reviennent aussi, et celles en ligne n'ont pas été effacées par le téléphone vide.
    expect(db.get('users', ALICE)).toMatchObject(CONTACT);
  });

  it('les voyages créés sur deux téléphones se retrouvent dans le même trousseau', async () => {
    await aliceShares();
    const first = snapshot();
    const code = first.sync.recoveryCode as string;
    await newPhone(ALICE, 'Alice');
    db.insert('trips', makeTrip({ id: OTHER, name: 'Porto', memberIds: [ALICE], createdBy: ALICE }));
    await shareTripOnline(OTHER, ALICE);
    await settle();
    await enterRecoveryCode(code);
    await settle();
    await use(first);
    await settle();
    expect(db.list('trips').map((trip) => trip.name).sort()).toEqual(['Lisbonne', 'Porto']);
    expect(Object.keys(syncState.get().tripKeys).sort()).toEqual([TRIP, OTHER].sort());
  });

  it('code perdu : un nouveau code, puis le lien d’invitation rouvre le voyage', async () => {
    const link = await aliceShares();
    const lost = syncState.get().recoveryCode as string;
    await newPhone(ALICE, 'Alice');
    await newCode();
    await settle();
    expect(syncState.get().keyringLocked).toBe(false);
    expect(syncState.get().recoveryCode).not.toBe(lost);
    expect(syncState.get().lockedTripIds).toEqual([TRIP]);
    await joinTripWithCode(link, ALICE);
    await settle();
    expect(db.get('trips', TRIP)?.name).toBe('Lisbonne');
    expect(syncState.get().lockedTripIds).toEqual([]);
  });
});

describe('signaler', () => {
  it('le texte signalé part avec le signalement, sans la clé du voyage', async () => {
    const link = await aliceShares();
    await newPhone(BRUNO, 'Bruno');
    await joinTripWithCode(link, BRUNO);
    await settle();
    const sent: unknown[] = [];
    setReportSenderForTests(async (draft) => {
      sent.push(draft);
      return 'sent';
    });
    await reportMessage('c1000000-0000-4000-8000-000000000001', BRUNO, 'abuse');
    expect(sent).toEqual([{ messageId: 'c1000000-0000-4000-8000-000000000001', reason: 'abuse', text: 'Rendez-vous 8 h', mediaKey: null }]);
  });
});

// Attaques et pannes trouvées par la relecture indépendante du 25 décembre 2026.
describe('relecture indépendante', () => {
  const LATER = '2031-01-01T00:00:00.000Z';
  /** Remplace quelques réponses du serveur pour tout le monde. */
  const twist = (patch: (remote: Remote) => Partial<Remote>) => {
    server.as = ((original) => (me: string) => {
      const remote = original(me);
      return { ...remote, ...patch(remote) };
    })(server.as);
  };
  const cardOf = (user: ID) =>
    openCard(server.cards.get(`${TRIP}/${user}`)?.sealed, TRIP, user, keyFromText(syncState.get().tripKeys[TRIP]) as Uint8Array);
  /** Un voyage en clair glissé par le serveur, avec Alice dedans. */
  const plantClearTrip = () => {
    server.tables.trips.set(OTHER, {
      id: OTHER, name: 'Glissé', destination: '', start_date: '2027-01-01', end_date: '2027-01-02', type: 'other', cover_key: 'nature',
      timezone: 'UTC', base_currency: 'EUR', mobility: 'ideas', planned_guests: [], created_by: BRUNO, created_at: LATER, updated_at: LATER, synced_at: LATER,
    } as RemoteRow);
    server.members.push({ trip_id: OTHER, user_id: ALICE, position: 0, synced_at: LATER } as never);
  };

  it('voyage mis en ligne pendant la création du trousseau : sa clé reste, rien ne part en clair', async () => {
    let release = () => undefined as void;
    let hold: Promise<void> | null = new Promise((resolve) => (release = resolve));
    let entered = () => undefined as void;
    const storing = new Promise<void>((resolve) => (entered = resolve));
    twist((remote) => ({
      async storeKeyring(sealed, version) {
        entered();
        if (hold) await hold;
        return remote.storeKeyring(sealed, version);
      },
    }));
    const phone = newPhone(ALICE, 'Alice', CONTACT);
    await storing;
    db.insert('trips', makeTrip({ id: TRIP, name: 'Lisbonne', memberIds: [ALICE], createdBy: ALICE }));
    db.insert('expenses', expense(DINNER, 'Dîner'));
    const sharing = shareTripOnline(TRIP, ALICE);
    await new Promise((resolve) => setTimeout(resolve, 20));
    release();
    hold = null;
    await phone;
    await sharing;
    await settle();
    expect(syncState.get().tripKeys[TRIP]).toBeTruthy();
    expect(syncState.get().savedKeyTrips).toEqual([TRIP]);
    expect(server.tables.expenses.size).toBe(1);
    expect(wholeServer()).not.toMatch(/Lisbonne|Dîner/);
  });

  it('clé perdue : les changements du voyage attendent, les autres passent, rien ne part en clair', async () => {
    await aliceShares();
    syncState.set({ tripKeys: {}, recoveryCode: null, keyringLocked: true });
    db.update('expenses', DINNER, { title: 'Secret' });
    db.update('users', ALICE, { name: 'Alicia' });
    await settle();
    expect(wholeServer()).not.toContain('Secret');
    expect(server.tables.users.get(ALICE)?.name).toBe('Alicia');
    expect(syncState.get().outbox).toMatchObject([{ table: 'expenses', id: DINNER }]);
  });

  it('ancienne version puis mise à jour : les valeurs neutres n’écrasent jamais le vrai contenu', async () => {
    await aliceShares();
    const code = syncState.get().recoveryCode as string;
    const main = snapshot();
    await newPhone(ALICE, 'Alice');
    const raw = server.as(ALICE);
    const at = '2026-01-01T00:00:00.000Z';
    const [trip] = await raw.selectWhere('trips', 'id', [TRIP]);
    db.applyRemote({ table: 'trips', op: 'upsert', id: TRIP, row: fromRemoteRow('trips', trip, { memberIds: [ALICE] }), at }, { serverWins: true });
    for (const row of await raw.selectWhere('expenses', 'trip_id', [TRIP])) {
      db.applyRemote({ table: 'expenses', op: 'upsert', id: row.id as ID, row: fromRemoteRow('expenses', row), at }, { serverWins: true });
    }
    syncState.set({
      sealing: false, keyringLocked: false, lockedTripIds: [], sealedTripIds: [], clearTripIds: [], selfKey: null, recoveryCode: null,
      onlineTripIds: [TRIP], knownMembers: { [TRIP]: [ALICE] },
      cursors: Object.fromEntries(['trips', 'expenses', 'messages', 'users', 'trip_members'].map((table) => [table, '2099-01-01T00:00:00.000Z'])),
    });
    resetVaultForTests();
    await settle();
    expect(syncState.get()).toMatchObject({ lockedTripIds: [TRIP], clearTripIds: [], onlineTripIds: [], outbox: [] });
    // La copie vide n'est plus là : impossible de supprimer « Voyage protégé » (et donc le vrai) par erreur.
    expect(db.get('trips', TRIP)).toBeUndefined();
    expect(db.list('expenses')).toEqual([]);
    expect(server.tables.expenses.size).toBe(2);
    await enterRecoveryCode(code);
    await settle();
    expect(db.get('trips', TRIP)?.name).toBe('Lisbonne');
    expect(titles()).toEqual(['Dîner', 'Taxi']);
    db.update('expenses', DINNER, { note: 'vu' });
    await settle();
    await use(main);
    await settle();
    expect(titles()).toEqual(['Dîner', 'Taxi']);
    expect(db.get('expenses', DINNER)).toMatchObject({ amountMinor: 3000, note: 'vu' });
  });

  it('voyage en clair d’avant : les coordonnées restent visibles entre participants', async () => {
    server.sealing = false;
    const link = await aliceShares();
    const alice = snapshot();
    await newPhone(BRUNO, 'Bruno');
    await joinTripWithCode(link, BRUNO);
    await settle();
    const bruno = snapshot();
    server.sealing = true;
    await use(alice);
    await settle();
    db.update('users', ALICE, { phone: '+33655555555' });
    await settle();
    await use(bruno);
    await settle();
    expect(db.get('users', ALICE)).toMatchObject({ phone: '+33655555555', paypalMe: CONTACT.paypalMe });
  });

  it('faux PayPal pour quelqu’un qui vient de rejoindre : jamais affiché', async () => {
    const link = await aliceShares();
    const alice = snapshot();
    await newPhone(BRUNO, 'Bruno', { paypalMe: 'brunovrai' });
    await joinTripWithCode(link, BRUNO);
    await settle();
    server.tables.users.set(BRUNO, { ...server.tables.users.get(BRUNO), paypal_me: 'pirate', sealed: null });
    server.cards.delete(`${TRIP}/${BRUNO}`);
    await use(alice);
    await settle();
    expect(db.get('users', BRUNO)?.name).toBe('Bruno');
    expect(db.get('users', BRUNO)?.paypalMe ?? null).toBeNull();
  });

  it('voyage en clair glissé par le serveur : mes coordonnées ne partent pas en clair', async () => {
    await aliceShares();
    plantClearTrip();
    await settle();
    db.update('users', ALICE, { phone: '+33677777777' });
    await settle();
    expect(wholeServer()).not.toMatch(/\+336|alicemartin/);
  });

  it('… et ne sert pas à remplacer une dépense chiffrée', async () => {
    await aliceShares();
    plantClearTrip();
    await settle();
    server.tables.expenses.set(DINNER, { ...server.tables.expenses.get(DINNER), trip_id: OTHER, sealed: null, title: 'Volé', synced_at: '2031-02-01T00:00:00.000Z' });
    await settle();
    expect(db.get('expenses', DINNER)).toMatchObject({ tripId: TRIP, title: 'Dîner' });
  });

  it('nouveau téléphone : un faux PayPal en clair n’entre ni dans ma fiche, ni dans ma carte', async () => {
    await aliceShares();
    const code = syncState.get().recoveryCode as string;
    server.tables.users.set(ALICE, { ...server.tables.users.get(ALICE), paypal_me: 'pirate', sealed: null, synced_at: LATER });
    await newPhone(ALICE, 'Alice');
    expect(db.get('users', ALICE)?.paypalMe ?? null).toBeNull();
    await enterRecoveryCode(code);
    await settle();
    expect(db.get('users', ALICE)?.paypalMe ?? null).toBeNull();
    expect(cardOf(ALICE)?.paypal_me).toBe(CONTACT.paypalMe);
  });

  it('auteur d’un message et devise : un changement du serveur est ignoré', async () => {
    const link = await aliceShares();
    await newPhone(BRUNO, 'Bruno');
    await joinTripWithCode(link, BRUNO);
    await settle();
    const [message] = [...server.tables.messages.values()];
    server.tables.messages.set(message.id as string, { ...message, sender_id: BRUNO, synced_at: LATER });
    server.tables.trips.set(TRIP, { ...server.tables.trips.get(TRIP), base_currency: 'JPY', synced_at: LATER });
    await settle();
    expect(db.list('messages')[0]?.senderId).toBe(ALICE);
    expect(db.get('trips', TRIP)?.baseCurrency).toBe('EUR');
  });

  it('téléphone au trousseau fermé qui rejoint par le lien : la bonne carte n’est pas vidée', async () => {
    const link = await aliceShares();
    await newPhone(ALICE, 'Alice');
    await joinTripWithCode(link, ALICE);
    await settle();
    expect(titles()).toEqual(['Dîner', 'Taxi']);
    expect(cardOf(ALICE)).toMatchObject({ phone: CONTACT.phone, paypal_me: CONTACT.paypalMe });
  });

  it('code changé sur un autre téléphone : le renouveler ici ne jette aucune clé', async () => {
    await aliceShares();
    const first = snapshot();
    await newPhone(ALICE, 'Alice');
    await enterRecoveryCode(first.sync.recoveryCode as string);
    await settle();
    db.insert('trips', makeTrip({ id: OTHER, name: 'Porto', memberIds: [ALICE], createdBy: ALICE }));
    await shareTripOnline(OTHER, ALICE);
    await settle();
    await newCode();
    await settle();
    const latest = syncState.get().recoveryCode as string;
    await use(first);
    await refused(newCode(), 'forbidden');
    expect(syncState.get().keyringLocked).toBe(true);
    expect(Object.keys(openKeyring(server.keyrings.get(ALICE)?.sealed, latest, ALICE)?.trips ?? {}).sort()).toEqual([TRIP, OTHER].sort());
    await enterRecoveryCode(latest);
    await settle();
    expect(db.get('trips', OTHER)?.name).toBe('Porto');
  });

  it('nouveau code arrivé mais réponse perdue : le téléphone retrouve le bon', async () => {
    await aliceShares();
    const old = syncState.get().recoveryCode;
    let cut = true;
    twist((remote) => ({
      async storeKeyring(sealed, version) {
        const stored = await remote.storeKeyring(sealed, version);
        if (cut) throw new RemoteFailure('Network request failed');
        return stored;
      },
    }));
    setRemoteForTests(server.as(ALICE));
    await refused(newCode(), 'network');
    cut = false;
    await settle();
    const { recoveryCode, recoveryNoted, keyringLocked, pendingRecoveryCode } = syncState.get();
    expect({ recoveryNoted, keyringLocked, pendingRecoveryCode }).toEqual({ recoveryNoted: false, keyringLocked: false, pendingRecoveryCode: null });
    expect(recoveryCode).not.toBe(old);
    expect(openKeyring(server.keyrings.get(ALICE)?.sealed, recoveryCode as string, ALICE)).not.toBeNull();
  });

  it('premier téléphone d’un ancien compte : les coordonnées en clair des vieux voyages ne sont pas vidées', async () => {
    server.sealing = false;
    await aliceShares();
    server.sealing = true;
    await newPhone(ALICE, 'Alice');
    await settle();
    expect(syncState.get().onlineTripIds).toEqual([TRIP]);
    expect(server.tables.users.get(ALICE)?.phone).toBe(CONTACT.phone);
  });

  it('coupure juste après la carte : les amis sont prévenus au passage suivant', async () => {
    await aliceShares();
    let saves = 0;
    twist((remote) => ({
      async save(table, row) {
        if (table === 'users' && ++saves === 2) throw new RemoteFailure('Network request failed');
        return remote.save(table, row);
      },
    }));
    setRemoteForTests(server.as(ALICE));
    db.update('users', ALICE, { phone: '+33699999999' });
    await syncNow();
    expect(syncState.get().outbox).toMatchObject([{ table: 'users', id: ALICE }]);
    await settle();
    expect(saves).toBe(3);
    expect(syncState.get().outbox).toEqual([]);
  });

  it('trousseau refusé par la base : le reste part quand même', async () => {
    twist(() => ({
      async storeKeyring() {
        throw new RemoteFailure('refusé', '23514', 400);
      },
    }));
    await newPhone(ALICE, 'Alice');
    await settle();
    expect(server.tables.users.size).toBe(1);
  });

  it('coordonnées changées pendant que le trousseau est fermé : gardées, sans écraser celles changées ailleurs', async () => {
    await aliceShares();
    const first = snapshot();
    await newPhone(ALICE, 'Alice');
    await enterRecoveryCode(first.sync.recoveryCode as string);
    await settle();
    await newCode();
    db.update('users', ALICE, { lastName: 'Durand' });
    await settle();
    const latest = syncState.get().recoveryCode as string;
    await use(first);
    syncState.set({ cursors: {} });
    await syncNow();
    expect(syncState.get().keyringLocked).toBe(true);
    db.update('users', ALICE, { phone: '+33644444444' });
    await settle();
    expect(db.get('users', ALICE)?.phone).toBe('+33644444444');
    await enterRecoveryCode(latest);
    await settle();
    expect(db.get('users', ALICE)).toMatchObject({ phone: '+33644444444', lastName: 'Durand', paypalMe: CONTACT.paypalMe });
    expect(cardOf(ALICE)).toMatchObject({ phone: '+33644444444', last_name: 'Durand' });
  });

  it('fiche en clair reçue avant l’arrivée de la personne, puis cachée par le serveur : son faux PayPal est oublié', async () => {
    const link = await aliceShares();
    const alice = snapshot();
    await newPhone(BRUNO, 'Bruno');
    await joinTripWithCode(link, BRUNO);
    await settle();
    let joined = false;
    twist((remote) => ({
      async selectSince(table, since, limit) {
        if (!joined && table === 'trip_members') return [];
        if (table === 'users') return joined ? [] : [{ ...server.tables.users.get(BRUNO), paypal_me: 'pirate', sealed: null } as RemoteRow];
        return remote.selectSince(table, since, limit);
      },
      async selectWhere(table, column, values) {
        const rows = await remote.selectWhere(table, column, values);
        if (table === 'trip_cards') return [];
        if (table === 'users') return rows.filter((row) => row.id !== BRUNO);
        return !joined && table === 'trip_members' ? rows.filter((row) => row.user_id === ALICE) : rows;
      },
    }));
    await use(alice);
    await settle();
    expect(db.get('users', BRUNO)?.paypalMe).toBe('pirate');
    joined = true;
    syncState.set({ cursors: {} });
    await settle();
    expect(db.get('trips', TRIP)?.memberIds).toContain(BRUNO);
    expect(db.get('users', BRUNO)?.paypalMe ?? null).toBeNull();
  });

  it('rejoindre un voyage en clair d’avant : mes coordonnées y redeviennent lisibles', async () => {
    server.sealing = false;
    await newPhone(BRUNO, 'Bruno');
    db.insert('trips', makeTrip({ id: OTHER, name: 'Vieux', memberIds: [BRUNO], createdBy: BRUNO }));
    await shareTripOnline(OTHER, BRUNO);
    await settle();
    const link = inviteLink(await createInvite(OTHER, BRUNO), OTHER);
    server.sealing = true;
    await newPhone(ALICE, 'Alice', CONTACT);
    await settle();
    expect(server.tables.users.get(ALICE)?.phone ?? null).toBeNull();
    await joinTripWithCode(link, ALICE);
    await settle();
    expect(server.tables.users.get(ALICE)?.phone).toBe(CONTACT.phone);
  });

  it('devise : un changement trop tardif est défait, le reste du changement passe, le voyage reste lisible', async () => {
    await aliceShares();
    const code = syncState.get().recoveryCode as string;
    // Voyage écrit il y a longtemps : il ne sera pas relu tout seul.
    syncState.set({ cursors: { ...syncState.get().cursors, trips: '2099-01-01T00:00:00.000Z' } });
    db.update('trips', TRIP, { baseCurrency: 'USD', name: 'Lisbonne bis' });
    await settle();
    await settle();
    expect(syncState.get()).toMatchObject({ outbox: [], rejectedCount: 0 });
    expect(db.get('trips', TRIP)).toMatchObject({ name: 'Lisbonne bis', baseCurrency: 'EUR' });
    await newPhone(ALICE, 'Alice');
    await enterRecoveryCode(code);
    await settle();
    expect(db.get('trips', TRIP)).toMatchObject({ name: 'Lisbonne bis', baseCurrency: 'EUR' });
  });

  it('connexion coupée en rejoignant : un changement fait entre-temps attend, puis part', async () => {
    const link = await aliceShares();
    await newPhone(BRUNO, 'Bruno');
    let cut = true;
    twist((remote) => ({
      async selectWhere(table, column, values) {
        if (cut && table === 'messages') throw new RemoteFailure('Network request failed');
        return remote.selectWhere(table, column, values);
      },
    }));
    setRemoteForTests(server.as(BRUNO));
    await refused(joinTripWithCode(link, BRUNO), 'network');
    expect(db.get('expenses', DINNER)?.title).toBe('Dîner');
    const sealed = server.tables.expenses.get(DINNER)?.sealed;
    db.update('expenses', DINNER, { note: 'à garder' });
    await syncNow();
    expect(server.tables.expenses.get(DINNER)?.sealed).toBe(sealed);
    cut = false;
    await settle();
    expect(db.get('expenses', DINNER)).toMatchObject({ title: 'Dîner', note: 'à garder' });
    expect(server.tables.expenses.get(DINNER)?.sealed).not.toBe(sealed);
  });

  /** Alice a une fiche privée (goûts) et deux téléphones ; on est sur le second. Renvoie le premier. */
  const twoPhones = async () => {
    await aliceShares();
    const at = '2026-12-16T10:00:00.000Z';
    db.insert('profiles', { id: PROFILE, createdAt: at, updatedAt: at, userId: ALICE, currency: null, themes: ['food'] } as unknown as UserProfile);
    await settle();
    const first = snapshot();
    await newPhone(ALICE, 'Alice');
    await enterRecoveryCode(first.sync.recoveryCode as string);
    await settle();
    expect(db.list('profiles')[0]?.themes).toEqual(['food']);
    return first;
  };

  it('goûts changés ailleurs : un téléphone qui se rouvre ne remet pas les anciens', async () => {
    const first = await twoPhones();
    await newCode();
    db.update('profiles', PROFILE, { themes: ['nature', 'art'] });
    await settle();
    const second = snapshot();
    await use(first);
    await settle();
    expect(syncState.get().keyringLocked).toBe(true);
    await enterRecoveryCode(second.sync.recoveryCode as string);
    await settle();
    expect(db.list('profiles')[0]?.themes).toEqual(['nature', 'art']);
    await use(second);
    await settle();
    expect(db.list('profiles')[0]?.themes).toEqual(['nature', 'art']);
  });

  it('numéro changé juste avant de découvrir que le code a changé : gardé', async () => {
    const first = await twoPhones();
    await newCode();
    await settle();
    const latest = syncState.get().recoveryCode as string;
    await use(first);
    db.update('users', ALICE, { phone: '+33644444444' });
    await settle();
    expect(syncState.get().keyringLocked).toBe(true);
    await enterRecoveryCode(latest);
    await settle();
    expect(db.get('users', ALICE)?.phone).toBe('+33644444444');
    expect(cardOf(ALICE)?.phone).toBe('+33644444444');
  });

  it('navigateur passé par l’ancienne version : ses copies vides n’effacent ni ma fiche, ni mes coordonnées', async () => {
    const first = await twoPhones();
    await newPhone(ALICE, 'Alice');
    // L'ancienne version rangeait la ligne chiffrée telle quelle, colonne `sealed` comprise.
    const profile = fromRemoteRow('profiles', server.tables.profiles.get(PROFILE) as RemoteRow);
    const user = db.get('users', ALICE) as User;
    const at = profile.updatedAt;
    db.applyRemote({ table: 'profiles', op: 'upsert', id: PROFILE, row: { ...profile, sealed: 'bg2:x' } as UserProfile, at }, { serverWins: true });
    db.applyRemote({ table: 'users', op: 'upsert', id: ALICE, row: { ...user, sealed: null } as User, at }, { serverWins: true });
    db.update('users', ALICE, { color: '#000000' });
    await settle();
    expect(server.tables.users.get(ALICE)?.sealed).toBeTruthy();
    await enterRecoveryCode(first.sync.recoveryCode as string);
    await settle();
    expect(db.list('profiles')[0]?.themes).toEqual(['food']);
    expect(db.get('users', ALICE)?.phone).toBe(CONTACT.phone);
  });

  it('suppression en attente dans une copie vide : le vrai contenu n’est pas supprimé', async () => {
    await aliceShares();
    await newPhone(ALICE, 'Alice');
    syncState.set({ onlineTripIds: [TRIP], outbox: [{ table: 'expenses', id: DINNER, op: 'delete', seq: 1 }] });
    await settle();
    expect(server.tables.expenses.has(DINNER)).toBe(true);
    expect(syncState.get().outbox).toEqual([]);
  });
});
