import { existsSync, readFileSync } from 'fs';
import { join } from 'path';

import { anyDay, cellsUnder, happeningsDuring, mergeHappenings, ofFixture, ofSeasonal, readAgenda, readFarAgenda, soonWindow, stayPeriods, viewAround, type Happening } from './agenda';
import type { Fixture } from './fixtures';
import type { SeasonalEvent } from './seasonalEvents';

const LYON = [45.7611, 4.8529] as const;
const row = (title: string, kind: string, spans: string[][], more: { sport?: string; url?: string } = {}) => [title, kind, more.sport ?? '', 'Auditorium', 'Lyon', ...LYON, spans, more.url ?? ''];
const match = (more: Partial<Fixture> = {}): Happening =>
  ofFixture({ id: 'x', day: '2027-01-23', end: null, time: null, sport: 'rugby', league: 'Top 14', title: 'Lyon – Castres', venue: 'Gerland', point: { latitude: 45.7238, longitude: 4.8323 }, sure: true, ...more });
const STAY = { start: '2027-01-22', end: '2027-01-31' };

describe('lire l’agenda', () => {
  it('garde les lignes justes et saute les autres', () => {
    const list = readAgenda([
      row('Wagner', 'concert', [['2027-01-21', '2027-01-21'], ['2027-01-23', '2027-01-23']], { url: 'http://www.auditorium-lyon.com' }),
      row('OLB', 'sport', [['2027-01-30', '2027-01-30']], { sport: 'basketball' }),
      row('Sans jour', 'concert', []),
      row('Genre inconnu', 'zzz', [['2027-01-21', '2027-01-21']]),
      ['abîmée'],
      null,
    ]);
    expect(list.map(({ title, kind, sport }) => [title, kind, sport])).toEqual([['Wagner', 'concert', null], ['OLB', 'match', 'basketball']]);
    expect(list[0].url).toBe('https://www.auditorium-lyon.com');
    expect(readAgenda({})).toEqual([]);
  });

  it('refuse une adresse qui n’est pas celle d’un site', () => {
    const url = (value: string) => readAgenda([row('A', 'show', [['2027-01-21', '2027-01-21']], { url: value })])[0].url;
    expect([url('javascript:alert(1)'), url('https://a@b.fr'), url('')]).toEqual([null, null, null]);
  });
});

describe('pendant un séjour', () => {
  it('montre ce qui tombe dans les dates, le plus tôt d’abord, les expositions à la fin', () => {
    const list = readAgenda([
      row('Papillons', 'expo', [['2026-12-18', '2028-10-22']]),
      row('Cadre noir', 'show', [['2027-01-29', '2027-01-31']]),
      row('Wagner', 'concert', [['2027-01-21', '2027-01-21'], ['2027-01-23', '2027-01-23'], ['2027-01-25', '2027-01-25']]),
      row('Trop tard', 'concert', [['2027-02-01', '2027-02-01']]),
    ]);
    const found = happeningsDuring(list, STAY);
    expect(found.map(({ title }) => title)).toEqual(['Wagner', 'Cadre noir', 'Papillons']);
    expect(found[0]).toMatchObject({ span: ['2027-01-23', '2027-01-23'], more: 1 });
  });

  it('une date encore provisoire compte à un jour près', () => {
    expect(happeningsDuring([match({ day: '2027-02-01', sure: false })], STAY)).toHaveLength(1);
    expect(happeningsDuring([match({ day: '2027-02-01' })], STAY)).toHaveLength(0);
  });

  it('un rendez-vous de chaque année reste « habituel »', () => {
    const event = { id: 'nice-carnaval', city: 'nice', name: 'Carnaval de Nice', kind: 'celebration', wikipedia: 'Carnaval de Nice' } as SeasonalEvent;
    expect(ofSeasonal(event, { start: '2027-02-12', end: '2027-02-28', exact: false }, { latitude: 43.7, longitude: 7.26 })).toMatchObject({
      kind: 'party',
      when: 'usual',
      url: 'https://fr.wikipedia.org/wiki/Carnaval_de_Nice',
    });
  });
});

describe('le même match dans deux sources', () => {
  const town = readAgenda([['LOU Rugby / Castres', 'sport', 'rugby', 'Stade de Gerland', 'Lyon', 45.7238, 4.8323, [['2027-01-24', '2027-01-24'], ['2027-02-20', '2027-02-20']], 'https://www.lourugby.fr']]);

  it('n’apparaît qu’une fois, avec le jour exact de la ville', () => {
    const all = mergeHappenings([match({ sure: false, end: '2027-01-24' })], town);
    const found = happeningsDuring(all, STAY);
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ title: 'Lyon – Castres', span: ['2027-01-24', '2027-01-24'], when: 'sure', url: 'https://www.lourugby.fr' });
    // Son autre match de la saison n'est pas perdu.
    expect(happeningsDuring(all, { start: '2027-02-19', end: '2027-02-21' })).toHaveLength(1);
  });

  it('deux affiches sans rien en commun restent deux', () => {
    const other = readAgenda([['Tournoi des écoles', 'sport', 'rugby', '', 'Lyon', 45.7238, 4.8323, [['2027-01-23', '2027-01-23']], '']]);
    expect(mergeHappenings([match()], other)).toHaveLength(2);
  });
});

