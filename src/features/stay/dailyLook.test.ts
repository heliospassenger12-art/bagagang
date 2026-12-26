import type { Place } from '@/domain/places';
import type { DailyPlace } from '@/domain/tripCatalog';

import { DAILY_LOOK, dailyPins, dailyPoints, START, type DailyGroupItems } from './dailyLook';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const shop = (id: string, latitude: number): DailyPlace => ({
  place: { id, name: `Boutique ${id}`, kind: 'bakery', latitude, longitude: 4.83 } as Place,
  distanceMeters: 100,
});
const start = { point: { latitude: 45.75, longitude: 4.83 }, label: 'Votre logement', lodging: true };
const groups: DailyGroupItems[] = [
  { group: 'groceries', items: [shop('a', 45.751), shop('b', 45.752), shop('c', 45.79)] },
  { group: 'pharmacy', items: [shop('d', 45.753)] },
];

describe('la carte de « Sur place »', () => {
  it('le logement et les commerces, chacun avec l’icône de sa famille', () => {
    const pins = dailyPins(groups, start);
    expect(pins.map((pin) => pin.id)).toEqual([START, 'a', 'b', 'c', 'd']);
    expect(pins[0]).toMatchObject({ icon: 'home', label: 'Votre logement' });
    expect(pins[1]).toMatchObject({ icon: DAILY_LOOK.groceries.icon, color: DAILY_LOOK.groceries.color });
    expect(pins[4]).toMatchObject({ icon: DAILY_LOOK.pharmacy.icon });
    // Quand la place manque, le plus proche de sa famille reste.
    expect(pins[1].weight).toBeGreaterThan(pins[2].weight as number);
  });

  it('sans logement connu : un drapeau au centre, jamais une maison', () => {
    expect(dailyPins(groups, { ...start, label: 'Lyon', lodging: false })[0]).toMatchObject({ icon: 'flag', label: 'Lyon' });
    expect(dailyPins(groups, null)[0].id).toBe('a');
  });

  it('on cadre le départ et les deux plus proches de chaque famille, pas le plus éloigné', () => {
    expect(dailyPoints(groups, start).map((point) => point.latitude)).toEqual([45.75, 45.751, 45.752, 45.753]);
    expect(dailyPoints([], null)).toEqual([]);
  });

  it('jamais des dizaines d’épingles pour une famille', () => {
    const many = [{ group: 'bakery' as const, items: Array.from({ length: 60 }, (_, index) => shop(`m${index}`, 45.75)) }];
    expect(dailyPins(many, null).length).toBeLessThanOrEqual(15);
  });
});
