/**
 * Carnet de voyage : la page HTML ne contient que ce que la personne a le droit de voir, échappe
 * tout ce qui a été saisi, et le PDF se crée, se partage et s'imprime sans jamais lever d'erreur
 * imprévue (fenêtre refermée, navigateur, partage indisponible).
 */
import * as Print from 'expo-print';
import { Platform } from 'react-native';

import { db } from '@/data/db';
import { session } from '@/data/session';
import { emptyTripData, type TripRows } from '@/domain/offline';
import { makeEvent, makeExpense, makeItem, makeTrip } from '@/domain/testing';
import type { Checklist, ID, Shareable, Ticket, User } from '@/domain/types';

import { ServiceError } from './errors';
import { shareFile } from './share';
import {
  bookletFileName,
  buildTripBookletHtml,
  escapeHtml,
  printTripBooklet,
  shareTripBooklet,
  tripBookletHtml,
  type BookletInput,
  type BookletLabels,
} from './tripBooklet';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('expo-print', () => ({
  printToFileAsync: jest.fn(),
  printAsync: jest.fn(),
}));
jest.mock('expo-file-system', () => {
  class FakeDirectory {
    uri: string;
    exists = true;
    constructor(...parts: (string | { uri: string })[]) {
      this.uri = parts.map((part) => (typeof part === 'string' ? part : part.uri)).join('/');
    }
    create() {}
  }
  class FakeFile {
    uri: string;
    exists = false;
    constructor(...parts: (string | { uri: string })[]) {
      this.uri = parts.map((part) => (typeof part === 'string' ? part : part.uri)).join('/');
    }
    delete() {}
    async move() {}
  }
  return { Directory: FakeDirectory, File: FakeFile, Paths: { cache: { uri: 'file:///cache' } } };
});
jest.mock('./share', () => ({ shareFile: jest.fn() }));

const AT = '2027-05-01T10:00:00.000Z';
const TRIP = 'trip-1';
const PRIVATE: Pick<Shareable, 'visibility' | 'sharedWith'> = { visibility: 'private', sharedWith: [] };
const GROUP: Pick<Shareable, 'visibility' | 'sharedWith'> = { visibility: 'group', sharedWith: [] };

const print = jest.mocked(Print);
const mockShareFile = jest.mocked(shareFile);
const originalOS = Platform.OS;

function setPlatform(os: typeof Platform.OS) {
  Object.defineProperty(Platform, 'OS', { configurable: true, get: () => os });
}

const labels: BookletLabels = {
  appName: 'Escale',
  documentTitle: 'Carnet de voyage',
  generatedOn: 'Généré le {date}',
  durationDays: { one: '{count} jour', other: '{count} jours' },
  participants: 'Participants',
  scopeMine: 'Carnet de {name}, avec ses éléments privés.',
  scopeGroup: 'Carnet du groupe.',
  privateTag: 'Privé',
  customTag: 'Certains',
  program: {
    title: 'Programme',
    empty: 'Aucune étape.',
    dayNumber: 'Jour {number}',
    before: 'Avant le départ',
    after: 'Après le retour',
    freeDay: 'Rien de prévu',
    arrival: 'Arrivée {time}',
    until: 'Jusqu’à {time}',
    localTime: 'heure de {place}',
    gps: 'GPS',
    reference: 'Réf.',
  },
  planTypes: {
    flight: 'Vol',
    train: 'Train',
    bus: 'Bus',
    car: 'Voiture',
    boat: 'Bateau',
    lodging: 'Hébergement',
    activity: 'Activité',
    other: 'Autre',
  },
  tickets: {
    title: 'Billets',
    empty: 'Aucun billet.',
    note: 'Les QR codes restent dans l’app.',
    date: 'Date',
    place: 'Lieu',
    reference: 'Réf.',
    seat: 'Place',
    passenger: 'Passager',
    notes: 'Notes',
  },
  ticketTypes: { flight: 'Vol', train: 'Train', bus: 'Bus', boat: 'Bateau', concert: 'Spectacle', hotel: 'Hôtel', other: 'Autre' },
  lists: { title: 'Listes', empty: 'Aucune liste.', emptyList: 'Liste vide', progress: '{done}/{total}', done: 'fait', todo: 'à faire' },
  listKinds: { packing: 'Valise', todo: 'To-do' },
  accounts: {
    title: 'Comptes',
    empty: 'Aucune dépense.',
    groupExpenses: 'Dépenses communes',
    date: 'Date',
    label: 'Dépense',
    paidBy: 'Payé par',
    amount: 'Montant',
    total: 'Total',
    perPerson: 'Par personne',
    person: 'Voyageur',
    paid: 'A payé',
    share: 'Sa part',
    balance: 'Solde',
    toSettle: 'Pour équilibrer',
    settled: 'Les comptes sont équilibrés.',
    owes: '{from} doit {amount} à {to}',
    settlements: 'Remboursements déjà faits',
    settlementLine: '{from} a remboursé {amount} à {to}',
    personal: 'Mes dépenses perso',
    personalTotal: 'Total perso',
    unknownUser: 'Ancien participant',
  },
  contacts: { title: 'Contacts', note: 'Numéros des voyageurs.' },
  footer: 'Carnet créé avec Escale',
};

