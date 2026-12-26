/** Le ciel d'un trajet : où le demander, comment lire la réponse, et ne rien dire quand on ne sait pas. */
import type { Journey } from './journey';
import { kmBetween } from './journey';
import { journeyTrack } from './journeyPath';
import { readSkies, skyAt, skyRequest, skyStops, skyWord } from './journeySky';

const HOUR = 3_600_000;
const T0 = Date.parse('2026-12-26T18:00:00.000Z');
const iso = (ms: number) => new Date(ms).toISOString();

const flight: Journey = {
  vehicle: 'plane',
  from: { name: 'Ajaccio', latitude: 41.92, longitude: 8.8, timezone: 'Europe/Paris' },
  to: { name: 'Luxembourg', latitude: 49.63, longitude: 6.21, timezone: 'Europe/Luxembourg' },
  departsAt: iso(T0),
  arrivesAt: iso(T0 + 2 * HOUR),
};
const track = journeyTrack(flight);
const km = kmBetween(flight.from, flight.to);

/** Une réponse du service : une valeur par heure, de `from` à `from + hours`. */
const place = (from: number, hours: number, values: Record<string, number | null>) => ({
  hourly: { time: Array.from({ length: hours }, (_, i) => (from + i * HOUR) / 1000), ...Object.fromEntries(Object.entries(values).map(([name, value]) => [name, Array.from({ length: hours }, () => value)])) },
});
const blue = { cloud_cover: 0, precipitation: 0, snowfall: 0, weather_code: 0, visibility: 24_000 };

describe('où demander le ciel', () => {
  it('au départ, à l’arrivée et entre les deux, arrondi à 10 km', () => {
    const stops = skyStops(track, km);
    expect(stops).toHaveLength(5);
    expect(stops[0]).toEqual({ latitude: 41.9, longitude: 8.8, at: T0 });
    expect(stops[4]).toEqual({ latitude: 49.6, longitude: 6.2, at: T0 + 2 * HOUR });
    for (const { latitude, longitude } of stops) expect([latitude * 10, longitude * 10].every((value) => Math.abs(value - Math.round(value)) < 1e-6)).toBe(true);
  });

  it('jamais plus de six points, deux pour un petit trajet', () => {
    const far = { ...flight, to: { name: 'Tokyo', latitude: 35.55, longitude: 139.78, timezone: 'Asia/Tokyo' }, arrivesAt: iso(T0 + 14 * HOUR) };
    expect(skyStops(journeyTrack(far), 9800)).toHaveLength(6);
    const near = { ...flight, vehicle: 'train' as const, to: { ...flight.from, name: 'Corte', latitude: 42.3 } };
    expect(skyStops(journeyTrack(near), 45)).toHaveLength(2);
  });

  it('demande les jours du trajet, pas au-delà des prévisions', () => {
    expect(skyRequest(track, km, T0 - 5 * HOUR)).toMatchObject({ start: '2026-12-26', end: '2026-12-27' });
    expect(skyRequest(track, km, T0 - 20 * 24 * HOUR)).toBeNull();
    expect(skyRequest(track, km, T0 + 10 * 24 * HOUR)).toBeNull();
  });
});

describe('lire la réponse', () => {
  const stops = [
    { latitude: 41.9, longitude: 8.8, at: T0 },
    { latitude: 49.6, longitude: 6.2, at: T0 + 2 * HOUR },
  ];

  it('le ciel du départ, puis peu à peu celui de l’arrivée', () => {
    const rainy = { cloud_cover: 100, precipitation: 3, snowfall: 0, weather_code: 63, visibility: 9000 };
    const skies = readSkies([place(T0 - 3 * HOUR, 12, blue), place(T0 - 3 * HOUR, 12, rainy)], stops);
    expect(skies.every((sky, i) => i === 0 || sky.at > skies[i - 1].at)).toBe(true);
    expect(skies[0]).toMatchObject({ at: T0 - 3 * HOUR, clouds: 0, rain: 0 });
    expect(skyAt(skies, T0)).toMatchObject({ clouds: 0, rain: 0 });
    expect(skyAt(skies, T0 + HOUR)!.clouds).toBeCloseTo(0.5);
    expect(skyAt(skies, T0 + 2 * HOUR)).toMatchObject({ clouds: 1, snow: 0, storm: 0 });
    expect(skyAt(skies, T0 + 5 * HOUR)!.rain).toBeCloseTo(Math.sqrt(0.5));
  });

  it('pluie, neige, brouillard, orage : jamais deux à la fois', () => {
    const at = (values: object) => readSkies([place(T0 - HOUR, 6, { ...blue, ...values }), place(T0 - HOUR, 6, { ...blue, ...values })], stops)[2];
    expect(skyWord(at({ weather_code: 61, precipitation: 0.6, cloud_cover: 90 }))).toBe('rain');
    expect(at({ weather_code: 75, precipitation: 2, snowfall: 1.6, cloud_cover: 100 })).toMatchObject({ rain: 0, snow: 0.8 });
    expect(skyWord(at({ weather_code: 45, visibility: 200, cloud_cover: 100 }))).toBe('fog');
    expect(at({ weather_code: 95, precipitation: 6, cloud_cover: 100 })).toMatchObject({ rain: 1, storm: 1 });
    expect(skyWord(at({ weather_code: 3, cloud_cover: 100 }))).toBe('cloudy');
    expect(skyWord(at({ weather_code: 2, cloud_cover: 50 }))).toBe('veiled');
    expect(skyWord(at({}))).toBe('clear');
  });

  it('une réponse vide, incomplète ou abîmée ne donne rien', () => {
    const good = place(T0 - HOUR, 6, blue);
    for (const json of [null, 'oups', { error: true, reason: 'Daily API request limit exceeded.' }, [good], good, [good, {}], [good, { hourly: { time: 'x' } }], [good, place(T0, 6, { cloud_cover: null, weather_code: null })]]) {
      expect(readSkies(json, stops)).toEqual([]);
    }
  });

  it('un seul endroit : la réponse n’est pas une liste', () => {
    expect(readSkies(place(T0 - HOUR, 6, blue), [stops[0]]).length).toBeGreaterThan(0);
  });
});
