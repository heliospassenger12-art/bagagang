import { readFileSync } from 'fs';
import { join } from 'path';

import { MAX_PLACE_NAME } from './journey';
import { decodeRails } from './rails';
import { stationName, stationPlace, stationPlaces, stationRank } from './stationNames';

const rails = decodeRails(JSON.parse(readFileSync(join(__dirname, '../../public/radar/rails.json'), 'utf8')))!;

it.each([
  ['Paris Gare de Lyon Hall 1 - 2', 'Paris Gare de Lyon'],
  ['Paris Montparnasse Hall 1 - 2', 'Paris Montparnasse'],
  ["Paris Bercy Bourg. Pays d'Auv.", 'Paris Bercy'],
  ['SOLRE-SUR-SAMBRE', 'Solre-sur-Sambre'],
  ['FIGUERES-VILAFANT', 'Figueres-Vilafant'],
  ['MILANO PORTA GARIBALDI', 'Milan Porta Garibaldi'],
  ['Lyon Part Dieu', 'Lyon Part Dieu'],
  ['Halle (Saale) Hbf', 'Halle (Saale) Hbf'],
  ['Luxembourg', 'Luxembourg'],
])('« %s » se dit « %s »', (raw, spoken) => {
  expect(stationName(raw)).toBe(spoken);
});

it('connaît les façons de les écrire sur un billet', () => {
  const place = (name: string) => stationPlace({ code: '1', name, lat: 45, lon: 4 });
  expect(place('Bordeaux Saint-Jean').aliases).toContain('Bordeaux St-Jean');
  expect(place('Paris Gare du Nord').aliases).toContain('Paris Nord');
  expect(place('GIRONA')).toMatchObject({ name: 'Gérone', timezone: 'Europe/Paris', aliases: ['GIRONA'] });
});

it('aucune gare du fichier ne crie ni ne déborde', () => {
  const places = stationPlaces(rails);
  expect(places.length).toBeGreaterThan(2000);
  for (const { name } of places) {
    expect(name.length).toBeLessThanOrEqual(MAX_PLACE_NAME);
    expect(name).not.toMatch(/ Hall \d|\.$|^[A-ZÉÈ\s-]{4,}$/);
  }
});

it('les grandes gares d’une ville passent devant', () => {
  const sorted = ['Lyon Gorge de Loup', 'Lyon Part Dieu', 'Lyon Vaise', 'Lyon'].sort((a, b) => stationRank(a, 'Lyon') - stationRank(b, 'Lyon'));
  expect(sorted.slice(0, 2)).toEqual(['Lyon', 'Lyon Part Dieu']);
});