const trip = makeTrip({ id: TRIP, memberIds: ['me', 'lea', 'malik'], timezone: 'Europe/Rome' });
const members = [
  { id: 'me', name: 'Camille', phone: '+33612345678' },
  { id: 'lea', name: 'Léa', phone: null },
  { id: 'malik', name: 'Malik', phone: '+393331234567' },
];

function list(id: ID, ownerId: ID, title: string, share = PRIVATE): Checklist {
  return { id, createdAt: AT, updatedAt: AT, tripId: TRIP, title, kind: 'packing', templateKey: null, ownerId, ...share };
}

function ticket(id: ID, ownerId: ID, title: string, share = PRIVATE, extra: Partial<Ticket> = {}): Ticket {
  return {
    id,
    createdAt: AT,
    updatedAt: AT,
    tripId: TRIP,
    type: 'train',
    title,
    file: null,
    fileKind: null,
    fileName: '',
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
    ...share,
    ...extra,
  };
}

/** Un voyage complet : chacun a du privé et du partagé. Les « secrets » de Léa ne doivent jamais sortir chez moi. */
function sampleRows(): TripRows {
  return {
    ...emptyTripData(),
    planEvents: [
      makeEvent({
        id: 'ev-flight',
        tripId: TRIP,
        ownerId: 'me',
        ...GROUP,
        title: 'Vol Paris → Rome',
        startsAt: '2027-05-12T06:30:00.000Z',
        startTimezone: 'Europe/Paris',
        endsAt: '2027-05-12T08:35:00.000Z',
        endTimezone: 'Europe/Rome',
        reference: 'AF1204',
        latitude: 49.0097,
        longitude: 2.5479,
        endLatitude: 41.8003,
        endLongitude: 12.2389,
      }),
      makeEvent({
        id: 'ev-visit',
        tripId: TRIP,
        ownerId: 'me',
        ...PRIVATE,
        type: 'activity',
        title: 'Colisée (ma surprise)',
        startsAt: '2027-05-13T08:00:00.000Z',
        startTimezone: 'Europe/Rome',
        location: 'Piazza del Colosseo',
        endLocation: '',
        reference: '',
        notes: 'Prendre les billets\nArriver tôt',
        latitude: 41.8902,
        longitude: 12.4922,
      }),
      makeEvent({
        id: 'ev-lea',
        tripId: TRIP,
        ownerId: 'lea',
        ...PRIVATE,
        type: 'activity',
        title: 'Dîner secret de Léa',
        startsAt: '2027-05-13T18:00:00.000Z',
        startTimezone: 'Europe/Rome',
        reference: 'SECRET-LEA-REF',
      }),
    ],
    tickets: [
      ticket('t-group', 'me', 'Leonardo Express', GROUP, {
        startsAt: '2027-05-12T09:20:00.000Z',
        timezone: 'Europe/Rome',
        location: 'Fiumicino Aeroporto',
        reference: 'TRN-4521',
        seat: 'Voiture 3, place 12A',
        passengerName: 'Camille Martin',
      }),
      ticket('t-me', 'me', 'Concert (privé)', PRIVATE, { type: 'concert', seat: 'Rang B' }),
      ticket('t-lea', 'lea', 'Billet caché de Léa', PRIVATE, { reference: 'LEA-HIDDEN-42' }),
    ],
    checklists: [
      list('list-group', 'lea', 'Affaires communes', GROUP),
      list('list-me', 'me', 'Ma valise'),
      list('list-lea', 'lea', 'Liste cachée de Léa'),
    ],
    checklistItems: [
      makeItem({ id: 'i1', checklistId: 'list-group', label: 'Adaptateur', done: true, sortIndex: 0 }),
      makeItem({ id: 'i2', checklistId: 'list-group', label: 'Crème solaire', quantity: 2, sortIndex: 1 }),
      makeItem({ id: 'i3', checklistId: 'list-me', label: 'Passeport', sortIndex: 0 }),
      makeItem({ id: 'i4', checklistId: 'list-lea', label: 'Cadeau pour Camille', sortIndex: 0 }),
    ],
    expenses: [
      makeExpense('me', 9000, { me: 3000, lea: 3000, malik: 3000 }, { id: 'exp-hotel', tripId: TRIP, title: 'Hôtel', date: '2027-05-12' }),
      makeExpense('lea', 3000, { me: 1000, lea: 1000, malik: 1000 }, { id: 'exp-resto', tripId: TRIP, title: 'Trattoria', date: '2027-05-13' }),
      makeExpense('me', 1500, { me: 1500 }, { id: 'exp-me', tripId: TRIP, title: 'Souvenir perso', ...PRIVATE }),
      makeExpense('lea', 7777, { lea: 7777 }, { id: 'exp-lea', tripId: TRIP, title: 'Achat secret de Léa', ...PRIVATE }),
    ],
  };
}

