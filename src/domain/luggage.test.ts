import { joinLuggage, packLuggage, readLuggage, withoutTrips, type Luggage, type LuggageTables } from './luggage';
import { makeEvent, makeExpense, makeItem, makeMessage, makeTrip } from './testing';
import type { Checklist, ID, Ticket, User, UserProfile } from './types';

const uuid = (kind: string, n: number) => `${kind.padEnd(8, '0')}-0000-4000-8000-${String(n).padStart(12, '0')}`;
const ME = uuid('aaaa', 1);
const LEA = uuid('aaaa', 2);
const NEW_ME = uuid('bbbb', 1);
const ROME = uuid('cccc', 1);
const ONLINE = uuid('cccc', 2);
const LIST = uuid('dddd', 1);
const AT = '2026-12-01T10:00:00.000Z';
const LATER = '2026-12-05T10:00:00.000Z';

const row = { createdAt: AT, updatedAt: AT };
const mine = { ownerId: ME, visibility: 'private' as const, sharedWith: [] };
const person = (id: ID, name: string, more: Partial<User> = {}): User => ({ ...row, id, name, color: '#0A7E8C', isSimulated: false, ...more });
const ticket = (id: ID, tripId: ID): Ticket => ({
  ...row, ...mine, id, tripId, type: 'train', title: 'Paris → Rome', file: 'tickets/billet.pdf', fileKind: 'pdf', fileName: 'billet.pdf',
  barcode: { format: 'aztec', value: 'ABC' }, startsAt: AT, timezone: 'Europe/Paris', location: '', reference: 'XY12', seat: '', passengerName: '', notes: '', planEventId: null,
});
const list = (id: ID, tripId: ID): Checklist => ({ ...row, ...mine, id, tripId, title: 'Valise', kind: 'packing', templateKey: null });
const profile = (id: ID, userId: ID, more: Partial<UserProfile> = {}): UserProfile => ({ ...row, id, userId, homeCurrency: 'EUR', themes: ['museums'], ...more });

const byId = <T extends { id: ID }>(...rows: T[]) => Object.fromEntries(rows.map((one) => [one.id, one]));
const none = (): LuggageTables =>
  ({
    users: {}, trips: {}, checklists: {}, checklistItems: {}, expenses: {}, albums: {}, media: {}, messages: {}, planEvents: {}, tickets: {},
    postcards: {}, montages: {}, subgroups: {}, tripInterests: {}, profiles: {},
  }) as LuggageTables;

const rome = makeTrip({ id: ROME, memberIds: [ME, LEA], createdBy: ME, createdAt: AT, updatedAt: AT });
const safari = (): LuggageTables => ({
  ...none(),
  users: byId(person(ME, 'Zoé', { phone: '+33612345678', paypalMe: 'zoe' }), person(LEA, 'Léa', { isSimulated: true }), person(uuid('aaaa', 3), 'Inconnu')),
  profiles: byId(profile(uuid('eeee', 1), ME, { homeLabel: 'Maison', homeLatitude: 45.7, homeLongitude: 4.8 }), profile(uuid('eeee', 2), LEA)),
  trips: byId(rome, makeTrip({ id: ONLINE, memberIds: [ME], createdBy: ME })),
  checklists: byId(list(LIST, ROME), list(uuid('dddd', 2), ONLINE)),
  checklistItems: byId(makeItem({ id: uuid('dddd', 3), checklistId: LIST, tripId: ROME, addedBy: ME })),
  expenses: byId(makeExpense(ME, 1000, { [ME]: 500, [LEA]: 500 }, { id: uuid('ffff', 1), tripId: ROME })),
  tickets: byId(ticket(uuid('ffff', 2), ROME)),
  planEvents: byId(makeEvent({ ...row, id: uuid('ffff', 3), tripId: ROME, ownerId: ME })),
  messages: byId(
    makeMessage({ id: uuid('ffff', 4), tripId: ROME, senderId: ME, text: 'On part !' }),
    makeMessage({ id: uuid('ffff', 5), tripId: ROME, senderId: ME, kind: 'photo', mediaFile: 'chat/photo.jpg' }),
  ),
});
const settings = {
  deviceUserId: ME, themePreference: 'dark', sounds: false, vibrations: true, discoverRadiusKm: 10, appLock: true, webLock: { salt: 's', print: 'p' },
  papersByUser: { [ME]: [{ id: 'passeport' }] }, staysByUser: { [ME]: [{ id: 'mamie', address: 'rue des Lilas' }] }, blockedByUser: { [ME]: [LEA] },
  tripOrder: [ONLINE, ROME], pinnedTripIds: [ROME], hideDoneByChecklist: { [LIST]: true }, dismissedStepsByTrip: { [ROME]: ['invite'], [ONLINE]: ['x'] },
  prepByKey: { [`${ROME}:${ME}`]: { skipped: ['tickets'], celebrated: [], readySeen: false }, [`${ROME}:${LEA}`]: { skipped: [], celebrated: [], readySeen: false } },
  inspirationLikedByUser: { [ME]: ['rome'] },
};
const pack = () => packLuggage(safari(), settings, ME, [rome], null);
/** Comme après le presse-papiers : seulement ce qu'un texte peut dire. */
const paste = (value: unknown) => readLuggage(JSON.parse(JSON.stringify(value)));
const firstOpening = { tables: none(), session: { themePreference: 'system', tripOrder: [], pinnedTripIds: [] }, me: null };

