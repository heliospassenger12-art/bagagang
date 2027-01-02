import { cellsUnder } from './agenda';
import { readFixtures } from './fixtures';
import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';

const row = (day: string, time: string, title: string, sure: number, latitude = 45.7652, longitude = 4.9821) => [day, time, 'football', 'Ligue 1', title, 'Stade', latitude, longitude, sure, 'fr.1'];

describe('matchs à venir', () => {
  it('ignore les lignes mal formées et garde une heure inconnue vide', () => {
    const read = readFixtures([row('2027-01-16', '', 'A – B', 0), row('16/01/2027', '', 'A – B', 0), ['x'], null, [...row('2027-01-16', '', 'A – B', 1).slice(0, 2), 'quidditch']]);
    expect(read).toHaveLength(1);
    expect(read[0]).toMatchObject({ time: null, sure: false });
    expect(readFixtures({})).toEqual([]);
  });

  it('chaque fichier posé avec le site se lit en entier et dans la bonne case', () => {
    const folder = join(__dirname, '../../public/matchs');
    const { cases } = JSON.parse(readFileSync(join(folder, 'index.json'), 'utf8')) as { cases: string[] };
    expect(readdirSync(folder).filter((name) => /^-?\d+_/.test(name)).map((name) => name.slice(0, -5)).sort()).toEqual([...cases].sort());
    for (const name of cases) {
      const raw = JSON.parse(readFileSync(join(folder, `${name}.json`), 'utf8')) as unknown[];
      const read = readFixtures(raw);
      expect(read).toHaveLength(raw.length);
      for (const one of read) expect(cellsUnder({ lat: one.point.latitude, lon: one.point.longitude, dLat: 0, dLon: 0 }, 5, 4)).toContain(name);
    }
  });
});
