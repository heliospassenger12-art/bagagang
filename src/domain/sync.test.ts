/**
 * Synchronisation, partie pure : conversion des lignes, ordre d'envoi, identifiant de compte,
 * codes d'invitation. Le test « colonnes » relit `supabase/schema.sql` : une ligne de l'app doit
 * remplir EXACTEMENT les colonnes de sa table (sinon le serveur refuserait l'envoi).
 */
import { readFileSync } from 'fs';
import { join } from 'path';

import {
  cursorWithMargin,
  enqueue,
  formatInviteCode,
  fromRemoteRow,
  INVITE_ALPHABET,
  makeInviteCode,
  normalizeTimestamp,
  orderOutbox,
  parseInviteCode,
  remoteErrorAction,
  remoteTableName,
  replaceIdEverywhere,
  SYNCED_TABLES,
  toRemoteRow,
  type OutboxEntry,
} from './sync';
import { makeAlbum, makeEvent, makeExpense, makeItem, makeMessage, makeTrip } from './testing';
import type { Tables, User } from './types';

const AT = '2026-12-16T10:00:00.000Z';

/** Colonnes de chaque table, lues dans le schéma SQL. */
function schemaColumns(): Record<string, string[]> {
  const sql = readFileSync(join(__dirname, '../../supabase/schema.sql'), 'utf8');
  const tables: Record<string, string[]> = {};
  const re = /create table (\w+) \(\n([\s\S]*?)\n\);/g;
  for (let match = re.exec(sql); match; match = re.exec(sql)) {
    tables[match[1]] = match[2]
      .split('\n')
      .map((line) => /^ {2}(\w+)\s/.exec(line)?.[1])
      .filter((name): name is string => !!name && !['check', 'primary', 'unique', 'constraint', 'foreign'].includes(name));
  }
  // Ajoutée à toutes les tables par la partie « Synchronisation ».
  Object.values(tables).forEach((columns) => columns.push('synced_at'));
  return tables;
}

const fullUser: User = {
  id: 'u1',
  createdAt: '2026-12-16T10:00:00.000Z',
  updatedAt: '2026-12-16T10:00:00.000Z',
  name: 'Camille',
  color: '#F2603F',
  isSimulated: false,
  phone: '+33612345678',
  paypalMe: 'camille',
  lastName: 'Martin',
  email: 'camille@example.com',
};

describe('colonnes de la base', () => {
  const columns = schemaColumns();
  const samples = {
    users: fullUser,
    trips: makeTrip({ mobility: 'own' }),
    expenses: makeExpense('u1', 1000, { u1: 1000 }),
    subgroups: { id: 'g1', createdAt: AT, updatedAt: AT, tripId: 't1', name: 'Plage', memberIds: ['u1'], color: 'coral', createdBy: 'u1' },
    checklists: {
      id: 'l1',
      createdAt: AT,
      updatedAt: AT,
      tripId: 't1',
      title: 'Valise',
      kind: 'packing',
      templateKey: null,
      ownerId: 'u1',
      visibility: 'group',
      sharedWith: [],
    },
    checklistItems: makeItem(),
    tickets: {
      id: 'k1',
      createdAt: AT,
      updatedAt: AT,
      tripId: 't1',
      type: 'flight',
      title: 'Vol',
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
      ownerId: 'u1',
      visibility: 'private',
      sharedWith: [],
    },
    planEvents: makeEvent({
      latitude: 1,
      longitude: 2,
      endLatitude: 3,
      endLongitude: 4,
      attendeeMode: 'all',
      attendeeSubgroupId: null,
      attendeeIds: [],
    }),
    albums: makeAlbum(),
    media: {
      id: 'm1',
      createdAt: AT,
      updatedAt: AT,
      tripId: 't1',
      albumId: 'album-1',
      kind: 'photo',
      file: 'media/m1.jpg',
      thumbnailFile: null,
      width: 100,
      height: 80,
      durationMs: null,
      sizeBytes: 1234,
      authorId: 'u1',
      takenAt: AT,
      favoriteBy: [],
    },
    messages: makeMessage(),
    tripInterests: {
      id: 'i1',
      createdAt: AT,
      updatedAt: AT,
      tripId: 't1',
      themes: ['museums'],
      wishes: [],
      ideas: [{ key: 'concert', title: 'Concert', outdoor: null, addedAt: AT }],
      budget: { minMinor: 30000, maxMinor: 60000 },
      ownerId: 'u1',
      visibility: 'private',
      sharedWith: [],
    },
  } satisfies { [K in (typeof SYNCED_TABLES)[number]]: Tables[K] };

  it.each(SYNCED_TABLES)('%s : chaque champ a sa colonne, et chaque colonne est remplie', (table) => {
    const row = toRemoteRow(table, samples[table] as never);
    const expected = columns[remoteTableName(table)].filter((name) => name !== 'synced_at').sort();
    expect(Object.keys(row).sort()).toEqual(expected);
  });

  it('un voyage sans mobilité choisie part avec « ideas » ; ses participants ne sont pas une colonne', () => {
    const row = toRemoteRow('trips', makeTrip({ mobility: undefined }));
    expect(row.mobility).toBe('ideas');
    expect(row).not.toHaveProperty('member_ids');
  });

  it('des goûts sans envies en vrac partent avec une liste vide (la colonne refuse le vide)', () => {
    const row = toRemoteRow('tripInterests', {
      id: 'i1', createdAt: AT, updatedAt: AT, tripId: 't1', themes: [], wishes: [],
      ownerId: 'u1', visibility: 'private', sharedWith: [],
    });
    expect(row.ideas).toEqual([]);
  });

  it('un champ facultatif absent est envoyé vide (null), pour effacer la valeur du serveur', () => {
    const row = toRemoteRow('users', { ...fullUser, phone: undefined });
    expect(row.phone).toBeNull();
  });
});