describe('faire la valise', () => {
  it('ne prend que les voyages donnés, sans fichier ni rien de secret', () => {
    const { rows } = pack();
    expect(rows.trips.map((trip) => trip.id)).toEqual([ROME]);
    expect(rows.checklists.map((one) => one.id)).toEqual([LIST]);
    expect(rows.users.map((user) => user.name)).toEqual(['Zoé', 'Léa']);
    expect(rows.profiles.map((one) => one.userId)).toEqual([ME]);
    expect(rows.messages.map((message) => message.text)).toEqual(['On part !']);
    expect(rows.tickets[0]).toMatchObject({ file: null, fileKind: null, barcode: { value: 'ABC' } });
    const written = JSON.stringify(pack());
    for (const secret of ['webLock', 'appLock', 'papersByUser', 'passeport', 'staysByUser', 'Lilas', 'blockedByUser', 'billet.pdf', 'chat/photo', ONLINE]) expect(written).not.toContain(secret);
  });

  it('les réglages d’un autre, ou d’un voyage qui reste, ne partent pas', () => {
    expect(pack().settings).toEqual({
      hideDoneByChecklist: { [LIST]: true }, dismissedStepsByTrip: { [ROME]: ['invite'] }, inspirationLikedByUser: { [ME]: ['rome'] },
      prepByKey: { [`${ROME}:${ME}`]: { skipped: ['tickets'], celebrated: [], readySeen: false } },
      tripOrder: [ROME], pinnedTripIds: [ROME], themePreference: 'dark', sounds: false, vibrations: true, discoverRadiusKm: 10,
    });
  });
});

