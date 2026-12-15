import { AIRPORTS } from '@/data/airports';
import { planAccess } from '@/domain/airportAccess';

import { accessNotes, costLines, decimalText, durationLabel, parseDecimal } from './airportModel';

const toulon = { latitude: 43.1242, longitude: 5.928 };
const mrs = AIRPORTS.find((item) => item.code === 'MRS')!;
const settings = { bufferMinutes: 120, consumptionL100: 6.5, fuelPriceMinor: 180, parkingDays: 8, parkingDayMinor: 1500 };

describe('airportModel', () => {
  it('lit les nombres à la française', () => {
    expect(parseDecimal('6,5')).toBe(6.5);
    expect(parseDecimal(' 1.79 ')).toBe(1.79);
    expect(parseDecimal('')).toBeNull();
    expect(parseDecimal('-2')).toBeNull();
    expect(parseDecimal('abc')).toBeNull();
    expect(decimalText(1.8)).toBe('1,8');
  });

  it('écrit les durées', () => {
    expect(durationLabel(45)).toBe('45 min');
    expect(durationLabel(120)).toBe('2 h');
    expect(durationLabel(75)).toBe('1 h 15');
    expect(durationLabel(65)).toBe('1 h 05');
  });

  it('voiture : essence, péages, parking ; taxi : prix seul ; transports : rien', () => {
    const car = planAccess(toulon, mrs, '2027-05-01T08:00:00.000Z', { ...settings, mode: 'car' });
    expect(costLines(car, 'car', 8, 'EUR').map((line) => line.id)).toEqual(['fuel', 'tolls', 'parking']);
    expect(costLines(car, 'car', 8, 'EUR')[2].label).toBe('Parking (8 jours)');
    const taxi = planAccess(toulon, mrs, '2027-05-01T08:00:00.000Z', { ...settings, mode: 'taxi' });
    expect(costLines(taxi, 'taxi', 8, 'EUR').map((line) => line.id)).toEqual(['taxi']);
    const transit = planAccess(toulon, mrs, '2027-05-01T08:00:00.000Z', { ...settings, mode: 'transit' });
    expect(costLines(transit, 'transit', 8, 'EUR')).toEqual([]);
    const notes = accessNotes(car, 'car', costLines(car, 'car', 8, 'EUR'), '≈ 150 €');
    expect(notes).toMatch(/^Estimations BagaGang : Ma voiture · ≈ \d+ km/);
    expect(notes).toContain('Total estimé ≈ 150 €');
    expect(costLines(car, 'car', 8, 'EUR')[0].value).toMatch(/^≈ \d+\u00a0€$/);
  });
});
