import { flightEase, flightThread, planFlight, timeAt } from './flightPath';

const POINTS = [
  { x: 320, y: -80 },
  { x: 64, y: 60 },
  { x: 280, y: 200 },
  { x: 64, y: 350 },
  { x: 70, y: 440 },
];

describe('trajet de l’avion en papier', () => {
  const flight = planFlight(POINTS);

  it('part du premier point, passe par tous, se pose au dernier', () => {
    expect([flight.xs[0], flight.ys[0]]).toEqual([320, -80]);
    expect(flight.xs.at(-1)).toBeCloseTo(70);
    expect(flight.ys.at(-1)).toBeCloseTo(440);
    flight.stops.forEach((stop, index) => {
      const i = Math.round(stop * (flight.xs.length - 1));
      expect(Math.hypot((flight.xs[i] as number) - POINTS[index]!.x, (flight.ys[i] as number) - POINTS[index]!.y)).toBeLessThan(10);
    });
  });

  it('avance à pas égaux, sans demi-tour brusque', () => {
    for (let i = 1; i < flight.xs.length; i += 1) {
      expect(Math.hypot(flight.xs[i]! - flight.xs[i - 1]!, flight.ys[i]! - flight.ys[i - 1]!)).toBeLessThan(16);
      expect(Math.abs(flight.headings[i]! - flight.headings[i - 1]!)).toBeLessThan(60);
    }
  });

  it('accélère puis ralentit, toujours vers l’avant', () => {
    expect(flightEase(0)).toBe(0);
    expect(flightEase(1)).toBe(1);
    expect(Math.abs(flightEase(0.3999) - flightEase(0.4001))).toBeLessThan(0.01);
    for (let t = 0.05; t <= 1; t += 0.05) expect(flightEase(t)).toBeGreaterThan(flightEase(t - 0.05));
    expect(flightEase(timeAt(0.6))).toBeCloseTo(0.6, 3);
  });

  it('le fil suit le même trajet', () => {
    expect(flightThread(flight).startsWith('M320.0 -80.0 L')).toBe(true);
  });
});
