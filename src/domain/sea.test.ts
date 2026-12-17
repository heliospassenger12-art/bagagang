import { parseSea, seaLevelOf, seaRequests, wantsSea } from './sea';

describe('la mer pendant le voyage', () => {
  it('prévisions sur 8 jours, puis l’an dernier', () => {
    const days = ['2027-07-01', '2027-07-08', '2027-07-09'];
    const requests = seaRequests(days, '2027-07-01');
    expect(requests).toEqual([
      { source: 'forecast', days: ['2027-07-01', '2027-07-08'], start: '2027-07-01', end: '2027-07-08' },
      { source: 'lastYear', days: ['2027-07-09'], start: '2026-07-09', end: '2026-07-09' },
    ]);
  });

  it('moyenne de l’eau par jour, vagues maximales, jours vides ignorés', () => {
    const request = { source: 'lastYear' as const, days: ['2027-07-09', '2027-07-10'], start: '2026-07-09', end: '2026-07-10' };
    const json = {
      hourly: {
        time: ['2026-07-09T00:00', '2026-07-09T12:00', '2026-07-10T00:00'],
        sea_surface_temperature: [22, 24, null],
      },
      daily: { time: ['2026-07-09', '2026-07-10'], wave_height_max: [0.4, null] },
    };
    expect(parseSea(json, request)).toEqual([{ day: '2027-07-09', source: 'lastYear', waterTemp: 23, waveMax: 0.4 }]);
    expect(parseSea(null, request)).toEqual([]);
    expect(parseSea({ hourly: { time: 'x' } }, request)).toEqual([]);
  });

  it('état de la mer et voyages concernés', () => {
    expect(seaLevelOf(0.3)).toBe('calm');
    expect(seaLevelOf(0.9)).toBe('moderate');
    expect(seaLevelOf(2)).toBe('rough');
    expect(seaLevelOf(null)).toBeNull();
    expect(wantsSea('beach')).toBe(true);
    expect(wantsSea('boat')).toBe(true);
    expect(wantsSea('city')).toBe(false);
  });
});
