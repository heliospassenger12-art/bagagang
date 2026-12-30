import * as fs from 'fs';
import * as path from 'path';

import { NEUTRAL_VALUES } from './sealing';
import { checkedColumns, checkedSecret, SEALED_ENUMS, withoutSealedOnly } from './sealedShape';

const schema = fs.readFileSync(path.resolve(__dirname, '../../supabase/schema.sql'), 'utf8');
const row = { id: 'x', owner_id: 'u', design: {} };

describe('contenu chiffré, vérifié à la réception', () => {
  it.each(Object.keys(NEUTRAL_VALUES))('%s : chaque colonne chiffrée est vérifiée, et sa valeur neutre est valable', (table) => {
    const neutral = NEUTRAL_VALUES[table](row);
    expect(checkedColumns(table).sort()).toEqual(Object.keys(neutral).sort());
    expect(checkedSecret(table, {}, neutral)).toEqual(neutral);
  });

  it.each(Object.keys(SEALED_ENUMS))('%s : mêmes valeurs que dans la base', (name) => {
    const values = new RegExp(`create type ${name} as enum\\s*\\(([^)]*)\\)`).exec(schema)?.[1] ?? '';
    expect([...values.matchAll(/'([^']+)'/g)].map((match) => match[1]).sort()).toEqual([...SEALED_ENUMS[name]].sort());
  });

  it.each([
    ['expenses', { amount_minor: 1.5 }],
    ['expenses', { amount_minor: 5 }],
    ['expenses', { shares: [{ userId: 'u', amountMinor: 2, weight: 1 }, { userId: 'v', amountMinor: -1, weight: 1 }] }],
    ['expenses', { shares: [null] }],
    ['expenses', { rate_to_base: 0 }],
    ['expenses', { currency: 'euro' }],
    ['plan_events', { start_timezone: 'Mars/Olympus' }],
    ['plan_events', { starts_at: 'demain' }],
    ['plan_events', { latitude: 48 }],
    ['trips', { start_date: '2027-02-01', end_date: '2027-01-01' }],
    ['trips', { name: '   ' }],
    ['checklist_items', { done: true }],
    ['messages', { text: { piege: true } }],
    ['messages', { kind: 'toString' }],
    ['subgroups', { color: 'red' }],
    ['montages', { edit: null }],
    ['profiles', { car_consumption_l100: Infinity }],
  ])('%s refuse %j', (table, secret) => {
    expect(checkedSecret(table, secret, NEUTRAL_VALUES[table](row))).toBeNull();
  });

  it('dépense : les champs inconnus de la base passent sous scellé, et ne font jamais refuser la ligne', () => {
    const neutral = NEUTRAL_VALUES.expenses(row);
    const extra = { guests: [{ id: 'g1', name: 'Paul' }], edited_by: 'u2', edited_at: '2026-12-29T17:00:00.000Z' };
    expect(checkedSecret('expenses', extra, neutral)).toEqual({ ...neutral, ...extra });
    const broken = { guests: [{ id: 'g1', name: '' }], edited_by: 5, edited_at: 'hier' };
    expect(checkedSecret('expenses', broken, neutral)).toEqual(neutral);
    expect(checkedSecret('expenses', { guests: 'Paul' }, neutral)).toEqual(neutral);
    // Une dépense d'avant n'en parle pas : ils restent absents, et non vides.
    expect(checkedSecret('expenses', {}, neutral)).not.toHaveProperty('guests');
  });

  it('aucun de ces champs ne part comme une colonne', () => {
    const neutral = NEUTRAL_VALUES.expenses(row);
    ['guests', 'edited_by', 'edited_at'].forEach((column) => {
      expect(neutral).not.toHaveProperty(column);
      expect(schema).not.toMatch(new RegExp(`^\\s+${column}\\s+(jsonb|uuid|timestamptz)`, 'm'));
    });
    expect(withoutSealedOnly('expenses', { id: 'x', title: 'Taxi', guests: [], edited_by: 'u', edited_at: null })).toEqual({ id: 'x', title: 'Taxi' });
    expect(withoutSealedOnly('albums', { id: 'x', edited_by: 'u' })).toEqual({ id: 'x', edited_by: 'u' });
  });

  it('un champ hérité (« constructor ») ne passe pas pour une colonne', () => {
    const secret = JSON.parse('{"__proto__": {"text": 5}, "constructor": 1}') as Record<string, unknown>;
    expect(checkedSecret('messages', secret, NEUTRAL_VALUES.messages(row))).toEqual(NEUTRAL_VALUES.messages(row));
  });
});
