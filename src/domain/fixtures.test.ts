import { FIXTURE_RADIUS_METERS, fixturesDuring, fixtureTiles, readFixtures } from './fixtures';
import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';

const LYON = { latitude: 45.76, longitude: 4.84 };
const row = (day: string, time: string, title: string, sure: number, latitude = 45.7652, longitude = 4.9821) => [day, time, 'football', 'Ligue 1', title, 'Stade', latitude, longitude, sure, 'fr.1'];

describe('matchs à venir', () => {
  it('ignore les lignes mal formées et garde une heure inconnue vide', () => {
    const read = readFixtures([row('2027-01-16', '', 'A – B', 0), row('16/01/2027', '', 'A – B', 0), ['x'], null, [...row('2027-01-16', '', 'A – B', 1).slice(0, 2), 'quidditch']]);
    expect(read).toHaveLength(1);
    expect(read[0]).toMatchObject({ time: null, sure: false });
    expect(readFixtures({})).toEqual([]);
  });

  it('ne montre que les matchs du séjour, proches, dans l’ordre', () => {
    const all = readFixtures([row('2027-01-17', '21:00', 'C – D', 1), row('2027-01-16', '19:00', 'A – B', 1), row('2027-01-16', '19:00', 'Loin', 1, 48.4, -4.4), row('2027-01-20', '19:00', 'Après', 1)]);
    expect(fixturesDuring(all, LYON, '2027-01-15', '2027-01-18', '2027-01-01').map((one) => one.title)).toEqual(['A – B', 'C – D']);
    expect(fixturesDuring(all, LYON, '2027-01-15', '2027-01-18', '2027-01-17').map((one) => one.title)).toEqual(['C – D']);
  });

  it('une date provisoire compte à un jour près, une date sûre non', () => {
    const all = readFixtures([row('2027-01-16', '', 'Provisoire', 0), row('2027-01-16', '20:00', 'Sûr', 1)]);
    expect(fixturesDuring(all, LYON, '2027-01-17', '2027-01-19', '2027-01-01').map((one) => one.title)).toEqual(['Provisoire']);
  });

  it('un tournoi compte tant qu’il dure', () => {
    const all = readFixtures([[...row('2027-01-18', '', 'Tournoi', 0), '2027-01-24'], [...row('2027-01-18', '', 'Fin abîmée', 1), '2027-01-02']]);
    expect(all.map((one) => one.end)).toEqual(['2027-01-24', null]);
    expect(fixturesDuring(all, LYON, '2027-01-24', '2027-01-26', '2027-01-20').map((one) => one.title)).toEqual(['Tournoi']);
    expect(fixturesDuring(all, LYON, '2027-01-25', '2027-01-26', '2027-01-20')).toEqual([]);
  });

  it('lit la case voisine près d’un bord et passe la ligne de changement de date', () => {
    expect(fixtureTiles(LYON).sort()).toEqual(['45_0', '45_5']);
    expect(fixtureTiles({ latitude: -17, longitude: 179.9 }).sort()).toEqual(['-20_-180', '-20_175']);
  });

  it('chaque fichier posé avec le site se lit en entier et dans la bonne case', () => {
    const folder = join(__dirname, '../../public/matchs');
    const { cases } = JSON.parse(readFileSync(join(folder, 'index.json'), 'utf8')) as { cases: string[] };
    expect(readdirSync(folder).filter((name) => /^-?\d+_/.test(name)).map((name) => name.slice(0, -5)).sort()).toEqual([...cases].sort());
    for (const name of cases) {
      const raw = JSON.parse(readFileSync(join(folder, `${name}.json`), 'utf8')) as unknown[];
      const read = readFixtures(raw);
      expect(read).toHaveLength(raw.length);
      for (const one of read) expect(fixtureTiles(one.point, 0)).toEqual([name]);
    }
    expect(FIXTURE_RADIUS_METERS).toBeLessThan(111_000);
  });
});
