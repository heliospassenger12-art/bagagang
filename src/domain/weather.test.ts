import {
  isNiceDay,
  lastYearDate,
  outdoorScore,
  parseDailyWeather,
  weatherKindOf,
  weatherRequests,
  type DayWeather,
} from './weather';

// Réponses réelles d'Open-Meteo pour Rome (relevées le 16 décembre 2026).
const FORECAST = {
  latitude: 41.895107,
  longitude: 12.526347,
  timezone: 'Europe/Rome',
  daily_units: { time: 'iso8601', weather_code: 'wmo code', temperature_2m_max: '°C', temperature_2m_min: '°C', precipitation_probability_max: '%' },
  daily: {
    time: ['2026-12-18', '2026-12-19'],
    weather_code: [80, 95],
    temperature_2m_max: [16.2, 16.5],
    temperature_2m_min: [11.7, 12.5],
    precipitation_probability_max: [81, 97],
  },
};
const LAST_YEAR = {
  latitude: 41.862915,
  longitude: 12.539912,
  timezone: 'Europe/Rome',
  daily_units: { time: 'iso8601', weather_code: 'wmo code', temperature_2m_max: '°C', temperature_2m_min: '°C', precipitation_sum: 'mm' },
  daily: {
    time: ['2025-12-18', '2025-12-19'],
    weather_code: [3, 53],
    temperature_2m_max: [17.7, 15.1],
    temperature_2m_min: [9.0, 9.1],
    precipitation_sum: [0.0, 1.7],
  },
};

describe('météo', () => {
  it('prévisions jusqu’à 15 jours, puis l’an dernier ; les jours passés sont ignorés', () => {
    const days = ['2026-12-15', '2026-12-16', '2026-12-31', '2027-01-01', '2027-01-02'];
    expect(weatherRequests(days, '2026-12-16')).toEqual([
      { source: 'forecast', days: ['2026-12-16', '2026-12-31'], start: '2026-12-16', end: '2026-12-31' },
      { source: 'lastYear', days: ['2027-01-01', '2027-01-02'], start: '2026-01-01', end: '2026-01-02' },
    ]);
    expect(weatherRequests(['2026-12-01'], '2026-12-16')).toEqual([]);
  });

  it('le 29 février devient le 28 l’an dernier', () => {
    expect(lastYearDate('2028-02-29')).toBe('2027-02-28');
    expect(lastYearDate('2027-07-14')).toBe('2026-07-14');
  });

  it('lit une vraie réponse de prévisions', () => {
    const request = { source: 'forecast' as const, days: ['2026-12-18', '2026-12-19'], start: '2026-12-18', end: '2026-12-19' };
    expect(parseDailyWeather(FORECAST, request)).toEqual([
      { day: '2026-12-18', source: 'forecast', kind: 'rain', code: 80, tMax: 16.2, tMin: 11.7, rainChance: 81, rainMm: null },
      { day: '2026-12-19', source: 'forecast', kind: 'storm', code: 95, tMax: 16.5, tMin: 12.5, rainChance: 97, rainMm: null },
    ]);
  });

  it('ramène l’an dernier sur les jours du voyage', () => {
    const request = { source: 'lastYear' as const, days: ['2026-12-18', '2026-12-19'], start: '2025-12-18', end: '2025-12-19' };
    const days = parseDailyWeather(LAST_YEAR, request);
    expect(days.map((day) => [day.day, day.kind, day.rainMm])).toEqual([
      ['2026-12-18', 'cloud', 0],
      ['2026-12-19', 'drizzle', 1.7],
    ]);
    expect(isNiceDay(days[0])).toBe(true);
    expect(isNiceDay(days[1])).toBe(false);
  });

  it('ignore une réponse illisible ou une erreur du service', () => {
    const request = { source: 'forecast' as const, days: ['2027-03-01'], start: '2027-03-01', end: '2027-03-01' };
    expect(parseDailyWeather({ error: true, reason: 'out of range' }, request)).toEqual([]);
    expect(parseDailyWeather(null, request)).toEqual([]);
  });

  it('codes météo et note pour sortir', () => {
    expect([0, 2, 45, 51, 63, 81, 73, 96].map(weatherKindOf)).toEqual([
      'sun', 'cloud', 'fog', 'drizzle', 'rain', 'rain', 'snow', 'storm',
    ]);
    const sunny: DayWeather = { day: '2027-01-01', source: 'forecast', kind: 'sun', code: 0, tMax: 20, tMin: 10, rainChance: 10, rainMm: null };
    expect(outdoorScore(sunny)).toBeCloseTo(2.9);
    expect(outdoorScore(null)).toBe(1);
  });
});
