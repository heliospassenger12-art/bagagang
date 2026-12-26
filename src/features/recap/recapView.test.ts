import { insideStamp, RECAP_SCALE, recapEarth, recapView } from './recapView';

const LYON = { latitude: 45.76, longitude: 4.83 };
const ROME = { latitude: 41.9, longitude: 12.5 };

describe('la Terre en 3D sur le résumé du voyage', () => {
  it('un trajet : toutes les étapes cadrées, reliées et pointées', () => {
    const view = recapView([LYON, ROME], true);
    expect(view.frame?.points).toEqual([[4.83, 45.76], [12.5, 41.9]]);
    expect(view.frame?.pitch).toBe(0);
    expect(view.lines).toHaveLength(1);
    expect(view.spots).toHaveLength(2);
  });

  it('une ville connue se voit de près et de biais ; un pays ou une région, de loin, avec son point', () => {
    const city = recapView([LYON], true);
    expect(city.initial.pitch).toBeGreaterThan(40);
    expect(city.spots).toEqual([]);
    const region = recapView([LYON], false);
    expect(region.spots).toEqual([[4.83, 45.76]]);
    // Le pays autour : une dizaine de degrés de haut, l'endroit au milieu.
    const [south, north] = region.frame?.points ?? [];
    expect(north[1] - south[1]).toBeCloseTo(10);
    expect((south[0] + north[0]) / 2).toBeCloseTo(4.83);
    expect(region.frame?.pitch).toBe(0);
  });

  it('les étapes sont ramenées à la taille du timbre ; image incomplète : on garde le dessin', () => {
    const inner = insideStamp({ width: 158, height: 143 });
    const picture = { uri: 'data:image/jpeg;base64,xx', spots: [{ x: 100, y: 60 }], credit: '© OpenStreetMap' };
    expect(recapEarth(picture, inner)).toEqual({ uri: picture.uri, stops: [{ x: 100 / RECAP_SCALE, y: 60 / RECAP_SCALE }], credit: '© OpenStreetMap' });
    expect(recapEarth({ ...picture, spots: [null] }, inner)).toBeNull();
    expect(recapEarth({ ...picture, spots: [{ x: 5000, y: 60 }] }, inner)).toBeNull();
    expect(recapEarth(null, inner)).toBeNull();
  });
});