function input(overrides: Partial<BookletInput> = {}): BookletInput {
  return {
    trip,
    members,
    rows: sampleRows(),
    viewerId: 'me',
    scope: 'mine',
    generatedAt: '2026-12-14T14:02:00.000Z',
    timezone: 'Europe/Paris',
    labels,
    ...overrides,
  };
}

/** Texte visible de la page, sans balises ni feuille de style, espaces insécables remplacés. */
function textOf(html: string): string {
  return html
    .replace(/<style>[\s\S]*?<\/style>/, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/[  ]/g, ' ')
    .replace(/\s+/g, ' ');
}

const LEA_SECRETS = ['Dîner secret', 'SECRET-LEA-REF', 'Billet caché', 'LEA-HIDDEN-42', 'Liste cachée', 'Cadeau pour Camille', 'Achat secret', '77,77'];

describe('escapeHtml', () => {
  it('neutralise les balises et les guillemets', () => {
    expect(escapeHtml('<script>alert("x")</script> & co')).toBe('&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; co');
    expect(escapeHtml("l'été")).toBe('l&#39;été');
    expect(escapeHtml(null)).toBe('');
    expect(escapeHtml(12)).toBe('12');
  });
});

describe('buildTripBookletHtml', () => {
  it('écrit la page de titre : voyage, dates, destination, participants', () => {
    const text = textOf(buildTripBookletHtml(input()));
    expect(text).toContain('Escale · Carnet de voyage');
    expect(text).toContain('Week-end à Rome');
    expect(text).toContain('12–15 mai 2027 · 4 jours');
    expect(text).toContain('Camille · Léa · Malik');
    expect(text).toContain('Carnet de Camille, avec ses éléments privés.');
    expect(text).toContain('Généré le 14 déc. 2026 à 15:02');
  });

  it('écrit le programme jour par jour avec heures, lieux, points GPS et références', () => {
    const text = textOf(buildTripBookletHtml(input()));
    expect(text).toContain('Jour 1 mercredi 12 mai');
    // Heure dans le fuseau de l'étape (Paris), avec la mention du fuseau puisqu'il diffère de celui du voyage.
    expect(text).toMatch(/08:30 Vol Vol Paris → Rome/);
    expect(text).toContain('heure de Paris');
    expect(text).toContain('Paris CDG → Rome FCO');
    expect(text).toContain('Arrivée 10:35');
    expect(text).toContain('GPS 49,00970° N, 2,54790° E → 41,80030° N, 12,23890° E');
    expect(text).toContain('Réf. AF1204');
    expect(text).toContain('Jour 2 jeudi 13 mai');
    expect(text).toMatch(/10:00 Activité Colisée \(ma surprise\) Privé/);
    expect(text).toContain('GPS 41,89020° N, 12,49220° E');
    // Les jours sans étape restent listés : c'est un vrai jour par jour.
    expect(text).toContain('Jour 4 samedi 15 mai');
    expect(text).toContain('Rien de prévu');
  });

  it('garde les retours à la ligne des notes', () => {
    expect(buildTripBookletHtml(input())).toContain('Prendre les billets<br>Arriver tôt');
  });

  it('écrit les billets : titre, date, référence, siège, passager', () => {
    const text = textOf(buildTripBookletHtml(input()));
    expect(text).toContain('Train Leonardo Express');
    expect(text).toContain('Date mer. 12 mai · 11:20');
    expect(text).toContain('Lieu Fiumicino Aeroporto');
    expect(text).toContain('Réf. TRN-4521');
    expect(text).toContain('Place Voiture 3, place 12A');
    expect(text).toContain('Passager Camille Martin');
    expect(text).toMatch(/Spectacle Concert \(privé\) Privé/);
  });

  it('écrit les listes avec des cases cochées ou non', () => {
    const html = buildTripBookletHtml(input());
    expect(html).toContain('<div class="item done"><span class="box done" title="fait">✓</span><span class="txt">Adaptateur</span></div>');
    expect(html).toContain('<div class="item"><span class="box" title="à faire"></span><span class="txt">Crème solaire ×2</span></div>');
    const text = textOf(html);
    expect(text).toContain('Affaires communes · Valise · 1/2');
    expect(text).toContain('Ma valise Privé · Valise · 0/1');
  });

  it('écrit les comptes : dépenses communes, soldes et virements', () => {
    const text = textOf(buildTripBookletHtml(input()));
    expect(text).toContain('12 mai 2027 Hôtel Camille 90,00 €');
    expect(text).toContain('13 mai 2027 Trattoria Léa 30,00 €');
    expect(text).toContain('Total 120,00 €');
    // Camille a payé 90 pour une part de 40 : on lui doit 50.
    expect(text).toContain('Camille 90,00 € 40,00 € +50,00 €');
    expect(text).toContain('Léa 30,00 € 40,00 € -10,00 €');
    expect(text).toContain('Malik 0,00 € 40,00 € -40,00 €');
    expect(text).toContain('Malik doit 40,00 € à Camille');
    expect(text).toContain('Léa doit 10,00 € à Camille');
    // Mes dépenses perso : seulement les miennes.
    expect(text).toContain('Mes dépenses perso Privé');
    expect(text).toContain('Souvenir perso 15,00 €');
    expect(text).toContain('Total perso 15,00 €');
  });

  it('liste les remboursements déjà faits et en tient compte', () => {
    const rows = sampleRows();
    const settlement = makeExpense('malik', 4000, { me: 4000 }, { id: 'set-1', tripId: TRIP, kind: 'settlement', title: 'Remboursement', date: '2027-05-14' });
    const text = textOf(buildTripBookletHtml(input({ rows: { ...rows, expenses: [...rows.expenses, settlement] } })));
    expect(text).toContain('14 mai 2027 — Malik a remboursé 40,00 € à Camille');
    expect(text).toContain('Malik 0,00 € 40,00 € 0,00 €');
    expect(text).not.toContain('Malik doit');
    // Un remboursement n'est pas une dépense : le total ne bouge pas.
    expect(text).toContain('Total 120,00 €');
  });

  it('écrit le prénom d’un ami sans l’app qui a payé', () => {
    const rows = sampleRows();
    const guests = [{ id: 'g1', name: 'Paul <b>' }];
    const taxi = { ...makeExpense('g1', 2000, { me: 1000, g1: 1000 }, { id: 'exp-taxi', tripId: TRIP, title: 'Taxi', date: '2027-05-14' }), guests };
    const text = textOf(buildTripBookletHtml(input({ rows: { ...rows, expenses: [...rows.expenses, taxi] } })));
    expect(text).toContain('Taxi Paul &lt;b&gt; 20,00 €');
    expect(text).not.toContain('Ancien participant');
  });

  it('écrit les contacts des voyageurs qui ont un numéro, et seulement eux', () => {
    const text = textOf(buildTripBookletHtml(input()));
    expect(text).toContain('Contacts');
    expect(text).toContain('Camille +33 6 12 34 56 78');
    expect(text).toContain('Malik +39 333 123 4567');
    expect(text).not.toMatch(/Léa \+/);
    const none = textOf(buildTripBookletHtml(input({ members: members.map((member) => ({ ...member, phone: null })) })));
    expect(none).not.toContain('Contacts');
  });

  it('ne laisse fuir AUCUN élément privé d’un autre participant', () => {
    const html = buildTripBookletHtml(input());
    for (const secret of LEA_SECRETS) expect(html).not.toContain(secret);
  });

  it('chaque personne obtient SON carnet', () => {
    const lea = buildTripBookletHtml(input({ viewerId: 'lea' }));
    for (const secret of LEA_SECRETS.slice(0, 7)) expect(lea).toContain(secret);
    // … mais pas mes éléments privés à moi.
    for (const mine of ['ma surprise', 'Concert (privé)', 'Ma valise', 'Souvenir perso']) expect(lea).not.toContain(mine);
    expect(textOf(lea)).toContain('Carnet de Léa, avec ses éléments privés.');
  });

  it('version « groupe » : uniquement ce qui est partagé avec tout le groupe', () => {
    const html = buildTripBookletHtml(input({ scope: 'group' }));
    const text = textOf(html);
    expect(text).toContain('Carnet du groupe.');
    expect(text).toContain('Vol Paris → Rome');
    expect(text).toContain('Leonardo Express');
    expect(text).toContain('Affaires communes');
    expect(text).toContain('Hôtel');
    for (const mine of ['ma surprise', 'Concert (privé)', 'Ma valise', 'Passeport', 'Souvenir perso', 'Mes dépenses perso']) {
      expect(html).not.toContain(mine);
    }
    for (const secret of LEA_SECRETS) expect(html).not.toContain(secret);
    expect(html).not.toContain('class="tag private"');
    // Un élément partagé « à certains » n'entre pas non plus dans la version du groupe.
    const rows = sampleRows();
    const custom = buildTripBookletHtml(
      input({
        scope: 'group',
        rows: { ...rows, checklists: [...rows.checklists, list('list-custom', 'me', 'Pour Malik seulement', { visibility: 'custom', sharedWith: ['malik'] })] },
      }),
    );
    expect(custom).not.toContain('Pour Malik seulement');
  });

  it('échappe tout ce qui a été saisi', () => {
    const evil = '<img src=x onerror="alert(1)">';
    const rows = sampleRows();
    const html = buildTripBookletHtml(
      input({
        trip: { ...trip, name: `Rome ${evil}`, destination: `Italie & <b>co</b>` },
        members: [{ id: 'me', name: `Cam${evil}`, phone: null }, ...members.slice(1)],
        rows: {
          ...rows,
          planEvents: rows.planEvents.map((event) => ({ ...event, title: `${event.title} ${evil}`, notes: evil, reference: evil, location: evil })),
          tickets: rows.tickets.map((entry) => ({ ...entry, title: evil, seat: evil, passengerName: evil, notes: evil })),
          checklists: rows.checklists.map((entry) => ({ ...entry, title: evil })),
          checklistItems: rows.checklistItems.map((item) => ({ ...item, label: evil })),
          expenses: rows.expenses.map((expense) => ({ ...expense, title: evil, note: evil })),
        },
      }),
    );
    expect(html).not.toContain('<img');
    expect(html).not.toContain('onerror="');
    expect(html).toContain('&lt;img src=x onerror=&quot;alert(1)&quot;&gt;');
    expect(html).toContain('Italie &amp; &lt;b&gt;co&lt;/b&gt;');
    expect(html).not.toMatch(/<script/i);
  });

  it('reste lisible pour un voyage vide', () => {
    const text = textOf(buildTripBookletHtml(input({ rows: emptyTripData(), members: members.map((member) => ({ ...member, phone: null })) })));
    expect(text).toContain('Aucune étape.');
    expect(text).toContain('Aucun billet.');
    expect(text).toContain('Aucune liste.');
    expect(text).toContain('Aucune dépense.');
  });

  it('ne rend rien à une personne qui ne participe pas au voyage', () => {
    expect(buildTripBookletHtml(input({ viewerId: 'intrus' }))).toBe('');
  });

  it('range un vol de la veille du départ « avant le départ »', () => {
    const rows = sampleRows();
    const early = makeEvent({ id: 'ev-early', tripId: TRIP, ownerId: 'me', ...GROUP, title: 'Taxi vers l’aéroport', type: 'car', startsAt: '2027-05-11T18:00:00.000Z', startTimezone: 'Europe/Paris' });
    const text = textOf(buildTripBookletHtml(input({ rows: { ...rows, planEvents: [...rows.planEvents, early] } })));
    expect(text).toContain('Avant le départ mardi 11 mai');
  });
});

