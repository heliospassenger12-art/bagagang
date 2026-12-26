import { readFileSync } from 'fs';
import { join } from 'path';

import { kmBetween } from './journey';
import { decodeRails } from './rails';
import { railTrip, stationsOf } from './railTrip';
import { stationName } from './stationNames';

const rails = decodeRails(JSON.parse(readFileSync(join(__dirname, '../../public/radar/rails.json'), 'utf8')))!;
const place = (name: string, latitude: number, longitude: number) => ({ name, latitude, longitude, timezone: 'Europe/Paris' });
const PARIS = place('Paris', 48.86, 2.35);
const LYON = place('Lyon', 45.76, 4.84);
const LUXEMBOURG = place('Luxembourg', 49.61, 6.13);
const BERLIN = place('Berlin', 52.52, 13.4);
const DIJON = place('Dijon', 47.32, 5.04);

const trip = (from: typeof PARIS, to: typeof PARIS, minutes: number, estimated = false) =>
  railTrip(rails, { from, to, departsAt: '2026-12-26T08:00:00.000Z', arrivesAt: new Date(Date.parse('2026-12-26T08:00:00.000Z') + minutes * 60_000).toISOString(), estimated });
const starts = (from: typeof PARIS, to: typeof PARIS, minutes: number) => {
  const { points } = trip(from, to, minutes)!;
  const nearest = ([lon, lat]: readonly [number, number]) =>
    [...rails.stations.values()].reduce((best, one) => (kmBetween({ latitude: lat, longitude: lon }, { latitude: one.lat, longitude: one.lon }) < kmBetween({ latitude: lat, longitude: lon }, { latitude: best.lat, longitude: best.lon }) ? one : best));
  return [stationName(nearest(points[0]).name), stationName(nearest(points[points.length - 1]).name)];
};

it('les gares d’une ville, les grandes d’abord ; la gare nommée, seule', () => {
  const lyon = stationsOf(rails, LYON).map((one) => stationName(one.name));
  expect(lyon.slice(0, 2).sort()).toEqual(['Lyon Part Dieu', 'Lyon Perrache']);
  const [station] = stationsOf(rails, LYON).filter((one) => one.name === 'Lyon Part Dieu');
  expect(stationsOf(rails, place('Lyon Part Dieu', station.lat, station.lon)).map((one) => one.name)).toEqual(['Lyon Part Dieu']);
});

it('un TGV part de la gare de Lyon et suit la grande ligne', () => {
  expect(starts(PARIS, LYON, 120)[0]).toBe('Paris Gare de Lyon');
  expect(trip(PARIS, LYON, 120)!.km).toBeLessThan(450);
});

it('un billet de cinq heures suit la ligne d’autrefois, plus longue', () => {
  expect(trip(PARIS, LYON, 300)!.km).toBeGreaterThan(trip(PARIS, LYON, 120)!.km + 30);
});

it('arrivée estimée : on suppose le train le plus rapide', () => {
  expect(trip(PARIS, DIJON, 500, true)!.km).toBe(trip(PARIS, DIJON, 95)!.km);
});

it('Luxembourg y est, Berlin non', () => {
  expect(starts(LUXEMBOURG, PARIS, 130)).toEqual(['Luxembourg', 'Paris Est']);
  expect(trip(PARIS, BERLIN, 480)).toBeNull();
});