describe('les dates à regarder', () => {
  const trip = (id: string, destination: string, startDate: string, endDate: string, oneWay = false) => ({ id, destination, startDate, endDate, oneWay });

  it('les deux prochaines semaines comptent aujourd’hui', () => {
    expect(soonWindow('2027-01-02')).toEqual({ start: '2027-01-02', end: '2027-01-15' });
  });

  it('chaque étape d’un road trip a ses dates, un voyage fini disparaît', () => {
    const stays = stayPeriods(
      [trip('b', 'Lyon (3 nuits) → Annecy (2 nuits) → Chamonix', '2027-01-22', '2027-01-31'), trip('a', 'Strasbourg', '2027-01-08', '2027-01-10'), trip('old', 'Rome', '2026-12-01', '2026-12-05')],
      '2027-01-02',
    );
    expect(stays.map(({ place, start, end }) => [place, start, end])).toEqual([
      ['Strasbourg', '2027-01-08', '2027-01-10'],
      ['Lyon', '2027-01-22', '2027-01-25'],
      ['Annecy', '2027-01-25', '2027-01-27'],
      ['Chamonix', '2027-01-27', '2027-01-31'],
    ]);
  });

  it('sans ses nuits, une étape garde tout le voyage ; en route, les jours passés ne comptent plus', () => {
    expect(stayPeriods([trip('a', 'Lyon → Annecy', '2027-01-01', '2027-01-09')], '2027-01-04').map(({ start, end }) => [start, end])).toEqual([['2027-01-04', '2027-01-09'], ['2027-01-04', '2027-01-09']]);
  });
});

describe('les cases et la vue de loin', () => {
  it('lit les cases sous la vue, la plus proche d’abord', () => {
    const cells = cellsUnder(viewAround({ latitude: 45.76, longitude: 4.84 }, 20), 1, 12);
    expect(cells[0]).toBe('45_4');
    expect(cells).toContain('45_5');
    expect(cellsUnder({ lat: 0.5, lon: 179.9, dLat: 0.1, dLon: 0.5 }, 1, 9).sort()).toEqual(['0_-180', '0_179']);
  });

  it('un bit par jour dit quand une ville bouge', () => {
    // 0x15 : jours 0, 2 et 4.
    const day = (start: string, end = start) => anyDay('15', '2027-01-01', { start, end });
    expect([day('2027-01-01'), day('2027-01-02'), day('2027-01-05'), day('2027-01-06', '2027-03-01'), day('2026-12-01', '2027-01-01')]).toEqual([true, false, true, false, true]);
  });

  it('relit le fichier de loin sans ses lignes abîmées', () => {
    const far = readFarAgenda({ from: '2027-01-01', towns: [['Lyon', 45.7, 4.8, 30, 'ff'], ['?', 200, 4, 1, 'f']], venues: [['Gerland', 45.72, 4.83, 'rugby', '4'], ['X', 1, 1, 'zzz', '4']] });
    expect(far?.list.map(({ label, sport }) => [label, sport])).toEqual([['Lyon', null], ['Gerland', 'rugby']]);
    expect(readFarAgenda([])).toBeNull();
  });
});

// Le dossier est refait à chaque mise en ligne (`docs/agenda/relever.py`) : sur un dépôt tout neuf, il n'y est pas.
const folder = join(__dirname, '../../public/agenda');
(existsSync(folder) ? describe : describe.skip)('l’agenda relevé', () => {
  const read = (name: string) => JSON.parse(readFileSync(join(folder, `${name}.json`), 'utf8')) as unknown;

  it('se lit en entier, chaque ligne dans la bonne case', () => {
    const { cases } = read('index') as { cases: string[] };
    expect(cases.length).toBeGreaterThan(50);
    for (const name of cases) {
      const raw = read(name) as unknown[];
      const list = readAgenda(raw);
      expect(list).toHaveLength(raw.length);
      expect(list.every(({ point }) => `${Math.floor(point.latitude)}_${Math.floor(point.longitude)}` === name)).toBe(true);
    }
  });

  it('de loin aussi', () => {
    const raw = read('loin') as { towns: unknown[]; venues: unknown[] };
    expect(readFarAgenda(raw)?.list).toHaveLength(raw.towns.length + raw.venues.length);
  });
});