describe('bookletFileName', () => {
  it('fabrique un nom lisible et sûr', () => {
    expect(bookletFileName('Carnet de voyage', 'Week-end à Rome')).toBe('Carnet de voyage - Week-end à Rome.pdf');
    expect(bookletFileName('Carnet', 'A/B: "C"?')).toBe('Carnet - A B C.pdf');
    expect(bookletFileName('', '')).toBe('Carnet.pdf');
    expect(bookletFileName('Carnet', 'x'.repeat(200)).length).toBeLessThanOrEqual(84);
  });
});

describe('carnet depuis la base, partage et impression', () => {
  function user(id: ID, name: string, phone?: string): User {
    return { id, createdAt: 'x', updatedAt: 'x', name, color: '#000000', isSimulated: id !== 'me', phone };
  }

  beforeEach(() => {
    jest.clearAllMocks();
    setPlatform('ios');
    db.reset();
    session.reset();
    db.insert('users', user('me', 'Camille', '+33612345678'));
    db.insert('users', user('lea', 'Léa'));
    db.insert('users', user('malik', 'Malik'));
    db.insert('users', user('intrus', 'Intrus'));
    db.insert('trips', trip);
    const rows = sampleRows();
    rows.planEvents.forEach((row) => db.insert('planEvents', row));
    rows.tickets.forEach((row) => db.insert('tickets', row));
    rows.checklists.forEach((row) => db.insert('checklists', row));
    rows.checklistItems.forEach((row) => db.insert('checklistItems', row));
    rows.expenses.forEach((row) => db.insert('expenses', row));
    print.printToFileAsync.mockResolvedValue({ uri: 'file:///cache/Print/1234.pdf', numberOfPages: 3 });
    print.printAsync.mockResolvedValue(undefined);
    mockShareFile.mockResolvedValue({ status: 'shared' });
  });

  afterAll(() => {
    setPlatform(originalOS);
  });

  const options = { scope: 'mine' as const, labels };

  it('refuse une personne extérieure au voyage et signale un voyage supprimé', async () => {
    expect(() => tripBookletHtml(TRIP, 'intrus', options)).toThrow(ServiceError);
    await expect(shareTripBooklet(TRIP, 'intrus', options)).rejects.toMatchObject({ code: 'forbidden' });
    await expect(printTripBooklet(TRIP, 'intrus', options)).rejects.toMatchObject({ code: 'forbidden' });
    await expect(shareTripBooklet('inconnu', 'me', options)).rejects.toMatchObject({ code: 'not-found' });
    expect(print.printToFileAsync).not.toHaveBeenCalled();
    expect(print.printAsync).not.toHaveBeenCalled();
  });

  it('lit la base et ne sort que ce que la personne voit', () => {
    const mine = tripBookletHtml(TRIP, 'me', options);
    expect(mine).toContain('Colisée (ma surprise)');
    expect(mine).toContain('Camille');
    for (const secret of LEA_SECRETS) expect(mine).not.toContain(secret);
    const hers = tripBookletHtml(TRIP, 'lea', options);
    expect(hers).toContain('Dîner secret de Léa');
    expect(hers).not.toContain('ma surprise');
    // Un participant retiré du voyage n'a plus de carnet.
    db.update('trips', TRIP, { memberIds: ['me', 'malik'] });
    expect(() => tripBookletHtml(TRIP, 'lea', options)).toThrow(ServiceError);
  });

  it('crée un PDF au format A4 puis ouvre la feuille de partage avec un nom lisible', async () => {
    await expect(shareTripBooklet(TRIP, 'me', options)).resolves.toEqual({ status: 'shared' });
    const [printOptions] = print.printToFileAsync.mock.calls[0];
    expect(printOptions).toMatchObject({ width: 595, height: 842 });
    expect(printOptions?.html).toContain('Week-end à Rome');
    expect(mockShareFile).toHaveBeenCalledWith(
      expect.objectContaining({
        mimeType: 'application/pdf',
        fileName: 'Carnet de voyage - Week-end à Rome.pdf',
        uri: expect.stringContaining('Carnet de voyage - Week-end à Rome.pdf'),
      }),
      expect.anything(),
    );
  });

  it('la version « groupe » n’envoie aucun élément privé dans le PDF', async () => {
    await shareTripBooklet(TRIP, 'me', { scope: 'group', labels });
    const html = print.printToFileAsync.mock.calls[0][0]?.html ?? '';
    expect(html).toContain('Leonardo Express');
    expect(html).not.toContain('ma surprise');
    expect(html).not.toContain('Souvenir perso');
  });

  it('répond proprement si le PDF ou le partage échoue', async () => {
    print.printToFileAsync.mockRejectedValueOnce(new Error('plus de place'));
    await expect(shareTripBooklet(TRIP, 'me', options)).resolves.toEqual({ status: 'error' });
    mockShareFile.mockResolvedValueOnce({ status: 'unavailable' });
    await expect(shareTripBooklet(TRIP, 'me', options)).resolves.toEqual({ status: 'unavailable' });
    mockShareFile.mockResolvedValueOnce({ status: 'error', message: 'x' });
    await expect(shareTripBooklet(TRIP, 'me', options)).resolves.toEqual({ status: 'error' });
  });

  it('imprime, et une fenêtre refermée n’est pas une erreur', async () => {
    await expect(printTripBooklet(TRIP, 'me', options)).resolves.toEqual({ status: 'printed' });
    expect(print.printAsync.mock.calls[0][0]).toMatchObject({ width: 595, height: 842 });
    print.printAsync.mockRejectedValueOnce(new Error('Printing did not complete'));
    await expect(printTripBooklet(TRIP, 'me', options)).resolves.toEqual({ status: 'cancelled' });
    print.printAsync.mockRejectedValueOnce(new Error('Error occurred while printing to PDF'));
    await expect(printTripBooklet(TRIP, 'me', options)).resolves.toEqual({ status: 'error' });
  });

  it('dans un navigateur : ouvre le carnet dans un nouvel onglet, sans toucher au module d’impression', async () => {
    setPlatform('web');
    const open = jest.fn(() => ({}));
    const createObjectURL = jest.fn(() => 'blob:carnet');
    const globals = globalThis as unknown as { window?: { open?: unknown }; URL: { createObjectURL?: unknown; revokeObjectURL?: unknown } };
    const previous = { window: globals.window, create: globals.URL.createObjectURL, revoke: globals.URL.revokeObjectURL };
    globals.window = { ...(globals.window ?? {}), open };
    globals.URL.createObjectURL = createObjectURL;
    globals.URL.revokeObjectURL = jest.fn();
    jest.useFakeTimers();
    try {
      await expect(shareTripBooklet(TRIP, 'me', options)).resolves.toEqual({ status: 'opened' });
      await expect(printTripBooklet(TRIP, 'me', options)).resolves.toEqual({ status: 'opened' });
      expect(open).toHaveBeenCalledWith('blob:carnet', '_blank');
      // Fenêtre bloquée par le navigateur : réponse claire, pas d'erreur.
      open.mockReturnValueOnce(null as unknown as object);
      await expect(shareTripBooklet(TRIP, 'me', options)).resolves.toEqual({ status: 'unavailable' });
      expect(print.printToFileAsync).not.toHaveBeenCalled();
      expect(print.printAsync).not.toHaveBeenCalled();
      // Même dans un navigateur, une personne extérieure est refusée.
      await expect(shareTripBooklet(TRIP, 'intrus', options)).rejects.toMatchObject({ code: 'forbidden' });
    } finally {
      jest.useRealTimers();
      globals.window = previous.window;
      globals.URL.createObjectURL = previous.create;
      globals.URL.revokeObjectURL = previous.revoke;
    }
  });
});
