import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { AIRPORTS } from '@/data/airports';

import { isValidTimeZone } from './dates';
import { kmBetween } from './journey';
import { readWorldAirports } from './worldAirports';

const json: unknown = JSON.parse(readFileSync(join(__dirname, '../../public/radar/airports.json'), 'utf8'));

describe('les aéroports du monde', () => {
  const airports = readWorldAirports(json)!;

  it('connaît ceux de l’app, au même endroit', () => {
    expect(airports.byCode.size).toBeGreaterThan(6000);
    for (const { code, point } of AIRPORTS) {
      const found = airports.byCode.get(code);
      expect([code, found ? kmBetween(found, point) < 12 : false]).toEqual([code, true]);
    }
  });

  it('donne à chacun un vrai fuseau horaire', () => {
    const zones = new Set([...airports.byCode.values()].map(({ timezone }) => timezone));
    expect([...zones].filter((zone) => !isValidTimeZone(zone))).toEqual([]);
    expect(airports.byCode.get('HND')?.timezone).toBe('Asia/Tokyo');
    expect(airports.byIcao.get('LFKJ')).toMatchObject({ code: 'AJA', name: 'Ajaccio', timezone: 'Europe/Paris' });
  });

  it('écarte une ligne abîmée, refuse un autre fichier', () => {
    const rows = [['AJA', 'LFKJ', 'Ajaccio', 0, 4192, 880, 0], ['BAD', 'XXXX', 'Loin', 0, 9900, 0, 0], ['BAD', 'XXXX', 'Sans fuseau', 0, 4192, 880, 7], 'oups', null];
    expect([...readWorldAirports({ v: 1, countries: ['FR'], zones: ['Europe/Paris'], rows })!.byCode.keys()]).toEqual(['AJA']);
    for (const other of [null, 'texte', {}, { v: 2, countries: [], zones: [], rows: [] }, { v: 1, countries: [], zones: [], rows: [] }]) expect(readWorldAirports(other)).toBeNull();
  });
});