describe('la défaire', () => {
  it('ce qui est parti revient en entier, ligne par ligne', () => {
    expect(paste(pack())?.rows).toMatchObject(JSON.parse(JSON.stringify(pack().rows)));
  });

  it('première ouverture de l’icône : tout revient, à mon nouveau nom de code', () => {
    const { tables, session, me } = joinLuggage(firstOpening, paste(pack()) as Luggage, NEW_ME);
    expect(me).toBe(NEW_ME);
    expect(JSON.stringify({ tables, session })).not.toContain(ME);
    expect(tables.users[NEW_ME]).toMatchObject({ name: 'Zoé', phone: '+33612345678', paypalMe: 'zoe' });
    expect(tables.trips[ROME]).toMatchObject({ name: rome.name, memberIds: [NEW_ME, LEA], createdBy: NEW_ME, oneWay: false });
    expect(Object.values(tables.expenses)[0]).toMatchObject({ paidBy: NEW_ME, amountMinor: 1000 });
    expect(Object.values(tables.planEvents)).toHaveLength(1);
    expect(Object.values(tables.checklistItems)).toHaveLength(1);
    expect(Object.values(tables.profiles)[0]).toMatchObject({ userId: NEW_ME, homeLabel: 'Maison' });
    expect(session).toMatchObject({ deviceUserId: NEW_ME, currentUserId: NEW_ME, onboardingDone: true, themePreference: 'dark', sounds: false, pinnedTripIds: [ROME] });
    expect(session.prepByKey).toHaveProperty([`${ROME}:${NEW_ME}`]);
  });

  it('un aller simple reste un aller simple', () => {
    const oneWay = { ...rome, oneWay: true };
    const back = paste(packLuggage(safari(), settings, ME, [oneWay], null));
    expect(back?.rows.trips[0]).toMatchObject({ oneWay: true, startDate: rome.startDate });
  });

  it('une deuxième fois : rien en double, le plus récent reste, mes préférences aussi', () => {
    const first = joinLuggage(firstOpening, paste(pack()) as Luggage, NEW_ME);
    first.tables.trips = byId({ ...first.tables.trips[ROME], name: 'Renommé ici', updatedAt: LATER });
    const here = { ...first, session: { ...first.session, themePreference: 'light' } };
    const again = safari();
    const [event] = Object.values(again.planEvents);
    again.planEvents = byId({ ...event, title: 'Vol déplacé', updatedAt: LATER });
    const next = joinLuggage(here, paste(packLuggage(again, settings, ME, [rome], null)) as Luggage, uuid('bbbb', 9));
    expect(next.me).toBe(NEW_ME);
    expect(Object.values(next.tables.trips).map((trip) => trip.name)).toEqual(['Renommé ici']);
    expect(Object.values(next.tables.planEvents).map((one) => one.title)).toEqual(['Vol déplacé']);
    expect(Object.values(next.tables.profiles)).toHaveLength(1);
    expect(next.session).toMatchObject({ themePreference: 'light', tripOrder: [ROME] });
  });

  it('un voyage en ligne ici : tout ce qui le concerne reste dehors, le reste entre', () => {
    const nice = makeTrip({ id: ONLINE, memberIds: [ME], createdBy: ME });
    const { rows, settings: kept } = withoutTrips(paste(packLuggage(safari(), settings, ME, [rome, nice], null)) as Luggage, new Set([ROME]));
    expect(rows.trips.map((trip) => trip.id)).toEqual([ONLINE]);
    expect(rows.users.map((user) => user.name)).toEqual(['Zoé']);
    expect(rows.checklists.map((one) => one.tripId)).toEqual([ONLINE]);
    for (const table of ['checklistItems', 'expenses', 'tickets', 'planEvents', 'messages'] as const) expect(rows[table]).toEqual([]);
    expect(kept).toMatchObject({ tripOrder: [ONLINE], pinnedTripIds: [], dismissedStepsByTrip: { [ONLINE]: ['x'] } });
    expect(JSON.stringify({ rows, kept })).not.toContain(ROME);
  });

  it('un texte fabriqué ne déplace pas une étape d’un autre voyage', () => {
    const there = joinLuggage(firstOpening, paste(pack()) as Luggage, NEW_ME);
    const step = Object.values(there.tables.planEvents)[0];
    const forged = safari();
    forged.trips = byId(makeTrip({ id: ONLINE, memberIds: [ME], createdBy: ME }));
    forged.planEvents = byId({ ...step, tripId: ONLINE, ownerId: ME, title: 'Ailleurs', updatedAt: LATER });
    const next = joinLuggage(there, paste(packLuggage(forged, settings, ME, Object.values(forged.trips), null)) as Luggage, uuid('bbbb', 9));
    expect(Object.keys(next.tables.trips).sort()).toEqual([ROME, ONLINE].sort());
    expect(next.tables.planEvents[step.id]).toEqual(step);
  });

  it('déjà quelqu’un dans l’icône : sa fiche se complète, sans rien remplacer', () => {
    const someone = (name: string) => ({
      tables: { ...none(), users: byId(person(NEW_ME, name, { phone: '+33699999999' })), profiles: byId(profile(uuid('eeee', 5), NEW_ME, { homeCurrency: 'CHF', themes: [] })) },
      session: { tripOrder: [], pinnedTripIds: [] },
      me: NEW_ME,
    });
    const kept = joinLuggage(someone('Zo'), paste(pack()) as Luggage, uuid('bbbb', 9)).tables;
    expect(kept.users[NEW_ME]).toMatchObject({ name: 'Zo', phone: '+33699999999' });
    expect(kept.users[NEW_ME].paypalMe ?? null).toBeNull();
    expect(kept.profiles).toEqual({ [uuid('eeee', 5)]: expect.objectContaining({ homeCurrency: 'CHF', themes: ['museums'], homeLabel: 'Maison' }) });
    // Connecté dans l'icône : la fiche en ligne ne bouge pas (un numéro ajouté ici partirait aux autres).
    const online = { ...someone('Moi'), signedIn: true };
    expect(joinLuggage(online, paste(pack()) as Luggage, uuid('bbbb', 9)).tables).toMatchObject({ users: { [NEW_ME]: online.tables.users[NEW_ME] }, profiles: online.tables.profiles });
    // « Passer » à la première ouverture : le prénom de Safari est le bon.
    expect(joinLuggage(someone('Moi'), paste(pack()) as Luggage, uuid('bbbb', 9)).tables.users[NEW_ME].name).toBe('Zoé');
  });
});

