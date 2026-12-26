import { nextView, onScreen, reachKm, type RadarView } from './radarView';

const PHONE: RadarView = { lon: 2.5, lat: 46.6, zoom: 6, spanKm: 300, tall: 2 };

describe('ce que l’on regarde sur le radar', () => {
  it('garde de quoi remplir l’écran jusque dans les coins', () => {
    expect(reachKm(PHONE)).toBeGreaterThan(Math.hypot(150, 300));
    expect(reachKm({ ...PHONE, spanKm: 2 })).toBe(20);
  });

  it('sait ce qui est à l’écran, plus haut que large', () => {
    expect(onScreen({ lon: 2.5, lat: 49.2 }, PHONE)).toBe(true);
    expect(onScreen({ lon: 2.5, lat: 49.4 }, PHONE)).toBe(false);
    expect(onScreen({ lon: 4.4, lat: 46.6 }, PHONE)).toBe(true);
    expect(onScreen({ lon: 4.6, lat: 46.6 }, PHONE)).toBe(false);
    // De l'autre côté du Pacifique, 179° et −179° sont voisins.
    expect(onScreen({ lon: -179.5, lat: 0 }, { ...PHONE, lon: 179.5, lat: 0 })).toBe(true);
  });

  it('ne change de vue que si elle a vraiment bougé', () => {
    expect(nextView(null, PHONE, false)).toBe(PHONE);
    const close = { ...PHONE, lon: 2.9 };
    expect(nextView(PHONE, close, false)).toBe(PHONE);
    expect(nextView(PHONE, close, true)).toBe(close);
    expect(nextView(PHONE, { ...PHONE }, true)).toBe(PHONE);
    const far = { ...PHONE, lon: 5 };
    expect(nextView(PHONE, far, false)).toBe(far);
    const near = { ...PHONE, zoom: 7 };
    expect(nextView(PHONE, near, false)).toBe(near);
    const turned = { ...PHONE, tall: 0.5 };
    expect(nextView(PHONE, turned, false)).toBe(turned);
  });
});
