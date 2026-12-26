/** Le ciel d'un trajet : ce qui part (des points arrondis, des jours, rien d'autre), et le silence quand rien ne répond. */
import type { JourneyPoint } from '@/domain/journeyPath';

import { clearJourneyWeather, journeySkies } from './journeyWeather';

const HOUR = 3_600_000;
const NOW = Date.parse('2026-12-26T12:00:00.000Z');
const track: JourneyPoint[] = [
  [8.803, 41.924, 0, NOW + HOUR],
  [6.214, 49.627, 0, NOW + 3 * HOUR],
];
const hours = { time: Array.from({ length: 48 }, (_, i) => (NOW - 12 * HOUR) / 1000 + i * 3600) };
const place = { hourly: { ...hours, cloud_cover: hours.time.map(() => 40), weather_code: hours.time.map(() => 2) } };

const answer = (body: unknown, ok = true) => ({ ok, status: ok ? 200 : 400, headers: new Headers(), json: async () => body });
const fetcher = jest.fn();
beforeEach(() => {
  clearJourneyWeather();
  fetcher.mockReset();
  global.fetch = fetcher as unknown as typeof fetch;
});

it('ne donne au service que des points arrondis et des jours, sans dire d’où vient la demande', async () => {
  fetcher.mockResolvedValue(answer([place, place]));
  const skies = await journeySkies(track, 200, NOW);
  expect(skies.length).toBeGreaterThan(4);
  const [url, init] = fetcher.mock.calls[0] as [string, RequestInit];
  expect(url).toBe('https://api.open-meteo.com/v1/forecast?latitude=41.9,49.6&longitude=8.8,6.2&hourly=cloud_cover,precipitation,snowfall,weather_code,visibility&timeformat=unixtime&start_date=2026-12-26&end_date=2026-12-26');
  expect(init).toMatchObject({ credentials: 'omit', referrerPolicy: 'no-referrer' });
});

it('ne redemande pas ce qu’il sait, même à deux écrans en même temps', async () => {
  fetcher.mockResolvedValue(answer([place, place]));
  await Promise.all([journeySkies(track, 200, NOW), journeySkies(track, 200, NOW)]);
  await journeySkies(track, 200, NOW + HOUR);
  expect(fetcher).toHaveBeenCalledTimes(1);
  await journeySkies(track, 200, NOW + 3 * HOUR);
  expect(fetcher).toHaveBeenCalledTimes(2);
});

it('refus, panne ou réponse étrange : rien, et on attend avant de redemander', async () => {
  fetcher.mockResolvedValueOnce(answer({ error: true }, false));
  expect(await journeySkies(track, 200, NOW)).toEqual([]);
  expect(await journeySkies(track, 200, NOW + 60_000)).toEqual([]);
  expect(fetcher).toHaveBeenCalledTimes(1);
  fetcher.mockRejectedValueOnce(new Error('réseau'));
  expect(await journeySkies(track, 200, NOW + 10 * 60_000)).toEqual([]);
  fetcher.mockResolvedValueOnce(answer('oups'));
  expect(await journeySkies(track, 200, NOW + 20 * 60_000)).toEqual([]);
});

it('trop loin dans le temps : il n’y a pas de prévision, on ne demande rien', async () => {
  expect(await journeySkies(track.map(([lon, lat, metres, at]) => [lon, lat, metres, at + 30 * 24 * HOUR] as const), 200, NOW)).toEqual([]);
  expect(fetcher).not.toHaveBeenCalled();
});