describe('mes budgets', () => {
  const kept = { minMinor: null, maxMinor: 30000 };
  const other = { minMinor: null, maxMinor: 90000 };
  const packed = () => {
    const tables = safari();
    tables.profiles[uuid('eeee', 1)].tripBudgets = { [ROME]: kept, [ONLINE]: other };
    return packLuggage(tables, settings, ME, [rome], null);
  };
  const budgets = (tables: LuggageTables) => Object.values(tables.profiles).map((one) => one.tripBudgets);

  it('partent avec leur voyage, et eux seuls', () => {
    expect(packed().rows.profiles[0].tripBudgets).toEqual({ [ROME]: kept });
    expect(pack().rows.profiles[0]).not.toHaveProperty('tripBudgets');
    const tampered = packed();
    tampered.rows.profiles[0].tripBudgets = { [ROME]: kept, [uuid('cccc', 9)]: other };
    expect(paste(tampered)?.rows.profiles[0].tripBudgets).toEqual({ [ROME]: kept });
  });

  it('s’ajoutent à la fiche d’ici, même connecté ; celui déjà réglé ici reste', () => {
    const here = (signedIn: boolean, tripBudgets?: UserProfile['tripBudgets']) => ({
      tables: { ...none(), users: byId(person(NEW_ME, 'Zo')), profiles: byId(profile(uuid('eeee', 5), NEW_ME, { homeCurrency: 'CHF', tripBudgets })) },
      session: { tripOrder: [], pinnedTripIds: [] }, me: NEW_ME, signedIn,
    });
    for (const signedIn of [false, true]) {
      expect(budgets(joinLuggage(here(signedIn), paste(packed()) as Luggage, uuid('bbbb', 9)).tables)).toEqual([{ [ROME]: kept }]);
      expect(budgets(joinLuggage(here(signedIn, { [ROME]: other }), paste(packed()) as Luggage, uuid('bbbb', 9)).tables)).toEqual([{ [ROME]: other }]);
    }
    expect(budgets(joinLuggage(firstOpening, paste(packed()) as Luggage, NEW_ME).tables)).toEqual([{ [ROME]: kept }]);
  });
});

describe('un texte collé qui n’est pas le nôtre', () => {
  it('n’est pas un bagage', () => {
    for (const value of [null, 'bonjour', [], {}, { me: ME }, { me: 'moi', rows: {} }, { me: ME, rows: { users: [person(LEA, 'Léa')] } }]) expect(readLuggage(value)).toBeNull();
  });

  it('les lignes trafiquées restent dehors, les bonnes entrent', () => {
    const luggage = pack() as unknown as { rows: Record<string, Record<string, unknown>[]>; settings: Record<string, unknown> };
    luggage.rows.trips.push(
      { ...luggage.rows.trips[0], id: uuid('cccc', 3), memberIds: [LEA] },
      { ...luggage.rows.trips[0], id: uuid('cccc', 4), timezone: 'Lune/Cratère' },
      { ...luggage.rows.trips[0], id: 'a' },
    );
    luggage.rows.expenses.push(
      { ...luggage.rows.expenses[0], id: uuid('ffff', 8), amountMinor: 999999 },
      { ...luggage.rows.expenses[0], id: uuid('ffff', 9), tripId: ONLINE },
    );
    luggage.rows.tickets[0].file = '../../secret';
    luggage.rows.messages[0].mediaFile = 'https://exemple.com/x.jpg';
    luggage.rows.users[0].color = 'red;}';
    luggage.settings.prepByKey = { [`${ROME}:${ME}`]: { skipped: 'tout' } };
    expect(paste(luggage)).toBeNull();
    luggage.rows.users[0].color = '#123456';
    const back = paste(luggage) as Luggage;
    expect(back.rows.trips.map((trip) => trip.id)).toEqual([ROME]);
    expect(back.rows.expenses).toHaveLength(1);
    expect(back.rows.tickets[0].file).toBeNull();
    expect(back.rows.messages[0].mediaFile).toBeNull();
    expect(back.settings).not.toHaveProperty('prepByKey');
  });
});
