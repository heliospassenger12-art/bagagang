import { arrangeStay, outOfReach, type StayDay, type StayItem } from './stayDays';

const H = 3_600_000;
const day = (index: number, extra: Partial<StayDay> = {}): StayDay => {
  const at = (hour: number) => (index * 24 + hour) * H;
  return {
    windows: { morning: { start: at(9.5), end: at(12.5) }, afternoon: { start: at(14), end: at(18.5) }, evening: { start: at(21), end: at(23.5) } },
    busy: [{ start: at(12.5), end: at(14) }, { start: at(19.5), end: at(21) }],
    notBefore: null, notAfter: null, anchors: [], base: null, weather: 1, ...extra,
  };
};
/** `east`, `north` : kilomètres depuis Annecy. */
const point = (east: number, north: number) => ({ latitude: 45.9 + north / 111, longitude: 6.13 + east / 77.3 });
let rank = 0;
const item = (key: string, where: [number, number] | null, extra: Partial<StayItem> = {}): StayItem => ({
  key, rank: rank++, point: where && point(...where), minutes: 120, outdoor: null, kind: null, moments: ['morning', 'afternoon'], ...extra,
});
const keys = (days: { item: StayItem }[][]) => days.map((one) => one.map(({ item: { key } }) => key));
const hour = (start: number) => (start / H) % 24;

describe('ranger les visites par journée', () => {
  it('deux quartiers mélangés deviennent deux journées', () => {
    const [a, b, c, d] = [item('nord 1', [0, 5]), item('sud 1', [0, -5]), item('nord 2', [0.4, 5]), item('sud 2', [0.4, -5])];
    const { days, left } = arrangeStay([day(0, { base: point(0, 0) }), day(1, { base: point(0, 0) })], [[a, b], [c, d]]);
    expect(left).toEqual([]);
    expect(keys(days).map((one) => one.sort()).sort()).toEqual([['nord 1', 'nord 2'], ['sud 1', 'sud 2']]);
  });

  it('un quartier trop riche pour un jour déborde sur le suivant', () => {
    const items = Array.from({ length: 5 }, (_, i) => item(`v${i}`, [i * 0.1, 0]));
    const { days, left } = arrangeStay([day(0), day(1)], [items.slice(0, 3), items.slice(3)]);
    expect(left).toEqual([]);
    expect(days.map((one) => one.length).sort()).toEqual([2, 3]);
  });

  it('dans une journée, pas d’aller-retour : on avance de proche en proche', () => {
    const base = point(0, 0);
    const [near, far, middle] = [item('près', [2, 0]), item('loin', [9, 0], { minutes: 60 }), item('milieu', [5, 0], { minutes: 60 })];
    const { days } = arrangeStay([day(0, { base })], [[far, near, middle]]);
    expect([['près', 'milieu', 'loin'], ['loin', 'milieu', 'près']]).toContainEqual(keys(days)[0]);
  });

  it('un long trajet entre deux visites laisse le temps de le faire', () => {
    const [a, b] = [item('a', [0, 0], { minutes: 60, moments: ['afternoon'] }), item('b', [20, 0], { minutes: 60, moments: ['afternoon'] })];
    const [placed] = arrangeStay([day(0)], [[a, b]]).days;
    expect((placed[1].start - placed[0].start) / H).toBeGreaterThanOrEqual(2);
  });

  it('un café n’est pas mis juste avant le déjeuner, ni un marché l’après-midi', () => {
    const cafe = item('café', [0, 0], { minutes: 30, kind: 'cafe' });
    const visit = item('visite', [0, 0]);
    const { days } = arrangeStay([day(0)], [[visit, cafe]]);
    const at = hour(days[0].find((one) => one.item.key === 'café')!.start);
    expect(at < 11 || at >= 15).toBe(true);
    const market = item('marché', [0, 0], { kind: 'market' });
    const shifted = arrangeStay([day(0)], [[visit, market]]).days[0];
    expect(hour(shifted.find((one) => one.item.key === 'marché')!.start)).toBeLessThan(13);
  });

  it('s’il n’y a pas de place pour tout, les moins demandées attendent', () => {
    const items = Array.from({ length: 5 }, (_, i) => ({ ...item(`v${i}`, [i, 0]), rank: i }));
    expect(arrangeStay([day(0)], [items]).left.map((one) => one.key)).toEqual(['v3', 'v4']);
  });

  it('road trip : une visite se fait le jour où l’on dort dans cette ville', () => {
    const bases = [point(0, 0), point(100, 0)];
    expect(outOfReach(bases, 0, point(101, 0))).toBe(true);
    expect(outOfReach(bases, 1, point(101, 0))).toBe(false);
    expect(outOfReach([bases[0], bases[0]], 0, point(101, 0))).toBe(false);
    const { days } = arrangeStay(bases.map((base, i) => day(i, { base })), [[item('là-bas', [101, 0])], [item('ici', [1, 0])]]);
    expect(keys(days)).toEqual([['ici'], ['là-bas']]);
  });

  it('un long séjour très rempli reste rapide', () => {
    const items = Array.from({ length: 60 }, (_, i) => item(`v${i}`, [(i * 7) % 13, (i * 5) % 11]));
    const days = Array.from({ length: 21 }, (_, i) => day(i, { base: point(6, 5) }));
    const from = Date.now();
    const answer = arrangeStay(days, days.map((_, i) => items.filter((__, at) => at % 21 === i)));
    expect(answer.days.flat()).toHaveLength(60);
    expect(Date.now() - from).toBeLessThan(3000);
  });
});