describe('retour depuis la base', () => {
  it('remet les noms de l’app, les dates au format de l’app et les nombres en nombres', () => {
    const expense = fromRemoteRow('expenses', {
      id: 'e1',
      trip_id: 't1',
      amount_minor: '1250',
      rate_to_base: '1.08000000',
      paid_by: 'u1',
      created_at: '2026-12-16T10:00:00.5+00:00',
      updated_at: '2026-12-16T11:00:00+00:00',
      synced_at: '2026-12-16T11:00:01+00:00',
      shares: [{ userId: 'u1', amountMinor: 1250, weight: 1 }],
    });
    expect(expense).toMatchObject({
      tripId: 't1',
      amountMinor: 1250,
      rateToBase: 1.08,
      paidBy: 'u1',
      createdAt: '2026-12-16T10:00:00.500Z',
      updatedAt: '2026-12-16T11:00:00.000Z',
    });
    expect(expense).not.toHaveProperty('syncedAt');
    expect(expense.shares[0]).toEqual({ userId: 'u1', amountMinor: 1250, weight: 1 });
  });

  it('un voyage reçoit ses participants à part', () => {
    const trip = fromRemoteRow('trips', { id: 't1', created_by: 'u1' }, { memberIds: ['u1', 'u2'] });
    expect(trip.memberIds).toEqual(['u1', 'u2']);
  });

  it('aller-retour sans perte', () => {
    const trip = makeTrip({ createdAt: '2026-12-16T10:00:00.000Z', updatedAt: '2026-12-16T10:00:00.000Z' });
    expect(fromRemoteRow('trips', toRemoteRow('trips', trip), { memberIds: trip.memberIds })).toEqual({
      ...trip,
      mobility: 'ideas',
    });
  });

  it('les heures du serveur se comparent correctement à celles du téléphone', () => {
    expect(normalizeTimestamp('2026-12-16T10:00:00+00:00')).toBe('2026-12-16T10:00:00.000Z');
    expect(normalizeTimestamp('2026-12-16T11:00:00+01:00')).toBe('2026-12-16T10:00:00.000Z');
    expect(normalizeTimestamp(null)).toBeNull();
  });

  it('relit la dernière minute par prudence', () => {
    expect(cursorWithMargin('2026-12-16T10:00:00.000Z')).toBe('2026-12-16T09:59:00.000Z');
    expect(cursorWithMargin(null)).toBeNull();
  });
});

