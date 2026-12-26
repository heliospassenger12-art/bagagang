import type { ReportedVehicle, VehicleFeed } from './gtfsRealtime';
import { NO_FEED, takeFeed, withTripEnds, type FeedState } from './liveFeed';
import { readPlan } from './liveTransit';

/** Une ligne droite vers l'est, trois arrêts. */
const plan = readPlan({
  version: 1, network: 'essai', date: '', until: '',
  stops: [['Gare', 0, 0, ['1']], ['Halle', 0, 500, ['2']], ['Plage', 0, 1000, ['3']]],
  lines: [{ id: 'A', name: 'A', kind: 'tram', ways: [{ dir: 0, to: 'Plage', shape: '???o}@', stops: [0, 1, 2] }] }],
});
const bus = (id: string, lon: number, at: number | null): ReportedVehicle => ({ id, lat: 0, lon, bearing: null, at, routeId: 'A', tripId: 't', direction: 0, stopId: null, status: 'moving', label: null });
/** Un relevé fait à `at` (secondes), avec ces véhicules. */
const feed = (at: number | null, ...vehicles: ReportedVehicle[]): VehicleFeed => ({ at, vehicles });
/** L'heure du téléphone, quand il est juste : le relevé de `at` lui arrive 5 s après. */
const soon = (at: number) => at * 1000 + 5000;
const after = (state: FeedState, one: VehicleFeed, now: number) => takeFeed(plan, state, one, now);

describe('un relevé après l’autre', () => {
  const first = after(NO_FEED, feed(1000, bus('V', 0.001, 990)), soon(1000));

  it('garde l’heure du réseau et celle où on l’a reçu', () => {
    expect(first).toMatchObject({ feedAt: 1000, receivedAt: 1_005_000, answeredAt: 1_005_000, doubted: false });
    expect(first.fleet.size).toBe(1);
  });

  it('le même relevé reçu encore ne rajeunit pas les positions', () => {
    const again = after(first, feed(1000, bus('V', 0.001, 990)), 1_065_000);
    expect(again).toMatchObject({ feedAt: 1000, receivedAt: 1_005_000, answeredAt: 1_065_000 });
    // Un nouveau relevé, si.
    expect(after(again, feed(1060, bus('V', 0.002, 1050)), 1_066_000)).toMatchObject({ feedAt: 1060, receivedAt: 1_066_000 });
  });

  it('un relevé figé depuis longtemps ne passe pas pour du direct, dès l’ouverture', () => {
    const late = after(NO_FEED, feed(1000, bus('V', 0.001, 990)), 4_600_000);
    expect(late.receivedAt).toBe(1_000_000);
    expect(after(late, feed(1000, bus('V', 0.001, 990)), 4_615_000).receivedAt).toBe(1_000_000);
  });

  it('un téléphone en avance d’une heure croit le réseau dès qu’il le voit avancer', () => {
    const wrong = after(NO_FEED, feed(1000, bus('V', 0.001, 990)), 4_600_000);
    expect(after(wrong, feed(1015, bus('V', 0.002, 1010)), 4_615_000).receivedAt).toBe(4_615_000);
  });

  it('un téléphone en retard, ou un réseau qui ne donne pas l’heure : l’heure de réception', () => {
    expect(after(NO_FEED, feed(9000, bus('V', 0.001, 8990)), 1_000_000).receivedAt).toBe(1_000_000);
    const undated = after(NO_FEED, feed(null, bus('V', 0.001, null)), 1_000_000);
    expect(undated.receivedAt).toBe(1_000_000);
    expect(after(undated, feed(null, bus('V', 0.001, null)), 1_015_000).receivedAt).toBe(1_015_000);
  });

  it('un relevé plus ancien que le précédent est mis de côté une fois, puis cru', () => {
    const old = feed(980, bus('V', 0.0005, 975));
    const doubt = after(first, old, 1_020_000);
    expect(doubt).toMatchObject({ feedAt: 1000, receivedAt: 1_005_000, answeredAt: 1_020_000, doubted: true });
    expect(doubt.fleet).toBe(first.fleet);
    expect(after(doubt, feed(1030, bus('V', 0.002, 1025)), 1_035_000)).toMatchObject({ feedAt: 1030, doubted: false });
    expect(after(doubt, old, 1_035_000)).toMatchObject({ feedAt: 980, doubted: false });
  });

  it('un relevé vide d’un coup n’efface pas toute la ville, deux de suite oui (fin de service)', () => {
    const doubt = after(first, feed(1015), 1_020_000);
    expect(doubt.fleet.size).toBe(1);
    const over = after(doubt, feed(1030), 1_035_000);
    expect(over.fleet.size).toBe(0);
    expect([...over.gone.keys()]).toEqual(['V']);
    // Vide dès l'ouverture : c'est la nuit, on le croit.
    expect(after(NO_FEED, feed(1000), soon(1000))).toMatchObject({ feedAt: 1000, doubted: false });
  });

  it('après une longue absence, un véhicule se pose à sa place sans y courir', () => {
    const moved = after(first, feed(1015, bus('V', 0.004, 1012)), soon(1015)).fleet.get('V')!;
    const back = after(first, feed(1300, bus('V', 0.004, 1290)), soon(1300)).fleet.get('V')!;
    expect(moved.ms).toBe(22_000);
    expect(back.ms).toBe(15_000);
    expect(moved.path!.length).toBeGreaterThan(0);
  });

  it('les destinations arrivées après ne se posent que sur leur relevé', () => {
    const undated = feed(1000, { ...bus('V', 0.001, null), direction: null });
    const shown = after(NO_FEED, undated, soon(1000));
    expect(shown.fleet.get('V')!.end).toBeNull();
    const ends = new Map([['t', { stop: 2, at: 2000 }]]);
    expect(withTripEnds(plan, shown, undated, ends).fleet.get('V')!.end).toBe(2);
    expect(withTripEnds(plan, shown, feed(1015), ends)).toBe(shown);
  });
});
