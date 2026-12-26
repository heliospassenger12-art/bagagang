import { searchPlaces, townNear, type SearchBook } from './placeSearch';
import { readWorldAirports } from './worldAirports';

const place = (name: string, latitude: number, longitude: number, country = '', aliases: string[] = []) => ({ name, latitude, longitude, timezone: 'Europe/Paris', country, aliases });
const airport = (code: string, name: string, latitude: number, longitude: number, aliases: string[]) => ({ code, name, aliases, country: 'FR', point: { latitude, longitude }, timezone: 'Europe/Paris' });

const book: SearchBook = {
  airports: [airport('LYS', 'Lyon Saint-Exupéry', 45.73, 5.08, ['lyon']), airport('AJA', 'Ajaccio', 41.92, 8.8, ['ajaccio'])],
  towns: [place('Lyon', 45.76, 4.84, 'France'), place('Strasbourg', 48.58, 7.75, 'France'), place('Bâle', 47.56, 7.57, 'Suisse', ['basel']), place('Luxembourg', 49.61, 6.13, 'Luxembourg'), place('Paris', 48.86, 2.35, 'France')],
  stations: [
    place('Lyon Vaise', 45.78, 4.8),
    place('Lyon Part Dieu', 45.76, 4.86),
    place('Strasbourg', 48.59, 7.73),
    place('Paris Gare de Lyon', 48.84, 2.37, '', ['Gare de Lyon']),
    place('Paris Est', 48.88, 2.36),
  ],
  world: readWorldAirports({ v: 1, countries: ['JP', 'FR'], zones: ['Asia/Tokyo', 'Europe/Paris'], rows: [['HND', 'RJTT', 'Tokyo-Haneda', 0, 3555, 13978, 0], ['LYN', 'LFLY', 'Lyon-Bron', 1, 4573, 494, 1]] }),
};
const names = (text: string, vehicle: 'plane' | 'train' | 'car') => searchPlaces(text, vehicle, book).map((choice) => choice.place.name);

it('en avion, les aéroports d’abord, les nôtres avant ceux du monde', () => {
  expect(names('lyon', 'plane')).toEqual(['Lyon Saint-Exupéry', 'Lyon', 'Lyon-Bron']);
  expect(names('hnd', 'plane')).toEqual(['Tokyo-Haneda']);
  expect(searchPlaces('tokyo', 'plane', book)[0]).toMatchObject({ kind: 'airport', detail: 'HND', place: { timezone: 'Asia/Tokyo' } });
});

it('en train, la ville puis ses grandes gares', () => {
  expect(names('lyon', 'train')).toEqual(['Lyon', 'Lyon Part Dieu', 'Lyon Vaise', 'Paris Gare de Lyon']);
  expect(names('gare de lyon', 'train')).toEqual(['Paris Gare de Lyon']);
});

it('une ville et sa gare du même nom ne font qu’une ligne', () => {
  expect(names('strasb', 'train')).toEqual(['Strasbourg']);
});

it('en voiture, seulement des villes, avec leur pays', () => {
  expect(searchPlaces('basel', 'car', book)).toEqual([expect.objectContaining({ kind: 'town', detail: 'Suisse', place: expect.objectContaining({ name: 'Bâle' }) })]);
  expect(names('lyon', 'car')).toEqual(['Lyon']);
});

it('une lettre ne suffit pas', () => {
  expect(names('l', 'car')).toEqual([]);
  expect(names('  ', 'car')).toEqual([]);
});

it('d’une adresse, on ne garde que la ville', () => {
  expect(townNear({ latitude: 49.58, longitude: 6.2 }, book.towns)).toEqual({ name: 'Luxembourg', latitude: 49.61, longitude: 6.13, timezone: 'Europe/Paris' });
  expect(townNear({ latitude: 44, longitude: 0 }, book.towns)).toBeNull();
  expect(townNear(null, book.towns)).toBeNull();
});
