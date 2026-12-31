import { clearWeatherCache, findPlace, readAlong, tripSea, tripWeather, type WeatherFetcher } from './weather';

const ROME = { latitude: 41.89193, longitude: 12.51133 };

function fakeFetcher(answers: Record<string, unknown>, calls: string[]): WeatherFetcher {
  return async (url) => {
    calls.push(url);
    const host = new URL(url).host;
    if (!(host in answers)) throw new Error('Network request failed');
    return { ok: true, json: async () => answers[host] };
  };
}

const forecast = {
  daily: { time: ['2026-12-18'], weather_code: [0], temperature_2m_max: [16], temperature_2m_min: [9], precipitation_probability_max: [5] },
};
const archive = {
  daily: { time: ['2026-01-02'], weather_code: [61], temperature_2m_max: [12], temperature_2m_min: [6], precipitation_sum: [4.2] },
};

beforeEach(() => clearWeatherCache());

describe('météo du voyage', () => {
  it('prévisions pour les jours proches, l’an dernier au-delà ; seuls le point et les dates partent', async () => {
    const calls: string[] = [];
    const fetcher = fakeFetcher({ 'api.open-meteo.com': forecast, 'archive-api.open-meteo.com': archive }, calls);
    const result = await tripWeather(ROME, ['2026-12-18', '2027-01-02'], 'Europe/Rome', '2026-12-16', { fetcher });
    expect(result.status).toBe('ok');
    expect(result.days.map((day) => [day.day, day.source, day.kind])).toEqual([
      ['2026-12-18', 'forecast', 'sun'],
      ['2027-01-02', 'lastYear', 'rain'],
    ]);
    expect(calls).toEqual([
      'https://api.open-meteo.com/v1/forecast?latitude=41.89193&longitude=12.51133&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Europe%2FRome&start_date=2026-12-18&end_date=2026-12-18',
      'https://archive-api.open-meteo.com/v1/archive?latitude=41.89193&longitude=12.51133&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=Europe%2FRome&start_date=2026-01-02&end_date=2026-01-02',
    ]);
  });

  it('sans réseau : rien ne plante, on garde ce qui était déjà reçu', async () => {
    const calls: string[] = [];
    const online = fakeFetcher({ 'api.open-meteo.com': forecast }, calls);
    await tripWeather(ROME, ['2026-12-18'], 'Europe/Rome', '2026-12-16', { fetcher: online, now: 0 });
    const offline = fakeFetcher({}, calls);
    const later = await tripWeather(ROME, ['2026-12-18'], 'Europe/Rome', '2026-12-16', { fetcher: offline, now: 4 * 3_600_000 });
    expect(later.status).toBe('offline');
    expect(later.days).toHaveLength(1);
    clearWeatherCache();
    expect((await tripWeather(ROME, ['2026-12-18'], 'Europe/Rome', '2026-12-16', { fetcher: offline })).status).toBe('unavailable');
  });

  it('dans les 3 heures, la même demande ne repart pas', async () => {
    const calls: string[] = [];
    const fetcher = fakeFetcher({ 'api.open-meteo.com': forecast }, calls);
    await tripWeather(ROME, ['2026-12-18'], 'Europe/Rome', '2026-12-16', { fetcher, now: 0 });
    await tripWeather(ROME, ['2026-12-18'], 'Europe/Rome', '2026-12-16', { fetcher, now: 3_600_000 });
    expect(calls).toHaveLength(1);
  });

  it('road trip : chaque jour là où l’on est ; une étape introuvable ne laisse que ses jours sans météo', async () => {
    const LISBON = { latitude: 38.72, longitude: -9.14 };
    const asked: unknown[] = [];
    const read = async (point: { latitude: number; longitude: number }, days: readonly string[]) => {
      asked.push([point.latitude, ...days]);
      return { days: days.map((day) => ({ day })), status: 'ok' as const };
    };
    const places = [{ point: LISBON, days: ['2027-05-14', '2027-05-16'] }, { point: ROME, days: ['2027-05-15'] }];
    expect(await readAlong(read, places, 'Europe/Rome', '2027-05-01')).toEqual({ days: [{ day: '2027-05-14' }, { day: '2027-05-15' }, { day: '2027-05-16' }], status: 'ok' });
    expect(asked).toEqual([[38.72, '2027-05-14', '2027-05-16'], [41.89193, '2027-05-15']]);
    const lost = [{ point: LISBON, days: ['2027-05-14'] }, { point: null, days: ['2027-05-15'] }];
    expect(await readAlong(read, lost, 'Europe/Rome', '2027-05-01')).toEqual({ days: [{ day: '2027-05-14' }], status: 'offline' });
    expect((await readAlong(read, lost.slice(1), 'Europe/Rome', '2027-05-01')).status).toBe('unavailable');
  });

  it('trouve une ville par son nom dans le pays écrit, null sinon ou sans réseau', async () => {
    const calls: string[] = [];
    const fetcher = fakeFetcher({ 'geocoding-api.open-meteo.com': { results: [{ name: 'Rome', ...ROME }] } }, calls);
    expect(await findPlace('Rome, Italie', fetcher)).toEqual(ROME);
    expect(calls[0]).toBe('https://geocoding-api.open-meteo.com/v1/search?name=Rome&count=20&language=fr&format=json');
    expect(await findPlace('Rome', fetcher)).toEqual(ROME);
    expect(calls).toHaveLength(1);
    expect(await findPlace('Nulle part', fakeFetcher({}, []))).toBeNull();
    const twins = { results: [{ name: 'Strasbourg', latitude: 51.07, longitude: -104.96, country_code: 'CA' }, { name: 'Strasbourg', latitude: 48.58, longitude: 7.75, country_code: 'FR', population: 293771 }] };
    const two = fakeFetcher({ 'geocoding-api.open-meteo.com': twins }, []);
    expect([await findPlace('Strasbourg', two), await findPlace('Strasbourg, Canada', two), await findPlace('Strasbourg, Italie', two)].map((point) => point?.latitude ?? null)).toEqual([48.58, 51.07, null]);
  });
});

describe('la mer du voyage', () => {
  it('eau et vagues : seuls le point arrondi et les dates partent ; sans réseau, rien ne plante', async () => {
    const calls: string[] = [];
    const marine = {
      hourly: { time: ['2026-12-18T00:00', '2026-12-18T12:00'], sea_surface_temperature: [15, 16] },
      daily: { time: ['2026-12-18'], wave_height_max: [1.6] },
    };
    const fetcher = fakeFetcher({ 'marine-api.open-meteo.com': marine }, calls);
    const result = await tripSea(ROME, ['2026-12-18'], 'Europe/Rome', '2026-12-16', { fetcher });
    expect(result).toEqual({ status: 'ok', days: [{ day: '2026-12-18', source: 'forecast', waterTemp: 15.5, waveMax: 1.6 }] });
    expect(calls).toEqual([
      'https://marine-api.open-meteo.com/v1/marine?latitude=41.89193&longitude=12.51133&hourly=sea_surface_temperature&daily=wave_height_max&timezone=Europe%2FRome&start_date=2026-12-18&end_date=2026-12-18&cell_selection=sea',
    ]);
    clearWeatherCache();
    const offline = await tripSea(ROME, ['2026-12-18'], 'Europe/Rome', '2026-12-16', { fetcher: fakeFetcher({}, []) });
    expect(offline).toEqual({ status: 'unavailable', days: [] });
  });
});