describe('file d’attente', () => {
  const entry = (table: OutboxEntry['table'], id: string, op: OutboxEntry['op']): OutboxEntry => ({ table, id, op });

  it('le dernier changement d’une ligne remplace le précédent', () => {
    let outbox = enqueue([], entry('expenses', 'e1', 'upsert'));
    outbox = enqueue(outbox, entry('trips', 't1', 'upsert'));
    outbox = enqueue(outbox, entry('expenses', 'e1', 'delete'));
    expect(outbox).toEqual([entry('trips', 't1', 'upsert'), entry('expenses', 'e1', 'delete')]);
  });

  it('crée la personne, puis le voyage, puis la dépense ; supprime dans l’ordre inverse', () => {
    const ordered = orderOutbox([
      entry('expenses', 'e1', 'upsert'),
      entry('trips', 't2', 'delete'),
      entry('trips', 't1', 'upsert'),
      entry('expenses', 'e2', 'delete'),
      entry('users', 'u1', 'upsert'),
    ]);
    expect(ordered.map((item) => `${item.op} ${item.table}`)).toEqual([
      'upsert users',
      'upsert trips',
      'upsert expenses',
      'delete expenses',
      'delete trips',
    ]);
  });

  it('réessaie sans réseau, abandonne ce que les règles refusent', () => {
    expect(remoteErrorAction(null)).toBe('retry');
    expect(remoteErrorAction({ code: null, status: 0 })).toBe('retry');
    expect(remoteErrorAction({ code: 'PGRST301', status: 500 })).toBe('retry');
    expect(remoteErrorAction({ code: '42501', status: 403 })).toBe('reject');
    expect(remoteErrorAction({ code: '23514', status: 400 })).toBe('reject');
    expect(remoteErrorAction({ code: 'P0001', status: 400 })).toBe('reject');
  });
});

describe('identifiant de compte', () => {
  it('remplace l’identifiant partout, même dans les clés, les listes et les parts', () => {
    const tables = {
      users: { local: { ...fullUser, id: 'local' } },
      trips: { t1: makeTrip({ id: 't1', memberIds: ['local', 'lea'], createdBy: 'local' }) },
      expenses: { e1: makeExpense('local', 100, { local: 50, lea: 50 }) },
    };
    const next = replaceIdEverywhere(tables, 'local', 'compte');
    // Les tables sont rangées par identifiant : la clé change aussi.
    expect(Object.keys(next.users)).toEqual(['compte']);
    expect((next.users as unknown as Record<string, User>).compte.id).toBe('compte');
    expect(next.trips.t1.memberIds).toEqual(['compte', 'lea']);
    expect(next.trips.t1.createdBy).toBe('compte');
    expect(next.expenses.e1.paidBy).toBe('compte');
    expect(next.expenses.e1.shares.map((share) => share.userId)).toEqual(['compte', 'lea']);
    expect(replaceIdEverywhere(tables, 'x', 'x')).toBe(tables);
  });
});

describe('codes d’invitation', () => {
  it('8 caractères sans 0, O, 1 ni I', () => {
    const code = makeInviteCode([0, 31, 32, 255, 7, 8, 9, 10]);
    expect(code).toHaveLength(8);
    for (const char of code) expect(INVITE_ALPHABET).toContain(char);
    expect(INVITE_ALPHABET).not.toMatch(/[0O1I]/);
    expect(256 % INVITE_ALPHABET.length).toBe(0); // tirage équitable
  });

  it('lit un code tapé, collé ou dans un lien', () => {
    expect(parseInviteCode('abcd-2345')).toBe('ABCD2345');
    expect(parseInviteCode(' ABCD 2345 ')).toBe('ABCD2345');
    expect(parseInviteCode('bagagang://rejoindre/ABCD2345')).toBe('ABCD2345');
    expect(parseInviteCode('https://exemple.github.io/bagagang/?rejoindre=abcd2345')).toBe('ABCD2345');
    expect(parseInviteCode('ABCD234')).toBeNull();
    expect(parseInviteCode('ABCD2340')).toBeNull();
    expect(formatInviteCode('ABCD2345')).toBe('ABCD-2345');
  });
});
