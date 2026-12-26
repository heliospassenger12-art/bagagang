import { sunAt } from './sun';

const at = (iso: string) => Date.parse(iso);

describe('hauteur du soleil', () => {
  it('à midi, aux deux solstices et à l’équinoxe', () => {
    // À Greenwich (51,48° nord) : 90 − latitude ± 23,44°.
    expect(sunAt(0, 51.48, at('2026-06-21T12:02:00Z')).height).toBeCloseTo(61.96, 0);
    expect(sunAt(0, 51.48, at('2026-12-21T11:58:00Z')).height).toBeCloseTo(15.08, 0);
    expect(sunAt(0, 0, at('2026-03-20T12:08:00Z')).height).toBeGreaterThan(89);
  });

  it('se lève à l’est, passe au sud, se couche à l’ouest', () => {
    const [lon, lat] = [6.13, 49.61];
    const [morning, noon, evening] = ['06:10', '11:43', '17:30'].map((hour) => sunAt(lon, lat, at(`2026-03-21T${hour}:00Z`)));
    expect(morning.azimuth).toBeGreaterThan(85);
    expect(morning.azimuth).toBeLessThan(105);
    expect(Math.abs(noon.azimuth - 180)).toBeLessThan(1.5);
    expect(evening.azimuth).toBeGreaterThan(255);
    expect(noon.height).toBeGreaterThan(morning.height + 30);
  });

  it('dit la nuit : décembre à Luxembourg, nuit polaire à Tromsø', () => {
    expect(sunAt(6.13, 49.61, at('2026-12-26T19:00:00Z')).height).toBeLessThan(-20);
    expect(sunAt(6.13, 49.61, at('2026-12-26T12:00:00Z')).height).toBeGreaterThan(10);
    expect(sunAt(18.96, 69.65, at('2026-12-26T11:00:00Z')).height).toBeLessThan(0);
    // De l'autre côté de la Terre, il fait jour en même temps.
    expect(sunAt(174.8, -41.3, at('2026-12-26T00:00:00Z')).height).toBeGreaterThan(60);
  });
});
